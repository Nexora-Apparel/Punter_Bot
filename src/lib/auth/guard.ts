import { auth } from "@/lib/auth/server";

export async function getOwnerSession() {
  const { data: session } = await auth.getSession();
  if (!session?.user) return { status: "unauthenticated" as const, session: null };

  const ownerEmail = process.env.PUNTER_OWNER_EMAIL?.trim().toLowerCase();
  if (!ownerEmail) return { status: "not_configured" as const, session: null };

  if (session.user.email.trim().toLowerCase() !== ownerEmail) {
    return { status: "forbidden" as const, session: null };
  }

  return { status: "authorized" as const, session };
}
