// Old address /admin/settings: sends the owner on to the page settings on the Team page.

import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin-session";

// checks the session on every request, like the other admin pages
export const instant = false;

// Page settings live on the Team & settings page.
export default async function SettingsPage() {
  await requireAdminPage({ ownerOnly: true });
  redirect("/admin/team#seo");
}
