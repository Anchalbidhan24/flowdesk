import { NextResponse, type NextRequest } from "next/server";
import {
  PUBLIC_API_PATHS,
  PUBLIC_PAGE_PATHS,
  SESSION_COOKIE_NAME,
  getDefaultRouteForRole,
  isPathPermittedForRole,
} from "@/lib/auth/constants";
import { verifySessionToken } from "@/lib/auth/edge-token";

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  const rawCookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const tokenPayload = await verifySessionToken(rawCookie);

  const isPublicPage = PUBLIC_PAGE_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );
  const isPublicApi = PUBLIC_API_PATHS.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`)
  );

  if (isPublicApi || pathname.startsWith("/api/v1/")) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/")) {
    if (!tokenPayload) {
      return NextResponse.json(
        {
          error: rawCookie
            ? "Your session has expired. Please sign in again."
            : "Authentication required.",
          code: rawCookie ? "SESSION_EXPIRED" : "UNAUTHENTICATED",
        },
        { status: 401 }
      );
    }
    return NextResponse.next();
  }

  if (isPublicPage) {
    if (tokenPayload && pathname === "/login") {
      const dest = getDefaultRouteForRole(tokenPayload.role);
      return NextResponse.redirect(new URL(dest, request.url));
    }
    return NextResponse.next();
  }

  if (!tokenPayload) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") {
      loginUrl.searchParams.set("next", pathname);
    }
    if (rawCookie) {
      loginUrl.searchParams.set("reason", "expired");
    }
    const res = NextResponse.redirect(loginUrl);
    if (rawCookie) {
      res.cookies.set(SESSION_COOKIE_NAME, "", { maxAge: 0, path: "/" });
    }
    return res;
  }

  if (!isPathPermittedForRole(pathname, tokenPayload.role)) {
    const fallback = getDefaultRouteForRole(tokenPayload.role);
    return NextResponse.redirect(new URL(fallback, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg).*)"],
};
