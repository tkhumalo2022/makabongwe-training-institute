import Link from "next/link";
import { getAccreditedQualifications, getDeliverySteps, getServices } from "./lib/cms";

export default async function Home() {
  const [deliverySteps, services, qualifications] = await Promise.all([
    getDeliverySteps(),
    getServices(),
    getAccreditedQualifications(),
  ]);

  return (
    <main className="home-editorial">
      <section className="home-hero">
        <div className="shell hero-grid">
          <div className="hero-copy">
            <p className="hero-kicker">Richards Bay · KwaZulu-Natal</p>
            <h1>Learn to farm.<br />Build a livelihood.</h1>
            <p className="hero-intro">Hands-on agricultural training in Richards Bay, from national certificates to enterprise programmes with practical mentorship.</p>
            <div className="button-row">
              <Link href="#find-training" className="button">Find a programme <span aria-hidden="true">→</span></Link>
              <Link href="/contact#enquiry" className="hero-contact">Training for your organisation <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <div className="hero-visual">
            <img src="/images/hero-agriculture.webp" alt="Agricultural trainees learning practical crop production with a mentor" fetchPriority="high" />
            <p className="hero-caption"><span>Our approach</span> Learn by doing, build a plan, then keep moving with mentorship.</p>
          </div>
        </div>
        <div className="shell hero-grounding" aria-label="Makabongwe at a glance">
          <p><strong>Richards Bay, KwaZulu-Natal</strong><span>Locally rooted agricultural development</span></p>
          <p><strong>Training + application</strong><span>Practical learning connected to real production</span></p>
          <p><strong>Support after class</strong><span>Enterprise guidance, mentorship and monitoring</span></p>
        </div>
      </section>

      <section className="accreditation-strip" id="accreditation-partner" aria-labelledby="accreditation-title">
        <div className="shell accreditation-strip-grid">
          <Link className="partner-logo-card" href="/agriseta" aria-label="View Makabongwe's AgriSETA accreditation">
            <img src="/images/agriseta-logo.png" alt="AgriSETA logo" />
          </Link>
          <div>
            <p className="eyebrow dark"><span />Accredited agricultural learning</p>
            <h2 id="accreditation-title">Five qualifications. Accredited through June 2028.</h2>
          </div>
          <div className="accreditation-summary">
            <p>Our approved scope covers animal production, plant production, poultry production and horticulture. Each national certificate programme runs for 12 months.</p>
            <Link href="/agriseta" className="text-link">See our accreditation and courses <span>→</span></Link>
          </div>
        </div>
      </section>

      <section className="section home-training" id="find-training" aria-labelledby="find-training-title">
        <div className="shell">
          <div className="home-training-head">
            <div>
              <p className="eyebrow dark"><span />Find your training</p>
              <h2 id="find-training-title">What do you want to learn?</h2>
            </div>
            <p>Start with a recognised qualification or explore shorter, hands-on training. Intake dates, requirements and funding are confirmed per programme.</p>
          </div>
          <ul className="home-training-list">
            {qualifications.map(({code, title, nqf, duration}) => (
              <li key={code}>
                <div><small>National certificate · SAQA {code}</small><h3>{title.replace(/^National Certificate:\s*/i, "")}</h3></div>
                <span>{nqf} · {duration}</span>
                <Link href={`/enrol?course=${encodeURIComponent(code)}`} aria-label={`Enrol: ${title}, ${nqf}, SAQA ${code}`}>Enrol <span aria-hidden="true">↗</span></Link>
              </li>
            ))}
          </ul>
          <div className="home-training-more">
            <Link href="/programmes" className="text-link">See all programmes <span aria-hidden="true">→</span></Link>
            <Link href="/agriseta" className="text-link">Check our accreditation <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      <section className="section services-preview">
        <div className="shell">
          <div className="section-heading"><div><p className="eyebrow dark"><span />Our service pillars</p><h2>Training that leads to practical outcomes.</h2></div><Link href="/services" className="button button-dark">View all services <span>→</span></Link></div>
          <div className="service-grid">
            {services.map((service) => (
              <Link className="service-card" href="/services" key={service.number}>
                <span className="card-number">{service.number}</span><h3>{service.title}</h3><p>{service.summary}</p><span className="card-arrow">↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="feature-band">
        <div className="feature-image"><img src="/images/poultry-programme.webp" alt="Emerging poultry farmer working with a healthy flock" loading="lazy" /></div>
        <div className="feature-copy">
          <p className="eyebrow"><span />Flagship programme</p>
          <h2>Azibuye Emasisweni</h2>
          <p className="feature-lead">A structured poultry enterprise-development programme for 100 unemployed youth and families.</p>
          <p>Five cohorts of 20 beneficiaries move through practical training, enterprise preparation, starter support and post-training mentorship.</p>
          <div className="mini-stats"><div><strong>5</strong><span>Cohorts</span></div><div><strong>20</strong><span>People each</span></div><div><strong>10</strong><span>Training days</span></div></div>
          <Link href="/programmes#azibuye" className="button">Explore the programme <span>→</span></Link>
        </div>
      </section>

      <section className="section journey-section">
        <div className="shell">
          <div className="split-heading"><div><p className="eyebrow dark"><span />How we deliver</p><h2>Seven stages, from planning to progress.</h2></div><p>Every engagement is shaped around the client, the beneficiary and the outcome—not a one-size-fits-all classroom schedule.</p></div>
          <div className="journey-grid">{deliverySteps.map(([title, text], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </div>
      </section>

      <section className="partner-cta">
        <div className="shell partner-cta-grid">
          <div><p className="eyebrow"><span />Work with Makabongwe</p><h2>Let&apos;s build practical agricultural opportunity together.</h2></div>
          <div><p>We welcome municipalities, government departments, companies, CSI programmes, schools, NGOs, churches, cooperatives and development partners.</p><div className="button-row"><Link href="/contact#enquiry" className="button">Request a proposal <span>↗</span></Link><a className="button button-outline" href="tel:+27812148384">Call 081 214 8384</a></div></div>
        </div>
      </section>
    </main>
  );
}
