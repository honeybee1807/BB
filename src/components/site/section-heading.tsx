// The heading style used at the top of public page sections (small label, big title, optional text).

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Arch } from "./ornaments";

export function SectionHeading({
  id,
  title,
  link,
  level = 2,
  centered = false,
  children,
}: {
  id?: string;
  title: string;
  link?: { href: string; label: string };
  level?: 1 | 2;
  centered?: boolean;
  // a short introduction under the title
  children?: React.ReactNode;
}) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <div className={centered ? "mx-auto max-w-3xl text-center" : ""}>
      {centered && <Arch className="mx-auto mb-5" />}
      <div
        className={`flex gap-x-6 gap-y-3 ${centered ? "flex-col items-center" : "flex-wrap items-end justify-between"}`}
      >
        <Heading id={id} className="font-serif text-[24px] leading-[1.1] text-navy sm:text-[29px] 2xl:text-[37.5px]">
          {title}
        </Heading>
        {link && (
          <Link
            href={link.href}
            className="group inline-flex items-center gap-2 pb-1.5 text-[14px] text-navy underline underline-offset-4 hover:text-link"
          >
            {link.label}
            <ArrowRight
              aria-hidden
              strokeWidth={1.5}
              className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </Link>
        )}
      </div>
      {children && (
        <div className={`mt-5 text-[14.5px] leading-[1.8] text-ink ${centered ? "" : "max-w-2xl"}`}>{children}</div>
      )}
    </div>
  );
}
