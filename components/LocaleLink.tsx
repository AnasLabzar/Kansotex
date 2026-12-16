"use client";

import NextLink from "next/link";
import { useLocale } from "next-intl";
import type { ComponentProps } from "react";

const LOCALES = ["fr", "en"];

/**
 * Adds the current locale to internal paths that lack it ("/contact" -> "/fr/contact").
 * Paths that already start with a locale, API routes, files and external URLs are left untouched,
 * so swapping `next/link` for this component is always safe.
 * Without it, every locale-less link costs a 308 redirect and sends English visitors to French pages.
 */
export function withLocale(href: string, locale: string): string {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const [pathname] = href.split(/[?#]/);
  const first = pathname.split("/")[1] || "";
  if (LOCALES.includes(first)) return href;
  if (first === "api" || first === "_next") return href;
  if (/\.[a-z0-9]+$/i.test(pathname)) return href; // public files
  const safeLocale = LOCALES.includes(locale) ? locale : "fr";
  return href === "/" ? `/${safeLocale}` : `/${safeLocale}${href}`;
}

type Props = ComponentProps<typeof NextLink>;

export default function LocaleLink({ href, ...rest }: Props) {
  const locale = useLocale();
  const finalHref = typeof href === "string" ? withLocale(href, locale) : href;
  return <NextLink href={finalHref} {...rest} />;
}
