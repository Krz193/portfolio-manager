import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isAdminEmail } from "@/lib/auth";

function getSupabaseOrigin(rawUrl: string | undefined): string {
  if (!rawUrl) return "";
  try {
    return new URL(rawUrl).origin;
  } catch {
    return "";
  }
}

function buildStrictCsp(nonce: string, supabaseOrigin: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const scriptSrc = [
    "'self'",
    `'nonce-${nonce}'`,
    "'strict-dynamic'",
    ...(isDev ? ["'unsafe-eval'"] : []),
  ].join(" ");

  const connectSrc = ["'self'", supabaseOrigin].filter(Boolean).join(" ");

  const directives = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://*.supabase.co",
    `connect-src ${connectSrc}`,
    "font-src 'self' https://fonts.gstatic.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(!isDev ? ["upgrade-insecure-requests"] : []),
  ];

  return directives.join("; ");
}

function applySecurityHeaders(
  response: NextResponse,
  options: { csp?: string; noStore?: boolean }
) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "no-referrer");
  if (options.csp) {
    response.headers.set("Content-Security-Policy", options.csp);
  }
  if (options.noStore) {
    response.headers.set("Cache-Control", "no-store, max-age=0");
    response.headers.set("Pragma", "no-cache");
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAdminRoute = pathname.startsWith("/admin");
  const isVaultPage = pathname.startsWith("/admin/vault");
  const isVaultApi = pathname.startsWith("/api/vault");
  const isLoginRoute = pathname === "/login";

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  const adminEmail = process.env.ADMIN_EMAIL;

  if (!url || !publishableKey || !adminEmail) {
    if (isVaultApi) {
      const res = NextResponse.json(
        { error: "Server auth configuration is missing." },
        { status: 500 }
      );
      applySecurityHeaders(res, { noStore: true });
      return res;
    }
    if (isAdminRoute) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = "/login";
      loginUrl.searchParams.set("error", "config");
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  const nonce = btoa(crypto.randomUUID());
  const requestHeaders = new Headers(request.headers);
  if (!isVaultApi) {
    requestHeaders.set("x-nonce", nonce);
  }
  const csp = !isVaultApi
    ? buildStrictCsp(nonce, getSupabaseOrigin(url))
    : undefined;

  let response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(url, publishableKey, {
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
        response = NextResponse.next({
          request: { headers: requestHeaders },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const authorized = Boolean(user && isAdminEmail(user.email));

  if (isVaultApi && !authorized) {
    const res = NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    applySecurityHeaders(res, { noStore: true });
    return res;
  }

  if (isAdminRoute && !authorized) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    if (user && !isAdminEmail(user.email)) {
      loginUrl.searchParams.set("error", "unauthorized");
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    applySecurityHeaders(redirectRes, { csp, noStore: isVaultPage });
    return redirectRes;
  }

  if (isLoginRoute && authorized) {
    const adminUrl = request.nextUrl.clone();
    adminUrl.pathname = "/admin";
    adminUrl.search = "";
    const redirectRes = NextResponse.redirect(adminUrl);
    applySecurityHeaders(redirectRes, { csp });
    return redirectRes;
  }

  applySecurityHeaders(response, {
    csp,
    noStore: isVaultApi || isVaultPage,
  });

  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/login", "/api/vault/:path*"],
};
