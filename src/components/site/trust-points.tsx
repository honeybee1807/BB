// The three "why book with us" points shown on the homepage and other pages. Edit the wording in POINTS.

const POINTS = [
  {
    eyebrow: "Personally chosen",
    title: "Curated collection",
    text: "Handpicked properties, personally vetted by Naseema for comfort and quality.",
  },
  {
    eyebrow: "No surprises",
    title: "Trust & transparency",
    text: "Every inquiry is reviewed and confirmed personally, never an automated double-booking.",
  },
  {
    eyebrow: "A personal touch",
    title: "Memorable stays",
    text: "Halal-conscious hospitality with a personal touch, from your first inquiry to check-out.",
  },
];

// Pages without a section heading above these use h2, so the outline never skips a level.
export function TrustPoints({ className = "", headingLevel = 3 }: { className?: string; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className={`grid divide-y divide-gold/50 ${className}`}>
      {POINTS.map(({ eyebrow, title, text }) => (
        <li key={title} className="px-6 py-8 text-center lg:px-12">
          <p className="font-serif text-[14px] tracking-[0.06em] text-muted uppercase">{eyebrow}</p>
          <Heading className="mt-3 font-serif text-[21.5px] leading-tight 2xl:text-[25.5px] text-navy">{title}</Heading>
          <p className="mx-auto mt-4 max-w-xs text-[14px] leading-[1.8] text-ink">{text}</p>
        </li>
      ))}
    </ul>
  );
}
