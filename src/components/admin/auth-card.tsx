// The centred card with the logo and a heading, used by the sign-in, invite and password pages.

import Image from "next/image";

export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-card border-t-4 border-gold bg-white p-8 shadow-[0_20px_50px_-24px_rgb(9_43_80/0.45)] ring-1 ring-line">
        <Image
          src="/images/logo.webp"
          alt="Bargain Breaks"
          width={956}
          height={650}
          preload
          sizes="320px"
          className="mx-auto w-full max-w-xs"
        />
        <h1 className="mt-6 text-center font-serif text-[24px] leading-tight text-navy">{title}</h1>
        {children}
      </div>
    </main>
  );
}
