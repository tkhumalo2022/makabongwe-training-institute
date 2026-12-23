import type { Metadata } from "next";
import { EnrolmentFlow } from "./enrolment-flow";
export const metadata: Metadata = {
  title: "Enrol",
  robots: { index: false, follow: false },
  description:
    "Select a Makabongwe course, submit your enrolment and pay securely with Paystack.",
};
import { getAccreditedQualifications, getProgrammes } from "../lib/cms";

export default async function EnrolPage() {
  const [certificates, courses] = await Promise.all([
    getAccreditedQualifications(),
    getProgrammes(),
  ]);
  const names = Object.fromEntries([
    ...certificates.map(({ code, title, nqf }) => [
      code,
      [title, nqf, "SAQA " + code].join(", "),
    ]),
    ...courses.map(([title]) => [
      title
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, ""),
      title,
    ]),
  ]);
  return (
    <main id="content">
      <section className="enrol-hero shell">
        <h1>Course enrolment</h1>
        <p>Select an open course to review fees and enter your details.</p>
      </section>
      <EnrolmentFlow names={names} />
    </main>
  );
}
