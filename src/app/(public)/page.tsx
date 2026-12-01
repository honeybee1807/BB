// Public homepage (/): every section of the front page, top to bottom.

import { ArrowRight, Plus, Search } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Carousel } from "@/components/site/carousel";
import { Wave } from "@/components/site/ornaments";
import { InquiryCard } from "@/components/site/inquiry-form";
import { JsonLd } from "@/components/site/json-ld";
import { PostCard } from "@/components/site/post-card";
import { PropertyCard } from "@/components/site/property-card";
import { SectionHeading } from "@/components/site/section-heading";
import { Testimonials } from "@/components/site/testimonials";
import { TrustPoints } from "@/components/site/trust-points";
import { featuredProperties, listPosts, listRegions, visibleTestimonials } from "@/lib/data/public";
import { publicEnv } from "@/lib/env";
import { absoluteUrl, staticPageMetadata } from "@/lib/seo";
import { organizationContact } from "@/lib/site";
import { publicImageUrl } from "@/lib/storage";

export function generateMetadata(): Promise<Metadata> {
  return staticPageMetadata("/");
}

// Fixed photos for the home page. Replace a file in public/images with one of the same name to change it.
const PHOTOS = {
  hero: "/images/hero.webp",
  halal: "/images/home/halal.webp",
  founder: "/images/home/founder.webp",
  spotlight: "/images/home/spotlight.webp",
  band: "/images/home/band.webp",
};

// Each one is a ready-made filter on the properties page.
const COLLECTIONS = [
  {
    title: "Halal stays",
    text: "Homes that offer halal accommodation, with what that means set out on each one.",
    href: "/properties?halal=1",
    photo: "/images/home/collection-halal.webp",
  },
  {
    title: "Family homes",
    text: "Room for the whole family, with space for six guests or more.",
    href: "/properties?guests=6",
    photo: "/images/home/collection-family.webp",
  },
  {
    title: "Big groups",
    text: "Larger homes and resorts for ten or more, for reunions and extended family breaks.",
    href: "/properties?guests=10",
    photo: "/images/home/collection-groups.webp",
  },
  {
    title: "Every home",
    text: "Our whole collection of holiday homes and resorts, from the coast to the mountains.",
    href: "/properties",
    photo: "/images/home/collection-all.webp",
  },
];

// Answers are taken from the about, contact and privacy pages so they never disagree.
const QUESTIONS = [
  {
    q: "Can I book instantly?",
    a: "No. When you send an inquiry, a real person reads it, checks the dates with the home and comes back to you. It takes a little longer, but it means no double-bookings and no surprises.",
  },
  {
    q: "What does halal accommodation mean here?",
    a: "We note clearly which homes offer halal accommodation and what that means at each home. Look for the halal accommodation badge, then read the halal details on the property page.",
  },
  {
    q: "What should I put in my inquiry?",
    a: "Tell us your dates, how many people are coming and anything you need, such as halal accommodation, a ground-floor room or space for a cot. If you have a home in mind, say so in your message.",
  },
  {
    q: "How will you get back to me?",
    a: "We read every inquiry personally, check availability with the home and reply by email or phone. Nothing is booked until we have spoken to you.",
  },
  {
    q: "What do you do with my details?",
    a: "We use your details only to answer your inquiry, check availability with the home and arrange your stay. We do not sell your information, and we do not add you to a mailing list.",
  },
];

// Card width in the sideways-scrolling rows, by screen size.
const cardWidth = "w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[30%] xl:w-[23%]";

