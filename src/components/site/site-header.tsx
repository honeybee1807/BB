import { Search } from "lucide-react";
import Link from "next/link";
import { listPosts } from "@/lib/data/public";
import { SiteNav, type NavLink } from "./site-nav";

export async function navLinks(): Promise<NavLink[]> {
  const posts = await listPosts();
  return [
    { href: "/", label: "Home" },
    { href: "/properties", label: "Properties" },
    { href: "/about", label: "About" },
    ...(posts.length > 0 ? [{ href: "/journal", label: "Journal" }] : []),
    { href: "/contact", label: "Contact" },
  ];
}

export async function SiteHeader() {
  const links = await navLinks();
  // Home and Properties are covered by the wordmark and the button
  const quick = links.filter((l) => l.href !== "/" && l.href !== "/properties");
  return (
    <header className="on-dark sticky top-0 z-30 bg-teal text-white shadow-[0_6px_18px_-10px_rgb(0_0_0/0.35)]">
      <div className="relative mx-auto flex h-[76px] max-w-[1440px] items-center gap-4 px-4 sm:gap-6 sm:px-8">
        <SiteNav links={links} />
        <Link href="/" className="shrink-0">
          <span className="font-serif text-[22px] leading-none tracking-[0.04em] sm:text-[26px]">Bargain Breaks</span>
          <span className="sr-only">, home</span>
        </Link>
        <nav aria-label="Quick links" className="ml-auto hidden lg:block">
          <ul className="flex items-center gap-8 text-[15px] tracking-[0.08em]">
            {quick.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className="hover:underline hover:underline-offset-4">
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link
          href="/properties"
          className="ml-auto hidden h-11 items-center gap-2.5 rounded-md bg-white px-5 text-[15px] tracking-[0.06em] text-navy transition-colors duration-150 hover:bg-frost sm:flex lg:ml-0"
        >
          <Search aria-hidden strokeWidth={1.5} className="size-4" />
          Find a stay
        </Link>
      </div>
    </header>
  );
}
