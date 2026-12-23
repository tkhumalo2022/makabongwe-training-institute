import type { Metadata } from "next";
import Link from "next/link";
import { CookieNoticeReset } from "../components/cookie-notice";

export const metadata: Metadata = { title: "Cookie policy", description: "Essential browser storage and cookies used by Makabongwe Training Institute." };

export default function CookiesPage() {
  return (
    <main id="content" className="section shell policy-page">
      <h1>Cookie policy</h1>
      <p>Cookies are small pieces of data stored by your browser. Makabongwe uses essential storage to operate the website and, where available, to keep authorised users signed in.</p>
      <section><h2>Essential storage</h2>
        <dl className="policy-details">
          <div><dt>mti_cookie_notice_v1</dt><dd>Remembers when you dismiss our cookie notice. Expires after 180 days.</dd></div>
          <div><dt>Staff session (where available)</dt><dd>Necessary for authenticated administration. The current portal uses a signed session cookie with an eight-hour maximum age.</dd></div>
          <div><dt>Learner session (where available)</dt><dd>Necessary for authorised learner access. The current portal uses a signed session cookie with a four-hour maximum age.</dd></div>
        </dl>
        <p>Essential authentication cookies cannot be disabled from this notice without affecting the associated sign-in functions.</p>
      </section>
      <section><h2>Optional cookies</h2><p>The current website code does not load optional analytics or advertising trackers. Dismissing the notice is not consent to enable them. If optional tracking is introduced, we will explain its purpose and provide a choice before enabling it.</p></section>
      <section><h2>Third-party websites</h2><p>When you move to Paystack’s hosted checkout or another external service, that provider may set its own cookies. Its own privacy and cookie disclosures apply. Hosting and security infrastructure may also use necessary technical cookies.</p></section>
      <section><h2>Manage browser storage</h2><p>You can delete or block cookies using your browser settings. Doing so may sign you out or prevent some features from working. You can reset the notice below.</p><CookieNoticeReset /></section>
      <p>Find out how personal information is handled in our <Link href="/privacy">privacy notice</Link>.</p>
      <p className="policy-date">Last updated: 23 December 2026</p>
    </main>
  );
}
