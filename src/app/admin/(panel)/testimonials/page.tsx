// Old address /admin/testimonials: sends the admin on to the Testimonials part of the Journal page.

import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin-session";

// checks the session on every request, like the other admin pages
export const instant = false;

// Testimonials are managed at the bottom of the Journal page.
export default async function TestimonialsPage() {
  await requireAdminPage();
  redirect("/admin/journal#testimonials");
}
