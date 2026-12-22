import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "../components/brand";
import { PageHero } from "../components/page-hero";
import { getValues } from "../lib/cms";

export const metadata: Metadata = {
  title: "About us",
  description:
    "Meet Makabongwe Training Institute, its leadership and its approach to agricultural training in Richards Bay.",
};

export default async function AboutPage() {
  const values = await getValues();
  return (
    <main id="content">
      <PageHero
        title="About Makabongwe"
        intro="We teach people in and around Richards Bay to grow food, raise poultry and run small farming businesses."
        action="View programmes"
        actionHref="/programmes"
      />
      <section className="section shell feature-grid">
        <Image
          unoptimized
          width={1448}
          height={1086}
          src="/images/mentorship.webp"
          alt="A mentor discussing farm records with learners"
        />
        <div>
          <h2>After the course</h2>
          <p>
            Buying feed, keeping records and finding customers are often the
            hardest parts of starting a farm. Our mentors work with participants
            on these decisions after training.
          </p>
          <p>
            Makabongwe Project (Pty) Ltd trades as Makabongwe Training
            Institute. We also help schools, community groups and funders plan
            and run agricultural projects.
          </p>
          <Link className="text-link" href="/services">
            Explore our services <Arrow />
          </Link>
        </div>
      </section>
      <section className="section tint">
        <div className="shell split-heading">
          <div>
            <h2>Mr Hlakaniphani Pius Buthelezi</h2>
            <p>Owner and Managing Director</p>
          </div>
          <div>
            <p>
              Mr Buthelezi has more than 20 years of experience in education,
              programme coordination and learner support. He holds a master’s
              degree in Educational Psychology and is pursuing a Doctor of
              Education at the University of Zululand.
            </p>
            <p>
              Facilitators, assessors, moderators and mentors support learners
              according to the requirements of each programme.
            </p>
            <Link className="text-link" href="/agriseta">
              View our accreditation <Arrow />
            </Link>
          </div>
        </div>
      </section>
      <section className="section shell split-heading">
        <div>
          <h2>How we work</h2>
          <p>
            Our aim is to help people feed their families and earn a living from
            farming.
          </p>
          <p>
            We keep learner and assessment records, ask for consent before
            collecting evidence and check sites for safety, accessibility and
            biosecurity.
          </p>
        </div>
        <dl className="definitions">
          {values.map(([title, text]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
