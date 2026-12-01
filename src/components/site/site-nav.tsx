"use client";

// The public site's menu: the Menu button, its drop-down panel and the always-visible quick links.
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";

export type NavLink = { href: string; label: string };

type ListProps = { links: NavLink[]; panel?: boolean; onPick?: () => void };

// True for the link of the page being viewed, so it can be highlighted.
function isCurrent(pathname: string, href: string): boolean {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// A list of menu links.
function List({ links, pathname, panel, onPick }: ListProps & { pathname: string }) {
  if (panel) {
    return (
      <ul className="mx-auto grid max-w-[1280px] px-5 py-4 sm:grid-cols-2 sm:gap-x-12 sm:px-8 sm:py-8 lg:grid-cols-3">
        {links.map(({ href, label }) => {
          const current = isCurrent(pathname, href);
          return (
            <li key={href} className="border-b border-line">
              <Link
                href={href}
                aria-current={current ? "page" : undefined}
                onClick={onPick}
                className={`block py-3.5 font-serif text-xl text-navy hover:text-link ${current ? "text-link underline decoration-turquoise decoration-1 underline-offset-8" : ""}`}
              >
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }
  return (
    <ul className="flex items-center gap-7 text-sm tracking-[0.08em] 2xl:text-[14px]">
      {links.map(({ href, label }) => {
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

// The menu button, its panel and the quick links. The panel drops below the header at every width.
export function SiteNav({ links, quick }: { links: NavLink[]; quick: NavLink[] }) {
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
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls="site-menu"
        onClick={() => setOpen((v) => !v)}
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
        <Suspense fallback={<List links={links} pathname="" panel onPick={() => setOpen(false)} />}>
          <CurrentList links={links} panel onPick={() => setOpen(false)} onNavigate={() => setOpen(false)} />
        </Suspense>
      </nav>

      <nav aria-label="Quick links" className="order-3 ml-auto hidden lg:block">
        <Suspense fallback={<List links={quick} pathname="" />}>
          <CurrentList links={quick} />
        </Suspense>
      </nav>
    </>
  );
}
