// =============================================================================
// Export helpers: standalone SVG (fonts + images embedded), PNG at print
// resolution, and print-to-PDF at exact millimetre size.
// =============================================================================

const cache = new Map<string, string>();

async function toDataUri(url: string): Promise<string> {
  if (url.startsWith("data:")) return url;
  const abs = new URL(url, window.location.origin).href;
  if (cache.has(abs)) return cache.get(abs)!;
  const res = await fetch(abs);
  const blob = await res.blob();
  const uri = await new Promise<string>((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result));
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
  cache.set(abs, uri);
  return uri;
}

/** @font-face rules for Termina (local file) and Poppins (Next.js self-hosted file, when found). */
async function fontCss(): Promise<string> {
  const rules: string[] = [];
  try {
    const termina = await toDataUri("/fonts/termina/TerminaTest-Bold.otf");
    rules.push(`@font-face{font-family:'Termina';src:url(${termina}) format('opentype');font-weight:100 900;}`);
  } catch {
    // ignore
  }
  try {
    for (const sheet of Array.from(document.styleSheets)) {
      let cssRules: CSSRuleList;
      try {
        cssRules = sheet.cssRules;
      } catch {
        continue;
      }
      for (const r of Array.from(cssRules)) {
        if (r instanceof CSSFontFaceRule && /poppins/i.test(r.style.getPropertyValue("font-family"))) {
          const src = r.style.getPropertyValue("src");
          const m = src.match(/url\(["']?([^"')]+)["']?\)/);
          const weight = r.style.getPropertyValue("font-weight") || "400";
          const style = r.style.getPropertyValue("font-style") || "normal";
          const range = r.style.getPropertyValue("unicode-range");
          if (m && (!range || /U\+0000|U\+0-|U\+00/.test(range))) {
            const uri = await toDataUri(m[1]);
            rules.push(`@font-face{font-family:'Poppins';src:url(${uri}) format('woff2');font-weight:${weight};font-style:${style};}`);
          }
        }
      }
    }
  } catch {
    // ignore
  }
  return rules.join("\n");
}

/** Serialises an on-screen SVG into a standalone file at real mm size. */
export async function standaloneSvg(svg: SVGSVGElement, widthMm: number, heightMm: number): Promise<string> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.setAttribute("xmlns:xlink", "http://www.w3.org/1999/xlink");
  clone.setAttribute("width", `${widthMm}mm`);
  clone.setAttribute("height", `${heightMm}mm`);
  clone.removeAttribute("class");
  clone.removeAttribute("style");
  const images = Array.from(clone.querySelectorAll("image"));
  await Promise.all(
    images.map(async (img) => {
      const href = img.getAttribute("href") || img.getAttribute("xlink:href");
      if (href) img.setAttribute("href", await toDataUri(href));
    })
  );
  const css = await fontCss();
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = css;
  clone.insertBefore(style, clone.firstChild);
  let out = new XMLSerializer().serializeToString(clone);
  out = out.replace(/var\(--font-termina\),\s*/g, "").replace(/var\(--font-poppins\),\s*/g, "");
  return `<?xml version="1.0" encoding="UTF-8"?>\n${out}`;
}

function download(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export const slug = (s: string) =>
  (s || "kansotex")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

export async function downloadSvg(svg: SVGSVGElement, widthMm: number, heightMm: number, name: string) {
  const text = await standaloneSvg(svg, widthMm, heightMm);
  download(`${slug(name)}.svg`, new Blob([text], { type: "image/svg+xml" }));
}

/** PNG at `dpi` (capped to 6000 px on the long side). */
export async function downloadPng(svg: SVGSVGElement, widthMm: number, heightMm: number, name: string, dpi = 300) {
  const text = await standaloneSvg(svg, widthMm, heightMm);
  let pxW = (widthMm / 25.4) * dpi;
  let pxH = (heightMm / 25.4) * dpi;
  const k = Math.min(1, 6000 / Math.max(pxW, pxH));
  pxW = Math.round(pxW * k);
  pxH = Math.round(pxH * k);
  const img = new Image();
  const url = URL.createObjectURL(new Blob([text], { type: "image/svg+xml" }));
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Rendu PNG impossible"));
    img.src = url;
  });
  await new Promise((r) => setTimeout(r, 120)); // let embedded fonts settle
  const canvas = document.createElement("canvas");
  canvas.width = pxW;
  canvas.height = pxH;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, pxW, pxH);
  ctx.drawImage(img, 0, 0, pxW, pxH);
  URL.revokeObjectURL(url);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (blob) download(`${slug(name)}-${Math.round(dpi * k)}dpi.png`, blob);
}

/** Opens a print window at the exact physical size (→ "Enregistrer en PDF"). */
export async function printSvg(svg: SVGSVGElement, widthMm: number, heightMm: number, title: string, extraHtml = "") {
  const text = await standaloneSvg(svg, widthMm, heightMm);
  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${title}</title>
<style>@page{size:${Math.ceil(widthMm)}mm ${Math.ceil(heightMm + (extraHtml ? 160 : 0))}mm;margin:0}html,body{margin:0;padding:0;background:#fff}svg{display:block}
.sheet{font-family:Poppins,Helvetica,Arial,sans-serif;color:#161513;padding:10mm 12mm}
table{border-collapse:collapse;width:100%;font-size:11px}td,th{border-bottom:1px solid #e5dfd5;padding:5px 6px;text-align:left}th{background:#f8f6f0}
.r{text-align:right}</style></head><body>${text.replace(/^<\?xml[^>]*>/, "")}${extraHtml}
<script>window.onload=function(){setTimeout(function(){window.print()},350)}</script></body></html>`);
  w.document.close();
  return true;
}
