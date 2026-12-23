import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import test from "node:test";
const read=(p)=>readFile(new URL("../"+p,import.meta.url),"utf8");
test("staff alert is opt-in and separate from learner welcome",async()=>{
  const cfg=await read("app/lib/staff-registration-mail.ts");
  const local=await read("app/lib/institute-store.ts");
  const neon=await read("app/lib/institute-neon.ts");
  const route=await read("app/api/admin/institute/route.ts");
  assert.match(cfg,/MAKABONGWE_STAFF_EMAIL_ALERTS !== "enabled"/);
  assert.match(cfg,/MAKABONGWE_ADMISSIONS_EMAIL/);
  assert.match(local,/"staff-alert",staffRegistrationSubject,staffRegistrationBody,staffEmail/);
  assert.match(neon,/staff_notice AS \(INSERT INTO public\.mti_email_outbox/);
  assert.match(neon,/WHERE \$6::text IS NOT NULL/);
  assert.match(route,/hasAdminSession/);
  assert.match(route,/deliverStudentEmail\(result\.staffNotification\)/);
  assert.doesNotMatch(cfg,/student\.email|student\.fullName|student\.studentNumber/);
});
