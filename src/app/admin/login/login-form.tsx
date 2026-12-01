"use client";

// The admin sign-in form (email and password), shown on /admin/login.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { useHydrated } from "@/lib/use-hydrated";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";

// Messages shown above the form when the person was sent here for a reason, such as being signed out for inactivity.
const REASONS: Record<string, string> = {
  idle: "You were signed out after an hour without activity.",
  signed_out: "You have been signed out.",
  joined: "Your account is ready. Please sign in.",
  reset: "Your password has been changed. Please sign in with your new password.",
};

// The notice for why the person is here. It reads the address, so it waits for the page's
// JavaScript in its own Suspense; the form around it is in the first HTML and can be used at once.
function ReasonNotice() {
  const reason = useSearchParams().get("reason");
  const notice = reason ? REASONS[reason] : undefined;
  if (!notice) return null;
  return (
    <p role="status" className="rounded-md bg-sand-light px-3 py-2 text-sm text-ink">
      {notice}
    </p>
  );
}

export function LoginForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const hydrated = useHydrated();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "" } });

  // Send the details to /api/admin/login, then go where the server says (the code step or the dashboard).
  async function onSubmit(values: LoginInput) {
    setServerError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await res.json()) as { ok: boolean; error?: string; next?: string };
      if (body.ok && body.next) {
        window.location.assign(body.next);
        return;
      }
      setServerError(body.error ?? "Sign in failed. Please try again.");
    } catch {
      setServerError("Sign in failed. Please check your connection and try again.");
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
      <Suspense fallback={null}>
        <ReasonNotice />
      </Suspense>
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="username"
          aria-invalid={errors.email ? "true" : "false"}
          aria-describedby={errors.email ? "email-error" : undefined}
          className="rounded-md border border-line bg-white px-3 py-2 text-base"
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" className="text-sm text-danger">
            {errors.email.message}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={errors.password ? "true" : "false"}
          aria-describedby={errors.password ? "password-error" : undefined}
          className="rounded-md border border-line bg-white px-3 py-2 text-base"
          {...register("password")}
        />
        {errors.password && (
          <p id="password-error" className="text-sm text-danger">
            {errors.password.message}
          </p>
        )}
      </div>
      {serverError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {serverError}
        </p>
      )}
      <button
        type="submit"
        disabled={!hydrated || isSubmitting}
        className="rounded-md bg-teal px-4 py-2.5 font-medium text-white hover:bg-teal-hover disabled:opacity-60"
      >
        {isSubmitting ? "Signing in..." : "Sign in"}
      </button>
      <Link href="/admin/forgot-password" className="text-center text-sm text-link hover:underline">
        Forgot your password?
      </Link>
    </form>
  );
}
