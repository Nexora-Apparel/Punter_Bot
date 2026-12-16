import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth/server";

const authMiddleware = auth.middleware({ loginUrl: "/sign-in" });

export default function proxy(request: NextRequest) {
  if (!process.env.PUNTER_OWNER_EMAIL) {
    return NextResponse.redirect(new URL("/setup-required", request.url));
  }
  return authMiddleware(request);
}

export const config = {
  matcher: [
    "/((?!api/auth|api/health|api/cron|api/preview|sign-in|setup-required|access-denied|_next/static|_next/image|favicon.ico).*)"
  ]
};
