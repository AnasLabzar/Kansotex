import type { Metadata } from "next";
import { InfoPageView } from "@/components/InfoPageView";
import { INFO_PAGES } from "@/lib/info-pages";
import { buildCanonicalMetadata } from "@/lib/seo";

const page = INFO_PAGES["echantillons"];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const lang = locale === "en" ? "en" : "fr";
  return buildCanonicalMetadata({
    locale,
    path: "/echantillons",
    title: page.metaTitle[lang],
    description: page.metaDescription[lang],
    image: page.image,
  });
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return <InfoPageView page={page} locale={locale} />;
}
