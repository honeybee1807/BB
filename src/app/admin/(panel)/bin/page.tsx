// Admin page /admin/bin (owner only): deleted homes and blog posts, and removed team members,
// each of which can be restored or permanently deleted.

import type { Metadata } from "next";
import { BinManager } from "@/components/admin/bin-manager";
import { PageHeader } from "@/components/admin/page-header";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { listBin } from "@/lib/data/admin";
import { createClient } from "@/lib/supabase/server";

// checks the session on every request, like the other admin pages
export const instant = false;

export const metadata: Metadata = { title: "Recycle bin" };

export default async function BinPage() {
  await requireAdminPage({ ownerOnly: true });
  const supabase = await createClient();
  const [bin, team] = await Promise.all([listBin(supabase), supabase.rpc("list_team")]);
  if (team.error) throw new Error("The recycle bin could not be loaded");
  // Removed team members are the ones whose access is switched off.
  const removed = team.data.filter((m) => !m.is_active).map((m) => ({ id: m.id, name: m.full_name, email: m.email }));

  return (
    <>
      <PageHeader
        title="Recycle bin"
        description="Deleted homes and blog posts, and removed team members. Restore anything deleted by mistake."
      />
      <BinManager homes={bin.homes} posts={bin.posts} team={removed} />
    </>
  );
}
