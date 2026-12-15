"use client";

import { forwardRef } from "react";
import type { Design } from "./brand";
import { ArtDefs, Icon, Wordmark, QR, Picto, wrap, useUid, displayFamily, SANS, WORDMARK_RATIO } from "./faces";
import { code128 } from "./codes";

// =============================================================================
// Accessories: closing sticker, shipping label 100×150, delivery ticket with
// VAT breakdown (80 mm thermal), thank-you card A6 recto/verso.
// =============================================================================

export type Company = {
  companyName: string;
  legalName: string;
  address: string;
  city: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  ice: string;
  identifiantFiscal: string;
  rc: string;
  patente: string;
  tvaRate: string;
};

const CUT = "#e1251b";
const money = (n: number, cur = "MAD") => `${new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n || 0)} ${cur}`;

export function accessorySize(d: Design): { w: number; h: number } {
  if (d.kind === "sticker") {
    const s = d.sticker.size;
    if (d.sticker.shape === "oval") return { w: s * 1.45, h: s };
    if (d.sticker.shape === "rect") return { w: s * 1.6, h: s };
    if (d.sticker.shape === "arch") return { w: s * 0.8, h: s };
    return { w: s, h: s };
  }
  if (d.kind === "label") return { w: 100, h: 150 };
  if (d.kind === "delivery" || d.kind === "packing") return { w: 210, h: 297 };
  if (d.kind === "card") return { w: 148, h: 220 };
  return { w: 80, h: ticketHeight(d) };
}

function Barcode({ x, y, w, h, text, color = "#000" }: { x: number; y: number; w: number; h: number; text: string; color?: string }) {
  const { bars, modules } = code128(text || "KTX");
  const q = 10;
  const m = w / (modules + 2 * q);
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect width={w} height={h} fill="#fff" />
      {bars.map((b, i) => (
        <rect key={i} x={(b.x + q) * m} y={0} width={b.w * m} height={h} fill={color} shapeRendering="crispEdges" />
      ))}
    </g>
  );
}

// ---------------------------------------------------------------------------

function Sticker({ d, uid, cut }: { d: Design; uid: string; cut: boolean }) {
  const { w, h } = accessorySize(d);
  const c = d.colors;
  const st = d.sticker;
  const foilFill = d.foil !== "none" && d.foil !== "blind" ? `url(#${uid}-foil)` : c.accent;
  const m = Math.min(w, h);
  const shape =
    st.shape === "round" ? (
      <circle cx={w / 2} cy={h / 2} r={m / 2} />
    ) : st.shape === "oval" ? (
      <ellipse cx={w / 2} cy={h / 2} rx={w / 2} ry={h / 2} />
    ) : st.shape === "arch" ? (
      <path d={`M0 ${h} V${w / 2} A${w / 2} ${w / 2} 0 0 1 ${w} ${w / 2} V${h} Z`} />
    ) : (
      <rect width={w} height={h} rx={m * 0.12} />
    );
  const r = m / 2 - m * 0.13;
  return (
    <g>
      <clipPath id={`${uid}-sc`}>{shape}</clipPath>
      <g clipPath={`url(#${uid}-sc)`}>
        <rect width={w} height={h} fill={c.outside} />
        {d.kraft && <rect width={w} height={h} filter={`url(#${uid}-kraft)`} opacity="0.55" />}
        {d.pattern !== "none" && <rect width={w} height={h} fill={`url(#${uid}-${d.pattern})`} opacity={d.patternOpacity * 0.8} />}
      </g>
      {st.shape === "round" || st.shape === "oval" ? (
        <g>
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - m * 0.05} ry={h / 2 - m * 0.05} fill="none" stroke={foilFill} strokeWidth={m * 0.012} />
          {st.ring.trim() && <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - m * 0.22} ry={h / 2 - m * 0.22} fill="none" stroke={foilFill} strokeWidth={m * 0.006} />}
          {st.shape === "round" && st.ring.trim() && (
            <>
              <path id={`${uid}-ring`} d={`M ${w / 2 - r} ${h / 2} a ${r} ${r} 0 1 1 ${2 * r} 0 a ${r} ${r} 0 1 1 ${-2 * r} 0`} fill="none" />
              <text fontSize={m * 0.075} letterSpacing={m * 0.012} fontFamily={displayFamily(st.ring)} fill={foilFill} dominantBaseline="middle">
                <textPath href={`#${uid}-ring`} startOffset="0" textLength={2 * Math.PI * r * 0.985} lengthAdjust="spacingAndGlyphs">
                  {st.ring}
                </textPath>
              </text>
            </>
          )}
        </g>
      ) : (
        <rect x={m * 0.06} y={m * 0.06} width={w - m * 0.12} height={h - m * 0.12} rx={st.shape === "rect" ? m * 0.08 : 0} fill="none" stroke={foilFill} strokeWidth={m * 0.01} />
      )}
      {st.center === "K" || !st.center ? (
        <Icon uid={uid} d={d} cx={w / 2} cy={h / 2 - (st.sub ? m * 0.05 : 0)} size={m * 0.3} color={c.accent} />
      ) : (
        <text x={w / 2} y={h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={m * 0.16} fontFamily={displayFamily(st.center)} fill={foilFill}>
          {st.center}
        </text>
      )}
      {st.sub && (
        <text x={w / 2} y={h / 2 + m * 0.24} textAnchor="middle" fontSize={m * 0.07} letterSpacing={m * 0.02} fontFamily={displayFamily(st.sub)} fill={c.ink}>
          {st.sub}
        </text>
      )}
      {st.shape !== "round" && st.shape !== "oval" && <Wordmark uid={uid} d={d} x={w / 2 - m * 0.3} y={m * 0.14} w={m * 0.6} color={c.ink} />}
      {cut && (
        <g fill="none" stroke={CUT} strokeWidth="0.25" strokeDasharray="1.2 0.8">
          {shape}
        </g>
      )}
    </g>
  );
}

