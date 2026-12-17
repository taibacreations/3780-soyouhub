// File: src/proxy.ts
import { NextResponse, type NextRequest } from "next/server";

// Quick check only: sends visitors without a session cookie to /login.
// Real permission checks happen on every page and Server Action (src/lib/auth.ts).
const SESSION_COOKIE = "syh_session";

export function proxy(request: NextRequest) {
  if (!request.cookies.has(SESSION_COOKIE)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard/:path*", "/host/:path*", "/account/:path*", "/pending"],
};