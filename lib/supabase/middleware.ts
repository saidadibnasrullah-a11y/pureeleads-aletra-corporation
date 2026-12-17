import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicEnv, hasSupabaseEnv } from "./env";
import { getRoleHomePath, isManagerRole } from "@/lib/auth/roles";
import type { UserRole } from "@/types/database";

const MANAGER_ONLY_PREFIXES = [
  "/dashboard",
  "/tim",
  "/target",
  "/rapor-sales",
  "/laporan",
  "/pengaturan",
];

const SALES_ONLY_PREFIXES = ["/hari-ini", "/target-saya"];

function matchesPrefix(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export async function updateSession(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isLoginPage = pathname === "/login";
  const isDeniedPage = pathname === "/akses-ditolak";

  if (!hasSupabaseEnv()) {
    if (isLoginPage) {
      return NextResponse.next({ request });
    }
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "?status=env_error";
    return NextResponse.redirect(url);
  }

  try {
    let response = NextResponse.next({ request });
    const { url, anonKey } = getSupabasePublicEnv();

    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: CookieOptions;
          }>
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    });

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      if (isLoginPage) {
        return response;
      }
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      if (pathname !== "/") {
        loginUrl.searchParams.set("next", pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single<{ role: UserRole; is_active: boolean }>();

    if (!profile || !profile.is_active) {
      await supabase.auth.signOut();
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("status", "nonaktif");
      const redirectResponse = NextResponse.redirect(loginUrl);
      response.cookies.getAll().forEach((cookie) => {
        redirectResponse.cookies.set(cookie.name, cookie.value, cookie);
      });
      return redirectResponse;
    }

    const homePath = getRoleHomePath(profile.role);

    if (isLoginPage || pathname === "/") {
      const targetUrl = request.nextUrl.clone();
      targetUrl.pathname = homePath;
      targetUrl.search = "";
      return NextResponse.redirect(targetUrl);
    }

    if (
      profile.role === "sales" &&
      matchesPrefix(pathname, MANAGER_ONLY_PREFIXES) &&
      !isDeniedPage
    ) {
      const deniedUrl = request.nextUrl.clone();
      deniedUrl.pathname = "/akses-ditolak";
      deniedUrl.search = "";
      return NextResponse.redirect(deniedUrl);
    }

    if (
      isManagerRole(profile.role) &&
      matchesPrefix(pathname, SALES_ONLY_PREFIXES) &&
      !isDeniedPage
    ) {
      const dashboardUrl = request.nextUrl.clone();
      dashboardUrl.pathname = "/dashboard";
      dashboardUrl.search = "";
      return NextResponse.redirect(dashboardUrl);
    }

    return response;
  } catch (err) {
    console.error("Middleware auth error:", err);
    if (isLoginPage) {
      return NextResponse.next({ request });
    }
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.search = "?status=conn_error";
    return NextResponse.redirect(loginUrl);
  }
}
