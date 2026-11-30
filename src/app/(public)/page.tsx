import { existsSync } from "node:fs";
import { join } from "node:path";
import { ArrowRight, Search } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Carousel } from "@/components/site/carousel";
import { InquiryCard } from "@/components/site/inquiry-form";
import { JsonLd } from "@/components/site/json-ld";
import { PostCard } from "@/components/site/post-card";
import { PropertyCard } from "@/components/site/property-card";
import { SectionHeading } from "@/components/site/section-heading";
import { Testimonials } from "@/components/site/testimonials";
import { TrustPoints } from "@/components/site/trust-points";
import {
  featuredProperties,
  listPosts,
  listRegions,
  visibleTestimonials,
  type PropertySummary,
} from "@/lib/data/public";
import { publicEnv } from "@/lib/env";
import { absoluteUrl, staticPageMetadata } from "@/lib/seo";
import { organizationContact } from "@/lib/site";
import { publicImageUrl } from "@/lib/storage";

// Checked at build time. Drop the real photo in public/images and it replaces the featured home's photo.
const hasHeroPhoto = existsSync(join(process.cwd(), "public", "images", "hero.webp"));

export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata("/");
}

function coverUrl(property: PropertySummary | undefined): string | null {
  return property?.cover ? publicImageUrl("property-photos", property.cover.storage_path) : null;
}

function Hero({ photo }: { photo: string | null }) {
  const src = hasHeroPhoto ? "/images/hero.webp" : photo;
  return (
    <section
      aria-labelledby="hero-heading"
      className="on-dark relative flex min-h-[max(520px,calc(100svh-76px))] items-center overflow-hidden bg-navy-deep"
    >
      {src ? (
        <Image src={src} alt="" fill preload unoptimized={!hasHeroPhoto} sizes="100vw" className="object-cover" />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-linear-to-br from-teal via-navy-hover to-navy-deep" />
      )}
      <div aria-hidden className="absolute inset-0 bg-black/35" />
      <div className="relative mx-auto max-w-4xl px-5 py-20 text-center text-white sm:px-8">
        <p className="font-serif text-lg tracking-[0.04em] uppercase sm:text-[22px]">Halal-conscious holiday homes</p>
        <h1 id="hero-heading" className="mt-5 font-serif text-[clamp(3rem,1.6rem+5vw,5.6rem)] leading-[1.02]">
          Coast to mountain.
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-[17px] leading-relaxed tracking-[0.02em] sm:text-xl">
          Exceptional stays. Cherished memories. Handpicked holiday homes and resorts in South Africa, each one
          personally checked.
        </p>
        <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row sm:gap-6">
          <Link href="/properties" className="btn-glass py-4 text-lg sm:min-w-64">
            <Search aria-hidden strokeWidth={1.5} className="size-5" />
            Find a stay
          </Link>
          <Link href="#inquiry" className="btn border border-white/80 py-4 text-lg sm:min-w-72">
            Let us find your stay
          </Link>
        </div>
      </div>
    </section>
  );
}

