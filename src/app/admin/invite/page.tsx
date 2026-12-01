// Page /admin/invite: where someone lands from an invite email to set up their account.

import type { Metadata } from "next";
import Image from "next/image";
import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Join the team", robots: { index: false, follow: false } };

export default function InvitePage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-card border-t-4 border-gold bg-white p-8 shadow-[0_20px_50px_-24px_rgb(9_43_80/0.45)] ring-1 ring-line">
        <Image
          src="/images/logo.webp"
          alt="Bargain Breaks"
          width={760}
          height={382}
          preload
          sizes="320px"
          className="mx-auto w-full max-w-xs"
        />
        <h1 className="mt-6 text-center font-serif text-[24px] leading-tight text-navy">Set up your account</h1>
        <AcceptForm />
      </div>
    </main>
  );
}
