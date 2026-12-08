import { NextResponse } from "next/server";
import { db } from "@/prisma/db";
import { requireAdmin, getAdminSession } from "@/lib/adminGuard";

export const dynamic = "force-dynamic";

const USER_ROLES = ["ADMIN", "ARCHITECT", "DECORATOR", "HOTEL", "CUSTOMER"] as const;
type Role = (typeof USER_ROLES)[number];
const PRO_ROLES: Role[] = ["ARCHITECT", "DECORATOR", "HOTEL"];

type UserRecord = {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  companyName: string | null;
  siret: string | null;
  isVerifiedPro: boolean;
  tradeDiscount: number;
  passwordHash: string | null;
  createdAt: unknown;
  updatedAt: unknown;
};

const iso = (v: unknown) => (v ? new Date(String(v)).toISOString() : null);

async function countByEmail(model: "Lead" | "ShopOrder", email: string): Promise<number> {
  try {
    const rows = await (db.orm.public[model] as unknown as { where: (w: object) => { all: () => Promise<unknown[]> } }).where({ email }).all();
    return rows.length;
  } catch {
    return 0;
  }
}

function toRow(u: UserRecord, me: string | undefined) {
  const isAdmin = u.role === "ADMIN";
  return {
    id: u.id,
    email: u.email,
    name: `${u.firstName || ""} ${u.lastName || ""}`.trim(),
    firstName: u.firstName,
    lastName: u.lastName,
    role: u.role,
    companyName: u.companyName,
    siret: u.siret,
    isVerifiedPro: isAdmin ? false : !!u.isVerifiedPro,
    // Admins never get a trade discount
    tradeDiscount: isAdmin ? 0 : Number(u.tradeDiscount) || 0,
    login: isAdmin ? "password" : "otp",
    hasPassword: !!u.passwordHash,
    isMe: !!me && u.email.toLowerCase() === me.toLowerCase(),
    createdAt: iso(u.createdAt),
    updatedAt: iso(u.updatedAt),
  };
}

/** GET: every account with its role and access. ?id= returns one account with its activity. */
export async function GET(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const p = new URL(req.url).searchParams;
    const id = p.get("id");
    if (id) {
      const u = (await db.orm.public.User.where({ id }).first()) as UserRecord | null;
      if (!u) return NextResponse.json({ success: false, error: "Compte introuvable." }, { status: 404 });
      const [leads, orders] = await Promise.all([countByEmail("Lead", u.email), countByEmail("ShopOrder", u.email)]);
      return NextResponse.json({ success: true, user: toRow(u, session?.email), activity: { leads, orders } });
    }
    const all = (await db.orm.public.User.all()) as UserRecord[];
    const users = all
      .map((u) => toRow(u, session?.email))
      .sort((a, b) => USER_ROLES.indexOf(a.role as Role) - USER_ROLES.indexOf(b.role as Role) || String(b.createdAt).localeCompare(String(a.createdAt)));
    const counts: Record<string, number> = {};
    for (const u of users) counts[u.role] = (counts[u.role] || 0) + 1;
    return NextResponse.json({ success: true, users, counts });
  } catch (err) {
    console.error("[admin/users]", err);
    return NextResponse.json({ success: false, error: "Utilisateurs indisponibles." }, { status: 500 });
  }
}

/** PATCH {id, role?, tradeDiscount? (0–0.6), isVerifiedPro?, companyName?, siret?} */
export async function PATCH(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const session = await getAdminSession();
    const body = await req.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id : "";
    const u = (await db.orm.public.User.where({ id }).first()) as UserRecord | null;
    if (!u) return NextResponse.json({ success: false, error: "Compte introuvable." }, { status: 404 });

    const isMe = !!session?.email && u.email.toLowerCase() === session.email.toLowerCase();
    const update: Partial<Pick<UserRecord, "role" | "tradeDiscount" | "isVerifiedPro" | "companyName" | "siret">> = {};

    let role = u.role as Role;
    if (body.role !== undefined && body.role !== u.role) {
      if (!USER_ROLES.includes(body.role)) return NextResponse.json({ success: false, error: "Rôle invalide." }, { status: 400 });
      if (isMe) return NextResponse.json({ success: false, error: "Vous ne pouvez pas modifier votre propre rôle." }, { status: 400 });
      if (u.role === "ADMIN") {
        const admins = (await db.orm.public.User.where({ role: "ADMIN" }).all()) as UserRecord[];
        if (admins.length <= 1) return NextResponse.json({ success: false, error: "Il doit rester au moins un administrateur." }, { status: 400 });
      }
      role = body.role;
      update.role = role;
    }

    if (role === "ADMIN") {
      // Admins: full access, no trade discount, no "pro" flag
      update.tradeDiscount = 0;
      update.isVerifiedPro = false;
    } else {
      if (body.tradeDiscount !== undefined) {
        const d = Number(body.tradeDiscount);
        if (!Number.isFinite(d) || d < 0 || d > 0.6) return NextResponse.json({ success: false, error: "Remise entre 0 et 60 %." }, { status: 400 });
        update.tradeDiscount = Math.round(d * 1000) / 1000;
      }
      if (body.isVerifiedPro !== undefined) update.isVerifiedPro = !!body.isVerifiedPro && PRO_ROLES.includes(role);
      if (role === "CUSTOMER") update.isVerifiedPro = false;
    }
    if (body.companyName !== undefined) update.companyName = String(body.companyName || "").trim().slice(0, 120) || null;
    if (body.siret !== undefined) update.siret = String(body.siret || "").trim().slice(0, 40) || null;

    if (Object.keys(update).length) await db.orm.public.User.where({ id }).update(update as never);
    const fresh = (await db.orm.public.User.where({ id }).first()) as UserRecord;
    return NextResponse.json({ success: true, user: toRow(fresh, session?.email) });
  } catch (err) {
    console.error("[admin/users PATCH]", err);
    return NextResponse.json({ success: false, error: "Mise à jour impossible." }, { status: 500 });
  }
}
