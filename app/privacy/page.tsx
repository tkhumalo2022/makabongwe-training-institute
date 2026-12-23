import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy notice",
  description: "How Makabongwe Training Institute handles personal information for enquiries, admissions, learning and payments.",
};

export default function PrivacyPage() {
  return (
    <main id="content" className="section shell policy-page">
      <h1>Privacy notice</h1>
      <p>Makabongwe Project (Pty) Ltd, trading as Makabongwe Training Institute, is responsible for the personal information collected through this website and its learning and administration services.</p>
      <section><h2>Contact us about privacy</h2>
        <p>12A Chat Crescent, Birdswood, Richards Bay, 3900, South Africa. Email <a href="mailto:makabongweprojectsptyd@gmail.com?subject=Privacy%20request">makabongweprojectsptyd@gmail.com</a> or phone <a href="tel:+27812148384">081 214 8384</a>. Use the subject “Privacy request” so we can direct your query to the responsible person.</p>
      </section>
      <section><h2>Information we collect and why</h2>
        <dl className="policy-details">
          <div><dt>Enquiries</dt><dd>Name, email, telephone number, organisation, requested programme, location, learner estimates, dates and your message. We use these to respond and plan training.</dd></div>
          <div><dt>Applications and learning</dt><dd>Contact details, identity or passport number, address, qualification history, preferred intake, optional date of birth and notes you supply. Where a learner portal is available, staff can maintain learner numbers, course membership, learning records and sign-in information. These support admissions, identity and eligibility checks, course delivery, assessment, support and relevant accreditation records.</dd></div>
          <div><dt>Payments</dt><dd>Payment reference, course, amount, status, email and transaction metadata used to confirm enrolment and reconcile payments. Paystack handles card entry on its hosted checkout; this site does not request your card number, PIN or CVV.</dd></div>
          <div><dt>Security and service operation</dt><dd>Hosting and security logs may include IP address, browser and device information, and timestamps. Enquiry abuse prevention uses a protected IP hash and browser information. Sign-in cookies, where available, keep authorised learner and staff sessions working. See our <Link href="/cookies">cookie policy</Link>.</dd></div>
        </dl>
        <p>We primarily receive this information from you, authorised staff acting on your instructions, or payment and learning-system records. If required information is not supplied, we may be unable to process the enquiry, admit you, provide access to a course or verify payment. Optional fields can be left blank. Do not put passwords, card details or unnecessary sensitive information in free-text fields.</p>
      </section>
      <section><h2>How we use and share your information</h2>
        <p>We process information to respond to your requests, take steps towards and carry out enrolment agreements, perform applicable record-keeping and quality-assurance obligations, protect the service against abuse, and pursue legitimate educational and administrative interests. Where consent is required, it is sought separately and may be withdrawn.</p>
        <p>Authorised staff, relevant training partners and assessors may receive information necessary to deliver the agreed programme. We may disclose required information to accreditation bodies, regulators or authorities where lawfully required. Service providers include hosting (Vercel), data storage (Supabase and, where used for the learner portal, Neon), payments (Paystack) and transactional email delivery (Resend). These providers receive information necessary for their services. Their infrastructure may process information outside South Africa; applicable POPIA safeguards for international transfers must be observed.</p>
        <p>Registration, payment receipts, security codes and course updates are service messages, not marketing consent. To prevent duplicate payment emails, a restricted temporary copy of a pending delivery request may be retained until delivery or reconciliation; it is not used for marketing. We do not use agreement to this notice to opt you into promotional email.</p>
      </section>
      <section><h2>Retention and security</h2><p>Records are retained as necessary for the purpose collected, contractual, accounting and accreditation requirements, dispute handling or other applicable legal obligations. When retention is no longer necessary, records should be securely deleted or de-identified. Access to private records is limited to authorised functions; no online system is completely risk-free.</p></section>
      <section><h2>Your rights under POPIA</h2><p>You may request confirmation of and access to personal information held about you, ask for corrections or deletion where applicable, object to certain processing, and withdraw consent for processing based on consent. We may need to verify your identity without asking you to send unnecessary identity documents by email.</p><p>You may also lodge a complaint with the <a href="https://inforegulator.org.za/complaints/" target="_blank" rel="noreferrer">Information Regulator of South Africa</a> at <a href="mailto:POPIAComplaints@inforegulator.org.za">POPIAComplaints@inforegulator.org.za</a>.</p></section>
      <section><h2>Learners under 18</h2><p>If a learner is under 18, a competent person should contact admissions before providing the learner’s information or completing the online application.</p></section>
      <section><h2>Changes to this notice</h2><p>We will update this notice when the way we handle information changes. For questions about fees, cancellation or payment, see <Link href="/payment-information">payment information</Link>.</p></section>
      <p className="policy-date">Last updated: 23 December 2026</p>
    </main>
  );
}
