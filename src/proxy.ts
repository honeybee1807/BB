// Runs before every admin page, admin API call and public detail page (see matcher at the bottom).
// It keeps admin sessions fresh, hides admin pages from signed-out visitors and owner-only pages from
// team members, and gives unknown pages a real 404.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { lookupFor, routeExists } from "@/lib/route-exists";
import { authCookieOptions } from "@/lib/supabase/cookie-options";
import type { Database } from "@/types/database";

// Admin pages anyone may open: sign-in, accepting an invite, and the two forgot-password pages.
const PUBLIC_ADMIN_PAGES = new Set([
  "/admin/login",
  "/admin/invite",
  "/admin/forgot-password",
  "/admin/reset-password",
]);

// Admin pages only an owner may open. Each also checks this itself (requireAdminPage with ownerOnly);
// the proxy answers first so a team member gets a real 404 status, not a 200 with the not-found page.
// proxy.test.ts fails if an owner-only page is missing from this list.
export const OWNER_ONLY_PAGES = ["/admin/bin", "/admin/regions", "/admin/settings", "/admin/team"];

const isOwnerOnlyPage = (path: string) => OWNER_ONLY_PAGES.some((p) => path === p || path.startsWith(`${p}/`));

// Public detail pages: a real 404 for addresses that do not exist (see route-exists.ts).
async function publicDetail(request: NextRequest): Promise<NextResponse> {
  const lookup = lookupFor(request.nextUrl.pathname);
  const exists = lookup === "missing" ? false : lookup === null ? true : await routeExists(lookup);
  if (exists === false) return NextResponse.rewrite(new URL("/page-not-found", request.url), { status: 404 });
  return NextResponse.next();
}

// Admin paths refresh the session (the refresh token rotates) and return the 404 early
// for admin pages when there's no session.
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!path.startsWith("/admin") && !path.startsWith("/api/admin")) return publicDetail(request);
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
    {
      cookieOptions: authCookieOptions,
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, {
              ...options,
              ...authCookieOptions,
              maxAge: options.maxAge === 0 ? 0 : authCookieOptions.maxAge,
            });
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // The 404 keeps any refreshed sign-in cookies, so a team member who opens a wrong link stays signed in.
  const notFound = () => {
    const page = NextResponse.rewrite(new URL("/admin/not-a-page", request.url), { status: 404 });
    for (const cookie of response.cookies.getAll()) page.cookies.set(cookie);
    page.headers.set("Cache-Control", "private, no-store");
    return page;
  };

  const isAdminPage = path === "/admin" || path.startsWith("/admin/");
  if (isAdminPage && !user && !PUBLIC_ADMIN_PAGES.has(path)) return notFound();

  // Owner-only pages: anyone who isn't an active owner gets the 404 here. An owner who still
  // needs their two-factor code passes, and the page sends them to the code step.
  if (isAdminPage && user && isOwnerOnlyPage(path)) {
    const { data: profile } = await supabase
      .from("admin_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle();
    if (!profile?.is_active || profile.role !== "owner") return notFound();
  }

  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// Which addresses this proxy runs on.
export const config = {
  matcher: ["/admin", "/admin/:path*", "/api/admin/:path*", "/properties/:path+", "/blog/:path+", "/regions/:path+"],
};
