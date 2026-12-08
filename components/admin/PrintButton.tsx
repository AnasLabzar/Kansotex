"use client";

export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex h-9 items-center gap-2 rounded-full bg-[#161513] px-5 text-xs font-semibold text-[#faf8f5] hover:bg-black cursor-pointer"
    >
      Imprimer / PDF
    </button>
  );
}
