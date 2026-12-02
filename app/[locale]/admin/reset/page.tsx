import type { Metadata } from "next";
import { AdminResetView } from "@/components/AdminResetView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Kansotex — Nouveau mot de passe",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default async function AdminResetPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  const { token } = await searchParams;
  return <AdminResetView token={token || ""} locale={locale} />;
}
