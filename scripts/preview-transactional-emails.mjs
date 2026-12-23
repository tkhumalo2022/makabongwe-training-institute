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
const {buildPaymentEmail}=await load("payment-notifications.ts",{
  "server-only":{},"node:crypto":await import("node:crypto"),"./institute-email":brand,
  "./payments":{zar:cents=>new Intl.NumberFormat("en-ZA",{style:"currency",currency:"ZAR"}).format(cents/100)},
});
const receipt={paymentId:"11111111-2222-4333-8444-555555555555",reference:"MTI-DEMO-NOT-REAL",
  customerEmail:"learner@example.invalid",courseTitle:"Sample agricultural training programme (demo)",amount:43050,paidAt:"2026-12-23T12:00:00Z"};
await save("payment-confirmation",buildPaymentEmail("learner_receipt",receipt));
await save("staff-payment-alert",buildPaymentEmail("staff_alert",receipt));
console.log("Offline demo previews generated in "+output+"; no email sent.");
