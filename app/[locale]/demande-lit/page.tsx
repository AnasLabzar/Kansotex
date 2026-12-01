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
      title: isEn ? "Fitted Sheet Request — Choose Your Bed Size" : "Drap Housse sur Mesure — Choisissez votre dimension",
      description: isEn
        ? "14 sizes from 80×190 to 200×220 cm. Choose your bed size and get a Kansotex proposal within 24h."
        : "14 dimensions de 80×190 à 200×220 cm. Choisissez la dimension de votre lit et recevez une proposition Kansotex sous 24h.",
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
