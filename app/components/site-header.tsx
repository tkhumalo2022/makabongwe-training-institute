"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Brand } from "./brand";

const navigation = [
  ["Programmes", "/programmes"],
  ["Services", "/services"],
  ["AgriSETA", "/agriseta"],
  ["Partners", "/partners"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export function SiteHeader() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <header
      className="site-header"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onClick={(event) => {
        if ((event.target as Element).closest("a")) setOpen(false);
      }}
    >
      <a className="skip-link" href="#content">
        Skip to content
      </a>
      <div className="shell header-inner">
        <Brand />
        <button
          ref={toggle}
          type="button"
          className="menu-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen(!open)}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path
              d={open ? "M5 5l14 14M5 19 19 5" : "M2 6h20M2 12h20M2 18h20"}
            />
          </svg>
        </button>
        <nav
          id="primary-nav"
          className={open ? "is-open" : ""}
          aria-label="Main"
        >
          {navigation.map(([title, href]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
            >
              {title}
            </Link>
          ))}
          <Link
            className="mobile-proposal"
            href="/contact?service=Partnership%20discussion#enquiry"
          >
            Request a proposal
          </Link>
        </nav>
        <Link
          className="button header-enrol"
          aria-current={path === "/enrol" ? "page" : undefined}
          href="/enrol"
        >
          Enrol
        </Link>
      </div>
    </header>
  );
}
