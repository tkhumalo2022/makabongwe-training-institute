import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "../components/page-hero";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = {
  title: "Programme checkout",
  description:
    "Complete your Makabongwe programme enrolment and payment details.",
};

type CheckoutPageProps = {
  searchParams: Promise<{ programme?: string; amount?: string }>;
};

export default async function CheckoutPage({
  searchParams,
}: CheckoutPageProps) {
  const params = await searchParams;
  const programme = params.programme?.trim() || "Makabongwe programme";
  const parsedAmount = Number(params.amount);
  const amount =
    Number.isFinite(parsedAmount) && parsedAmount > 0
      ? parsedAmount
      : undefined;

  return (
    <main id="content">
      <PageHero
        title="Programme checkout"
        intro="Check the programme and fee before entering your details. Contact admissions if your fee is still pending."
        action="Contact admissions"
      />

      <section className="section checkout">
        <div className="shell">
          <div className="split-heading">
            <div>
              <p className="programme-label">Selected programme</p>
              <h2>{programme}</h2>
            </div>
            <p>
              {amount
                ? `Amount due: R${amount.toLocaleString("en-ZA", { minimumFractionDigits: 2 })}`
                : "The final fee will be confirmed by the Makabongwe admissions team before payment."}
            </p>
          </div>

          <CheckoutForm programme={programme} amount={amount} />

          <p>
            Need help before continuing?{" "}
            <Link
              href={`/contact?service=${encodeURIComponent(programme)}#enquiry`}
            >
              Send a programme enquiry
            </Link>
            .
          </p>
        </div>
      </section>
    </main>
  );
}
