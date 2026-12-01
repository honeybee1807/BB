"use client";

// The form on a password reset link: the admin chooses a new password, then signs in with it.
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useLinkToken } from "@/lib/use-link-token";
import { resetFormSchema, type ResetFormInput } from "@/lib/validation/auth";

const fields = [
  { name: "password", label: "New password" },
  { name: "confirm", label: "Type the new password again" },
] as const;

export function ResetForm() {
  const token = useLinkToken();
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormInput>({ resolver: zodResolver(resetFormSchema), defaultValues: { password: "", confirm: "" } });

  if (token === "") {
    return (
      <p role="alert" className="mt-6 text-sm text-ink">
        This link is incomplete. Open it straight from your reset email, or{" "}
        <Link href="/admin/forgot-password" className="text-link underline">
          ask for a new one
        </Link>
        .
      </p>
    );
  }

  // Send the code from the link with the new password, then on to sign in.
  async function onSubmit({ password }: ResetFormInput) {
    setServerError(null);
    try {
      const res = await fetch("/api/admin/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const body = (await res.json()) as { ok: boolean; error?: string };
      if (body.ok) {
        router.push("/admin/login?reason=reset");
        return;
      }
      setServerError(body.error ?? "Your password wasn't changed. Please try again.");
    } catch {
      setServerError("Your password wasn't changed. Please check your connection and try again.");
    }
  }

  return (
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6 flex flex-col gap-4">
      {fields.map((f) => {
        const error = errors[f.name]?.message;
        return (
          <div key={f.name} className="flex flex-col gap-1">
            <label htmlFor={f.name} className="text-sm font-medium">
              {f.label}
            </label>
            <input
              id={f.name}
              type="password"
              autoComplete="new-password"
              aria-invalid={error ? "true" : "false"}
              aria-describedby={
                [f.name === "password" && "password-hint", error && `${f.name}-error`].filter(Boolean).join(" ") ||
                undefined
              }
              className="rounded-md border border-line bg-white px-3 py-2 text-base"
              {...register(f.name)}
            />
            {f.name === "password" && (
              <p id="password-hint" className="text-xs text-muted">
                At least 12 characters. A short sentence is easy to remember.
              </p>
            )}
            {error && (
              <p id={`${f.name}-error`} className="text-sm text-danger">
                {error}
              </p>
            )}
          </div>
        );
      })}
      {serverError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
          {serverError}
        </p>
      )}
      <button
        type="submit"
        disabled={token === null || isSubmitting}
        className="rounded-md bg-teal px-4 py-2.5 font-medium text-white hover:bg-teal-hover disabled:opacity-60"
      >
        {isSubmitting ? "Saving..." : "Save new password"}
      </button>
    </form>
  );
}
