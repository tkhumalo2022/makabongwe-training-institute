import type { Metadata } from "next";
import Image from "next/image";
import { getAccreditedQualifications } from "../lib/cms";
import { Qualifications } from "../components/qualifications";

export const metadata: Metadata = {
  title: "AgriSETA Accreditation",
  description:
    "View Makabongwe Projects' AgriSETA accreditation and five accredited 12-month agricultural qualifications, valid through 30 June 2028.",
};

export default async function AgriSetaPage() {
  const qualifications = await getAccreditedQualifications();
  return (
    <main id="content">
      <section className="page-hero">
        <div className="shell split-heading">
          <div>
            <h1>AgriSETA accreditation</h1>
            <p>
              AgriSETA has accredited Makabongwe Projects to offer the national
              certificates listed below. Short workshops and enterprise
              programmes fall outside this accreditation.
            </p>
            <a
              className="text-link"
              href="https://www.agriseta.co.za/"
              target="_blank"
              rel="noreferrer"
            >
              Visit AgriSETA
            </a>
          </div>
          <div className="provider">
            <Image
              unoptimized
              width={115}
              height={62}
              src="/images/agriseta-logo.png"
              alt="AgriSETA"
            />
            <dl>
              <div>
                <dt>Provider code</dt>
                <dd>AGRI/c prov/2859/24</dd>
              </div>
              <div>
                <dt>ETQA ID</dt>
                <dd>694</dd>
              </div>
              <div>
                <dt>Valid from</dt>
                <dd>30 June 2026</dd>
              </div>
              <div>
                <dt>Valid until</dt>
                <dd>30 June 2028</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
      <section className="section shell" id="qualifications">
        <h2>Accredited national certificates</h2>
        <p>
          Ask about requirements, dates, funding and locations for the next
          intake.
        </p>
        <Qualifications courses={qualifications} enquiry />
        <p>
          Each qualification follows AgriSETA requirements for enrolment,
          assessment, moderation and certification.
        </p>
      </section>
    </main>
  );
}
