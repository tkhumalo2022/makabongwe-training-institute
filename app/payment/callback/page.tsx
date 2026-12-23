import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentResult } from "./payment-result";
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };
export default function CallbackPage() {
  return (
    <main id="content">
      <section className="section payment-page">
        <div className="shell">
          <Suspense
            fallback={
              <div className="result-card">
                <h1>Verifying your payment…</h1>
              </div>
            }
          >
            <PaymentResult />
          </Suspense>
        </div>
      </section>
    </main>
  );
}
