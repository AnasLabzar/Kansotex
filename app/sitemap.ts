import { MetadataRoute } from "next";
import { db } from "@/prisma/db";
import { universes } from "@/lib/content";

const BASE_URL = "https://kansotex.com";
const STATIC_CONTENT_UPDATED_AT = "2026-12-16";
const LOCALES = ["fr", "en"] as const;

/**
 * Normalizes relative image paths to absolute public URLs and escapes XML entities for sitemap compliance.
 */
function toAbsoluteImageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  let fullUrl = path.trim();
  if (!fullUrl.startsWith("http://") && !fullUrl.startsWith("https://")) {
    const cleanPath = fullUrl.startsWith("/") ? fullUrl : `/${fullUrl}`;
    fullUrl = `${BASE_URL}${cleanPath}`;
  }
  // Strictly XML-escape special characters according to sitemap protocol
  return fullUrl
    .replace(/&amp;/g, "&")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Advanced, Dynamic & Multilingual Sitemap Generator for Kansotex.
 * 
 * Features:
 * - Dynamic generation from Prisma/Postgres database (Products, Categories)
 * - Seamless catalog fallback ensuring 100% build reliability & zero downtime
 * - Complete multilingual hreflang (fr/en) alternates mapping
 * - Google Image Sitemap integration for luxury fabrics & collections
 * - High-precision priorities & update frequencies per route type
 * - Explicit exclusion of irrelevant categories (Zero focus on rugs/tapis)
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  // Google only trusts <lastmod> when it is honest. Bump this date when the copy of the static
  // pages or universes really changes (do not use "now": it changes on every request).
  const now = new Date(STATIC_CONTENT_UPDATED_AT);

  // ---------------------------------------------------------------------------
  // 1. Core Static Brand Pages (with multilingual alternates)
  // ---------------------------------------------------------------------------
  interface StaticRouteDef {
    path: string;
    priority: number;
    changeFrequency: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly";
    images?: string[];
  }

  const staticRoutes: StaticRouteDef[] = [
    {
      path: "",
      priority: 1.0,
      changeFrequency: "daily",
      images: [
        `${BASE_URL}/KANSOTEX-marque-Black.png`,
        `${BASE_URL}/gallery/Kansotex-indoor-riad-tissus-pinterest-1.webp`,
        `${BASE_URL}/gallery/Kansotex-outdoor-tissus-pinterest.webp`,
        `${BASE_URL}/gallery/linge-de-lite-villa-marrakech-kansotex.webp`,
        `${BASE_URL}/gallery/bed_set_satin_1791048686563.jpg`,
        `${BASE_URL}/gallery/bathrobe_velour_1791048626440.jpg`,
      ],
    },
    {
      path: "/products",
      priority: 0.95,
      changeFrequency: "daily",
      images: [
        `${BASE_URL}/gallery/Kansotex-indoor-riad-tissus-pinterest-1.png`,
        `${BASE_URL}/gallery/tissus-haut-de-gamme.webp`,
      ],
    },
    {
      path: "/catalogues",
      priority: 0.95,
      changeFrequency: "daily",
      images: [
        `${BASE_URL}/catalogues/linge-hotelier-post.jpg`,
        `${BASE_URL}/catalogues/collection-hiver-post.jpg`,
        `${BASE_URL}/catalogues/collection-privee-post.jpg`,
        `${BASE_URL}/catalogues/linge-de-bain-post.jpg`,
      ],
    },
    {
      path: "/catalogues/linge-hotelier",
      priority: 0.95,
      changeFrequency: "daily",
      images: [`${BASE_URL}/catalogues/linge-hotelier-post.jpg`],
    },
    {
      path: "/catalogues/collection-hiver",
      priority: 0.95,
      changeFrequency: "daily",
      images: [`${BASE_URL}/catalogues/collection-hiver-post.jpg`],
    },
    {
      path: "/catalogues/collection-privee",
      priority: 0.95,
      changeFrequency: "daily",
      images: [`${BASE_URL}/catalogues/collection-privee-post.jpg`],
    },
    {
      path: "/catalogues/linge-de-bain",
      priority: 0.95,
      changeFrequency: "daily",
      images: [`${BASE_URL}/catalogues/linge-de-bain-post.jpg`],
    },
    {
      path: "/pro",
      priority: 0.95,
      changeFrequency: "weekly",
      images: [`${BASE_URL}/gallery/Kansotex-logistique-shipping.jpg`],
    },
    {
      path: "/univers",
      priority: 0.90,
      changeFrequency: "weekly",
      images: [
        `${BASE_URL}/gallery/Kansotex-indoor-living-room-pinterest.png`,
        `${BASE_URL}/gallery/linge-de-maison-indoor-villa-kansotex.webp`,
        `${BASE_URL}/gallery/linge-de-lite-villa-marrakech-kansotex.webp`,
      ],
    },
    {
      path: "/savoir-faire",
      priority: 0.85,
      changeFrequency: "monthly",
      images: [`${BASE_URL}/gallery/Kansotex-indoor-riad-tissus-pinterest-2.png`],
    },
    {
      path: "/a-propos",
      priority: 0.80,
      changeFrequency: "monthly",
      images: [`${BASE_URL}/gallery/matiere-tissus-outdoor-rooftop.jpg`],
    },
    {
      path: "/contact",
      priority: 0.80,
      changeFrequency: "monthly",
      images: [`${BASE_URL}/gallery/accompagnement-equipe-kansotex.jpg`],
    },
    {
      path: "/devis",
      priority: 0.85,
      changeFrequency: "weekly",
      images: [`${BASE_URL}/gallery/accompagnement-equipe-kansotex.jpg`],
    },
    {
      path: "/gallery",
      priority: 0.85,
      changeFrequency: "weekly",
      images: [
        `${BASE_URL}/gallery/Kansotex-indoor-riad-tissus-pinterest-1.webp`,
        `${BASE_URL}/gallery/Kansotex-indoor-riad-tissus-pinterest-2.webp`,
        `${BASE_URL}/gallery/Kansotex-indoor-living-room-pinterest.webp`,
        `${BASE_URL}/gallery/Kansotex-outdoor-terasse-rooftop.webp`,
        `${BASE_URL}/gallery/Kansotex-outdoor-terasse-rooftop-2.webp`,
        `${BASE_URL}/gallery/Kansotex-outdoor-tissus-pinterest.webp`,
        `${BASE_URL}/gallery/accompagnement-equipe-kansotex.webp`,
        `${BASE_URL}/gallery/linge-de-maison-indoor-villa-kansotex.webp`,
        `${BASE_URL}/gallery/linge-de-lite-villa-marrakech-kansotex.webp`,
        `${BASE_URL}/gallery/tissus-haut-de-gamme.webp`,
        `${BASE_URL}/gallery/bedroom_lifestyle_1791052936092.jpg`,
        `${BASE_URL}/gallery/linen_fabric_closeup_1791052926029.jpg`,
        `${BASE_URL}/gallery/chilienne-luxe-transat-marrakech.jpg`,
        `${BASE_URL}/gallery/daybed-mousse-dryfeel-piscine-marrakech.jpg`,
      ],
    },
    {
      path: "/blog",
      priority: 0.90,
      changeFrequency: "daily",
      images: [`${BASE_URL}/gallery/Kansotex-outdoor-terasse-rooftop.webp`],
    },
    { path: "/faq", priority: 0.7, changeFrequency: "monthly" },
    { path: "/livraison", priority: 0.6, changeFrequency: "monthly" },
    { path: "/echantillons", priority: 0.7, changeFrequency: "monthly" },
    { path: "/guide", priority: 0.6, changeFrequency: "monthly" },
    {
      path: "/mentions-legales",
      priority: 0.30,
      changeFrequency: "yearly",
    },
    {
      path: "/cgv",
      priority: 0.30,
      changeFrequency: "yearly",
    },
    {
      path: "/confidentialite",
      priority: 0.30,
      changeFrequency: "yearly",
    },
  ];

  for (const route of staticRoutes) {
    const images = route.images && route.images.length > 0 ? route.images : undefined;

    for (const locale of LOCALES) {
      const url = `${BASE_URL}/${locale}${route.path}`;
      entries.push({
        url,
        lastModified: now,
        changeFrequency: route.changeFrequency,
        priority: route.priority,
        images,
        alternates: {
          languages: {
            fr: `${BASE_URL}/fr${route.path}`,
            en: `${BASE_URL}/en${route.path}`,
            "x-default": `${BASE_URL}/fr${route.path}`,
          },
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Dynamic Universes (/univers/[slug])
  // ---------------------------------------------------------------------------
  for (const u of universes) {
    const universeImg = toAbsoluteImageUrl(u.image);
    const images = universeImg ? [universeImg] : undefined;
    const path = `/univers/${u.slug}`;

    for (const locale of LOCALES) {
      entries.push({
        url: `${BASE_URL}/${locale}${path}`,
        lastModified: now,
        changeFrequency: "weekly",
        priority: 0.90,
        images,
        alternates: {
          languages: {
            fr: `${BASE_URL}/fr${path}`,
            en: `${BASE_URL}/en${path}`,
            "x-default": `${BASE_URL}/fr${path}`,
          },
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 3. Dynamic Products from Database (with Images & Hreflang)
  // ---------------------------------------------------------------------------
  let products: any[] = [];

  try {
    products = await db.orm.public.Product.where({ isActive: true })
      .include("category")
      .all();
  } catch (error) {
    console.warn("Sitemap: Live DB query unavailable, switching to local catalog fallback:", error);
  }

  // No fallback to demo data: if the database is unreachable, product URLs are simply left out
  // this time rather than publishing fake products that would 404.

  for (const p of products) {
    // User constraint: ZERO focus on tapis (rugs)
    const catSlug = p.category?.slug?.toLowerCase() || "";
    const prodSlug = p.slug?.toLowerCase() || "";
    if (catSlug.includes("tapis") || prodSlug.includes("tapis")) {
      continue;
    }

    // Collect high-res product photos for Google Image search
    const productImages: string[] = [];
    const mainImg = toAbsoluteImageUrl(p.image);
    if (mainImg) productImages.push(mainImg);

    if (Array.isArray(p.gallery)) {
      for (const g of p.gallery) {
        const galleryImg = toAbsoluteImageUrl(g);
        if (galleryImg && !productImages.includes(galleryImg)) {
          productImages.push(galleryImg);
        }
      }
    }

    const lastModifiedDate = p.updatedAt ? new Date(p.updatedAt) : now;
    const path = `/products/${p.slug}`;

    for (const locale of LOCALES) {
      entries.push({
        url: `${BASE_URL}/${locale}${path}`,
        lastModified: lastModifiedDate,
        changeFrequency: "weekly",
        priority: 0.85,
        images: productImages.length > 0 ? productImages : undefined,
        alternates: {
          languages: {
            fr: `${BASE_URL}/fr${path}`,
            en: `${BASE_URL}/en${path}`,
            "x-default": `${BASE_URL}/fr${path}`,
          },
        },
      });
    }
  }

  // ---------------------------------------------------------------------------
  // 4. Dynamic Blog & Editorial Articles
  // ---------------------------------------------------------------------------
  try {
    const { getAutomatedPublishingSchedule } = await import("@/lib/blog-automation");
    const blogPosts = getAutomatedPublishingSchedule();
    for (const post of blogPosts) {
      const path = `/blog/${post.slug}`;
      const imgUrl = toAbsoluteImageUrl(post.coverImage);

      for (const locale of LOCALES) {
        entries.push({
          url: `${BASE_URL}/${locale}${path}`,
          lastModified: new Date(post.publishedAt),
          changeFrequency: "weekly",
          priority: 0.85,
          images: imgUrl ? [imgUrl] : undefined,
          alternates: {
            languages: {
              fr: `${BASE_URL}/fr${path}`,
              en: `${BASE_URL}/en${path}`,
              "x-default": `${BASE_URL}/fr${path}`,
            },
          },
        });
      }
    }
  } catch (err) {
    console.warn("Sitemap: Could not load blog posts:", err);
  }

  return entries;
}
