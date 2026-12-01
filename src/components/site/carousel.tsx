"use client";

// Sideways-scrolling row of cards with previous and next arrows (featured homes, collections).
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";

// A row of cards that scrolls sideways. Without JavaScript it is still a plain scrollable list.
export function Carousel({ label, children }: { label: string; children: React.ReactNode }) {
  const id = useId();
  const track = useRef<HTMLUListElement>(null);
  const [view, setView] = useState({ start: 0, size: 1, atStart: true, atEnd: false });

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    setView({
      start: el.scrollWidth ? el.scrollLeft / el.scrollWidth : 0,
      size: el.scrollWidth ? el.clientWidth / el.scrollWidth : 1,
      atStart: el.scrollLeft <= 4,
      atEnd: el.scrollLeft >= max - 4,
    });
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    el.addEventListener("scroll", measure, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", measure);
    };
  }, [measure]);

  const move = (direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: "smooth" });
  };

  const fits = view.size >= 0.999;
  const arrow =
    "absolute top-[38%] z-10 hidden size-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-navy shadow-md transition-opacity duration-150 hover:bg-white hover:text-link disabled:pointer-events-none disabled:opacity-0 sm:flex";

  return (
    <div className="relative">
      {!fits && (
        <div aria-hidden className="mx-auto mb-10 h-px w-[min(360px,60%)] bg-line">
          <div
            className="h-0.5 -translate-y-px bg-turquoise transition-[margin] duration-150"
            style={{ width: `${view.size * 100}%`, marginLeft: `${view.start * 100}%` }}
          />
        </div>
      )}
      <ul
        id={id}
        ref={track}
        tabIndex={0}
        aria-label={label}
        className="flex snap-x snap-mandatory gap-6 overflow-x-auto scroll-smooth scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 lg:gap-9 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      {!fits && (
        <>
          <button
            type="button"
            aria-controls={id}
            aria-label="Previous"
            disabled={view.atStart}
            onClick={() => move(-1)}
            className={`${arrow} left-4 sm:left-6`}
          >
            <ChevronLeft aria-hidden strokeWidth={1.25} className="size-7" />
          </button>
          <button
            type="button"
            aria-controls={id}
            aria-label="Next"
            disabled={view.atEnd}
            onClick={() => move(1)}
            className={`${arrow} right-4 sm:right-6`}
          >
            <ChevronRight aria-hidden strokeWidth={1.25} className="size-7" />
          </button>
        </>
      )}
    </div>
  );
}
