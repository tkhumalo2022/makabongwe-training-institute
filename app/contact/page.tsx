import { Suspense } from "react";
import type { Metadata } from "next";
import { EnquiryForm } from "../components/enquiry-form";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact Makabongwe Training Institute in Richards Bay about training, programme proposals or partnerships.",
};

export default function ContactPage() {
  return (
    <main id="content">
      <section className="section shell contact-grid" id="enquiry">
        <div>
          <h1>Contact us</h1>
          <p>
            Ask about an intake, request a proposal or arrange training for your
            group.
          </p>
          <address>
            <a href="tel:+27812148384">081 214 8384</a>
            <a href="mailto:makabongweprojectsptyd@gmail.com">
              makabongweprojectsptyd@gmail.com
            </a>
            12A Chat Crescent, Birdswood
            <br />
            Richards Bay, 3900
          </address>
          <p>
            Mr H.P. Buthelezi
            <br />
            Owner and Managing Director
          </p>
        </div>
        <div>
          <h2>Send an enquiry</h2>
          <p>Fields marked * are required.</p>
          <Suspense fallback={<p role="status">Loading enquiry form…</p>}>
            <EnquiryForm />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
