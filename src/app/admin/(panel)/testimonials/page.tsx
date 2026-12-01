// Old address /admin/testimonials: sends the admin on to the Testimonials part of the Blog page.

import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/auth/admin-session";

// checks the session on every request, like the other admin pages
export const instant = false;

// Testimonials are managed at the bottom of the Blog page.
export default async function TestimonialsPage() {
  await requireAdminPage();
  redirect("/admin/blog#testimonials");
}