export default async function HomePage() {
  // Everything the page shows, loaded at the same time.
  const [featured, regions, posts, testimonials] = await Promise.all([
    featuredProperties(8),
    listRegions(),
    listPosts(),
    visibleTestimonials(),
  ]);
  const spotlight = regions[0];
  // The two photo-and-text sections. Edit their wording here.
  const spreads = [
    {
      id: "halal-heading",
      title: "Halal-conscious holidays",
      photo: PHOTOS.halal,
      text: [
        "We note clearly which homes offer halal accommodation and what that means at each one, so you know before you arrive.",
        "There is no instant booking. A real person reads every inquiry, checks the dates with the home and comes back to you.",
      ],
      link: { href: "/properties?halal=1", label: "See halal stays" },
    },
    {
      id: "founder-heading",
      title: "Chosen by Naseema",
      photo: PHOTOS.founder,
      text: [
        "Naseema and her team choose every property themselves. We look for comfortable, well-kept homes where families can relax.",
        "Tell us where you would like to go, when, and who is coming. We will help you find the right stay.",
      ],
      link: { href: "/about", label: "About us" },
    },
  ];

  return (
    <>
      {/* Business details for Google, not shown on the page. */}
      <JsonLd
        data={{
          "@type": "Organization",
          name: "Bargain Breaks",
          url: absoluteUrl("/"),
          description: "Halal-conscious holiday homes and resorts in South Africa, each one personally reviewed.",
          ...organizationContact(),
        }}
      />

      {/* Hero: the big photo with the headline and the two main buttons. */}
      <section
        aria-labelledby="hero-heading"
        className="on-dark relative flex min-h-[max(440px,70svh)] 2xl:min-h-[max(520px,calc(100svh-76px))] items-center overflow-hidden bg-navy-deep"
      >
        <Image src={PHOTOS.hero} alt="" fill preload sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-navy/25 via-navy/30 to-navy/55" />
        <div className="relative mx-auto max-w-4xl px-5 py-20 text-center text-white sm:px-8">
          <p className="font-serif text-base tracking-[0.04em] uppercase sm:text-lg 2xl:text-[18.5px]">
            Halal-conscious holiday homes
          </p>
          <h1
            id="hero-heading"
            className="mt-5 font-serif text-[clamp(2.1rem,1.2rem+3vw,3.6rem)] 2xl:text-[4.6rem] leading-[1.02]"
          >
            Coast to mountain.
          </h1>
          <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed tracking-[0.02em] sm:text-lg 2xl:text-xl">
            Exceptional stays. Cherished memories. Handpicked holiday homes and resorts in South Africa, each one
            personally checked.
          </p>
          <div className="mt-10 flex flex-col justify-center gap-4 sm:flex-row sm:gap-6">
            <Link href="/properties" className="btn-glass py-3.5 text-base sm:min-w-56 2xl:py-4 2xl:text-lg">
              <Search aria-hidden strokeWidth={1.5} className="size-5" />
              Find a stay
            </Link>
            <Link
              href="#inquiry"
              className="btn border border-white/80 py-3.5 text-base sm:min-w-64 2xl:py-4 2xl:text-lg"
            >
              Let us find your stay
            </Link>
          </div>
        </div>
        <Wave className="absolute inset-x-0 -bottom-px text-paper" />
      </section>

      {/* Regions: a card for each region, linking to its page. */}
      {regions.length > 0 && (
        <section aria-labelledby="regions-heading" className="py-14 lg:py-20 2xl:py-28">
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
          <div className="mt-10 2xl:mt-12">
            <Carousel label="Regions">
              {regions.map((r) => (
                <li key={r.id} className={cardWidth}>
                  <Link href={`/regions/${r.slug}`} className="group block">
                    <div className="relative aspect-square overflow-hidden rounded-md bg-mist shadow-[0_12px_28px_-16px_rgb(0_0_0/0.5)]">
                      <Image
                        src={
                          r.hero_image_path ? publicImageUrl("property-photos", r.hero_image_path) : PHOTOS.spotlight
                        }
                        alt=""
                        fill
                        unoptimized
                        className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </div>
                    <h3 className="mt-7 font-serif text-[24px] leading-none text-navy 2xl:text-[34px]">{r.name}</h3>
                    {r.description && (
                      <p className="mt-4 line-clamp-3 text-[14px] leading-relaxed text-ink">{r.description}</p>
                    )}
                    <span className="mt-3 inline-block text-[14px] text-ink underline underline-offset-4 decoration-turquoise group-hover:text-link">
                      Explore {r.name}
                    </span>
                  </Link>
                </li>
              ))}
            </Carousel>
          </div>
        </section>
      )}

      {/* Two photo-and-text spreads: halal-conscious holidays, and chosen by Naseema. */}
      {spreads.map((s, i) => (
        <section key={s.id} aria-labelledby={s.id} className="grid bg-mist md:grid-cols-2">
          <div className={`relative min-h-[272px] md:min-h-[357px] 2xl:min-h-[476px] ${i % 2 ? "md:order-last" : ""}`}>
            <Image src={s.photo} alt="" fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
          <div className="flex items-center px-5 py-14 sm:px-12 lg:px-16 2xl:px-24">
            <div className="flex max-w-xl flex-col gap-4 text-[14px] leading-[1.8] tracking-[0.01em] text-ink">
              <h2
                id={s.id}
                className="mb-2 font-serif text-[24px] leading-tight text-navy sm:text-[29px] 2xl:text-[39px]"
              >
                {s.title}
              </h2>
              {s.text.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <Link href={s.link.href} className="btn mt-4 self-start">
                {s.link.label}
              </Link>
            </div>
          </div>
        </section>
      ))}

      {/* Collections: ready-made filtered views of the homes, such as halal stays or large groups. */}
      <section aria-labelledby="collections-heading" className="py-14 lg:py-20 2xl:py-28">
        <div className="px-5 sm:px-8">
          <SectionHeading id="collections-heading" title="Find a stay that suits you" centered>
            <p>Start with the kind of stay you have in mind. Each one opens our homes already filtered for you.</p>
          </SectionHeading>
        </div>
        <div className="mt-10 2xl:mt-12">
          <Carousel label="Collections">
            {COLLECTIONS.map((c) => (
              <li key={c.title} className={cardWidth}>
                <Link href={c.href} className="group block">
                  <div className="relative aspect-square overflow-hidden rounded-md bg-mist shadow-[0_12px_28px_-16px_rgb(0_0_0/0.5)]">
                    <Image
                      src={c.photo}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 23vw, (min-width: 640px) 44vw, 78vw"
                      className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <h3 className="mt-7 font-serif text-[20.5px] leading-none text-navy 2xl:text-[27px]">{c.title}</h3>
                  <p className="mt-4 text-[14px] leading-relaxed text-ink">
                    {c.text}{" "}
                    <span className="underline underline-offset-4 decoration-turquoise group-hover:text-link">
                      See {c.title.toLowerCase()}
                    </span>
                  </p>
                </Link>
              </li>
            ))}
          </Carousel>
        </div>
      </section>

      {/* Featured homes: hand-picked homes first, then recently updated ones, in a sideways-scrolling row. */}
      <section aria-labelledby="featured-heading" className="border-t border-line py-14 lg:py-20 2xl:py-28">
        <div className="px-5 sm:px-8">
          <SectionHeading id="featured-heading" title="Featured properties" centered>
            <p>
              A few of our favourite homes for families looking for halal accommodation, from the coast to the
              mountains.
            </p>
            <Link
              href="/properties"
              className="mt-5 inline-flex items-center gap-2 text-[14px] text-navy underline underline-offset-4 hover:text-link"
            >
              View all properties
              <ArrowRight aria-hidden strokeWidth={1.5} className="size-4" />
            </Link>
          </SectionHeading>
        </div>
        {featured.length > 0 ? (
          <div className="mt-10 2xl:mt-12">
            <Carousel label="Featured properties">
              {featured.map((property) => (
                <li key={property.id} className={cardWidth}>
                  <PropertyCard property={property} />
                </li>
              ))}
            </Carousel>
          </div>
        ) : (
          <p className="mx-auto mt-10 2xl:mt-12 max-w-xl px-5 text-center text-muted">
            New homes are being added. Send us an inquiry and we&apos;ll suggest something that suits you.
          </p>
        )}
      </section>

      {/* Spotlight: a large photo feature on the first region. */}
      {spotlight && (
        <section aria-labelledby="spotlight-heading" className="mx-auto max-w-[1280px] sm:px-8">
          <div className="relative aspect-[16/9] sm:aspect-[21/9]">
            <Image
              src={
                spotlight.hero_image_path
                  ? publicImageUrl("property-photos", spotlight.hero_image_path)
                  : PHOTOS.spotlight
              }
              alt=""
              fill
              unoptimized={Boolean(spotlight.hero_image_path)}
              sizes="(min-width: 1280px) 1216px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="bg-mist px-5 py-14 text-center sm:px-12 lg:py-20">
            <p className="font-serif text-base tracking-[0.04em] text-muted uppercase 2xl:text-lg">In the spotlight</p>
            <h2
              id="spotlight-heading"
              className="mt-3 font-serif text-[24px] leading-tight text-navy sm:text-[29px] 2xl:text-[39px]"
            >
              {spotlight.name}
            </h2>
            {spotlight.description && (
              <p className="mx-auto mt-6 max-w-2xl text-[14px] leading-[1.8] text-ink">{spotlight.description}</p>
            )}
            <Link href={`/regions/${spotlight.slug}`} className="btn mt-8">
              Explore {spotlight.name}
            </Link>
          </div>
        </section>
      )}

      {/* Trust points: three short reasons to book with Bargain Breaks. */}
      <section aria-labelledby="trust-heading" className="px-5 py-14 sm:px-8 lg:py-16 2xl:py-24">
        <h2 id="trust-heading" className="sr-only">
          Why book with us
        </h2>
        <TrustPoints className="mx-auto max-w-[1180px] md:grid-cols-3 md:divide-x md:divide-y-0" />
      </section>

      {/* Photo band with a call to action. */}
      <section
        aria-labelledby="band-heading"
        className="on-dark relative flex min-h-[289px] items-center justify-center 2xl:min-h-[374px] overflow-hidden"
      >
        <Image src={PHOTOS.band} alt="" fill sizes="100vw" className="object-cover" />
        <div aria-hidden className="absolute inset-0 bg-navy/55" />
        <div className="relative max-w-2xl px-5 py-20 text-center text-white">
          <h2 id="band-heading" className="font-serif text-[24px] leading-tight sm:text-[32.5px] 2xl:text-[44px]">
            Planning a family break?
          </h2>
          <p className="mt-5 text-[14px] leading-[1.8] tracking-[0.02em]">
            Tell us your dates and who is coming. We will check availability with the homes that suit you and come back
            to you personally.
          </p>
          <Link href="#inquiry" className="btn-glass mt-8">
            Send an inquiry
          </Link>
        </div>
      </section>

      {/* The inquiry form. Buttons elsewhere on the page jump here (#inquiry). */}
      <section id="inquiry" aria-label="Send an inquiry" className="scroll-mt-16 2xl:scroll-mt-[76px] bg-mist">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-20 lg:py-28">
          <div className="max-w-xl lg:pt-10">
            <p className="font-serif text-base tracking-[0.04em] text-muted uppercase 2xl:text-lg">Plan your stay</p>
            <p className="mt-3 font-serif text-[24px] leading-tight text-navy sm:text-[29px] 2xl:text-[39px]">
              Let us find your stay
            </p>
            <p className="mt-6 text-[14px] leading-[1.8] text-ink">
              Tell us your dates, how many people are coming and anything you need, such as halal accommodation, a
              ground-floor room or space for a cot. We read every inquiry personally and reply by email or phone.
            </p>
          </div>
          <InquiryCard siteKey={publicEnv.turnstileSiteKey} />
        </div>
      </section>

      {/* Guest testimonials; the section only appears once one is marked visible. */}
      <Testimonials items={testimonials} />

      {/* Questions and answers. */}
      <section aria-labelledby="faq-heading" className="border-t border-line px-5 py-20 sm:px-8 lg:py-28">
        <div className="text-center">
          <p className="font-serif text-base tracking-[0.04em] text-muted uppercase 2xl:text-lg">Good to know</p>
          <h2
            id="faq-heading"
            className="mt-3 font-serif text-[24px] leading-tight text-navy sm:text-[29px] 2xl:text-[39px]"
          >
            Frequently asked questions
          </h2>
        </div>
        <div className="mx-auto mt-10 2xl:mt-12 max-w-4xl border-t border-line">
          {QUESTIONS.map(({ q, a }) => (
            <details key={q} className="group border-b border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 px-2 py-5 font-serif text-[16px] text-navy 2xl:py-7 2xl:text-[18.5px] sm:px-6 [&::-webkit-details-marker]:hidden">
                {q}
                <Plus
                  aria-hidden
                  strokeWidth={1.25}
                  className="size-7 shrink-0 transition-transform duration-150 group-open:rotate-45"
                />
              </summary>
              <p className="px-2 pb-8 text-[14px] leading-[1.8] text-ink sm:px-10">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Latest journal posts, shown once there is at least one. */}
      {posts.length > 0 && (
        <section aria-labelledby="journal-heading" className="bg-mist py-14 lg:py-20 2xl:py-28">
          <div className="px-5 sm:px-8">
            <SectionHeading id="journal-heading" title="From the journal" centered>
              <p>Travel ideas, local tips and guides to halal-friendly holidays in South Africa.</p>
            </SectionHeading>
          </div>
          <div className="mx-auto mt-10 2xl:mt-12 max-w-[1440px]">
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
