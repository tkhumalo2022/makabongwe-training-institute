import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import crypto from "node:crypto";

async function loadLib(file, modules) {
  const source = await readFile(new URL("../app/lib/" + file, import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  new Function("require", "module", "exports", outputText)((name) => {
    if (name in modules) return modules[name];
    throw new Error("Unexpected import " + name);
  }, module, module.exports);
  return module.exports;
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
  const claimed = new Set(), updates = [], sends = [];
  const supabase = async (_cfg, path, init) => {
    const body = JSON.parse(init.body);
    if (path === "rpc/claim_payment_email") {
      if (claimed.has(body.p_kind)) return Response.json("complete");
      claimed.add(body.p_kind);
      return Response.json("claimed");
    }
    updates.push({ path, body });
    return new Response(null, { status: 204 });
  };
  t.mock.method(globalThis,"fetch", async (url, request) => {
    assert.equal(url, "https://api.resend.com/emails");
    sends.push({ headers: request.headers, body: JSON.parse(request.body) });
    return mode === "retry" ? new Response(null,{ status: 429 }) : Response.json({ id: "mock-resend-id" });
  });
  const lib = await loadLib("payment-notifications.ts", {
    "server-only": {}, "node:crypto": crypto, "./payments": { supabase, zar: cents => "R" + (cents / 100).toFixed(2) },
  });
  return { lib, sends, updates };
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
