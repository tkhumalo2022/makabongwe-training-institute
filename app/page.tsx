import Image from "next/image";
import Link from "next/link";
import { getAccreditedQualifications, getServices } from "./lib/cms";
import { Arrow } from "./components/brand";
import { Qualifications } from "./components/qualifications";
import { CourseFees } from "./components/course-fees";

export default async function Home() {
  const [qualifications, services] = await Promise.all([
    getAccreditedQualifications(),
    getServices(),
  ]);
  return (
    <main id="content">
      <section className="home-hero" aria-labelledby="main-heading">
        <div className="hero-copy">
          <h1 id="main-heading">Practical training for farmers.</h1>
          <p className="hero-intro">
            Learn crop production, poultry and livestock farming with
            Makabongwe Training Institute in Richards Bay.
          </p>
          <div className="hero-links">
            <Link href="#find-training" className="button">
              View courses and fees <Arrow />
            </Link>
          </div>
        </div>
        <div className="hero-photo">
          <Image
            unoptimized
            src="/images/hero-agriculture.webp"
            alt="A trainer and learners examining a plant in the field"
            fill
            sizes="(max-width: 760px) 100vw, 52vw"
            fetchPriority="high"
            loading="eager"
          />
        </div>
      </section>
      <section
        className="section shell"
        id="find-training"
        aria-labelledby="certificates"
      >
        <div className="programme-heading">
          <div>
            <h2 id="certificates">National certificates</h2>
            <p>
              Compare 12-month agricultural qualifications by NQF level.
            </p>
          </div>
          <Link
            id="accreditation-partner"
            href="/agriseta"
            className="accreditation"
            aria-label="AgriSETA accreditation details"
          >
            <Image
              unoptimized
              width={102}
              height={55}
              src="/images/agriseta-logo.png"
              alt="AgriSETA"
            />
            <span>
              Accredited until
              <br />
              <strong>30 June 2028</strong>
            </span>
          </Link>
        </div>
        <Qualifications courses={qualifications} />
        <Link href="/programmes#workshops" className="text-link">
          Browse short courses and workshops <Arrow />
        </Link>
      </section>
      <CourseFees />
      <section className="feature" aria-labelledby="azibuye-title">
        <div className="shell feature-grid">
          <Image
            unoptimized
            src="/images/poultry-programme.webp"
            width={1447}
            height={1087}
            alt="A poultry farmer tending to a flock"
          />
          <div>
            <h2 id="azibuye-title">Azibuye Emasisweni</h2>
            <p>
              Ten days of poultry training for young people and families,
              with business planning and follow-up mentorship.
            </p>
            <Link href="/programmes#azibuye" className="text-link">
              See the ten-day course <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <section className="section shell split-heading">
        <div>
          <h2>Training for your community</h2>
          <p>
            We arrange agricultural training for schools, cooperatives and community groups.
          </p>
          <Link
            className="button"
            href="/contact?service=Partnership%20discussion#enquiry"
          >
            Request a proposal <Arrow />
          </Link>
          <Link className="text-link home-partner-link" href="/partners">
            How group training works <Arrow />
          </Link>
        </div>
        <ul className="service-links">
          {services.map(({ number, title }) => (
            <li key={number}>
              <Link href={"/services#service-" + encodeURIComponent(number)}>
                {title} <Arrow />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
