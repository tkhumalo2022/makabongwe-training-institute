import Link from "next/link";
import { Arrow } from "./brand";

type HeadingProps = {
  title: string;
  intro: string;
  action?: string;
  actionHref?: string;
};

export function PageHero({
  title,
  intro,
  action,
  actionHref = "/contact#enquiry",
}: HeadingProps) {
  return (
    <section className="page-hero">
      <div className="shell split-heading">
        <h1>{title}</h1>
        <div>
          <p>{intro}</p>
          {action && (
            <Link href={actionHref} className="text-link">
              {action} <Arrow />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
