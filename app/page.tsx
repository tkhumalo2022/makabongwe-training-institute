import Image from "next/image";
import Link from "next/link";
import { getAccreditedQualifications, getServices } from "./lib/cms";
import { Arrow } from "./components/brand";
import { Qualifications } from "./components/qualifications";

export default async function Home() {
  const [qualifications, services] = await Promise.all([
    getAccreditedQualifications(),
    getServices(),
  ]);
  return (
    <main id="content">
      <section className="home-hero">
        <Image
          unoptimized
          src="/images/hero-agriculture.webp"
          alt="A trainer and learners examining a plant in the field"
          fill
          fetchPriority="high"
          loading="eager"
        />
        <div className="shell hero-copy">
          <p className="location">
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              stroke="currentColor"
              strokeWidth="1.8"
              fill="none"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0Z" />
              <circle cx="12" cy="10" r="2.8" />
            </svg>
            Richards Bay, KwaZulu-Natal
          </p>
          <h1>
            Learn to farm.
            <br />
            Build a livelihood.
          </h1>
          <p className="hero-intro">
            Learn to grow crops, raise livestock and manage a farm through
            practical training and mentorship.
          </p>
          <div className="hero-links">
            <Link href="#find-training" className="button">
              Find a programme <Arrow />
            </Link>
            <Link href="/partners" className="text-link">
              Training for groups
            </Link>
          </div>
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
              Compare qualifications by NQF level. Contact us for intake dates,
              fees and funding.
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
              Ten days of poultry training for unemployed young people and
              families. Learn to care for a flock, track feed costs and plan a
              small poultry business.
            </p>
            <p>
              Mentors help participants put their plans into practice after
              training.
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
            Tell us where you want to run the training, how many people will
            attend and what they need to learn.
          </p>
          <Link
            className="button"
            href="/contact?service=Partnership%20discussion#enquiry"
          >
            Request a proposal <Arrow />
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
