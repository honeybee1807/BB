import type { Testimonial } from "@/lib/data/public";
import { SectionHeading } from "./section-heading";

export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="testimonials-heading" className="mx-auto max-w-[1280px] px-5 py-20 sm:px-8 lg:py-28">
      <SectionHeading id="testimonials-heading" title="What our guests say" centered />
      <ul className="mt-14 grid gap-12 md:grid-cols-3 md:gap-10">
        {items.map((t) => (
          <li key={t.id}>
            <figure className="flex h-full flex-col text-center">
              <span aria-hidden className="font-serif text-6xl leading-none text-gold">
                &ldquo;
              </span>
              <blockquote className="flex-1 font-serif text-[21px] leading-relaxed whitespace-pre-line text-navy">
                {t.quote}
              </blockquote>
              <figcaption className="mt-6 text-[13px] tracking-[0.08em] text-muted uppercase">
                <span className="text-ink">{t.guest_name}</span>
                {t.place && <>, {t.place}</>}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  );
}
