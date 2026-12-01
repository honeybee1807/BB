"use client";

// The forgot-password form: the admin enters their email and a reset link is sent if it is on the team.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useHydrated } from "@/lib/use-hydrated";
import { forgotPasswordSchema, type ForgotPasswordInput } from "@/lib/validation/auth";

export function ForgotForm() {
  const hydrated = useHydrated();
  const [sent, setSent] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });

  // Ask the server for a link. The reply is the same whether or not the email is on the team.
  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    try {
      const res = await fetch("/api/admin/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await res.json()) as { ok: boolean; error?: string };
      if (body.ok) {
        setSent(true);
        return;
      }
      setServerError(body.error ?? "That didn't go through. Please try again.");
    } catch {
      setServerError("That didn't go through. Please check your connection and try again.");
    }
  }

  if (sent) {
    return (
      <div className="mt-6 flex flex-col gap-4">
        <p role="status" className="rounded-md bg-sand-light px-3 py-2 text-sm text-ink">
          If that email belongs to someone on the team, a reset link is on its way. It works once, for one hour.
          Remember to check your spam folder.
        </p>
        <Link href="/admin/login" className="text-center text-sm text-link hover:underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
      <p className="text-sm text-muted">Enter the email you sign in with and we&apos;ll send you a reset link.</p>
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
        {isSubmitting ? "Sending..." : "Send reset link"}
      </button>
      <Link href="/admin/login" className="text-center text-sm text-link hover:underline">
        Back to sign in
      </Link>
    </form>
  );
}
