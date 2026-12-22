import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "../components/brand";
import { PageHero } from "../components/page-hero";
import { Qualifications } from "../components/qualifications";
import {
  getAccreditedQualifications,
  getProgrammes,
  getTrainingDays,
} from "../lib/cms";

export const metadata: Metadata = {
  title: "Programmes",
  description:
    "Compare agricultural qualifications, poultry training, food garden workshops and farmer training at Makabongwe in Richards Bay.",
};

export default async function ProgrammesPage() {
  const [qualifications, programmes, trainingDays] = await Promise.all([
    getAccreditedQualifications(),
    getProgrammes(),
    getTrainingDays(),
  ]);

  return (
    <main id="content">
      <PageHero
        title="Agricultural programmes"
        intro="Choose a 12-month national certificate or a practical course for your farm, school or cooperative."
        action="Skip to short courses"
        actionHref="#workshops"
      />
      <section className="section shell" id="accredited-programmes">
        <div className="programme-heading">
          <div>
            <h2>National certificates</h2>
            <p>
              Entry requirements, locations, fees and funding depend on the
              intake.
            </p>
          </div>
          <Link href="/agriseta" className="text-link">
            AgriSETA accreditation <Arrow />
          </Link>
        </div>
        <Qualifications courses={qualifications} />
        <Link
          href="/contact?service=AgriSETA%20accredited%20qualification#enquiry"
          className="text-link"
        >
          Ask about the next intake <Arrow />
        </Link>
      </section>
      <section className="feature" id="azibuye">
        <div className="shell feature-grid">
          <Image
            unoptimized
            width={1447}
            height={1087}
            src="/images/poultry-programme.webp"
            alt="A farmer tending to chickens in a poultry house"
          />
          <div>
            <h2>Azibuye Emasisweni</h2>
            <p>
              This ten-day poultry course is for unemployed young people and
              families. It is separate from the national certificates.
            </p>
            <p>
              The programme aims to reach 100 people in five groups of 20.
              Participants get help with planning their business and managing
              their flock after training.
            </p>
            <Link
              href="/contact?service=Azibuye%20Emasisweni#enquiry"
              className="text-link"
            >
              Fund or host this programme <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <section className="shell section split-heading">
        <div>
          <h2>Poultry course outline</h2>
          <p>
            Follow the course from choosing a breed to keeping sales records and
            writing a business plan.
          </p>
          <Link className="text-link" href="/services">
            Farming and business support <Arrow />
          </Link>
        </div>
        <ol className="schedule">
          {trainingDays.map(([day, title, text]) => (
            <li key={day}>
              <span>Day {Number(day)}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="section tint" id="workshops">
        <div className="shell">
          <h2>Short courses and workshops</h2>
          <p>
            Ask us which courses can run at your school, farm or community
            venue.
          </p>
          <ul className="workshops">
            {programmes.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
                <Link
                  className="text-link"
                  href={
                    "/enrol?course=" +
                    encodeURIComponent(
                      title
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/(^-|-$)/g, ""),
                    )
                  }
                  aria-label={"Enrol · " + title}
                >
                  Enrol <Arrow />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
