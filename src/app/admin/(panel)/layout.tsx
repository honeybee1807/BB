// Frame around every signed-in admin page: the sidebar and top bar (AdminShell).

import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdminPage } from "@/lib/auth/admin-session";
import { countNewInquiries } from "@/lib/data/admin";

// reads the session on every request
export const instant = false;

// Layouts don't re-run on client navigation, so every page checks access as well.
export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const identity = await requireAdminPage();
  // Number of New inquiries, shown on the bell in the top bar.
  const newCount = await countNewInquiries();
  return (
    <AdminShell user={{ fullName: identity.fullName, role: identity.role }} newCount={newCount}>
      {children}
    </AdminShell>
  );
}
