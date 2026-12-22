import Link from "next/link";
import Image from "next/image";

export function Brand() {
  return (
    <Link
      href="/"
      className="brand"
      aria-label="Makabongwe Training Institute home"
    >
      <span className="brand-mark">
        <Image
          unoptimized
          src="/images/makabongwe-logo.webp"
          alt=""
          width={700}
          height={700}
        />
      </span>
      <span>
        Makabongwe<small>Training Institute</small>
      </span>
    </Link>
  );
}

export function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={back ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M3 12h17m-7-7 7 7-7 7" />
    </svg>
  );
}
