import Link from "next/link";
import type { CmsQualification } from "../lib/cms";
import { Arrow } from "./brand";

type Props = { courses: CmsQualification[]; enquiry?: boolean };

export function Qualifications({ courses, enquiry = false }: Props) {
  return (
    <ul className="qualifications">
      {courses.map(({ code, title, nqf, duration }) => {
        const subject = title.replace(/^National Certificate:\s*/i, "");
        const label = enquiry ? "Enquire" : "Enrol";
        const details = [title, nqf, "SAQA " + code].join(", ");
        const url = enquiry
          ? "/contact?service=" + encodeURIComponent(details) + "#enquiry"
          : "/enrol?course=" + encodeURIComponent(code);
        return (
          <li key={code}>
            <h3>{subject}</h3>
            <span>{nqf}</span>
            <span>{duration}</span>
            <span>SAQA {code}</span>
            <Link
              href={url}
              className="text-link"
              aria-label={label + " · " + details}
            >
              {label} <Arrow />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
