// =============================================================================
// Barcodes & QR codes rendered as pure SVG geometry (crisp at any print size).
// Code 128 (sets B and C, auto-switching for digit runs) + QR via "qrcode".
// =============================================================================
import QRCode from "qrcode";

const C128 = "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232".split(" ");
const STOP = "2331112";

/** Code 128 symbol values for a text (B, switching to C for runs of ≥4 digits). */
function code128Values(text: string): number[] {
  const clean = Array.from(text).filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) <= 126).join("");
  const values: number[] = [];
  let i = 0;
  let set: "B" | "C" | null = null;
  const digitRun = (from: number) => {
    let n = 0;
    while (from + n < clean.length && /\d/.test(clean[from + n])) n++;
    return n;
  };
  while (i < clean.length) {
    const run = digitRun(i);
    if (run >= 4) {
      const take = run - (run % 2);
      if (set !== "C") {
        values.push(set === null ? 105 : 99);
        set = "C";
      }
      for (let k = 0; k < take; k += 2) values.push(parseInt(clean.slice(i + k, i + k + 2), 10));
      i += take;
      continue;
    }
    if (set !== "B") {
      values.push(set === null ? 104 : 100);
      set = "B";
    }
    values.push(clean.charCodeAt(i) - 32);
    i++;
  }
  if (!values.length) values.push(104);
  let sum = values[0];
  for (let k = 1; k < values.length; k++) sum += values[k] * k;
  values.push(sum % 103);
  return values;
}

/** Bars as rectangles in module units. Returns total width in modules. */
export function code128(text: string): { bars: { x: number; w: number }[]; modules: number } {
  const widths = code128Values(text).map((v) => C128[v]).join("") + STOP;
  const bars: { x: number; w: number }[] = [];
  let x = 0;
  for (let k = 0; k < widths.length; k++) {
    const w = Number(widths[k]);
    if (k % 2 === 0) bars.push({ x, w });
    x += w;
  }
  return { bars, modules: x };
}

/** QR matrix → single SVG path (1 unit per module). */
export function qrPath(text: string, ecc: "L" | "M" | "Q" | "H" = "M"): { d: string; size: number } {
  const qr = QRCode.create(text || " ", { errorCorrectionLevel: ecc });
  const size = qr.modules.size;
  const data = qr.modules.data;
  let d = "";
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (data[y * size + x]) {
        let run = 1;
        while (x + run < size && data[y * size + x + run]) run++;
        d += `M${x} ${y}h${run}v1h-${run}z`;
        x += run;
      } else x++;
    }
  }
  return { d, size };
}
