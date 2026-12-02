// The footer on every public page: links, contact details and copyright.

import { ArrowRight } from "lucide-react";
import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";
import { listRegions } from "@/lib/data/public";
import { contactLinks } from "@/lib/site";
import { ContactList } from "./contact-list";
import { Wave } from "./ornaments";
import { navLinks } from "./site-header";

// This year's number, for the copyright line.
async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

// One titled column of links.
function FooterLinks({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <div>
      <h2 className="font-serif text-[18.5px] leading-none text-gold uppercase 2xl:text-[24px]">{title}</h2>
      <ul className="mt-5 flex flex-col gap-3 text-[14px]">
        {links.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} className="hover:text-turquoise hover:underline hover:underline-offset-4">
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function SiteFooter() {
  const [links, regions] = await Promise.all([navLinks(), listRegions()]);
  const pages = [
    ...links.filter((l) => l.href !== "/" && l.href !== "/properties"),
    { href: "/privacy", label: "Privacy" },
  ];
  const stays = [
    { href: "/properties", label: "All properties" },
    ...regions.map((r) => ({ href: `/regions/${r.slug}`, label: r.name })),
  ];
  return (
    <footer>
      <Wave className="-mb-px text-teal" />
      <section aria-labelledby="footer-inquiry-heading" className="on-dark bg-teal text-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-8 px-5 py-12 sm:px-8 md:flex-row md:items-center md:justify-between lg:py-14 2xl:py-20">
          <div className="max-w-2xl">
            <h2
              id="footer-inquiry-heading"
              className="font-serif text-[22px] leading-tight sm:text-[25.5px] 2xl:text-[32.5px]"
            >
              Let us find your stay
            </h2>
            <p className="mt-4 text-[14px] leading-relaxed tracking-[0.02em]">
              Tell us where you would like to go, when, and who is coming. We read every inquiry personally and reply
              with homes that suit you.
            </p>
          </div>
          <Link href="/contact" className="btn-light shrink-0 self-start md:self-auto">
            Send an inquiry
            <ArrowRight aria-hidden strokeWidth={1.5} className="size-4" />
          </Link>
        </div>
      </section>

      <div className="on-dark bg-navy text-white">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 pt-12 pb-8 2xl:pt-16 2xl:pb-10 sm:px-8 md:grid-cols-3">
          <div>
            <h2 className="font-serif text-[18.5px] leading-none text-gold uppercase 2xl:text-[24px]">Contact us</h2>
            {contactLinks().length > 0 ? (
              <ContactList className="mt-5 text-[14px]" />
            ) : (
              <p className="mt-5 max-w-xs text-[14px] leading-relaxed">
                <Link href="/contact" className="underline decoration-turquoise underline-offset-4">
                  Send us an inquiry
                </Link>{" "}
                and we will reply by email or phone.
              </p>
            )}
          </div>
          <FooterLinks title="Stays" links={stays} />
          <FooterLinks title="About us" links={pages} />
        </div>

        <div className="mx-auto flex max-w-[1280px] flex-col items-center gap-6 px-5 pb-10 sm:px-8 md:flex-row md:justify-between">
          <p className="order-last text-[13px] md:order-first">
            &copy; <CurrentYear /> Bargain Breaks &middot; Website by Olideen Technologies
          </p>
          <Link href="/" className="rounded-xl bg-white p-3">
            <Image
              src="/images/logo.webp"
              alt="Bargain Breaks, home"
              width={956}
              height={650}
              sizes="140px"
              className="h-20 w-auto"
            />
          </Link>
          <span aria-hidden className="hidden w-[260px] md:block" />
        </div>
      </div>
    </footer>
  );
}
