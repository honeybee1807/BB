// Shared admin look: the white card, button and table styles, status pills and name badges.

import { useId } from "react";
import { STATUS_LABELS, initials, type InquiryStatus } from "@/lib/admin-format";

// A white card with a title, optional description and optional button.
export function AdminCard({
  title,
  description,
  action,
  children,
  className = "",
  id,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
}) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-6 rounded-card bg-white p-5 shadow-[0_10px_30px_-22px_rgb(9_43_80/0.45)] ring-1 ring-line sm:p-6 2xl:p-8 ${className}`}
    >
      <div className="mb-5 flex flex-wrap items-start justify-between gap-4 2xl:mb-6">
        <div className="min-w-0">
          <h2
            id={headingId}
            className="font-serif text-[18.5px] leading-tight text-navy sm:text-[20.5px] 2xl:text-[25.5px]"
          >
            {title}
          </h2>
          {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

// Button and table styles used across the admin.
export const primaryButton =
  "inline-flex h-11 items-center gap-2 rounded-md bg-teal px-5 text-sm font-medium tracking-[0.02em] text-white transition-colors duration-150 hover:bg-teal-hover disabled:cursor-not-allowed disabled:opacity-60";

export const outlineButton =
  "inline-flex h-10 items-center gap-2 rounded-md border border-navy/25 bg-white px-4 text-sm font-medium text-navy transition-colors duration-150 hover:border-teal hover:text-link";

export const tableHead = "text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-muted uppercase";

const PILL: Record<InquiryStatus, string> = {
  new: "bg-sand text-navy",
  claimed: "bg-teal-light text-link",
  answered: "bg-teal text-white",
  closed: "bg-admin-bg text-muted ring-1 ring-line",
};

export const pill = "inline-flex rounded-pill px-3 py-1 text-xs font-semibold whitespace-nowrap";

// The coloured New, Claimed, Answered or Closed label.
export function StatusPill({ status }: { status: InquiryStatus }) {
  return <span className={`${pill} ${PILL[status]}`}>{STATUS_LABELS[status]}</span>;
}

// Round badge with a person's initials.
export function Avatar({ name, size = "sm" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const sizes = { sm: "size-7 text-[11px]", md: "size-10 text-sm", lg: "size-16 text-2xl" };
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-frost font-serif text-navy ${sizes[size]}`}
    >
      {initials(name)}
    </span>
  );
}
