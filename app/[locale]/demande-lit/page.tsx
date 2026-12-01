import type { Metadata } from "next";
import { DemandeLitClientView } from "@/components/DemandeLitClientView";
import { buildCanonicalMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isEn = locale === "en";

  return {
    ...buildCanonicalMetadata({
      locale,
      path: "/demande-lit",
      title: isEn ? "Bed Linen Request — Choose Your Bed Size" : "Demande Linge de Lit — Choisissez votre dimension",
      description: isEn
        ? "Tell us your bed size (90, 140, 160, 180, 200 cm) and get a tailored bed linen proposal from Kansotex Marrakech within 24h."
        : "Indiquez la dimension de votre lit (90, 140, 160, 180, 200 cm) et recevez une proposition de linge de lit Kansotex sous 24h.",
      image: "/demande-lit/lit-principale.jpg",
      category: "home",
    }),
    // Landing page dédiée aux campagnes Meta : pas d'indexation Google
    robots: { index: false, follow: true },
  };
}

export default function DemandeLitPage() {
  return <DemandeLitClientView />;
}
