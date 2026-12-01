// Public page /properties: every published home, with filters for region, estate, guests and halal.

import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { PropertyCard } from "@/components/site/property-card";
import { SectionHeading } from "@/components/site/section-heading";
import { listProperties, listRegions } from "@/lib/data/public";
import { plural } from "@/lib/format";
import { GUEST_OPTIONS, isFiltered, matchesFilters, parseFilters } from "@/lib/listing-filters";
import { staticPageMetadata } from "@/lib/seo";

// The filters are plain GET links and forms, so the page waits for its results instead of
// streaming them in. Streamed sections need JavaScript to appear.
export const instant = false;

export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata("/properties");
}

// A labelled dropdown with its arrow, used for each filter.
function Choice({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-navy">
        {label}
      </label>
      <div className="relative">
        {children}
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-navy"
        />
      </div>
    </div>
  );
}

const select =
  "h-12 w-full cursor-pointer appearance-none rounded-md border border-field bg-white pr-10 pl-4 text-[15px] text-ink transition-colors hover:border-navy";

// The filter form and the matching homes. Filters come from the web address, so a filtered view can be shared.
async function Listing({ searchParams }: { searchParams: PageProps<"/properties">["searchParams"] }) {
  const filters = parseFilters(await searchParams);
  const { halal, region, estate, guests } = filters;
  const [properties, regions] = await Promise.all([listProperties(), listRegions()]);

  const shown = properties.filter((p) => matchesFilters(p, filters));
  const filtered = isFiltered(filters);

  return (
    <>
      <form
        method="get"
        className="mt-10 grid items-end gap-4 rounded-card bg-mist p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-[1fr_1fr_1fr_auto_auto]"
      >
        <Choice id="filter-region" label="Region">
          <select id="filter-region" name="region" defaultValue={region} className={select}>
            <option value="">All regions</option>
            {regions.map((r) => (
              <option key={r.id} value={r.slug}>
                {r.name}
              </option>
            ))}
          </select>
        </Choice>
        <Choice id="filter-estate" label="Estate">
          <select id="filter-estate" name="estate" defaultValue={estate} className={select}>
            <option value="">All estates</option>
            {regions.map((r) =>
              r.estates.length > 0 ? (
                <optgroup key={r.id} label={r.name}>
                  {r.estates.map((e) => (
                    <option key={e.id} value={e.slug}>
                      {e.name}
                    </option>
                  ))}
                </optgroup>
              ) : null,
            )}
          </select>
        </Choice>
        <Choice id="filter-guests" label="Sleeps at least">
          <select id="filter-guests" name="guests" defaultValue={guests || ""} className={select}>
            <option value="">Any number of guests</option>
            {GUEST_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n} guests
              </option>
            ))}
          </select>
        </Choice>
        <label
          htmlFor="filter-halal"
          className="flex h-12 cursor-pointer items-center gap-3 rounded-md border border-field bg-white px-4 text-[15px] whitespace-nowrap text-ink transition-colors hover:border-navy has-checked:border-teal has-checked:bg-teal-light"
        >
          <input
            id="filter-halal"
            type="checkbox"
            name="halal"
            value="1"
            defaultChecked={halal}
            className="size-[18px] shrink-0 cursor-pointer accent-teal"
          />
          Halal accommodation only
        </label>
        <div className="flex items-center gap-4">
          <button type="submit" className="btn h-12 w-full sm:w-auto">
            Show homes
          </button>
          {filtered && (
            <Link href="/properties" className="text-sm whitespace-nowrap text-navy underline underline-offset-4">
              Clear
            </Link>
          )}
        </div>
      </form>

      <p className="mt-8 text-sm text-muted" role="status">
        {plural(shown.length, "home", "homes")}
        {filtered ? " match your choices" : ""}
      </p>

      {shown.length > 0 ? (
        <ul className="mt-6 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((p) => (
            <li key={p.id}>
              <PropertyCard property={p} headingLevel={2} />
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6 bg-mist px-6 py-10 text-center text-muted">
          {filtered ? (
            <>
              <p>No properties match those choices.</p>
              <Link href="/properties" className="mt-3 inline-block text-navy underline underline-offset-4">
                Show all homes
              </Link>
            </>
          ) : (
            <p>{"New homes are being added. Send us an inquiry and we'll suggest something that suits you."}</p>
          )}
        </div>
      )}
    </>
  );
}

export default function PropertiesPage({ searchParams }: PageProps<"/properties">) {
  return (
    <div className="mx-auto max-w-[1280px] px-5 py-14 sm:px-8 lg:py-20">
      <SectionHeading level={1} title="Our properties" />
      <p className="mt-5 max-w-2xl text-[14px] leading-relaxed text-muted">
        Holiday homes and resorts from the coast to the mountains. Look for the halal accommodation badge, or filter for
        it below.
      </p>
      <Listing searchParams={searchParams} />
    </div>
  );
}
