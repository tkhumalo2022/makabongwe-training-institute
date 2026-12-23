import "server-only";
import type { OutboxItem } from "./institute-store";
import { markDelivery } from "./institute-store";
import { approvedEmailLink, brandedSender, instituteEmail, renderInstituteEmail } from "./institute-email";

export function mailDeliveryReady(){
  return process.env.MAKABONGWE_EMAIL_DELIVERY === "enabled" &&
    Boolean(process.env.RESEND_API_KEY?.trim() && brandedSender(process.env.RESEND_FROM_EMAIL));
}

export function buildStudentEmail(item: OutboxItem) {
  const headings: Record<OutboxItem["kind"], string> = {
    welcome: "Welcome to Makabongwe",
    "course-enrolment": "Course enrolment confirmed",
    announcement: "Course announcement",
    "login-code": "Your one-time sign-in code",
    "staff-alert": "New learner registered",
  };
  const portal = item.kind === "staff-alert"
    ? approvedEmailLink(process.env.MAKABONGWE_ADMIN_PORTAL_URL)
    : approvedEmailLink(process.env.MAKABONGWE_LEARNER_PORTAL_URL);
  // Outbox text is produced from the saved registration or course; never create
  // a placeholder student number, course title, code or recipient.
  const message = item.body.replace(/\n\s*Makabongwe Training Institute\s*$/, "").trim();
  return renderInstituteEmail({
    subject: item.subject.replace(/[\r\n]+/g, " ").trim(),
    heading: headings[item.kind],
    message,
    ...(item.kind === "login-code" ? {
      note: "If you did not request a sign-in code, ignore this message. Never disclose your code, even to someone claiming to be from the institute.",
    } : portal ? {
      action: { label: item.kind === "staff-alert" ? "Open admin dashboard" : "Open learner portal", url: portal },
    } : {}),
  });
}

/**
 * Preview-safe by default. Retain the outbox event on uncertain provider or
 * database outcomes. No new idempotency key is ever created for a retry.
 */
export async function deliverStudentEmail(item:OutboxItem){
  if(item.state==="sent")return {state:"sent" as const};
  if(!mailDeliveryReady()) return {state:"queued" as const,reason:"Email provider is in preview mode."};
  if(!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(item.recipient) || item.recipient.length>254 || item.recipient.toLowerCase().endsWith(".invalid"))
    return {state:"queued" as const,reason:"Invalid or demo address, no email sent."};
  const createdAt=Date.parse(item.createdAt);
  const windowMs=item.kind==="login-code"?10*60_000:23*60*60_000;
  if(!Number.isFinite(createdAt)||Date.now()-createdAt>=windowMs)
    return {state:"queued" as const,reason:"Delivery window expired; reconcile before any resend."};
  try {
    const response=await fetch("https://api.resend.com/emails",{
      method:"POST",
      headers:{"authorization":`Bearer ${process.env.RESEND_API_KEY!.trim()}`,"content-type":"application/json","Idempotency-Key":item.id},
      body:JSON.stringify({from:brandedSender(process.env.RESEND_FROM_EMAIL),to:[item.recipient],...buildStudentEmail(item),reply_to:instituteEmail.contact}),
      cache:"no-store",signal:AbortSignal.timeout(12_000),
    });
    const result=await response.json().catch(()=>({})) as {id?:string;name?:string};
    if(!response.ok || !result.id){
      if(response.status===429||response.status>=500||result.name==="concurrent_idempotent_requests"||response.ok)
        return {state:"queued" as const,reason:"Delivery not yet confirmed."};
      await markDelivery(item.id,"failed",undefined,result.name==="invalid_idempotent_request"?"Provider payload conflict; reconcile before any resend.":"Email provider returned "+response.status);
      return {state:"failed" as const};
    }
    await markDelivery(item.id,"sent",result.id);
    return {state:"sent" as const};
  }catch(error){
    // Do not overwrite a possible accepted send or a completed registration.
    console.error("[student-mail] delivery unconfirmed",error instanceof Error?error.name:"unknown");
    return {state:"queued" as const,reason:"Delivery outcome unconfirmed; reconcile with provider."};
  }
}