// ---------------------------------------------------------------------------

function ShippingLabel({ d, uid, company }: { d: Design; uid: string; company: Company }) {
  const l = d.label;
  const W = 100;
  const city = (l.toCity || "VILLE").toUpperCase();
  const addr = wrap(l.toAddress || "Adresse du destinataire", 86, 3.4).slice(0, 3);
  const qrText = `https://wa.me/212661090950?text=${encodeURIComponent(`Suivi colis ${l.orderRef}`)}`;
  const legal = [company.ice && `ICE ${company.ice}`, company.identifiantFiscal && `IF ${company.identifiantFiscal}`, company.rc && `RC ${company.rc}`].filter(Boolean).join(" · ");
  return (
    <g fontFamily={SANS} fill="#000">
      <rect width={100} height={150} fill="#fff" />
      <rect width={100} height={16} fill="#000" />
      <Wordmark uid={uid} d={{ ...d, foil: "none" }} x={5} y={8 - 30 / WORDMARK_RATIO / 2} w={30} color="#fff" />
      <text x={95} y={7} textAnchor="end" fontSize={3.2} fontWeight={700} fill="#fff">
        {(l.carrier || "Transporteur").toUpperCase()}
      </text>
      <text x={95} y={11.6} textAnchor="end" fontSize={2.8} fill="#fff">
        {l.service}
      </text>
      {/* sender */}
      <text x={5} y={21.5} fontSize={2.3} fontWeight={700} letterSpacing={0.4}>
        EXPÉDITEUR
      </text>
      <text x={5} y={25.5} fontSize={2.8} fontWeight={600}>
        {company.legalName || company.companyName || "Kansotex"}
      </text>
      <text x={5} y={29} fontSize={2.5}>
        {[company.address, company.city].filter(Boolean).join(", ") || "983 Al Massar, Route de Safi, Marrakech"}
      </text>
      <text x={5} y={32.4} fontSize={2.5}>
        {company.phone || "+212 5 24 20 09 96"} · {company.website || "kansotex.com"}
      </text>
      <line x1={0} y1={35.5} x2={W} y2={35.5} stroke="#000" strokeWidth="0.5" />
      {/* recipient */}
      <text x={5} y={41} fontSize={2.3} fontWeight={700} letterSpacing={0.4}>
        DESTINATAIRE
      </text>
      <text x={5} y={47.5} fontSize={5} fontWeight={700}>
        {l.toName || "Nom du client"}
      </text>
      <text x={5} y={52.5} fontSize={3.4} fontWeight={600}>
        {l.toPhone || "+212 6 00 00 00 00"}
      </text>
      {addr.map((line, i) => (
        <text key={i} x={5} y={57.5 + i * 4.2} fontSize={3.4}>
          {line}
        </text>
      ))}
      <rect x={5} y={69} width={90} height={13} fill="#000" />
      <text x={50} y={78.3} textAnchor="middle" fontSize={city.length > 14 ? 6 : 8} fontWeight={800} fill="#fff" fontFamily={displayFamily(city)} letterSpacing={0.6}>
        {city}
      </text>
      {/* barcode */}
      <Barcode x={6} y={86} w={88} h={19} text={l.orderRef} />
      <text x={50} y={109.5} textAnchor="middle" fontSize={3.6} fontWeight={700} letterSpacing={0.8} fontFamily="'SFMono-Regular', Menlo, Consolas, monospace">
        {l.orderRef}
      </text>
      <line x1={0} y1={112.5} x2={W} y2={112.5} stroke="#000" strokeWidth="0.5" />
      {/* info + QR + COD */}
      <QR x={4} y={115} size={25} text={qrText} color="#000" />
      <g fontSize={2.6}>
        <text x={32} y={119}>Colis</text>
        <text x={32} y={123.4} fontSize={4} fontWeight={700}>{l.parcels}</text>
        <text x={50} y={119}>Poids</text>
        <text x={50} y={123.4} fontSize={4} fontWeight={700}>{l.weight} kg</text>
        <text x={32} y={129}>Date</text>
        <text x={32} y={133} fontSize={3.2} fontWeight={600}>{new Date().toLocaleDateString("fr-FR")}</text>
      </g>
      {l.cod > 0 ? (
        <g>
          <rect x={66} y={115} width={30} height={25} fill="#000" />
          <text x={81} y={121} textAnchor="middle" fontSize={2.5} fontWeight={700} fill="#fff" letterSpacing={0.3}>
            À ENCAISSER
          </text>
          <text x={81} y={129} textAnchor="middle" fontSize={4.6} fontWeight={800} fill="#fff">
            {new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(l.cod)}
          </text>
          <text x={81} y={134} textAnchor="middle" fontSize={2.8} fill="#fff">
            MAD
          </text>
        </g>
      ) : (
        <g>
          <rect x={66} y={115} width={30} height={25} fill="none" stroke="#000" strokeWidth="0.6" />
          <text x={81} y={129.5} textAnchor="middle" fontSize={5} fontWeight={800}>
            PAYÉ
          </text>
        </g>
      )}
      <line x1={0} y1={143} x2={W} y2={143} stroke="#000" strokeWidth="0.3" />
      <Picto kind="fragile" x={4} y={144.2} s={4.6} color="#000" />
      <Picto kind="up" x={9.5} y={144.2} s={4.6} color="#000" />
      <text x={16} y={147.5} fontSize={2.2}>
        {l.note || "Manipuler avec soin · Ne pas plier"}
      </text>
      <text x={96} y={147.5} textAnchor="end" fontSize={2.1}>
        {legal || "ICE à compléter dans Paramètres"}
      </text>
    </g>
  );
}

