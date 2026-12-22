import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "../components/page-hero";
import { Arrow } from "../components/brand";
import { getDeliverySteps } from "../lib/cms";

export const metadata: Metadata = {
  title: "For Partners",
  description:
    "Partner with Makabongwe on practical agricultural training, food security, youth enterprise and community development programmes.",
};

const clients = [
  [
    "Municipalities",
    "Community food gardens, youth projects and support for cooperatives.",
  ],
  [
    "Government departments",
    "Agriculture, education, social development, youth and community initiatives.",
  ],
  [
    "SETAs & skills funders",
    "Accredited and workplace-linked skills programmes within approved scope.",
  ],
  [
    "Companies & CSI partners",
    "Training young farmers and helping small suppliers reach buyers.",
  ],
  [
    "Schools, ECDs & churches",
    "Food gardens, youth skills, community poultry and practical awareness programmes.",
  ],
  [
    "NGOs & foundations",
    "Nutrition and small business projects with regular progress reports.",
  ],
];

const kpis = [
  "Learner reach & inclusion",
  "Attendance & participation",
  "Completion & skills gain",
  "Enterprise activation",
  "Production & recordkeeping",
  "Income & food security",
  "3, 6 & 12-month sustainability",
  "Partner satisfaction",
];

export default async function PartnersPage() {
  const deliverySteps = await getDeliverySteps();

  return (
    <main id="content">
      <PageHero
        title="Training for groups"
        intro="We help you choose a programme, recruit learners and arrange training at a suitable farm, school or community venue. Mentors follow up with the group after the course."
        action="Request a proposal"
        actionHref="/contact?service=Partnership%20discussion#enquiry"
      />
      <section id="who-we-work-with" className="section shell split-heading">
        <div>
          <h2>Who we work with</h2>
          <p>
            For groups working towards a national certificate, we offer five
            AgriSETA-accredited qualifications.
          </p>
          <Link href="/agriseta" className="text-link">
            View our accreditation <Arrow />
          </Link>
        </div>
        <dl className="definitions">
          {clients.map(([title, text]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="section tint">
        <div className="shell split-heading">
          <div>
            <h2>Planning a project</h2>
            <p>
              Funders agree on the budget and who qualifies. Local partners help
              find a venue and reach learners. Makabongwe coordinates training,
              mentoring and reporting.
            </p>
            <p>
              We work with suppliers and buyers where possible to help
              participants source equipment and find markets.
            </p>
          </div>
          <ol className="schedule">
            {deliverySteps.map(([title, text], i) => (
              <li key={title}>
                <span>Step {i + 1}</span>
                <div>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="section shell split-heading">
        <div>
          <h2>What we report</h2>
          <p>
            We use attendance registers, assessments, site visits and farm
            records to show how learners are progressing.
          </p>
          <Link
            href="/contact?service=Partnership%20discussion#enquiry"
            className="button"
          >
            Discuss your project <Arrow />
          </Link>
        </div>
        <ul className="service-list">
          {kpis.map((kpi) => (
            <li key={kpi}>{kpi}</li>
          ))}
        </ul>
      </section>
    </main>
  );
}
