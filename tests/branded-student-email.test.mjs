import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";
import {readFile} from "node:fs/promises";
async function load(file,modules){
  const source=await readFile(new URL("../app/lib/"+file,import.meta.url),"utf8");
  const {outputText}=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const compiled={exports:{}};
  new Function("require","module","exports",outputText)(name=>{if(name in modules)return modules[name];throw Error(name)},compiled,compiled.exports);
  return compiled.exports;
}
const template=await load("institute-email.ts",{"server-only":{}});
const item=(kind="welcome")=>({id:"test-123",state:"queued",studentNumber:"MTI-TEST-001",recipient:"learner@example.com",courseId:1,kind,subject:"Welcome to Makabongwe Training Institute",body:"Dear Sample Learner,\n\nYour student number is MTI-TEST-001.\nYou are enrolled for Sample Programme.\n\nMakabongwe Training Institute",createdAt:new Date().toISOString()});
async function setup(t,{provider="sent",db="ok"}={}){
  const env={MAKABONGWE_EMAIL_DELIVERY:"enabled",RESEND_API_KEY:"test-key-not-real",RESEND_FROM_EMAIL:"updates@example.com",MAKABONGWE_STAFF_EMAIL_ALERTS:"enabled",MAKABONGWE_LEARNER_PORTAL_URL:"https://example.com/learn",MAKABONGWE_ADMIN_PORTAL_URL:"https://example.com/admin"};
  const original=Object.fromEntries(Object.keys(env).map(k=>[k,process.env[k]]));
  Object.assign(process.env,env);
  t.after(()=>{for(const [k,v] of Object.entries(original)){if(v===undefined)delete process.env[k];else process.env[k]=v;}});
  const sent=[],writes=[];
  t.mock.method(globalThis,"fetch",async(url,options)=>{
    assert.equal(url,"https://api.resend.com/emails");
    sent.push({headers:options.headers,body:JSON.parse(options.body)});
    if(provider==="concurrent")return Response.json({name:"concurrent_idempotent_requests"},{status:409});
    if(provider==="conflict")return Response.json({name:"invalid_idempotent_request"},{status:409});
    return Response.json({id:"mock-id"});
  });
  const lib=await load("student-mail.ts",{"server-only":{},"./institute-email":template,"./institute-store":{markDelivery:async(...args)=>{writes.push(args);if(db==="fail")throw Error("test storage error");}}});
  return {lib,sent,writes};
}
test("welcome email is branded and preserves saved learner/programme/student-number details",async t=>{
  const {lib,sent,writes}=await setup(t);
  assert.equal((await lib.deliverStudentEmail(item())).state,"sent");
  assert.equal(writes[0][1],"sent");
  const request=sent[0];
  assert.equal(request.headers["Idempotency-Key"],"test-123");
  assert.equal(request.body.from,"Makabongwe Training Institute <updates@example.com>");
  for(const value of ["Sample Learner","MTI-TEST-001","Sample Programme","081 214 8384","12A Chat Crescent"]){
    assert.ok(request.body.text.includes(value));assert.ok(request.body.html.includes(value));
  }
  assert.match(request.body.html,/Makabongwe logo|#15583b/);
  assert.match(request.body.html,/https:\/\/example.com\/learn/);
});
test("staff alert is addressed separately without learner personal details",async t=>{
  const {lib,sent}=await setup(t);
  const cfg=await load("staff-registration-mail.ts",{"server-only":{}});
  const data={...item("staff-alert"),recipient:"staff@example.com",subject:cfg.staffRegistrationSubject,body:cfg.staffRegistrationBody};
  await lib.deliverStudentEmail(data);
  assert.deepEqual(sent[0].body.to,["staff@example.com"]);
  assert.doesNotMatch(sent[0].body.html,/MTI-TEST-001|Sample Learner|learner@example.com/);
  assert.match(sent[0].body.html,/https:\/\/example.com\/admin/);
});
test("login code, announcement and course messages use appropriate headings and escape HTML",async t=>{
  const {lib}=await setup(t);
  for (const [kind,heading] of [["login-code","Your one-time sign-in code"],["announcement","Course announcement"],["course-enrolment","Course enrolment confirmed"]]){
    const mail=lib.buildStudentEmail({...item(kind),body:"Test <script>alert(1)</script>"});
    assert.ok(mail.html.includes(heading));
    assert.match(mail.html,/&lt;script&gt;alert\(1\)&lt;\/script&gt;/);
    assert.doesNotMatch(mail.html,/<script>/);
    if(kind==="login-code")assert.doesNotMatch(mail.html,/example.com\/learn/);
  }
});
test("disabled, expired, already-sent and demo mail never performs an external request",async t=>{
  const {lib,sent}=await setup(t);
  process.env.MAKABONGWE_EMAIL_DELIVERY="disabled";
  assert.equal((await lib.deliverStudentEmail(item())).state,"queued");
  process.env.MAKABONGWE_EMAIL_DELIVERY="enabled";
  assert.equal((await lib.deliverStudentEmail({...item(),state:"sent"})).state,"sent");
  assert.equal((await lib.deliverStudentEmail({...item(),recipient:"demo@example.invalid"})).state,"queued");
  assert.equal((await lib.deliverStudentEmail({...item("login-code"),createdAt:new Date(Date.now()-11*60000).toISOString()})).state,"queued");
  assert.equal(sent.length,0);
});
test("concurrent provider result stays queued for reconciliation",async t=>{
  const {lib,writes}=await setup(t,{provider:"concurrent"});
  assert.equal((await lib.deliverStudentEmail(item())).state,"queued");
  assert.equal(writes.length,0);
});
test("accepted provider message with failed ledger write remains unconfirmed",async t=>{
  const {lib,writes}=await setup(t,{db:"fail"});
  assert.equal((await lib.deliverStudentEmail(item())).state,"queued");
  assert.equal(writes.length,1);assert.equal(writes[0][1],"sent");
});
