import Link from "next/link";
import { getDeliverySteps, getServices } from "./lib/cms";

export default async function Home() {
  const [deliverySteps, services] = await Promise.all([
    getDeliverySteps(),
    getServices(),
  ]);

  return (
    <main className="baseline-academy">
      <section className="academy-hero" aria-labelledby="academy-title">
        <div className="shell academy-hero-inner">
          <div className="academy-hero-copy">
            <p className="academy-kicker"><span aria-hidden="true" /> Agricultural training institute</p>
            <h1 id="academy-title">Learn to farm.<br /><em>Build a livelihood.</em></h1>
            <p>Whether you are starting with your first seedling or building a farming enterprise, we help you learn practical skills and take your next step close to home.</p>
            <div className="academy-actions">
              <Link href="/enrol" className="button academy-primary">Explore enrolment <span aria-hidden="true">&#8599;</span></Link>
              <Link href="/programmes" className="academy-secondary">Explore programmes <span aria-hidden="true">&#8594;</span></Link>
            </div>
            <p className="academy-location">Richards Bay, KwaZulu-Natal</p>
          </div>
          <figure className="academy-hero-image">
            <video aria-label="Hands planting seedlings in fertile soil" aria-describedby="academy-film-caption" controls muted playsInline preload="none" poster="/images/hands-planting-seedlings.jpg" width={1280} height={720}>
              <source src="/videos/hands-planting-seedlings.mp4" type="video/mp4" />
              Your browser does not support video playback. The film shows hands planting young seedlings in soil.
            </video>
            <figcaption id="academy-film-caption"><span>Practical skills start here</span><span>16-second illustrative footage ? Kelly / Pexels</span></figcaption>
          </figure>
        </div>
        <div className="shell academy-pathways" aria-label="Makabongwe pathways">
          <Link href="/programmes"><span>01</span><div><strong>Find a qualification</strong><small>Accredited agricultural learning</small></div><span aria-hidden="true">&#8599;</span></Link>
          <Link href="/services"><span>02</span><div><strong>Develop an enterprise</strong><small>Practical training and support</small></div><span aria-hidden="true">&#8599;</span></Link>
          <Link href="/partners"><span>03</span><div><strong>Become a partner</strong><small>Institution and community programmes</small></div><span aria-hidden="true">&#8599;</span></Link>
        </div>
      </section>

      <section className="academy-accreditation" id="accreditation-partner" aria-labelledby="accreditation-title">
        <div className="shell academy-accreditation-grid">
          <Link className="academy-accreditation-logo" href="/agriseta" aria-label="View Makabongwe's AgriSETA accreditation"><img src="/images/agriseta-logo.png" alt="AgriSETA logo" /></Link>
          <div><p className="academy-label">Accredited agricultural learning</p><h2 id="accreditation-title">Five qualifications.<br />Accredited through June 2028.</h2><p>Our approved scope covers animal production, plant production, poultry production and horticulture. Each national certificate programme runs for 12 months.</p></div>
          <div className="academy-accreditation-action"><strong>12</strong><span>Months per national certificate</span><Link href="/agriseta" className="academy-link">See accreditation and courses <span aria-hidden="true">&#8599;</span></Link></div>
        </div>
      </section>

      <section className="academy-intro section">
        <div className="shell academy-section-heading">
          <div><p className="academy-label">Our approach</p><h2>Beyond the classroom.<br />Into the field.</h2></div>
          <div><p>People need more than a certificate. They need a way forward. We connect learning to production, business habits, mentorship and the practical next steps that help people keep going.</p><Link href="/about" className="academy-link">Get to know Makabongwe <span aria-hidden="true">&#8599;</span></Link></div>
        </div>
      </section>

      <section className="academy-services section">
        <div className="shell">
          <div className="academy-section-heading"><div><p className="academy-label">Our service pillars</p><h2>Build skills for<br />real outcomes.</h2></div><div><p>From agricultural training and food gardens to enterprise incubation and programme implementation.</p><Link href="/services" className="academy-link">All services <span aria-hidden="true">&#8599;</span></Link></div></div>
          <div className="academy-service-list">
            {services.map((service) => (
              <Link href="/services" key={service.number} className="academy-service">
                <span className="academy-index">{service.number}</span><h3>{service.title}</h3><p>{service.summary}</p><span aria-hidden="true" className="academy-arrow">&#8599;</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="academy-flagship" aria-label="Flagship programme">
        <div className="shell academy-flagship-grid">
          <figure className="academy-flagship-image"><img src="/images/poultry-programme.webp" alt="Emerging poultry farmer working with a healthy flock" loading="lazy" /><figcaption>02 / Poultry enterprise development</figcaption></figure>
          <div className="academy-flagship-copy">
            <p className="academy-label">Flagship programme</p>
            <h2>Azibuye<br />Emasisweni</h2>
            <p className="academy-feature-lead">A structured poultry enterprise-development programme for 100 unemployed youth and families.</p>
            <p>Five cohorts of 20 beneficiaries move through practical training, enterprise preparation, starter support and post-training mentorship.</p>
            <dl className="academy-stats"><div><dt>5</dt><dd>Cohorts</dd></div><div><dt>20</dt><dd>People each</dd></div><div><dt>10</dt><dd>Training days</dd></div></dl>
            <Link href="/programmes#azibuye" className="button academy-primary">Explore the programme <span aria-hidden="true">&#8599;</span></Link>
          </div>
        </div>
      </section>

      <section className="academy-journey section">
        <div className="shell">
          <div className="academy-section-heading"><div><p className="academy-label">How we deliver</p><h2>From planning<br />to progress.</h2></div><p>Every engagement is shaped around the client, the beneficiary and the outcome. Our delivery model follows seven stages from planning to progress.</p></div>
          <div className="academy-journey-list">{deliverySteps.map(([title, text], index) => <article key={title}><span>{String(index + 1).padStart(2, "0")}</span><h3>{title}</h3><p>{text}</p></article>)}</div>
        </div>
      </section>

      <section className="academy-partners">
        <div className="shell academy-section-heading">
          <div><p className="academy-label">Work with Makabongwe</p><h2>Practical opportunity<br />starts here.</h2></div>
          <div><p>We welcome municipalities, government departments, companies, CSI programmes, schools, NGOs, churches, cooperatives and development partners.</p><div className="academy-actions"><Link href="/contact#enquiry" className="button academy-primary">Request a proposal <span aria-hidden="true">&#8599;</span></Link><a className="academy-secondary" href="tel:+27812148384">Call 081 214 8384</a></div></div>
        </div>
      </section>
    </main>
  );
}
