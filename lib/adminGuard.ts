import { NextResponse } from "next/server";
import { getSession, type SessionData } from "./session";

/**
 * Use at the top of every admin API route:
 *   const denied = await requireAdmin(); if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getSession().catch(() => null);
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ success: false, error: "Non autorisé." }, { status: 401 });
  }
  return null;
}

export async function getAdminSession(): Promise<SessionData | null> {
  const session = await getSession().catch(() => null);
  return session && session.role === "ADMIN" ? session : null;
}
