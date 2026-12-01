// Page /admin/invite: where someone lands from an invite email to set up their account.

import type { Metadata } from "next";
import { AuthCard } from "@/components/admin/auth-card";
import { AcceptForm } from "./accept-form";

export const metadata: Metadata = { title: "Join the team", robots: { index: false, follow: false } };

export default function InvitePage() {
  return (
    <AuthCard title="Set up your account">
      <AcceptForm />
    </AuthCard>
  );
}