export default async function HomePage() {
  const [featured, regions, posts, testimonials] = await Promise.all([
    featuredProperties(8),
    listRegions(),
    listPosts(),
    visibleTestimonials(),
  ]);
  const regionPhoto = regions.find((r) => r.hero_image_path)?.hero_image_path;
  const spreadPhoto = coverUrl(featured[1]) ?? (regionPhoto ? publicImageUrl("property-photos", regionPhoto) : null);
  return (
    <>
      <JsonLd
        data={{
          "@type": "Organization",
          name: "Bargain Breaks",
          url: absoluteUrl("/"),
          description: "Halal-conscious holiday homes and resorts in South Africa, each one personally reviewed.",
          ...organizationContact(),
        }}
      />
      <Hero photo={coverUrl(featured[0])} />

      {regions.length > 0 && (
        <section aria-labelledby="regions-heading" className="py-20 lg:py-28">
          <div className="px-5 sm:px-8">
            <SectionHeading id="regions-heading" title="Handpicked, from the coast to the mountains" centered>
              <p>
                Bargain Breaks is a small, personal collection of holiday homes and resorts in South Africa. Naseema and
                her team choose every property themselves, looking for comfortable, well-kept homes where families can
                relax.
              </p>
              <p className="mt-4">
                Not sure where to start? Tell us your dates and who is coming, and we will suggest homes that suit you.
              </p>
            </SectionHeading>
          </div>
          <div className="mt-12">
            <Carousel label="Regions">
              {regions.map((r) => (
                <li key={r.id} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[30%] xl:w-[23%]">
                  <Link href={`/regions/${r.slug}`} className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-md bg-mist shadow-[0_12px_28px_-16px_rgb(0_0_0/0.5)]">
                      {r.hero_image_path ? (
                        <Image
                          src={publicImageUrl("property-photos", r.hero_image_path)}
                          alt=""
                          fill
                          unoptimized
                          className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                        />
                      ) : (
                        <div aria-hidden className="absolute inset-0 bg-linear-to-br from-teal/40 via-mist to-sand" />
                      )}
                    </div>
                    <h3 className="mt-7 font-serif text-[40px] leading-none text-navy">{r.name}</h3>
                    {r.description && (
                      <p className="mt-4 line-clamp-3 text-[15px] leading-relaxed text-ink">{r.description}</p>
                    )}
                    <span className="mt-3 inline-block text-[15px] text-ink underline underline-offset-4 group-hover:text-teal">
                      Explore {r.name}
                    </span>
                  </Link>
                </li>
              ))}
            </Carousel>
          </div>
        </section>
      )}

      <section aria-labelledby="halal-heading" className="grid bg-mist md:grid-cols-2">
        <div className="relative min-h-[320px] md:min-h-[560px]">
          {spreadPhoto ? (
            <Image src={spreadPhoto} alt="" fill unoptimized sizes="50vw" className="object-cover" />
          ) : (
            <div aria-hidden className="absolute inset-0 bg-linear-to-br from-teal/50 via-sand to-mist" />
          )}
        </div>
        <div className="flex items-center px-5 py-14 sm:px-12 lg:px-24">
          <div className="flex max-w-xl flex-col gap-4 text-[15px] leading-[1.8] tracking-[0.01em] text-ink">
            <h2 id="halal-heading" className="mb-2 font-serif text-[36px] leading-tight text-navy sm:text-[46px]">
              Halal-conscious holidays
            </h2>
            <p>
              We note clearly which homes offer halal accommodation and what that means at each one, so you know before
              you arrive.
            </p>
            <p>
              There is no instant booking. A real person reads every inquiry, checks the dates with the home and comes
              back to you. It takes a little longer, but it means no double-bookings and no surprises.
            </p>
            <Link href="/about" className="btn mt-4 self-start">
              About us
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="featured-heading" className="py-20 lg:py-28">
        <div className="px-5 sm:px-8">
          <SectionHeading id="featured-heading" title="Featured properties" centered>
            <p>
              A few of our favourite homes for families looking for halal accommodation, from the coast to the
              mountains.
            </p>
            <Link
              href="/properties"
              className="mt-5 inline-flex items-center gap-2 text-[15px] text-navy underline underline-offset-4 hover:text-teal"
            >
              View all properties
              <ArrowRight aria-hidden strokeWidth={1.5} className="size-4" />
            </Link>
          </SectionHeading>
        </div>
        {featured.length > 0 ? (
          <div className="mt-12">
            <Carousel label="Featured properties">
              {featured.map((property) => (
                <li key={property.id} className="w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[30%] xl:w-[23%]">
                  <PropertyCard property={property} />
                </li>
              ))}
            </Carousel>
          </div>
        ) : (
          <p className="mx-auto mt-12 max-w-xl px-5 text-center text-muted">
            New homes are being added. Send us an inquiry and we&apos;ll suggest something that suits you.
          </p>
        )}
      </section>

      <section aria-labelledby="trust-heading" className="border-t border-line px-5 py-20 sm:px-8 lg:py-24">
        <h2 id="trust-heading" className="sr-only">
          Why book with us
        </h2>
        <TrustPoints className="mx-auto max-w-[1180px] md:grid-cols-3 md:divide-x md:divide-y-0" />
      </section>

      <section id="inquiry" aria-label="Send an inquiry" className="scroll-mt-[76px] bg-mist">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-20 lg:py-28">
          <div className="max-w-xl lg:pt-10">
            <p className="font-serif text-lg tracking-[0.04em] text-muted uppercase">Plan your stay</p>
            <p className="mt-3 font-serif text-[36px] leading-tight text-navy sm:text-[46px]">Let us find your stay</p>
            <p className="mt-6 text-[15px] leading-[1.8] text-ink">
              Tell us your dates, how many people are coming and anything you need, such as halal accommodation, a
              ground-floor room or space for a cot. We read every inquiry personally and reply by email or phone.
            </p>
          </div>
          <InquiryCard siteKey={publicEnv.turnstileSiteKey} />
        </div>
      </section>

      <Testimonials items={testimonials} />

      {posts.length > 0 && (
        <section aria-labelledby="journal-heading" className="bg-mist py-20 lg:py-28">
          <div className="px-5 sm:px-8">
            <SectionHeading id="journal-heading" title="From the journal" centered>
              <p>Travel ideas, local tips and guides to halal-friendly holidays in South Africa.</p>
            </SectionHeading>
          </div>
          <div className="mx-auto mt-12 max-w-[1440px]">
            <Carousel label="Journal stories">
              {posts.slice(0, 6).map((post) => (
                <li key={post.id} className="w-[86%] shrink-0 snap-start sm:w-[60%] lg:w-[calc(50%-18px)]">
                  <PostCard post={post} />
                </li>
              ))}
            </Carousel>
          </div>
        </section>
      )}
    </>
  );
}
