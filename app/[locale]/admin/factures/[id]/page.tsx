import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { AdminLoginView } from "@/components/AdminLoginView";
import { PrintButton } from "@/components/admin/PrintButton";
import { getSession } from "@/lib/session";
import { getInvoice, getSettings } from "@/lib/adminCommerce";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Facture — Kansotex", robots: { index: false, follow: false } };

const PAY: Record<string, string> = {
  transfer: "Virement bancaire",
  cod: "Paiement à la livraison",
  pro_invoice: "Facture pro",
  card: "Carte bancaire",
  cheque: "Chèque",
  cash: "Espèces",
};

export default async function InvoicePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  const session = await getSession().catch(() => null);
  if (!session || session.role !== "ADMIN") return <AdminLoginView />;

  const [invoice, { settings: s }] = await Promise.all([getInvoice(id).catch(() => null), getSettings()]);
  if (!invoice) notFound();

  const money = (n: number) => new Intl.NumberFormat("fr-FR", { style: "currency", currency: invoice.currency, minimumFractionDigits: 2 }).format(n);
  const issued = new Date(invoice.createdAt);
  const due = new Date(issued.getTime() + (Number(s.paymentTermsDays) || 30) * 86400000);
  const d = (x: Date) => x.toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric", timeZone: "Africa/Casablanca" });
  const legal = [s.ice && `ICE ${s.ice}`, s.identifiantFiscal && `IF ${s.identifiantFiscal}`, s.rc && `RC ${s.rc}`, s.patente && `TP ${s.patente}`, s.cnss && `CNSS ${s.cnss}`].filter(Boolean);

  return (
    <div className="min-h-screen bg-[#ece8df] py-10 print:bg-white print:py-0">
      <style>{`@page { size: A4; margin: 14mm; } @media print { header, footer, nav, .no-print { display: none !important; } body { background: #fff !important; padding: 0 !important; } }`}</style>
      <div className="no-print mx-auto mb-5 flex max-w-[820px] items-center justify-between px-4">
        <a href={`/${locale}/admin#finance-invoices`} className="text-xs font-semibold text-[#161513]/60 hover:text-[#161513]">
          ← Factures
        </a>
        <PrintButton />
      </div>

      <article className="relative mx-auto max-w-[820px] bg-white px-12 py-12 text-[13px] text-[#161513] shadow-[0_30px_80px_-40px_rgba(22,21,19,0.5)] print:max-w-none print:px-0 print:py-0 print:shadow-none">
        {invoice.status === "CANCELLED" && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <span className="-rotate-12 rounded-xl border-4 border-[#b4442a]/40 px-8 py-3 text-5xl font-bold tracking-widest text-[#b4442a]/40">ANNULÉE</span>
          </div>
        )}
        <header className="flex items-start justify-between gap-8 border-b border-[#161513] pb-8">
          <div>
            <Image src="/KANSOTEX-marque-Black.png" alt="Kansotex" width={500} height={120} className="h-auto w-[150px]" priority />
            <div className="mt-5 space-y-0.5 text-[11px] leading-relaxed text-[#161513]/65">
              <p className="font-semibold text-[#161513]">{s.legalName || s.companyName}</p>
              {s.address && <p>{s.address}</p>}
              <p>{[s.city, s.country].filter(Boolean).join(", ")}</p>
              <p>{[s.phone, s.email, s.website].filter(Boolean).join(" · ")}</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-[#c5a059]">Facture</p>
            <p className="mt-1 font-mono text-2xl font-bold">{invoice.number}</p>
            <dl className="mt-4 space-y-1 text-[11px] text-[#161513]/65">
              <div>
                <dt className="inline">Date : </dt>
                <dd className="inline font-medium text-[#161513]">{d(issued)}</dd>
              </div>
              <div>
                <dt className="inline">Échéance : </dt>
                <dd className="inline font-medium text-[#161513]">{d(due)}</dd>
              </div>
              <div>
                <dt className="inline">Commande : </dt>
                <dd className="inline font-mono text-[#161513]">{invoice.orderRef}</dd>
              </div>
            </dl>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-8 py-8">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#161513]/40">Facturé à</p>
            <p className="mt-2 text-[15px] font-semibold">{invoice.customerCompany || invoice.customerName}</p>
            {invoice.customerCompany && <p>{invoice.customerName}</p>}
            {invoice.customerAddress && <p className="text-[#161513]/65">{invoice.customerAddress}</p>}
            {invoice.customerEmail && <p className="text-[#161513]/65">{invoice.customerEmail}</p>}
            {invoice.customerIce && <p className="mt-1 font-mono text-[11px]">ICE {invoice.customerIce}</p>}
          </div>
          <div className="text-right">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#161513]/40">Statut</p>
            <p className="mt-2 text-[15px] font-semibold">{invoice.status === "PAID" ? "Acquittée" : invoice.status === "CANCELLED" ? "Annulée" : "À régler"}</p>
            {invoice.status === "PAID" && (
              <p className="text-[#161513]/65">
                {invoice.paidAt ? `le ${d(new Date(invoice.paidAt))}` : ""}
                {invoice.paymentMethod ? ` · ${PAY[invoice.paymentMethod] || invoice.paymentMethod}` : ""}
              </p>
            )}
          </div>
        </section>

        <table className="w-full border-collapse">
          <thead>
            <tr className="border-y border-[#161513] text-[10px] uppercase tracking-[0.18em] text-[#161513]/55">
              <th className="py-3 text-left font-semibold">Désignation</th>
              <th className="py-3 text-right font-semibold">Qté</th>
              <th className="py-3 text-right font-semibold">P.U. TTC</th>
              <th className="py-3 text-right font-semibold">Total TTC</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((l, i) => (
              <tr key={i} className="border-b border-[#efe9df]">
                <td className="py-3 pr-4">{l.label}</td>
                <td className="py-3 text-right tabular-nums">{l.quantity}</td>
                <td className="py-3 text-right tabular-nums">{money(l.unitPrice)}</td>
                <td className="py-3 text-right tabular-nums">{money(l.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 flex justify-end">
          <dl className="w-72 space-y-2 text-[13px]">
            <div className="flex justify-between">
              <dt className="text-[#161513]/60">Total HT</dt>
              <dd className="tabular-nums">{money(invoice.totalHt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#161513]/60">TVA {Math.round(invoice.tvaRate * 100)} %</dt>
              <dd className="tabular-nums">{money(invoice.tva)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#161513] pt-3 text-[16px] font-bold">
              <dt>Total TTC</dt>
              <dd className="tabular-nums">{money(invoice.totalTtc)}</dd>
            </div>
          </dl>
        </div>

        {(s.bank || s.rib) && invoice.status !== "PAID" && (
          <div className="mt-10 rounded-lg bg-[#faf8f5] px-5 py-4 text-[11px] print:border print:border-[#e5dfd5]">
            <p className="font-semibold uppercase tracking-[0.18em] text-[#161513]/50">Règlement par virement</p>
            <p className="mt-1">
              {s.bank} {s.rib && <span className="font-mono">· RIB {s.rib}</span>}
            </p>
          </div>
        )}

        <footer className="mt-14 border-t border-[#e5dfd5] pt-5 text-center text-[10px] leading-relaxed text-[#161513]/50">
          {s.invoiceFooter && <p className="mb-1 font-serif text-[13px] italic text-[#161513]/70">{s.invoiceFooter}</p>}
          <p>{[s.legalName || s.companyName, ...legal].join(" · ")}</p>
          {legal.length === 0 && <p className="no-print mt-1 text-[#a3402a]">Renseignez ICE, IF et RC dans Paramètres pour des factures conformes.</p>}
        </footer>
      </article>
    </div>
  );
}
