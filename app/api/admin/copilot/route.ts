import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/adminGuard";
import { diagnose, getInsights } from "@/lib/adminInsights";
import { LLMRouter } from "@/lib/agency/llm/llmRouter";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SYSTEM = `Tu es le copilote de gestion de Kansotex, in and outdoor textile et interieur designe et fabricant linge de maison et linge de lit et linge de bain et tissus Paraceul et tissus piscine et tissus à Marrakech.
Tu aides l'équipe (pas les développeurs) à piloter l'activité : demandes de devis (phase devis, sans prix ni paiement),
boutique en ligne (phase e-commerce), atelier, stock, facturation et marketing.
Réponds en français, de façon concrète et brève, en t'appuyant UNIQUEMENT sur les données fournies.
N'invente aucun chiffre. Donne des actions datées (aujourd'hui, cette semaine, ce mois) et qui doit les faire.
Format : texte simple, pas de tableau ni de Markdown (pas de **, #, |). Utilise des listes courtes avec « • », 12 lignes maximum.`;

/** GET: rules-based diagnosis + plan. POST {question}: same, plus an AI answer when a provider is configured. */
export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;
  const insights = await getInsights();
  return NextResponse.json({ success: true, ...diagnose(insights), health: insights.health });
}

export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  const body = await req.json().catch(() => ({}));
  const question = typeof body.question === "string" ? body.question.trim().slice(0, 1000) : "";
  if (!question) return NextResponse.json({ success: false, error: "Question vide." }, { status: 400 });

  const insights = await getInsights();
  const plan = diagnose(insights);
  const context = JSON.stringify({
    sante: insights.health,
    progression: insights.progress,
    // No customer names or contact details leave the server: aggregates only
    devis: { ...insights.devis, series: undefined, overdueNames: undefined },
    ecommerce: insights.ecommerce,
    catalogue: insights.catalog,
    finance: insights.finance,
    equipe: insights.team,
    identiteLegaleManquante: insights.legalMissing,
    recommandations: plan.recommendations.map((r) => ({ titre: r.title, pourquoi: r.id === "leads-overdue" ? "Demandes non rappelées sous 24 h." : r.why, quand: r.horizon, qui: r.profile })),
  });

  try {
    const res = await LLMRouter.complete({
      systemPrompt: SYSTEM,
      userPrompt: `Données actuelles de l'admin (JSON) :\n${context}\n\nQuestion de l'équipe : ${question}`,
      maxTokens: 900,
      temperature: 0.3,
    });
    if (res.isFallbackSimulation) {
      return NextResponse.json({ success: true, answer: null, ai: false, note: "Aucun fournisseur IA joignable : voici le plan calculé à partir des données." });
    }
    return NextResponse.json({ success: true, answer: res.content, ai: true, provider: res.providerUsed });
  } catch (err) {
    console.error("[admin/copilot]", err);
    return NextResponse.json({ success: true, answer: null, ai: false, note: "L'IA n'a pas répondu : voici le plan calculé à partir des données." });
  }
}