/** Contents label (replaces the handwritten marker): project, contents, size, quantity, parcel n/N. */
function ContentsLabel({ d, uid }: { d: Design; uid: string }) {
  const l = d.label;
  const big = (l.contents || "Contenu").toUpperCase();
  const lines = wrap(big, 88, 7.2, 0.62).slice(0, 3);
  const qrText = `https://www.kansotex.com/fr?colis=${encodeURIComponent(`${l.orderRef} ${l.parcels}`)}`;
  return (
    <g fontFamily={SANS} fill="#000">
      <rect width={100} height={150} fill="#fff" />
      <rect width={100} height={16} fill="#000" />
      <Wordmark uid={uid} d={{ ...d, foil: "none" }} x={5} y={8 - 30 / WORDMARK_RATIO / 2} w={30} color="#fff" />
      <text x={95} y={10} textAnchor="end" fontSize={3.4} fontWeight={700} fill="#fff" letterSpacing={0.5}>
        COLIS {l.parcels}
      </text>
      <text x={5} y={23} fontSize={2.4} fontWeight={700} letterSpacing={0.4}>
        PROJET / CLIENT
      </text>
      <text x={5} y={29.5} fontSize={5.2} fontWeight={700}>
        {l.project || l.toName || "Nom du projet"}
      </text>
      {l.room && (
        <text x={5} y={34.5} fontSize={3.2}>
          {l.room}
        </text>
      )}
      <line x1={0} y1={38} x2={100} y2={38} stroke="#000" strokeWidth="0.5" />
      <text x={5} y={44} fontSize={2.4} fontWeight={700} letterSpacing={0.4}>
        CONTENU
      </text>
      {lines.map((t, i) => (
        <text key={i} x={5} y={53 + i * 8.6} fontSize={7.2} fontWeight={800} fontFamily={displayFamily(t)}>
          {t}
        </text>
      ))}
      <g transform="translate(0 82)">
        <rect x={5} y={0} width={42} height={22} fill="none" stroke="#000" strokeWidth="0.5" />
        <text x={8} y={5.5} fontSize={2.4} fontWeight={700}>
          TAILLE
        </text>
        <text x={26} y={17.5} textAnchor="middle" fontSize={10} fontWeight={800}>
          {l.size || "—"}
        </text>
        <rect x={53} y={0} width={42} height={22} fill="#000" />
        <text x={56} y={5.5} fontSize={2.4} fontWeight={700} fill="#fff">
          QUANTITÉ
        </text>
        <text x={74} y={17.5} textAnchor="middle" fontSize={10} fontWeight={800} fill="#fff">
          {l.qty || "—"}
        </text>
      </g>
      <Barcode x={5} y={110} w={62} h={15} text={`${l.orderRef}-${(l.parcels || "1").replace(/\D+/g, "")}`} />
      <text x={36} y={129.5} textAnchor="middle" fontSize={2.8} fontWeight={700} fontFamily="'SFMono-Regular', Menlo, Consolas, monospace">
        {l.orderRef}
      </text>
      <QR x={71} y={107} size={25} text={qrText} color="#000" />
      <line x1={0} y1={136} x2={100} y2={136} stroke="#000" strokeWidth="0.3" />
      <Picto kind="up" x={4} y={138.5} s={5} color="#000" />
      <Picto kind="fragile" x={10} y={138.5} s={5} color="#000" />
      <text x={17} y={142.4} fontSize={2.3}>
        {l.note || "Contrôlé et emballé par l'atelier Kansotex"}
      </text>
      <text x={96} y={147} textAnchor="end" fontSize={2.2}>
        {new Date().toLocaleDateString("fr-FR")}
      </text>
    </g>
  );
}

// ---------------------------------------------------------------------------

