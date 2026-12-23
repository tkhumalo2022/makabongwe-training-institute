// Offline visual QA: no API calls, no real records, no Resend key required.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import ts from "typescript";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const output = resolve(process.argv[2] || join(tmpdir(), "makabongwe-email-previews"));
async function load(file, modules) {
  const source = await readFile(join(root,"app/lib",file),"utf8");
  const {outputText} = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}});
  const compiled = {exports:{}};
  new Function("require","module","exports",outputText)(name=>{
    if(name in modules)return modules[name];
    throw Error("Unexpected preview import: "+name);
  },compiled,compiled.exports);
  return compiled.exports;
}
const brand = await load("institute-email.ts",{"server-only":{}});
const logo = "data:image/webp;base64," + (await readFile(join(root,"public/images/makabongwe-logo.webp"))).toString("base64");
const save = async (name,email)=>{
  await writeFile(join(output,name+".html"),email.html.replace(brand.instituteEmail.website+"/images/makabongwe-logo.webp",logo),"utf8");
  await writeFile(join(output,name+".txt"),email.text,"utf8");
};
await mkdir(output,{recursive:true});
const {buildStudentEmail}=await load("student-mail.ts",{
  "server-only":{},"./institute-email":brand,"./institute-store":{},
});
const staff=await load("staff-registration-mail.ts",{"server-only":{}});
// Do not use deployment URLs from the environment in demos.
delete process.env.MAKABONGWE_LEARNER_PORTAL_URL;
delete process.env.MAKABONGWE_ADMIN_PORTAL_URL;
const fixture={id:"test-demo",studentNumber:"MTI-DEMO-000001",recipient:"learner@example.invalid",courseId:1,state:"queued"};
for (const [name,kind,subject,body] of [
  ["learner-welcome","welcome","Welcome to Makabongwe Training Institute","Dear Demo Learner,\n\nYour student number is MTI-DEMO-000001.\nYou are enrolled for Sample agricultural training programme (demo).\nRequest a one-time sign-in code using your number and registered email."],
  ["staff-registration-alert","staff-alert",staff.staffRegistrationSubject,staff.staffRegistrationBody],
  ["course-enrolment","course-enrolment","Course enrolment confirmed: Sample programme","You are enrolled in Sample agricultural training programme (demo). Sign in using your permanent student number: MTI-DEMO-000001."],
  ["one-time-code","login-code","Your Makabongwe sign-in code","Dear Demo Learner,\n\nYour one-time sign-in code is 123456 (DEMO ONLY). It expires in 10 minutes.\nNever share this code."],
  ["course-announcement","announcement","Sample programme: Course update","A new course update is available in your learner portal. This is demonstration content."],
]) await save(name,buildStudentEmail({...fixture,kind,subject,body}));
console.log("Offline demo previews generated in "+output+"; no email sent.");
