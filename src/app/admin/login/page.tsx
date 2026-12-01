// Page /admin/login: the admin sign-in screen. Bookmark it, because a signed-out /admin shows a 404.

import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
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
        <h1 className="mt-6 text-center font-serif text-[24px] leading-tight text-navy">Admin sign in</h1>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