function ticketHeight(d: Design) {
  return 140 + d.ticket.lines.length * 9 + Math.max(0, wrap(d.ticket.message, 64, 3).length - 1) * 4;
}

function Ticket({ d, uid, company }: { d: Design; uid: string; company: Company }) {
  const t = d.ticket;
  const W = 80;
  const rate = Number(company.tvaRate || "20") || 0;
  const ttc = t.lines.reduce((s, l) => s + l.qty * l.price, 0);
  const ht = ttc / (1 + rate / 100);
  const tva = ttc - ht;
  let y = 6;
  const line = (yy: number) => <line x1={4} y1={yy} x2={W - 4} y2={yy} stroke="#000" strokeWidth="0.25" strokeDasharray="1 0.8" />;
  const legal = [company.ice && `ICE ${company.ice}`, company.identifiantFiscal && `IF ${company.identifiantFiscal}`, company.rc && `RC ${company.rc}`, company.patente && `TP ${company.patente}`].filter(Boolean);
  const els: React.ReactNode[] = [];
  y += 4;
  els.push(<Wordmark key="wm" uid={uid} d={{ ...d, foil: "none" }} x={W / 2 - 20} y={y} w={40} color="#000" />);
  y += 40 / WORDMARK_RATIO + 5;
  const head = [company.legalName || "Kanso Business SARL", [company.address, company.city].filter(Boolean).join(", ") || "Route de Safi, Marrakech", company.phone || "+212 5 24 20 09 96"];
  head.forEach((h, i) =>
    els.push(
      <text key={`h${i}`} x={W / 2} y={(y += 3.6)} textAnchor="middle" fontSize={i === 0 ? 2.8 : 2.4} fontWeight={i === 0 ? 700 : 400}>
        {h}
      </text>
    )
  );
  els.push(
    <text key="legal" x={W / 2} y={(y += 3.6)} textAnchor="middle" fontSize={2.2}>
      {legal.length ? legal.join(" · ") : "ICE / IF / RC : à compléter dans Paramètres"}
    </text>
  );
  y += 3;
  els.push(<g key="l1">{line(y)}</g>);
  els.push(
    <text key="title" x={W / 2} y={(y += 6)} textAnchor="middle" fontSize={3.6} fontWeight={800} letterSpacing={0.6}>
      BON DE LIVRAISON
    </text>
  );
  els.push(
    <text key="ref" x={W / 2} y={(y += 4.4)} textAnchor="middle" fontSize={2.8}>
      {t.ref} · {new Date().toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}
    </text>
  );
  if (t.customer)
    els.push(
      <text key="cust" x={W / 2} y={(y += 4)} textAnchor="middle" fontSize={2.8} fontWeight={600}>
        Client : {t.customer}
      </text>
    );
  y += 3;
  els.push(<g key="l2">{line(y)}</g>);
  t.lines.forEach((l, i) => {
    els.push(
      <g key={`ln${i}`} fontSize={2.7}>
        <text x={4} y={(y += 4.6)} fontWeight={600}>
          {l.name.length > 38 ? `${l.name.slice(0, 37)}…` : l.name}
        </text>
        <text x={4} y={(y += 3.8)}>
          {l.qty} × {money(l.price)}
        </text>
        <text x={W - 4} y={y} textAnchor="end" fontWeight={600}>
          {money(l.qty * l.price)}
        </text>
      </g>
    );
  });
  y += 3;
  els.push(<g key="l3">{line(y)}</g>);
  const tot: [string, string, boolean][] = [
    ["Total HT", money(ht), false],
    [`TVA ${rate} %`, money(tva), false],
    ["TOTAL TTC", money(ttc), true],
  ];
  tot.forEach(([a, b, strong], i) =>
    els.push(
      <g key={`t${i}`} fontSize={strong ? 3.6 : 2.8} fontWeight={strong ? 800 : 400}>
        <text x={4} y={(y += strong ? 5.4 : 4)}>
          {a}
        </text>
        <text x={W - 4} y={y} textAnchor="end">
          {b}
        </text>
      </g>
    )
  );
  els.push(
    <text key="pay" x={4} y={(y += 4.4)} fontSize={2.6}>
      Règlement : {t.payment}
    </text>
  );
  y += 3;
  els.push(<g key="l4">{line(y)}</g>);
  y += 3;
  els.push(<Barcode key="bc" x={8} y={y} w={64} h={12} text={t.ref} />);
  y += 15;
  els.push(<QR key="qr" x={W / 2 - 11} y={y} size={22} text={`https://www.kansotex.com/fr?ref=${encodeURIComponent(t.ref)}`} color="#000" />);
  y += 25;
  wrap(t.message, 64, 3).forEach((m, i) =>
    els.push(
      <text key={`m${i}`} x={W / 2} y={(y += 4)} textAnchor="middle" fontSize={3} fontStyle="italic">
        {m}
      </text>
    )
  );
  els.push(
    <text key="ft" x={W / 2} y={(y += 5)} textAnchor="middle" fontSize={2.3} letterSpacing={0.5}>
      KANSOTEX.COM · MARRAKECH
    </text>
  );
  els.push(<Icon key="ic" uid={uid} d={{ ...d, foil: "none" }} cx={W / 2} cy={(y += 8)} size={7} color="#000" plain />);
  return (
    <g fontFamily={SANS} fill="#000">
      <rect width={W} height={ticketHeight(d)} fill="#fff" />
      {els}
    </g>
  );
}

