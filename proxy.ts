import { auth } from "@/lib/auth/server";

export default auth.middleware({ loginUrl: "/sign-in" });

export const config = {
  matcher: [
    "/((?!api/auth|api/health|api/cron|sign-in|setup-required|access-denied|_next/static|_next/image|favicon.ico).*)"
  ]
};
