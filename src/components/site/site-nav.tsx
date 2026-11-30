"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

export type NavLink = { href: string; label: string };

type ListProps = { links: NavLink[]; panel?: boolean; onPick?: () => void };

function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

function List({ links, pathname, panel, onPick }: ListProps & { pathname: string }) {
  return (
    <ul className={panel ? "mx-auto flex max-w-[1280px] flex-col px-5 py-3 sm:px-8" : "flex items-center gap-12"}>
      {links.map(({ href, label }) => {
        const current = isCurrent(pathname, href);
        return panel ? (
          <li key={href} className="border-b border-line last:border-0">
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              onClick={onPick}
              className={`block py-4 font-serif text-xl text-navy ${current ? "underline decoration-2 underline-offset-8" : ""}`}
            >
              {label}
            </Link>
          </li>
        ) : (
          <li key={href}>
            <Link
              href={href}
              aria-current={current ? "page" : undefined}
              className={`border-b-2 pt-[6px] pb-1 font-serif text-[17px] text-navy transition-colors duration-150 hover:border-navy/40 ${
                current ? "border-navy" : "border-transparent"
              }`}
            >
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function CurrentList({ onNavigate, ...props }: ListProps & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const seen = useRef(pathname);

  useEffect(() => {
    if (seen.current === pathname) return;
    seen.current = pathname;
    onNavigate?.();
  }, [pathname, onNavigate]);

  return <List {...props} pathname={pathname} />;
}

export function SiteNav({ links }: { links: NavLink[] }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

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

  // The path is unknown while a home or post published after the build prerenders, so only the
  // link lists wait for it; the menu button stays outside and works from the first tap.
  return (
    <>
      <nav aria-label="Main" className="hidden min-[900px]:block">
        <Suspense fallback={<List links={links} pathname="" />}>
          <CurrentList links={links} />
        </Suspense>
      </nav>

      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((v) => !v)}
        className="-mr-2 flex items-center gap-2 p-2 text-sm font-semibold tracking-[0.14em] text-navy uppercase min-[900px]:hidden"
      >
        {open ? (
          <X aria-hidden strokeWidth={1.5} className="size-6" />
        ) : (
          <Menu aria-hidden strokeWidth={1.5} className="size-6" />
        )}
        Menu
      </button>

      <nav
        id="site-menu"
        aria-label="Main"
        hidden={!open}
        className="absolute inset-x-0 top-full z-40 border-b border-line bg-white shadow-lg min-[900px]:hidden"
      >
        <Suspense fallback={<List links={links} pathname="" panel onPick={() => setOpen(false)} />}>
          <CurrentList links={links} panel onPick={() => setOpen(false)} onNavigate={() => setOpen(false)} />
        </Suspense>
      </nav>
    </>
  );
}
