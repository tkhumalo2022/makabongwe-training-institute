import "server-only";

export const instituteEmail = {
  name: "Makabongwe Training Institute",
  legalName: "Makabongwe Project (Pty) Ltd",
  website: "https://www.makabongwe.network",
  contact: "makabongweprojectsptyd@gmail.com",
  phone: "081 214 8384",
  phoneLink: "+27812148384",
  address: "12A Chat Crescent, Birdswood, Richards Bay, 3900, South Africa",
} as const;

export const escapeEmailHtml = (value: string) => value.replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] || char));

// Preserve the configured verified address but always display the institute's name.
export function brandedSender(value?: string): string | undefined {
  const sender = value?.trim() || "";
  const address = (sender.match(/^[^<>]*<([^<>]+)>$/)?.[1] || sender).trim();
  if (address.length > 254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(address)) return undefined;
  return instituteEmail.name + " <" + address + ">";
}

type EmailContent = {
  subject: string;
  heading: string;
  message: string;
  details?: readonly { label: string; value: string }[];
  note?: string;
  action?: { label: string; url: string };
};

export function approvedEmailLink(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (url.protocol === "https:" && !url.username && !url.password && !url.hash) return url.href;
  } catch { /* Do not link to an unconfigured portal. */ }
  return undefined;
}

export function renderInstituteEmail(content: EmailContent) {
  const brand = instituteEmail;
  const esc = escapeEmailHtml;
  const paragraphs = (value: string) => value.split(/\n\s*\n/).map(p =>
    '<p style="margin:0 0 16px;font-size:16px;line-height:1.55;color:#172c24;overflow-wrap:anywhere">' +
    esc(p).replace(/\r?\n/g, "<br>") + "</p>").join("");
  const action = content.action && approvedEmailLink(content.action.url) ? content.action : undefined;
  const details = (content.details || []).map(row =>
    '<tr><td style="padding:11px 12px;border-bottom:1px solid #cddacf;color:#43584b;font-size:14px;vertical-align:top;width:36%">' +
    esc(row.label) + '</td><td style="padding:11px 12px;border-bottom:1px solid #cddacf;font-size:16px;font-weight:bold;overflow-wrap:anywhere;word-break:break-word">' + esc(row.value) + "</td></tr>").join("");
  const title = esc(content.heading);
  const html = '<!doctype html><html lang="en-ZA" dir="ltr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(content.subject) +
    '</title></head><body style="margin:0;padding:0;background:#e6eee4;color:#172c24;font-family:Arial,Helvetica,sans-serif"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#e6eee4"><tr><td align="center" style="padding:20px 12px">' +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #cddacf">' +
    '<tr><td style="background:#15583b;border-bottom:5px solid #f4ce69;padding:22px 24px;color:#ffffff"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td style="padding-right:14px;vertical-align:middle"><img src="' + brand.website + '/images/makabongwe-logo.webp" width="58" height="58" alt="Makabongwe logo" style="display:block;width:58px;height:58px;background:#ffffff;border:1px solid #ffffff"></td><td style="vertical-align:middle"><strong style="font-family:Georgia,serif;font-size:25px;line-height:1.15">Makabongwe</strong><div style="font-size:13px;line-height:1.5;letter-spacing:1px;color:#f4ce69">TRAINING INSTITUTE</div></td></tr></table></td></tr>' +
    '<tr><td style="padding:28px 24px 24px"><h1 style="font-family:Georgia,serif;font-size:30px;line-height:1.15;margin:0 0 20px;color:#113d2b;overflow-wrap:anywhere">' + title + '</h1>' +
    paragraphs(content.message) + (details ? '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;table-layout:fixed;background:#f5f8f3;margin:0 0 20px">' + details + '</table>' : "") +
    (content.note ? paragraphs(content.note) : "") +
    (action ? '<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 20px"><tr><td style="background:#15583b;padding:13px 18px"><a href="' + esc(action.url) + '" style="font-weight:bold;color:#ffffff;text-decoration:none;font-size:16px">' + esc(action.label) + '</a></td></tr></table>' : "") +
    '<p style="margin:0;font-size:15px;line-height:1.55">Kind regards,<br><strong>Makabongwe Training Institute</strong></p></td></tr>' +
    '<tr><td style="background:#f5f8f3;border-top:1px solid #cddacf;padding:22px 24px;font-size:13px;line-height:1.6;color:#43584b;overflow-wrap:anywhere">' +
    '<strong>' + brand.legalName + '</strong><br>' + brand.address + '<br><a style="color:#15583b" href="tel:' + brand.phoneLink + '">' + brand.phone + '</a><br><a style="color:#15583b;word-break:break-word" href="mailto:' + brand.contact + '">' + brand.contact + '</a><br><a style="color:#15583b" href="' + brand.website + '">Website</a> · <a style="color:#15583b" href="' + brand.website + '/privacy">Privacy notice</a><p style="margin:12px 0 0">This is a service email, not a marketing subscription.</p></td></tr></table></td></tr></table></body></html>';
  const text = [brand.name, content.heading, content.message,
    ...(content.details || []).map(row => row.label + ": " + row.value), content.note,
    action ? action.label + ": " + action.url : undefined,
    "Kind regards,\n" + brand.name, brand.legalName, brand.address, brand.phone,
    brand.contact, brand.website, "Privacy: " + brand.website + "/privacy",
    "This is a service email, not a marketing subscription."].filter(Boolean).join("\n\n");
  return { subject: content.subject, html, text };
}
