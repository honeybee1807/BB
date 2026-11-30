"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type NavLink = { href: string; label: string };

function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// The menu button, its panel and the quick links. The panel drops below the header at every width.
export function SiteNav({ links, quick }: { links: NavLink[]; quick: NavLink[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedOn, setOpenedOn] = useState(pathname);
  const button = useRef<HTMLButtonElement>(null);

  // close the panel after navigating
  if (open && openedOn !== pathname) setOpen(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => {
          setOpenedOn(pathname);
          setOpen((v) => !v);
        }}
        className="order-1 flex h-10 items-center gap-2.5 rounded-md border border-navy/70 px-3.5 text-sm tracking-[0.08em] text-navy transition-colors duration-150 hover:border-teal hover:text-link sm:px-4"
      >
        {open ? (
          <X aria-hidden strokeWidth={1.5} className="size-5" />
        ) : (
          <Menu aria-hidden strokeWidth={1.5} className="size-5" />
        )}
        Menu
      </button>

      <nav
        id="site-menu"
        aria-label="Main"
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 border-b border-line bg-paper shadow-lg"
      >
        <ul className="mx-auto grid max-w-[1280px] px-5 py-4 sm:grid-cols-2 sm:gap-x-12 sm:px-8 sm:py-8 lg:grid-cols-3">
          {links.map(({ href, label }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={href} className="border-b border-line">
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  onClick={() => setOpen(false)}
                  className={`block py-3.5 font-serif text-xl text-navy hover:text-link ${current ? "text-link underline decoration-turquoise decoration-1 underline-offset-8" : ""}`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <nav aria-label="Quick links" className="order-3 ml-auto hidden lg:block">
        <ul className="flex items-center gap-7 text-sm tracking-[0.08em] 2xl:text-[15px]">
          {quick.map(({ href, label }) => {
            const current = isCurrent(pathname, href);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={current ? "page" : undefined}
                  className={`border-b-2 pb-1 transition-colors duration-150 hover:border-turquoise hover:text-link ${
                    current ? "border-teal text-link" : "border-transparent"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
