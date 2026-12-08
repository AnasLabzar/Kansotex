import { redirect } from "next/navigation";

// The former "Boutique & catalogue" dashboard is merged into the Command Center.
export default async function BoutiqueRedirect({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  redirect(`/${locale}/admin#catalog`);
}
