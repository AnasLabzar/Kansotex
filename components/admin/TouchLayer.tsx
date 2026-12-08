"use client";

// Touch-adaptive UI for the Command Center (iPhone, iPad, touchscreen laptops).
// - Knows whether the last input was a finger or a mouse (html[data-kx-input]).
// - A finger on a small control makes it grow to a comfortable size with a
//   spring animation, shows a soft ripple under the finger and taps the haptic
//   engine where available; it springs back on release.
// - In touch mode, CSS (globals.css) enlarges hit areas and input text.
// The ripple lives in its own layer outside React, so React's DOM is untouched.

import { useEffect } from "react";

const TARGET = 'button, a[href], [role="button"], [role="radio"], [role="switch"], [role="tab"], select, summary, label:has(> input[type="checkbox"])';
const COMFORT = 44; // Apple HIG minimum touch target (pt)

export function TouchLayer() {
  useEffect(() => {
    const html = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (window.matchMedia("(pointer: coarse)").matches) html.dataset.kxInput = "touch";

    const layer = document.createElement("div");
    layer.className = "kx-ripple-layer";
    layer.setAttribute("aria-hidden", "true");
    document.body.appendChild(layer);

    // grew: we set z-index / --kx-grow; ownPos: we switched a static element to relative
    let active: { el: HTMLElement; grew: boolean; ownPos: boolean } | null = null;

    const release = () => {
      if (!active) return;
      const { el, grew, ownPos } = active;
      active = null;
      el.classList.remove("kx-grow", "kx-press");
      // Let the spring-back finish before restoring the layout styles
      window.setTimeout(() => {
        if (!grew || el.classList.contains("kx-grow")) return;
        el.style.removeProperty("--kx-grow");
        el.style.removeProperty("z-index");
        if (ownPos) el.style.removeProperty("position");
      }, 320);
    };

    const ripple = (x: number, y: number, size: number) => {
      const r = document.createElement("span");
      r.className = "kx-ripple";
      r.style.left = `${x}px`;
      r.style.top = `${y}px`;
      r.style.setProperty("--kx-ripple", `${Math.max(56, Math.min(size * 1.6, 160))}px`);
      layer.appendChild(r);
      window.setTimeout(() => r.remove(), 650);
    };

    const onDown = (e: PointerEvent) => {
      const touch = e.pointerType === "touch" || e.pointerType === "pen";
      html.dataset.kxInput = touch ? "touch" : "mouse";
      if (!touch) return;
      const target = e.target as HTMLElement | null;
      const el = target?.closest<HTMLElement>(TARGET);
      if (!el || !el.closest(".kx-admin, .kx-overlay") || el.hasAttribute("disabled") || el.getAttribute("aria-disabled") === "true") return;

      release();
      const rect = el.getBoundingClientRect();
      const small = Math.min(rect.width, rect.height);
      ripple(e.clientX, e.clientY, Math.max(rect.width, rect.height));
      if ("vibrate" in navigator) {
        try {
          navigator.vibrate(small < COMFORT ? 8 : 5);
        } catch {
          // not allowed: ignore
        }
      }
      if (reduce.matches) return;

      // Small controls grow toward a comfortable target; large ones just "press"
      if (small < COMFORT && rect.width < 260) {
        const scale = Math.min(1.32, Math.max(1.1, COMFORT / Math.max(small, 1)));
        const pos = getComputedStyle(el).position;
        el.style.setProperty("--kx-grow", scale.toFixed(3));
        if (pos === "static") el.style.position = "relative";
        el.style.zIndex = "40";
        el.classList.add("kx-grow");
        active = { el, grew: true, ownPos: pos === "static" };
      } else {
        el.classList.add("kx-press");
        active = { el, grew: false, ownPos: false };
      }
    };

    const onMouseMove = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && html.dataset.kxInput === "touch" && (e.movementX || e.movementY)) html.dataset.kxInput = "mouse";
    };

    window.addEventListener("pointerdown", onDown, { passive: true, capture: true });
    window.addEventListener("pointerup", release, { passive: true, capture: true });
    window.addEventListener("pointercancel", release, { passive: true, capture: true });
    window.addEventListener("scroll", release, { passive: true, capture: true });
    window.addEventListener("pointermove", onMouseMove, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", onDown, { capture: true });
      window.removeEventListener("pointerup", release, { capture: true });
      window.removeEventListener("pointercancel", release, { capture: true });
      window.removeEventListener("scroll", release, { capture: true });
      window.removeEventListener("pointermove", onMouseMove);
      layer.remove();
      delete html.dataset.kxInput;
    };
  }, []);

  return null;
}
