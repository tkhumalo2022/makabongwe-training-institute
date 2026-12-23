import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import crypto from "node:crypto";

async function loadLib(file, modules) {
  const source = await readFile(new URL("../app/lib/" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const compiled = { exports: {} };
  new Function("require", "module", "exports", outputText)((name) => {
    if (name in modules) return modules[name];
    throw new Error("Unexpected import " + name);
  }, compiled, compiled.exports);
  return compiled.exports;
}
const receipt = {
  paymentId: "11111111-2222-4333-8444-555555555555", reference: "MTI-test-verified",
  customerEmail: "learner@example.com", courseTitle: "Test crop course",
  amount: 43050, paidAt: "2026-12-23T12:00:00Z",
};
function configure(t) {
  const env = {
    RESEND_API_KEY: "test-key-not-real",
    RESEND_FROM_EMAIL: "Test <test@example.com>",
    MAKABONGWE_PAYMENT_EMAIL_DELIVERY: "enabled",
    MAKABONGWE_PAYMENT_EMAIL_START_AT: "2026-12-23T00:00:00Z",
    MAKABONGWE_ADMISSIONS_EMAIL: "staff@example.com",
  };
  const original = Object.fromEntries(Object.keys(env).map(k => [k,process.env[k]]));
  Object.assign(process.env, env);
  t.after(() => { for (const [k,v] of Object.entries(original)) { if (v === undefined) delete process.env[k]; else process.env[k]=v; } });
}
async function mailLib(t, mode = "sent") {
  const snapshots = new Map(), finished = new Set(), updates = [], sends = [];
  let providerMode = mode, writeMode = "matched";
  const supabase = async (_cfg, path, init) => {
    const body = JSON.parse(init.body);
    if (path === "rpc/claim_payment_email_v2") {
      if (finished.has(body.p_kind)) return Response.json({state:"complete"});
      if (!snapshots.has(body.p_kind)) snapshots.set(body.p_kind,body.p_payload);
      return Response.json({state:"claimed",payload:snapshots.get(body.p_kind)});
    }
    updates.push({ path, body, headers:init.headers });
    if (writeMode === "no-match") return Response.json([]);
    if (writeMode === "unavailable") return new Response(null,{status:503});
    if(body.state!=="retry") finished.add(path.match(/kind=eq\.([^&]+)/)[1]);
    return Response.json([{payment_id:receipt.paymentId}]);
  };
  t.mock.method(globalThis,"fetch", async (url, request) => {
    assert.equal(url, "https://api.resend.com/emails");
    sends.push({ headers: request.headers, body: JSON.parse(request.body) });
    if(providerMode==="retry")return new Response(null,{status:429});
    if(providerMode==="concurrent")return Response.json({name:"concurrent_idempotent_requests"},{status:409});
    if(providerMode==="conflict")return Response.json({name:"invalid_idempotent_request"},{status:409});
    if(providerMode==="permanent")return Response.json({name:"validation_error"},{status:422});
    return Response.json({ id: "mock-resend-id" });
  });
  const template=await loadLib("institute-email.ts",{"server-only":{}});
  const lib = await loadLib("payment-notifications.ts", {
    "server-only": {}, "node:crypto": crypto, "./payments": { supabase, zar: cents => "R" + (cents / 100).toFixed(2) },
    "./institute-email":template,
  });
  return {lib,sends,updates,setMode:(v)=>providerMode=v,setWriteMode:(v)=>writeMode=v};
}
test("paid registration sends separate learner and staff emails, with no identity information", async t => {
  configure(t);
  const {lib,sends,updates} = await mailLib(t);
  const result = await lib.sendPaymentNotifications({}, receipt);
  assert.equal(result.retry,false);
  assert.equal(sends.length,2);
  assert.deepEqual(sends.map(s=>s.body.to[0]).sort(),["learner@example.com","staff@example.com"]);
  assert.notEqual(sends[0].headers["Idempotency-Key"],sends[1].headers["Idempotency-Key"]);
  for (const send of sends) {
    assert.match(send.body.text,/R430\.50/);
    assert.match(send.body.html,/Makabongwe logo/);
    assert.match(send.body.html,/#15583b/);
    assert.match(send.body.text,/081 214 8384/);
    assert.match(send.body.text,/12A Chat Crescent/);
    assert.match(send.body.text,/SAST/);
    assert.equal(send.body.from,"Makabongwe Training Institute <test@example.com>");
    assert.doesNotMatch(send.body.text,/learner@example.com|passport number|date of birth/i);
  }
  assert.equal(updates.filter(u=>u.body.state==="sent").length,2);
  await lib.sendPaymentNotifications({},receipt);
  assert.equal(sends.length,2);
});
test("delivery disabled and historic payments do not send", async t => {
  configure(t);
  const {lib,sends}=await mailLib(t);
  await lib.sendPaymentNotifications({}, {...receipt, paidAt:"2026-12-01T00:00:00Z"});
  process.env.MAKABONGWE_PAYMENT_EMAIL_DELIVERY="disabled";
  await lib.sendPaymentNotifications({},receipt);
  assert.equal(sends.length,0);
});
test("rate-limited delivery remains retryable and never reports sent", async t=>{
  configure(t);
  const {lib,sends,updates}=await mailLib(t,"retry");
  assert.equal((await lib.sendPaymentNotifications({},receipt)).retry,true);
  assert.equal(sends.length,2);
  assert.equal(updates.filter(u=>u.body.state==="retry").length,2);
  assert.equal(updates.filter(u=>u.body.state==="sent").length,0);
});
async function verifier(t, variant) {
  const writes=[], notifications=[];
  const payment={id:receipt.paymentId,enrollment_id:"22222222-2222-4333-8444-555555555555",amount:receipt.amount,currency:"ZAR",status:"pending",customer_email:receipt.customerEmail,cms_programmes:{title:receipt.courseTitle}};
  const cfg={paystackKey:"test-key-not-real"};
  const supabase=async (_cfg,path,options) => {
    if (options?.method==="PATCH"){
      writes.push(path);
      if (variant==="write-fails") return new Response(null,{status:500});
      return path.startsWith("payments?") ? Response.json([{id:payment.id}]) : new Response(null,{status:204});
    }
    return Response.json([payment]);
  };
  t.mock.method(globalThis,"fetch", async () => Response.json({data:{status:"success",reference:receipt.reference,amount:variant==="wrong-amount"?100:receipt.amount,currency:"ZAR",paid_at:receipt.paidAt}}));
  const lib=await loadLib("verify-payment.ts",{"./payments":{getServerConfig:()=>cfg,supabase},"./payment-notifications":{sendPaymentNotifications:async (_cfg,info)=>{notifications.push(info); return {retry:false};}}});
  return {lib,writes,notifications};
}
test("only matched, persisted Paystack receipts trigger mail; verification response excludes applicant identity",async t=>{
  const {lib,writes,notifications}=await verifier(t,"success");
  const response=await lib.verifyPayment(receipt.reference);
  assert.equal(response.body.status,"success");
  assert.equal(writes.length,2);
  assert.equal(notifications.length,1);
  assert.equal(notifications[0].customerEmail,receipt.customerEmail);
  assert.doesNotMatch(JSON.stringify(response.body),/learner@example.com|applicantName/);
});
test("mismatched payment never triggers email or writes",async t=>{
  const {lib,writes,notifications}=await verifier(t,"wrong-amount");
  assert.equal((await lib.verifyPayment(receipt.reference)).body.status,"failed");
  assert.equal(writes.length,0); assert.equal(notifications.length,0);
});
test("failed payment persistence never reports success or sends email",async t=>{
  const {lib,notifications}=await verifier(t,"write-fails");
  assert.equal((await lib.verifyPayment(receipt.reference)).httpStatus,503);
  assert.equal(notifications.length,0);
});
test("email ledger only permits service-role access and atomically claims a payment",async()=>{
  const sql=await readFile(new URL("../supabase/migrations/20261223000100_payment_email_notifications.sql",import.meta.url),"utf8");
  assert.match(sql,/enable row level security/i); assert.match(sql,/revoke all on public\.payment_email_notifications from public, anon, authenticated/i);
  assert.match(sql,/primary key \(payment_id, kind\)/i); assert.match(sql,/on conflict do nothing/i); assert.match(sql,/interval '23 hours'/i);
});

test("concurrent idempotency result retries the identical original payload despite title and recipient changes",async t=>{
  configure(t);
  const {lib,sends,updates,setMode}=await mailLib(t,"concurrent");
  assert.equal((await lib.sendPaymentNotifications({},receipt)).retry,true);
  assert.equal(updates.filter(u=>u.body.state==="retry").length,2);
  assert.equal(updates[0].body.request_payload,undefined);
  process.env.MAKABONGWE_ADMISSIONS_EMAIL="new-staff@example.com";
  process.env.RESEND_FROM_EMAIL="New sender <new@example.com>";
  setMode("sent");
  assert.equal((await lib.sendPaymentNotifications({}, {...receipt,courseTitle:"Changed course",customerEmail:"new-learner@example.com"})).retry,false);
  for(const send of sends.slice(2)){
    const original=sends.slice(0,2).find(s=>s.headers["Idempotency-Key"]===send.headers["Idempotency-Key"]);
    assert.deepEqual(send.body,original.body);
  }
  assert.equal(updates.filter(u=>u.body.state==="sent"&&u.body.request_payload===null).length,2);
});
test("a zero-row terminal update cannot acknowledge successful delivery",async t=>{
  configure(t);
  const {lib,setWriteMode,updates}=await mailLib(t);
  setWriteMode("no-match");
  assert.equal((await lib.sendPaymentNotifications({},receipt)).retry,true);
  assert.equal(updates[0].headers.prefer,"return=representation");
});
test("provider refusal must be durably recorded before the webhook can acknowledge",async t=>{
  configure(t);
  const {lib,setWriteMode}=await mailLib(t,"permanent");
  setWriteMode("unavailable");
  assert.equal((await lib.sendPaymentNotifications({},receipt)).retry,true);
});
test("changed-payload provider conflict is reconciled without a different key",async t=>{
  configure(t);
  const {lib,updates,sends}=await mailLib(t,"conflict");
  assert.equal((await lib.sendPaymentNotifications({},receipt)).retry,false);
  assert.equal(updates.filter(u=>u.body.state==="reconcile"&&u.body.request_payload===null).length,2);
  await lib.sendPaymentNotifications({},receipt);
  assert.equal(sends.length,2);
});
test("HTML escapes dynamic programme details and preserves a text version",async t=>{
  configure(t);
  const {lib}=await mailLib(t);
  const result=lib.buildPaymentEmail("learner_receipt",{...receipt,courseTitle:'<img src=x onerror="alert(1)">'});
  assert.match(result.html,/&lt;img src=x onerror=&quot;alert\(1\)&quot;&gt;/);
  assert.doesNotMatch(result.html,/<img src=x/);
  assert.match(result.text,/<img src=x/);
});
test("browser confirmation bypasses the mail provider",async t=>{
  const {lib,writes,notifications}=await verifier(t,"success");
  assert.equal((await lib.verifyPayment(receipt.reference,false)).body.status,"success");
  assert.equal(writes.length,2);
  assert.equal(notifications.length,0);
});
test("snapshot migration freezes request content and restricts RPC",async()=>{
  const sql=await readFile(new URL("../supabase/migrations/20261223000200_payment_email_snapshot.sql",import.meta.url),"utf8");
  assert.match(sql,/request_payload=coalesce\(request_payload,p_payload\)/);
  assert.match(sql,/state='reconcile', request_payload=null/);
  assert.match(sql,/revoke execute on function public\.claim_payment_email\(uuid,text,uuid\) from service_role/);
  assert.match(sql,/revoke all on function public\.claim_payment_email_v2\(uuid,text,uuid,jsonb\) from public, anon, authenticated/);
});
