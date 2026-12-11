import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "../supabase/types/database.types";

function redirectWithCookies(
  targetPath: string,
  request: NextRequest,
  sourceResponse: NextResponse,
  query?: Record<string, string>,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = targetPath;
  url.search = "";
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      url.searchParams.set(k, v);
    }
  }

  const redirectResponse = NextResponse.redirect(url);
  redirectResponse.headers.set("Cache-Control", "private, no-store, max-age=0");
  sourceResponse.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

/**
 * Next.js 16 Proxy for Supabase SSR cookie session refresh, admin cache
 * protection, and optimistic route redirects. Server Components and Server
 * Actions independently enforce full RBAC via `requireAdmin`.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { pathname } = request.nextUrl;

  const isAdminRoute = pathname.startsWith("/admin");

  if (isAdminRoute) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    if (isAdminRoute) {
      return redirectWithCookies("/auth", request, response);
    }
    return response;
  }

  const hadSupabaseCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith("sb-"));

  const supabase = createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });

        response = NextResponse.next({ request });
        if (isAdminRoute) {
          response.headers.set("Cache-Control", "private, no-store, max-age=0");
        }

        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && isAdminRoute) {
    return redirectWithCookies(
      "/auth",
      request,
      response,
      hadSupabaseCookie ? { reason: "session_expired" } : undefined,
    );
  }

  if (user && pathname === "/admin/login") {
    return redirectWithCookies("/admin", request, response);
  }

  if (user && pathname === "/auth") {
    return redirectWithCookies("/", request, response);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
