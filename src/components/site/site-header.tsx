// The header on every public page: logo, menu and quick links.

import { Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { listPosts } from "@/lib/data/public";
import { SiteNav, type NavLink } from "./site-nav";

// The menu's links. Blog only appears once a post is published.
export async function navLinks(): Promise<NavLink[]> {
  const posts = await listPosts();
  return [
    { href: "/", label: "Home" },
    { href: "/properties", label: "Properties" },
    { href: "/about", label: "About" },
    ...(posts.length > 0 ? [{ href: "/blog", label: "Blog" }] : []),
    { href: "/contact", label: "Contact" },
  ];
}

export async function SiteHeader() {
  const links = await navLinks();
  // Home and Properties are covered by the wordmark and the button
  const quick = links.filter((l) => l.href !== "/" && l.href !== "/properties");
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/95 text-navy backdrop-blur-sm">
      <div className="relative mx-auto flex h-20 2xl:h-24 max-w-[1440px] items-center gap-4 px-4 sm:gap-6 sm:px-8">
        <SiteNav links={links} quick={quick} />
        <Link href="/" className="order-2 shrink-0">
          <Image
            src="/images/logo.webp"
            alt="Bargain Breaks, home"
            width={956}
            height={650}
            preload
            sizes="128px"
            className="h-[68px] w-auto 2xl:h-[84px]"
          />
        </Link>
        <Link
          href="/properties"
          className="btn order-4 ml-auto hidden h-10 px-4 text-sm 2xl:h-11 2xl:px-5 2xl:text-[14px] tracking-[0.04em] sm:inline-flex lg:ml-0"
        >
          <Search aria-hidden strokeWidth={1.5} className="size-4" />
          Find a stay
        </Link>
      </div>
    </header>
  );
}
