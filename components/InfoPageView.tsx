import Link from "@/components/LocaleLink";
import { PageHero } from "@/components/PageHero";
import type { InfoPage } from "@/lib/info-pages";
import { SITE_URL } from "@/lib/seo";

/** Shared layout for the footer service pages (FAQ, delivery, samples, care guide). */
export function InfoPageView({ page, locale }: { page: InfoPage; locale: string }) {
  const lang = locale === "en" ? "en" : "fr";
  const pageUrl = `${SITE_URL}/${lang}/${page.slug}`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Kansotex", item: `${SITE_URL}/${lang}` },
          { "@type": "ListItem", position: 2, name: page.title[lang], item: pageUrl },
        ],
      },
      ...(page.faqs && page.faqs.length > 0
        ? [
            {
              "@type": "FAQPage",
              "@id": `${pageUrl}#faq`,
              inLanguage: lang,
              mainEntity: page.faqs.map((f) => ({
                "@type": "Question",
                name: f.question[lang],
                acceptedAnswer: { "@type": "Answer", text: f.answer[lang] },
              })),
            },
          ]
        : []),
    ],
  };

  return (
    <div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PageHero title={page.title[lang]} kicker={page.kicker[lang]} image={page.image} tone={page.tone} />

      <section className="bg-cream px-6 py-20 md:px-12 md:py-28">
        <div className="mx-auto max-w-3xl text-[#1c1b19]">
          <p className="text-base leading-relaxed text-[#1c1b19]/80 md:text-lg">{page.intro[lang]}</p>

          {page.sections.map((section) => (
            <div key={section.heading.fr} className="mt-14">
              <h2 className="font-termina text-[13px] font-bold uppercase tracking-[0.2em] md:text-[15px]">
                {section.heading[lang]}
              </h2>
              {section.paragraphs.map((p) => (
                <p key={p.fr} className="mt-4 text-sm leading-relaxed text-[#1c1b19]/75 md:text-[15px]">
                  {p[lang]}
                </p>
              ))}
              {section.bullets && section.bullets.length > 0 ? (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-[#1c1b19]/75 md:text-[15px]">
                  {section.bullets.map((b) => (
                    <li key={b.fr}>{b[lang]}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))}

          {page.faqs && page.faqs.length > 0 ? (
            <div className="mt-12 divide-y divide-[#1c1b19]/10 border-y border-[#1c1b19]/10">
              {page.faqs.map((f) => (
                <details key={f.question.fr} className="group py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6">
                    <h2 className="text-[15px] font-medium leading-snug md:text-base">{f.question[lang]}</h2>
                    <span aria-hidden className="mt-1 text-[#a49a8d] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-[#1c1b19]/75 md:text-[15px]">{f.answer[lang]}</p>
                </details>
              ))}
            </div>
          ) : null}

          <div className="mt-14 flex flex-wrap gap-x-8 gap-y-4">
            {page.links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className="font-termina text-[10px] font-bold uppercase tracking-[0.2em] underline decoration-[0.7px] underline-offset-[10px] hover:opacity-60"
              >
                {l.label[lang]}
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
