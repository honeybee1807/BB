// The title band at the top of each admin page, with today's weekday.

import { ArrowRight } from "lucide-react";
import { formatLongDate, todayInSast } from "@/lib/format";
import { Arch } from "@/components/site/ornaments";
import { outlineButton } from "./card";

const WEEKDAY = new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", weekday: "long" });

// A white band across the top of the page, as wide as the content area, edged in gold.
export function PageHeader({ title, description }: { title: string; description?: string }) {
  const today = todayInSast();
  return (
    <header className="-mx-4 mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-gold/50 bg-white px-4 py-6 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 lg:py-6 2xl:-mx-12 2xl:mb-8 2xl:px-12 2xl:py-8">
      <div className="min-w-0">
        <Arch className="mb-2 h-5 w-9" />
        <h1 className="font-serif text-[24px] leading-tight text-navy sm:text-[27px] 2xl:text-[35.5px]">{title}</h1>
        <p className="mt-1 text-sm text-muted">
          {description ?? `${WEEKDAY.format(new Date(`${today}T12:00:00+02:00`))}, ${formatLongDate(today)}`}
        </p>
      </div>
      <a href="/" target="_blank" rel="noopener" className={`${outlineButton} 2xl:h-12 2xl:px-5`}>
        View public site
        <ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </header>
  );
}
