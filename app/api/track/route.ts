import { NextResponse } from "next/server";
import {
  clientIp,
  geoFromHeaders,
  hasConsent,
  isValidId,
  parseUserAgent,
  rateLimited,
  recordEvents,
  type ClientEnv,
  type IncomingEvent,
} from "@/lib/tracking";

export const dynamic = "force-dynamic";

const noContent = () => new NextResponse(null, { status: 204 });

/**
 * First-party analytics beacon. Accepts batches sent by components/VisitorTracker.
 * Silently ignores anything without consent, from bots, or malformed.
 */
export async function POST(req: Request) {
  try {
    if (!hasConsent(req)) return noContent();
    const ua = req.headers.get("user-agent") || "";
    if (parseUserAgent(ua).isBot) return noContent();
    if (rateLimited(`track:${clientIp(req)}`, 120, 60_000)) return noContent();

    const text = await req.text();
    if (text.length > 20_000) return noContent();
    const body = JSON.parse(text) as {
      visitorId?: string;
      sessionId?: string;
      newSession?: boolean;
      landing?: Record<string, string>;
      language?: string;
      env?: ClientEnv;
      events?: IncomingEvent[];
    };

    if (!isValidId(body.visitorId) || !isValidId(body.sessionId) || !Array.isArray(body.events)) return noContent();
    const events = body.events.filter(
      (e) => e && typeof e.type === "string" && typeof e.path === "string" && !e.path.includes("/admin")
    );
    if (events.length === 0) return noContent();

    const geo = geoFromHeaders(req);
    await recordEvents(
      {
        visitorId: body.visitorId,
        sessionId: body.sessionId,
        newSession: !!body.newSession,
        landing: body.landing,
        language: body.language,
        ua,
        geo,
        ip: clientIp(req) === "unknown" ? null : clientIp(req),
        env: body.env && typeof body.env === "object" ? body.env : undefined,
        ownHost: new URL(req.url).hostname,
      },
      events
    );
  } catch (err) {
    console.error("[track]", err);
  }
  return noContent();
}
