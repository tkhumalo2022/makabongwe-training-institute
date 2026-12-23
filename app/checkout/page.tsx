import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Programme checkout",
  robots: { index: false, follow: false },
};

// The old generic adapter cannot take live payments and its query-string
// amount was not authoritative. All enrolments use the validated catalogue.
export default function CheckoutPage() {
  redirect("/enrol");
}
