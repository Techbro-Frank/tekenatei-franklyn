import { NextResponse, type NextRequest } from "next/server";

/**
 * Keeps The Office private: no session cookie → straight to the login page.
 * (The API still checks the session on every request; this just avoids
 * flashing the Office to someone who isn't signed in.)
 */
export function proxy(req: NextRequest) {
  if (!req.cookies.has("tf_session")) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", req.nextUrl.pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/office", "/office/:path*"] };
