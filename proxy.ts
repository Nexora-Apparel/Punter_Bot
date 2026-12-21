import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const authMiddleware = auth.middleware({ loginUrl: "/sign-in" });
const PUBLIC_PAGES = new Set(["/", "/fixtures", "/predictions", "/performance", "/results", "/sign-in"]);
const PUBLIC_READ_APIS = new Set(["/api/fixtures/today"]);

export default function proxy(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  // The public product is read-only. Visitor pages never require an account.
  if (PUBLIC_PAGES.has(pathname)) {
    if (pathname === "/sign-in") return NextResponse.redirect(new URL("/", request.url));
    return NextResponse.next();
  }

  // Public fixture reads are safe; fixture ingestion remains a protected POST.
  if (request.method === "GET" && PUBLIC_READ_APIS.has(pathname)) {
    return NextResponse.next();
  }

  // All non-public routes and write operations retain owner authentication.
  if (!process.env.PUNTER_OWNER_EMAIL) {
    return NextResponse.redirect(new URL("/setup-required", request.url));
  }
  return authMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!api/auth|api/health|api/cron|api/preview|setup-required|access-denied|_next/static|_next/image|favicon.ico).*)"
  ]
};
