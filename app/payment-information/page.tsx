import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Payment and enrolment information", description: "How Makabongwe applications, payments and admissions are handled." };

export default function PaymentInformationPage() {
  return (
    <main id="content" className="section shell policy-page">
      <h1>Payment and enrolment information</h1>
      <section><h2>Before paying</h2><p>Check your chosen course, the intake, published course and registration fees and your application details. If a fee or intake is not confirmed, <Link href="/contact#enquiry">contact admissions</Link> before paying.</p></section>
      <section><h2>Payment confirmation</h2><p>Online payments are handled by Paystack. A payment is confirmed only after the institute verifies the transaction against its own payment record. Keep your reference. Payment confirmation is not a guarantee of acceptance; admissions will confirm the outcome and onboarding instructions.</p></section>
      <section><h2>Cancellations and refunds</h2><p>Ask admissions for the written cancellation and refund conditions applicable to your particular programme before making payment. To request assistance after payment, contact us with your transaction reference. Applicable consumer rights remain unaffected. Never send card details, a PIN or security code by email.</p></section>
      <section><h2>Privacy and support</h2><p>See our <Link href="/privacy">privacy notice</Link> for information about your application and payment records. Call <a href="tel:+27812148384">081 214 8384</a> or <a href="mailto:makabongweprojectsptyd@gmail.com">email admissions</a> for help.</p></section>
    </main>
  );
}