// ---------------------------------------------------------------------------

function Card({ d, uid }: { d: Design; uid: string }) {
  const c = d.colors;
  const k = d.card;
  const W = 148;
  const H = 105;
  const lines = wrap(k.message, 96, 3.6, 0.5).slice(0, 7);
  return (
    <g fontFamily={SANS}>
      {/* recto */}
      <rect width={W} height={H} fill={c.outside} />
      {d.kraft && <rect width={W} height={H} filter={`url(#${uid}-kraft)`} opacity="0.55" />}
      {d.pattern !== "none" && <rect width={W} height={H} fill={`url(#${uid}-${d.pattern})`} opacity={d.patternOpacity} />}
      <rect x={6} y={6} width={W - 12} height={H - 12} fill="none" stroke={c.accent} strokeWidth="0.4" />
      <Icon uid={uid} d={d} cx={W / 2} cy={H / 2} size={30} color={d.foil !== "none" ? c.accent : c.ink} />
      {/* verso */}
      <g transform={`translate(0 ${H + 10})`}>
        <rect width={W} height={H} fill="#fbf9f4" />
        <Wordmark uid={uid} d={{ ...d, foil: "none" }} x={14} y={13} w={30} color="#161513" />
        <text x={W - 14} y={17.2} textAnchor="end" fontSize={4.2} letterSpacing={1} fontFamily={displayFamily(k.title)} fill="#161513">
          {k.title}
        </text>
        <rect x={14} y={21.5} width={W - 28} height={0.3} fill="#c5a059" />
        {lines.map((l, i) => (
          <text key={i} x={14} y={30 + i * 5.4} fontSize={3.6} fontStyle="italic" fill="#161513">
            {l}
          </text>
        ))}
        <text x={14} y={30 + lines.length * 5.4 + 5} fontSize={3.4} fontWeight={600} fill="#161513">
          {k.signature}
        </text>
        {k.promo && (
          <g transform="translate(14 78)">
            <rect width={56} height={14} rx={2} fill="#161513" />
            <text x={6} y={6} fontSize={2.4} fill="#c5a059" letterSpacing={0.5}>
              VOTRE PROCHAINE COMMANDE
            </text>
            <text x={6} y={11.2} fontSize={4} fontWeight={700} fill="#fff" fontFamily={displayFamily(k.promo)} letterSpacing={0.6}>
              {k.promo}
            </text>
          </g>
        )}
        <QR x={W - 14 - 28} y={H - 14 - 34} size={28} text={d.qrUrl} color="#161513" />
        <text x={W - 14 - 14} y={H - 14} textAnchor="middle" fontSize={2.5} fill="#161513">
          Scannez · laissez un avis
        </text>
      </g>
    </g>
  );
}

// ---------------------------------------------------------------------------
// A4 documents: bon de livraison & liste de colisage
// ---------------------------------------------------------------------------

const INK = "#161513";
/** Documents use the SF system stack (San Francisco on Apple, Segoe UI / Helvetica / Arial elsewhere). */
const SF = "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro Display', 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif";
const GREY = "#6f6a62";
const LINE = "#e2dccf";
const CREAM = "#f8f6f0";

function parcelCount(lines: { parcel: string }[]) {
  let max = 0;
  for (const l of lines) for (const n of String(l.parcel || "").match(/\d+/g) || []) max = Math.max(max, Number(n));
  return max;
}

