"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

const KEY = "mti_cookie_notice_v1";
const eventName = "mti-cookie-notice";
let dismissedInMemory = false;
function subscribe(listener: () => void) {
  window.addEventListener(eventName, listener);
  return () => window.removeEventListener(eventName, listener);
}
function acknowledged() {
  return dismissedInMemory || document.cookie.split(";").some((part) => part.trim() === KEY + "=seen");
}
function update(value: boolean) {
  dismissedInMemory = value;
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = KEY + (value ? "=seen; Max-Age=15552000" : "=; Max-Age=0") + "; Path=/; SameSite=Lax" + secure;
  window.dispatchEvent(new Event(eventName));
}
export function CookieNotice() {
  const seen = useSyncExternalStore(subscribe, acknowledged, () => true);
  if (seen) return null;
  return (
    <aside className="cookie-notice" aria-label="Cookie notice">
      <div><strong>Cookies on Makabongwe</strong>
        <p>We use essential storage for site operation. This notice does not enable optional tracking. <Link href="/cookies">Read the cookie policy</Link>.</p>
      </div>
      <button className="button" type="button" onClick={() => update(true)}>Dismiss notice</button>
    </aside>
  );
}
export function CookieNoticeReset() {
  return <button className="button" type="button" onClick={() => update(false)}>Show cookie notice again</button>;
}
