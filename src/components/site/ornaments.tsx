// Decorative shapes taken from the logo: the wave under the house and the arched gateway.

// Sits on the bottom edge of a section and fills in with the colour of the next one.
export function Wave({ className = "text-paper" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 1440 64"
      preserveAspectRatio="none"
      className={`pointer-events-none block h-10 w-full sm:h-16 ${className}`}
    >
      <path d="M0 40 C 240 8 480 8 720 34 S 1200 64 1440 26 V64 H0 Z" fill="currentColor" />
      <path
        d="M0 40 C 240 8 480 8 720 34 S 1200 64 1440 26"
        fill="none"
        className="stroke-turquoise"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

export function Arch({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 36" className={`h-7 w-12 text-gold ${className}`}>
      <path d="M4 34 V30 A28 28 0 0 1 60 30 V34" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M16 34 V31 A16 16 0 0 1 48 31 V34" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