function DocHeader({ d, uid, title, company }: { d: Design; uid: string; title: string; company: Company }) {
  const doc = d.doc;
  return (
    <g fontFamily={SF}>
      <Wordmark uid={uid} d={{ ...d, foil: "none" }} x={14} y={15} w={50} color={INK} />
      <text x={14} y={30.5} fontSize={2.5} letterSpacing={0.9} fill={GREY}>
        MAISON TEXTILE · MARRAKECH
      </text>
      <text x={196} y={20} textAnchor="end" fontSize={5.6} fontWeight={700} letterSpacing={0.5} fill={INK}>
        {title}
      </text>
      <text x={196} y={25.5} textAnchor="end" fontSize={3.2} fontWeight={600} fill={INK}>
        N° {doc.number}
      </text>
      <text x={196} y={30} textAnchor="end" fontSize={2.7} fill={GREY}>
        {doc.date ? new Date(doc.date).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }) : ""}
      </text>
      <rect x={14} y={35} width={182} height={0.5} fill="#c5a059" />
      {/* parties */}
      {[
        {
          x: 14,
          label: "EXPÉDITEUR",
          lines: [
            company.legalName || "Kanso Business SARL",
            [company.address, company.city].filter(Boolean).join(", ") || "983 Al Massar, Route de Safi, Marrakech",
            [company.phone || "+212 5 24 20 09 96", company.email || "contact@kansotex.com"].join(" · "),
            company.ice ? `ICE ${company.ice}` : "",
          ],
        },
        {
          x: 108,
          label: "DESTINATAIRE",
          lines: [doc.clientCompany || doc.client || "Client", doc.clientCompany && doc.client ? `À l'attention de : ${doc.client}` : "", [doc.clientAddress, doc.clientCity].filter(Boolean).join(", "), [doc.clientPhone, doc.clientIce && `ICE ${doc.clientIce}`].filter(Boolean).join(" · ")],
        },
      ].map((b) => (
        <g key={b.label}>
          <rect x={b.x} y={40} width={88} height={31} rx={1.5} fill="#ffffff" stroke={LINE} strokeWidth={0.35} />
          <text x={b.x + 4} y={46} fontSize={2.3} fontWeight={700} letterSpacing={0.7} fill={GREY}>
            {b.label}
          </text>
          {b.lines
            .filter(Boolean)
            .slice(0, 4)
            .map((l, i) => (
              <text key={i} x={b.x + 4} y={52 + i * 4.6} fontSize={i === 0 ? 3.5 : 2.9} fontWeight={i === 0 ? 700 : 400} fill={INK}>
                {l.length > 58 ? `${l.slice(0, 57)}…` : l}
              </text>
            ))}
        </g>
      ))}
      {/* meta strip */}
      <rect x={14} y={75} width={182} height={13} rx={1.5} fill={CREAM} />
      {[
        ["COMMANDE", doc.orderRef],
        ["PROJET", doc.project],
        ["TRANSPORT", doc.carrier],
        ["COLIS", String(parcelCount(doc.lines) || "—")],
      ].map(([k, v], i) => (
        <g key={k}>
          <text x={18 + i * 45.5} y={80} fontSize={2.2} fontWeight={700} letterSpacing={0.6} fill={GREY}>
            {k}
          </text>
          <text x={18 + i * 45.5} y={85} fontSize={3} fontWeight={600} fill={INK}>
            {(v || "—").length > 26 ? `${(v || "").slice(0, 25)}…` : v || "—"}
          </text>
        </g>
      ))}
    </g>
  );
}

function DocFooter({ d, uid, company, sign }: { d: Design; uid: string; company: Company; sign: string[] }) {
  const legal = [company.legalName || "Kanso Business SARL", company.ice && `ICE ${company.ice}`, company.identifiantFiscal && `IF ${company.identifiantFiscal}`, company.rc && `RC ${company.rc}`, company.patente && `TP ${company.patente}`].filter(Boolean).join("  ·  ");
  const bw = (182 - (sign.length - 1) * 4) / sign.length;
  return (
    <g fontFamily={SF}>
      {sign.map((label, i) => (
        <g key={label}>
          <rect x={14 + i * (bw + 4)} y={236} width={bw} height={32} rx={1.5} fill="#ffffff" stroke={LINE} strokeWidth={0.35} />
          <text x={18 + i * (bw + 4)} y={242} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill={GREY}>
            {label.toUpperCase()}
          </text>
          <text x={18 + i * (bw + 4)} y={264.5} fontSize={2.2} fill="#a39d93">
            Nom, date et signature
          </text>
        </g>
      ))}
      <rect x={14} y={276} width={182} height={0.3} fill={LINE} />
      <text x={14} y={281.5} fontSize={2.3} fill={GREY}>
        {legal}
      </text>
      <text x={14} y={285.5} fontSize={2.3} fill={GREY}>
        {[company.website || "www.kansotex.com", company.phone || "+212 5 24 20 09 96"].join("  ·  ")}
      </text>
      <Icon uid={uid} d={{ ...d, foil: "none" }} cx={190} cy={283} size={7} color={INK} plain />
    </g>
  );
}

