import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "../components/page-hero";
import { getServices } from "../lib/cms";
import { Arrow } from "../components/brand";

export const metadata: Metadata = {
  title: "Services",
  description:
    "Explore farmer training, poultry support, food gardens, mentoring and programme planning in KwaZulu-Natal.",
};

export default async function ServicesPage() {
  const services = await getServices();
  return (
    <main id="content">
      <PageHero
        title="Training and farm support"
        intro="We work with farmers, schools, cooperatives, municipalities and funders. Choose a service to tell us what your group needs."
        action="Request a proposal"
      />
      <section className="shell" aria-label="Services">
        {services.map(({ number, title, items, summary }) => (
          <article
            className="service-detail split-heading"
            id={"service-" + number}
            key={number}
          >
            <div>
              <h2>{title}</h2>
              <p>{summary}</p>
              <Link
                href={
                  "/contact?service=" + encodeURIComponent(title) + "#enquiry"
                }
                className="text-link"
                aria-label={"Enquire about " + title}
              >
                Enquire <Arrow />
              </Link>
            </div>
            <ul className="service-list">
              {items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>
      <section className="section tint">
        <div className="shell split-heading">
          <h2>Certificates and workshops</h2>
          <div>
            <p>
              Our national certificates follow AgriSETA requirements. Short
              workshops carry no credits and may include a certificate of
              attendance.
            </p>
            <Link href="/agriseta" className="text-link">
              Check accredited qualifications <Arrow />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
