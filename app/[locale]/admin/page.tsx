import type { Metadata } from "next";
import { smtpConfig } from "@/lib/mailer";
import { AdminLoginView } from "@/components/AdminLoginView";
import { AdminConsole } from "@/components/admin/AdminConsole";
import { getSession } from "@/lib/session";
import { trackingReady } from "@/lib/adminData";
import { googleConfig } from "@/lib/google";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Kansotex — Administration",
    robots: { index: false, follow: false },
  };
}

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return <AdminLoginView />;
  }

  const g = googleConfig();
  const smtp = smtpConfig();
  return (
    <AdminConsole
      locale={locale}
      flags={{
        trackingReady: await trackingReady(),
        sessionSecretSet: !!process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 32,
        googleConfigured: { ga4: g.ga4, gsc: g.gsc, serviceAccountEmail: g.serviceAccountEmail },
        adminName: session.name || "Administrateur",
        adminEmail: session.email || null,
        smtp: { configured: !!(smtp.user && smtp.pass), host: smtp.host, user: smtp.user || null },
      }}
    />
  );
}
