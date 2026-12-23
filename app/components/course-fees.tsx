"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Course } from "../lib/payments";
import { Arrow } from "./brand";

const money = (cents: number) =>
  new Intl.NumberFormat("en-ZA", {
    style: "currency",
    currency: "ZAR",
  }).format(cents / 100);

type Catalogue = { status: "loading" | "ready" | "unavailable"; courses: Course[] };

export function CourseFees() {
  const [catalogue, setCatalogue] = useState<Catalogue>({
    status: "loading",
    courses: [],
  });

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/courses", { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Catalogue unavailable");
        const data = await response.json();
        if (!Array.isArray(data.courses)) throw new Error("Invalid catalogue");
        setCatalogue({ status: "ready", courses: data.courses });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCatalogue({ status: "unavailable", courses: [] });
      });
    return () => controller.abort();
  }, []);

  return (
    <section className="fee-section section" aria-labelledby="fee-heading">
      <div className="shell fee-layout">
        <div>
          <h2 id="fee-heading">Course fees</h2>
          <p>Prices include any published registration fee.</p>
        </div>
        <div aria-live="polite">
          {catalogue.status === "loading" ? (
            <p>Checking current course fees…</p>
          ) : catalogue.status === "unavailable" || catalogue.courses.length === 0 ? (
            <div>
              <p>{catalogue.status === "unavailable" ? "Online fees are temporarily unavailable." : "No course fees are currently published online."}</p>
              <Link href="/contact#enquiry" className="text-link">
                Ask for current fees <Arrow />
              </Link>
            </div>
          ) : (
            <ul className="fee-list">
              {catalogue.courses.map((course) => {
                const total = course.priceCents + course.registrationFeeCents;
                const hasPrice = Number.isSafeInteger(total) && total > 0
                  && course.priceCents >= 0 && course.registrationFeeCents >= 0;
                return (
                  <li key={course.id}>
                    <div>
                      <h3>{course.title}</h3>
                      <strong>{hasPrice ? money(total) : "Fee to be confirmed"}</strong>
                    </div>
                    <Link className="text-link" href={
                      hasPrice && course.isAvailable
                        ? "/enrol?course=" + encodeURIComponent(course.id)
                        : "/contact?service=" + encodeURIComponent(course.title) + "#enquiry"
                    }>
                      {hasPrice && course.isAvailable ? "Enrol" : "Enquire"} <Arrow />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
