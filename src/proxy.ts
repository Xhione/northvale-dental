import { NextResponse, type NextRequest } from "next/server";

const locales = ["en", "es"];
const SESSION_COOKIES = ["authjs.session-token", "__Secure-authjs.session-token"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Admin: quick check for a session cookie. The real check (signature, role) happens on the server in every page and action.
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") return;
    const hasSession = SESSION_COOKIES.some((name) => request.cookies.has(name));
    if (!hasSession) return NextResponse.redirect(new URL("/admin/login", request.url));
    return;
  }

  // Website: send "/" (or any path without a language) to /en or /es based on the browser language.
  if (locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))) return;
  const accept = request.headers.get("accept-language") ?? "";
  const locale = /^es\b/i.test(accept.trim()) ? "es" : "en";
  const url = request.nextUrl.clone();
  url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(url);
}

export const config = {
  // Skip API, Next.js internals, generated app icons and files with an extension (images, icons, robots.txt…)
  matcher: ["/((?!api|_next|app-icon|apple-icon|.*\\..*).*)"],
};