function DeliveryNote({ d, uid, company }: { d: Design; uid: string; company: Company }) {
  const doc = d.doc;
  const prices = doc.showPrices;
  const rate = Number(company.tvaRate || "20") || 0;
  const cols = prices
    ? [
        { k: "ref", t: "RÉF.", x: 17, w: 22 },
        { k: "name", t: "DÉSIGNATION", x: 40, w: 60 },
        { k: "size", t: "TAILLE", x: 102, w: 18 },
        { k: "qty", t: "QTÉ", x: 128, w: 10, r: true },
        { k: "parcel", t: "COLIS", x: 140, w: 14 },
        { k: "price", t: "P.U. HT", x: 172, w: 16, r: true },
        { k: "total", t: "TOTAL HT", x: 193, w: 18, r: true },
      ]
    : [
        { k: "ref", t: "RÉF.", x: 17, w: 24 },
        { k: "name", t: "DÉSIGNATION", x: 44, w: 78 },
        { k: "size", t: "TAILLE", x: 124, w: 20 },
        { k: "qty", t: "QTÉ", x: 156, w: 10, r: true },
        { k: "unit", t: "UNITÉ", x: 160, w: 12 },
        { k: "parcel", t: "COLIS", x: 178, w: 16 },
      ];
  const rows = doc.lines.slice(0, 14);
  const y0 = 93;
  const rh = 8.4;
  const totalQty = rows.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const totalKg = rows.reduce((s, l) => s + (Number(l.weight) || 0), 0);
  const ht = rows.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.price) || 0), 0);
  const ty = y0 + 9 + rows.length * rh + 6;
  const fmt = (n: number) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  const cell = (l: (typeof rows)[number], k: string) =>
    k === "total" ? fmt((Number(l.qty) || 0) * (Number(l.price) || 0)) : k === "price" ? fmt(Number(l.price) || 0) : String((l as unknown as Record<string, unknown>)[k] ?? "");
  return (
    <g fontFamily={SF}>
      <rect width={210} height={297} fill="#ffffff" />
      <DocHeader d={d} uid={uid} title="BON DE LIVRAISON" company={company} />
      <rect x={14} y={y0} width={182} height={9} rx={1.2} fill={INK} />
      {cols.map((c) => (
        <text key={c.k} x={c.x} y={y0 + 6} textAnchor={c.r ? "end" : "start"} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill="#ffffff">
          {c.t}
        </text>
      ))}
      {rows.map((l, i) => (
        <g key={i}>
          {i % 2 === 1 && <rect x={14} y={y0 + 9 + i * rh} width={182} height={rh} fill={CREAM} />}
          {cols.map((c) => {
            const v = cell(l, c.k);
            const max = Math.floor(c.w / 1.55);
            return (
              <text key={c.k} x={c.x} y={y0 + 9 + i * rh + 5.4} textAnchor={c.r ? "end" : "start"} fontSize={c.k === "name" ? 3 : 2.8} fontWeight={c.k === "name" || c.k === "qty" ? 600 : 400} fill={INK}>
                {v.length > max ? `${v.slice(0, max - 1)}…` : v}
              </text>
            );
          })}
        </g>
      ))}
      <rect x={14} y={y0 + 9 + rows.length * rh} width={182} height={0.35} fill={LINE} />
      {/* totals */}
      <g>
        {[
          ["Articles livrés", `${totalQty}`],
          ["Nombre de colis", `${parcelCount(rows) || "—"}`],
          ["Poids brut", `${fmt(totalKg)} kg`],
        ].map(([k, v], i) => (
          <g key={k}>
            <text x={18} y={ty + 4 + i * 5.2} fontSize={2.8} fill={GREY}>
              {k}
            </text>
            <text x={62} y={ty + 4 + i * 5.2} fontSize={2.9} fontWeight={700} fill={INK}>
              {v}
            </text>
          </g>
        ))}
        {prices && (
          <g>
            {[
              ["Total HT", `${fmt(ht)} MAD`, false],
              [`TVA ${rate} %`, `${fmt(ht * (rate / 100))} MAD`, false],
              ["Total TTC", `${fmt(ht * (1 + rate / 100))} MAD`, true],
            ].map(([k, v, strong], i) => (
              <g key={String(k)}>
                {strong && <rect x={128} y={ty + 7.6 + i * 5.2} width={68} height={7} rx={1} fill={INK} />}
                <text x={132} y={ty + 4 + i * 5.2 + (strong ? 8 : 0)} fontSize={2.9} fontWeight={strong ? 700 : 400} fill={strong ? "#fff" : GREY}>
                  {String(k)}
                </text>
                <text x={192} y={ty + 4 + i * 5.2 + (strong ? 8 : 0)} textAnchor="end" fontSize={3} fontWeight={700} fill={strong ? "#fff" : INK}>
                  {String(v)}
                </text>
              </g>
            ))}
          </g>
        )}
      </g>
      {/* notes + codes */}
      <g>
        <rect x={14} y={206} width={146} height={24} rx={1.5} fill={CREAM} />
        <text x={18} y={212} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill={GREY}>
          OBSERVATIONS
        </text>
        {wrap(doc.notes, 136, 2.8, 0.5)
          .slice(0, 3)
          .map((l, i) => (
            <text key={i} x={18} y={217.5 + i * 4.2} fontSize={2.8} fill={INK}>
              {l}
            </text>
          ))}
        <QR x={166} y={202} size={30} text={`https://www.kansotex.com/fr?bl=${encodeURIComponent(doc.number)}`} color={INK} />
      </g>
      <g transform="translate(150 186)">
        <Barcode x={0} y={0} w={46} h={10} text={doc.number} color={INK} />
        <text x={23} y={13.5} textAnchor="middle" fontSize={2.3} fill={GREY} fontFamily="'SFMono-Regular', Menlo, Consolas, monospace">
          {doc.number}
        </text>
      </g>
      <DocFooter d={d} uid={uid} company={company} sign={["Préparé par l'atelier", "Transporteur", "Réception client & cachet"]} />
    </g>
  );
}

