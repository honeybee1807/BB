// Old address /admin/regions: sends the owner on to the Regions part of the Properties page.

import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin-session";

// checks the session on every request, like the other admin pages
export const instant = false;

// Regions and estates are managed at the bottom of the Properties page.
export default async function RegionsPage() {
  await requireAdminPage({ ownerOnly: true });
  redirect("/admin/properties#regions");
}
