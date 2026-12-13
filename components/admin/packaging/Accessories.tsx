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
          <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - m * 0.22} ry={h / 2 - m * 0.22} fill="none" stroke={foilFill} strokeWidth={m * 0.006} />
          {st.shape === "round" && (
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
  return 128 + d.ticket.lines.length * 9 + Math.max(0, wrap(d.ticket.message, 64, 3).length - 1) * 4;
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
  els.push(<Icon key="ic" uid={uid} d={{ ...d, foil: "none" }} cx={W / 2} cy={(y += 6)} size={10} color="#000" plain />);
  y += 8;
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
      <Icon uid={uid} d={d} cx={W / 2} cy={34} size={18} color={c.accent} />
      <text x={W / 2} y={62} textAnchor="middle" fontSize={13} letterSpacing={2} fontFamily={displayFamily(k.title)} fill={d.foil !== "none" && d.foil !== "blind" ? `url(#${uid}-foil)` : c.ink}>
        {k.title}
      </text>
      <Wordmark uid={uid} d={d} x={W / 2 - 17} y={78} w={34} color={c.ink} />
      {/* verso */}
      <g transform={`translate(0 ${H + 10})`}>
        <rect width={W} height={H} fill="#fbf9f4" />
        <rect x={6} y={6} width={W - 12} height={H - 12} fill="none" stroke="#e5dfd5" strokeWidth="0.35" />
        {lines.map((l, i) => (
          <text key={i} x={14} y={22 + i * 5.4} fontSize={3.6} fontStyle="italic" fill="#161513">
            {l}
          </text>
        ))}
        <text x={14} y={22 + lines.length * 5.4 + 6} fontSize={3.4} fontWeight={600} fill="#161513">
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
    </svg>
  );
});
