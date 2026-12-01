// The wording of every email the site sends, as plain text and HTML.

import { ACCOMMODATION_LABELS } from "@/lib/admin-format";
import { formatRand, plural } from "@/lib/format";

// Security emails never carry passwords, tokens, codes, raw IPs or guest messages.
export type EmailContent = { subject: string; text: string; html: string };

// Makes text safe to put inside HTML, so a guest's message can't add links or code to an email.
export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// e.g. 23 Nov 2026, 21:05 SAST
export function formatSast(date: Date): string {
  const formatted = new Intl.DateTimeFormat("en-ZA", {
    timeZone: "Africa/Johannesburg",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted} SAST`;
}

// Shared layout for all emails: a heading, a table of details and a closing line, in text and HTML.
function render(
  subject: string,
  heading: string,
  rows: Array<[string, string]>,
  closing: string[],
  link?: { label: string; href: string },
): EmailContent {
  const text = [
    heading,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    ...(link ? ["", `${link.label}: ${link.href}`] : []),
    "",
    ...closing,
  ].join("\n");
  const html = [
    `<div style="font-family:Arial,Helvetica,sans-serif;color:#1b2730;max-width:560px">`,
    `<h1 style="font-size:18px;color:#0e2a3d">${escapeHtml(heading)}</h1>`,
    `<table style="border-collapse:collapse;font-size:14px">`,
    ...rows.map(
      ([k, v]) =>
        `<tr><td style="padding:4px 12px 4px 0;color:#5b6770">${escapeHtml(k)}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
    ),
    `</table>`,
    ...(link
      ? [
          `<p style="margin:20px 0"><a href="${escapeHtml(link.href)}" style="background:#0e2a3d;color:#ffffff;padding:10px 18px;border-radius:6px;text-decoration:none;font-size:14px">${escapeHtml(link.label)}</a></p>`,
        ]
      : []),
    ...closing.map((line) => `<p style="font-size:14px">${escapeHtml(line)}</p>`),
    `</div>`,
  ].join("");
  return { subject, text, html };
}

// Sent after every successful admin sign-in.
export function loginAlertEmail(input: {
  name: string;
  email: string;
  when: Date;
  location: string;
  device: string;
}): EmailContent {
  return render(
    "Bargain Breaks admin sign-in",
    "A Bargain Breaks admin account just signed in",
    [
      ["Who", `${input.name} (${input.email})`],
      ["When", formatSast(input.when)],
      ["Approximate location", input.location],
      ["Device", input.device],
    ],
    [
      "If this was you, no action is needed.",
      "If this was NOT you, change the password for this account at once and contact Olideen Technologies.",
    ],
  );
}

// Sent when too many wrong passwords lock an account.
export function lockoutAlertEmail(input: {
  targetEmail: string;
  attempts: number;
  when: Date;
  reason: "password" | "two-factor";
}): EmailContent {
  const what = input.reason === "password" ? "failed sign-in attempts" : "failed two-factor codes";
  return render(
    "Bargain Breaks admin sign-in locked",
    `Admin sign-in locked after repeated ${what}`,
    [
      ["Email address targeted", input.targetEmail],
      ["Attempts", String(input.attempts)],
      ["When", formatSast(input.when)],
      ["Lock period", "15 minutes"],
    ],
    [
      "Sign-in for this address is blocked for 15 minutes. Correct passwords are refused during the lock.",
      "If you did not cause this, someone may be guessing the password. Contact Olideen Technologies.",
    ],
  );
}

// Sent when a home or blog post is deleted.
export function deleteAlertEmail(input: {
  actorName: string;
  action: "deleted" | "permanently purged";
  entityLabel: string;
  when: Date;
  restoreHint: string;
}): EmailContent {
  return render(
    `Bargain Breaks: ${input.entityLabel} ${input.action}`,
    `A record was ${input.action}`,
    [
      ["Who", input.actorName],
      ["What", input.entityLabel],
      ["When", formatSast(input.when)],
    ],
    [input.restoreHint, "If you did not expect this, contact Olideen Technologies."],
  );
}

// The link carries the only copy of the token; it is never stored or logged.
export function teamInviteEmail(input: { inviterName: string; roleLabel: string; link: string; expires: Date }) {
  return render(
    "You're invited to the Bargain Breaks admin",
    `${input.inviterName} has invited you to help run Bargain Breaks`,
    [
      ["Role", input.roleLabel],
      ["Link works until", formatSast(input.expires)],
    ],
    [
      "The link can be used once. If it has expired, ask for a new invite.",
      "If you weren't expecting this, you can ignore this email.",
    ],
    { label: "Set up your account", href: input.link },
  );
}

// A password reset link for one admin. The link carries the only copy of the token.
export function passwordResetEmail(input: { link: string; expires: Date }) {
  return render(
    "Reset your Bargain Breaks admin password",
    "Choose a new password for the Bargain Breaks admin",
    [["Link works until", formatSast(input.expires)]],
    [
      "The link can be used once. If it has expired, ask for a new one on the sign-in page.",
      "If you didn't ask for this, you can ignore this email. Your password stays the same.",
    ],
    { label: "Choose a new password", href: input.link },
  );
}

// Sent to the team for each new guest inquiry.
export function inquiryEmail(input: {
  adminUrl: string;
  fullName: string;
  email: string;
  phone: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  adults: number;
  children: number;
  budgetMin: number | null;
  budgetMax: number | null;
  accommodationType: keyof typeof ACCOMMODATION_LABELS;
  propertyName: string | null;
  requirements: string;
}): EmailContent {
  const budget =
    input.budgetMin === null && input.budgetMax === null
      ? "Not given"
      : `${input.budgetMin === null ? "Any" : formatRand(input.budgetMin)} to ${input.budgetMax === null ? "any" : formatRand(input.budgetMax)}`;
  return render(
    `New inquiry from ${input.fullName}`,
    "A new inquiry has come in",
    [
      ["Guest", input.fullName],
      ["Email", input.email],
      ["Phone", input.phone],
      ["Property", input.propertyName ?? "Any"],
      ["Dates", `${input.checkIn} to ${input.checkOut} (${plural(input.nights, "night", "nights")})`],
      ["Guests", `${plural(input.adults, "adult", "adults")}, ${plural(input.children, "child", "children")}`],
      ["Budget", budget],
      ["Accommodation", ACCOMMODATION_LABELS[input.accommodationType]],
      ["Requirements", input.requirements || "None"],
    ],
    [`Open the inquiry: ${input.adminUrl}`, "Reply to this email to answer the guest directly."],
  );
}