function PackingList({ d, uid, company }: { d: Design; uid: string; company: Company }) {
  const doc = d.doc;
  const rows = doc.lines.slice(0, 15);
  const y0 = 93;
  const rh = 8.4;
  const cols = [
    { k: "parcel", t: "COLIS", x: 17, w: 14 },
    { k: "ref", t: "RÉF.", x: 33, w: 22 },
    { k: "name", t: "CONTENU", x: 57, w: 70 },
    { k: "size", t: "TAILLE", x: 129, w: 20 },
    { k: "qty", t: "QTÉ", x: 160, w: 9, r: true },
    { k: "weight", t: "POIDS KG", x: 180, w: 14, r: true },
  ];
  const totalQty = rows.reduce((s, l) => s + (Number(l.qty) || 0), 0);
  const totalKg = rows.reduce((s, l) => s + (Number(l.weight) || 0), 0);
  const ty = y0 + 9 + rows.length * rh + 8;
  return (
    <g fontFamily={SF}>
      <rect width={210} height={297} fill="#ffffff" />
      <DocHeader d={d} uid={uid} title="LISTE DE COLISAGE" company={company} />
      <rect x={14} y={y0} width={182} height={9} rx={1.2} fill={INK} />
      {cols.map((c) => (
        <text key={c.k} x={c.x} y={y0 + 6} textAnchor={c.r ? "end" : "start"} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill="#ffffff">
          {c.t}
        </text>
      ))}
      <text x={192} y={y0 + 6} textAnchor="end" fontSize={2.3} fontWeight={700} fill="#ffffff">
        ✓
      </text>
      {rows.map((l, i) => (
        <g key={i}>
          {i % 2 === 1 && <rect x={14} y={y0 + 9 + i * rh} width={182} height={rh} fill={CREAM} />}
          {cols.map((c) => {
            const raw = (l as unknown as Record<string, unknown>)[c.k];
            const v = c.k === "weight" ? new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(Number(raw) || 0) : String(raw ?? "");
            const max = Math.floor(c.w / 1.55);
            return (
              <text key={c.k} x={c.x} y={y0 + 9 + i * rh + 5.4} textAnchor={c.r ? "end" : "start"} fontSize={c.k === "parcel" ? 3.2 : 2.9} fontWeight={c.k === "parcel" || c.k === "qty" ? 700 : 400} fill={INK}>
                {v.length > max ? `${v.slice(0, max - 1)}…` : v}
              </text>
            );
          })}
          <rect x={188.5} y={y0 + 9 + i * rh + 2.2} width={4} height={4} rx={0.6} fill="none" stroke={INK} strokeWidth={0.3} />
        </g>
      ))}
      <rect x={14} y={y0 + 9 + rows.length * rh} width={182} height={0.35} fill={LINE} />
      {[
        ["COLIS", String(parcelCount(rows) || "—")],
        ["ARTICLES", String(totalQty)],
        ["POIDS BRUT", `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(totalKg)} kg`],
      ].map(([k, v], i) => (
        <g key={k}>
          <rect x={14 + i * 62} y={ty} width={58} height={18} rx={1.5} fill={i === 0 ? INK : CREAM} />
          <text x={18 + i * 62} y={ty + 6} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill={i === 0 ? "#c5a059" : GREY}>
            {k}
          </text>
          <text x={18 + i * 62} y={ty + 14} fontSize={5.4} fontWeight={700} fill={i === 0 ? "#fff" : INK}>
            {v}
          </text>
        </g>
      ))}
      <g>
        <rect x={14} y={206} width={146} height={24} rx={1.5} fill={CREAM} />
        <text x={18} y={212} fontSize={2.3} fontWeight={700} letterSpacing={0.6} fill={GREY}>
          CONTRÔLE AVANT EXPÉDITION
        </text>
        <text x={18} y={218} fontSize={2.8} fill={INK}>
          Cochez chaque ligne au chargement. Chaque carton porte son étiquette de contenu
        </text>
        <text x={18} y={222.2} fontSize={2.8} fill={INK}>
          avec le même numéro de colis.
        </text>
        <QR x={166} y={202} size={30} text={`https://www.kansotex.com/fr?colisage=${encodeURIComponent(doc.number)}`} color={INK} />
      </g>
      <DocFooter d={d} uid={uid} company={company} sign={["Contrôlé par (atelier)", "Chargé par", "Réceptionné par"]} />
    </g>
  );
}

// ---------------------------------------------------------------------------

export const AccessorySvg = forwardRef<SVGSVGElement, { d: Design; company: Company; cut?: boolean; className?: string; style?: React.CSSProperties }>(function AccessorySvg(
  { d, company, cut = false, className, style },
  ref
) {
  const uid = useUid("a");
  const { w, h } = accessorySize(d);
  return (
    <svg ref={ref} xmlns="http://www.w3.org/2000/svg" viewBox={`0 0 ${w} ${h}`} className={className} style={style} data-mm-width={w} data-mm-height={h}>
      <ArtDefs uid={uid} d={d} />
      {d.kind === "sticker" && <Sticker d={d} uid={uid} cut={cut} />}
      {d.kind === "label" && (d.label.mode === "contents" ? <ContentsLabel d={d} uid={uid} /> : <ShippingLabel d={d} uid={uid} company={company} />)}
      {d.kind === "ticket" && <Ticket d={d} uid={uid} company={company} />}
      {d.kind === "card" && <Card d={d} uid={uid} />}
      {d.kind === "delivery" && <DeliveryNote d={d} uid={uid} company={company} />}
      {d.kind === "packing" && <PackingList d={d} uid={uid} company={company} />}
    </svg>
  );
});
