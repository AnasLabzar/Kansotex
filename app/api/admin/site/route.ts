import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { getAllBlogPosts } from "@/lib/blog-data";
import { UPCOMING_TOPIC_PIPELINE } from "@/lib/blog-automation";
import * as KW from "@/lib/seoKeywords";
import { LLMRouter } from "@/lib/agency/llm/llmRouter";

export const dynamic = "force-dynamic";

const GROUPS: [string, string][] = [
  ["CORE_LUXURY_KEYWORDS", "Marque & catégories"],
  ["LINGE_DE_LIT_KEYWORDS", "Linge de lit"],
  ["LINGE_DE_BAIN_KEYWORDS", "Linge de bain"],
  ["LINGE_DE_TABLE_KEYWORDS", "Linge de table"],
  ["TISSUS_AMEUBLEMENT_KEYWORDS", "Tissus d'ameublement"],
  ["CONFECTION_SUR_MESURE_KEYWORDS", "Confection sur mesure"],
  ["B2B_HOTELLERIE_KEYWORDS", "Hôtellerie B2B"],
  ["LOCAL_MARRAKECH_KEYWORDS", "Local Marrakech"],
  ["ENGLISH_SEO_KEYWORDS", "Anglais"],
];

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const now = Date.now();
  const posts = getAllBlogPosts().map((p) => ({
    slug: p.slug,
    title: p.title,
    category: p.category,
    coverImage: p.coverImage,
    publishedAt: p.publishedAt,
    updatedAt: p.updatedAt || null,
    readingTime: p.readingTime,
    author: p.author?.name || null,
    keywords: p.seoKeywords?.length || 0,
    hasEn: !!p.titleEn,
    faqs: p.faqs?.length || 0,
    metaLength: p.metaDescription?.length || 0,
    scheduled: new Date(p.publishedAt).getTime() > now,
  }));
  const pipeline = UPCOMING_TOPIC_PIPELINE.map((t: { slug: string; title: string; category: string }) => ({ slug: t.slug, title: t.title, category: t.category }));
  const keywords = GROUPS.map(([k, label]) => ({ label, items: ((KW as unknown as Record<string, string[]>)[k] || []) as string[] }));
  const stats = LLMRouter.getStats() as { configuredProviders: { name: string; envVar: string; configured: boolean }[] };
  return NextResponse.json({ success: true, posts, pipeline, keywords, providers: stats.configuredProviders });
}
