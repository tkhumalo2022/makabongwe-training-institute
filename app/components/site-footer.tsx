import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <Link className="footer-name" href="/">
            Makabongwe
            <br />
            Training Institute
          </Link>
          <address>
            12A Chat Crescent, Birdswood
            <br />
            Richards Bay, 3900
          </address>
        </div>
        <div>
          <h2>Training</h2>
          <Link href="/programmes">Programmes</Link>
          <Link href="/agriseta">AgriSETA accreditation</Link>
          <Link href="/enrol">Enrolment</Link>
        </div>
        <div>
          <h2>Institute</h2>
          <Link href="/about">About us</Link>
          <Link href="/services">Services</Link>
          <Link href="/partners">Partnerships</Link>
        </div>
        <div>
          <h2>Contact</h2>
          <a href="tel:+27812148384">081 214 8384</a>
          <a href="mailto:makabongweprojectsptyd@gmail.com">
            makabongweprojectsptyd@gmail.com
          </a>
          <Link href="/contact#enquiry">Send an enquiry</Link>
        </div>
      </div>
      <p className="shell footer-bottom">
        © {new Date().getFullYear()} Makabongwe Project (Pty) Ltd.
      </p>
    </footer>
  );
}
