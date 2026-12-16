import type { Metadata } from "next";
import Image from "next/image";
import Link from "@/components/LocaleLink";
import { notFound } from "next/navigation";
import { PageHero } from "@/components/PageHero";
import { UnderlineLink } from "@/components/UnderlineLink";
import { universes, universeText } from "@/lib/content";

import { buildCanonicalMetadata } from "@/lib/seo";

type Props = {
  params: Promise<{ locale: string, slug: string }>;
};

export function generateStaticParams() {
  return universes.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const isEn = locale === "en";
  const item = universes.find((u) => u.slug === slug);
  if (!item) return { title: "Univers" };

  const customTitles: Record<string, { fr: string; en: string; cat: string }> = {
    "linge-de-maison": {
      fr: "Linge de Maison Haut de Gamme Marrakech",
      en: "Luxury Home Linen Marrakech",
      cat: "table",
    },
    "linge-de-lit": {
      fr: "Linge de Lit Luxe — Satin de Coton & Lin Lavé",
      en: "Luxury Bed Linen — Sateen & Washed Linen",
      cat: "lit",
    },
    "linge-de-bain": {
      fr: "Linge de Bain & Peignoirs Éponge 600g/m²",
      en: "Luxury Bath Linen & Velour Bathrobes",
      cat: "bain",
    },
    "indoor": {
      fr: "Tissus d'Ameublement Intérieur & Velours",
      en: "Indoor Upholstery Fabrics & Velvets",
      cat: "indoor",
    },
    "outdoor": {
      fr: "Tissus Outdoor Déperlants & Anti-UV Marrakech",
      en: "Outdoor Water-Repellent & UV Resistant Fabrics",
      cat: "outdoor",
    },
    "tissus-haut-de-gamme": {
      fr: "Tissus d'Éditeur & Confection Sur Mesure",
      en: "Bespoke Fabrics & Custom Tailoring",
      cat: "ameublement",
    },
  };

  const titleConfig = customTitles[slug] || {
    fr: `${item.title} — Étoffes & Confection`,
    en: `${item.titleEn} — Fabrics & Tailoring`,
    cat: "home",
  };

  const title = isEn ? titleConfig.en : titleConfig.fr;

  return buildCanonicalMetadata({
    locale,
    path: `/univers/${slug}`,
    title,
    description: isEn ? item.excerptEn : item.excerpt,
    image: item.image,
    category: titleConfig.cat,
  });
}

export default async function UniverseDetailPage({ params }: Props) {
  const { slug, locale } = await params;
  const isEn = locale === "en";
  const item = universes.find((u) => u.slug === slug);
  if (!item) notFound();

  const others = universes.filter((u) => u.slug !== slug).slice(0, 3);
  const text = universeText(item, locale);

  return (
    <div>
      <PageHero
        title={text.title}
        kicker={text.kicker}
        tone={item.tone}
        image={item.image}
      />

      <section className="bg-cream px-6 py-20 md:px-12 md:py-28">
        <div className="mx-auto grid max-w-6xl items-center gap-12 md:grid-cols-2">
          <div className="relative aspect-[4/5] overflow-hidden bg-cream-dark">
            <Image
              src={item.image}
              alt={text.title}
              fill
              className="object-cover"
              sizes="50vw"
            />
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-[0.32em] text-muted">
              {text.kicker} · In &amp; Outdoor
            </p>
            <h2 className="editorial mt-4 text-4xl leading-tight md:text-5xl">
              {text.title}
            </h2>
            <p className="mt-6 max-w-md text-sm leading-relaxed text-muted">
              {text.description}
            </p>
            <div className="mt-10">
              <UnderlineLink href="/contact">{isEn ? "Discuss your project" : "Parler de votre projet"}</UnderlineLink>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-cream px-6 pb-24 md:px-12">
        <p className="mb-8 text-center text-[11px] uppercase tracking-[0.28em]">
          {isEn ? "Other collections" : "Autres univers"}
        </p>
        <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
          {others.map((other) => (
            <Link key={other.slug} href={`/univers/${other.slug}`} className="group">
              <div className="relative aspect-[16/10] overflow-hidden bg-cream-dark">
                <Image
                  src={other.image}
                  alt={universeText(other, locale).title}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  sizes="33vw"
                />
              </div>
              <h3 className="mt-3 text-center text-[11px] uppercase tracking-[0.24em]">
                {universeText(other, locale).title}
              </h3>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
