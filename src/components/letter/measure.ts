"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { greeting, splitParagraphs, type SheetContent } from "./sheet";
import letter from "./Letter.module.css";

export type FoldFit = { used: number; avail: number; fill: number; overflow: boolean };

const EMPTY: FoldFit = { used: 0, avail: 1, fill: 0, overflow: false };

type Rig = { host: HTMLDivElement; faces: HTMLDivElement[]; inners: HTMLDivElement[] };

// Mirrors faces.tsx. Plain DOM so it can run synchronously inside event handlers.
function fill(inner: HTMLElement, index: number, c: SheetContent) {
  inner.textContent = "";
  const add = (tag: "h2" | "p", text: string, cls?: string) => {
    const el = document.createElement(tag);
    el.textContent = text;
    if (cls) el.className = cls;
    inner.appendChild(el);
  };
  if (index === 0) add("h2", greeting(c.recipientName));
  for (const p of splitParagraphs(c.panels[index] ?? "")) add("p", p);
  if (index === 2 && c.signature.trim()) add("p", c.signature.trim(), letter.sign);
}

function measureOne(rig: Rig, index: number, c: SheetContent): FoldFit {
  fill(rig.inners[index], index, c);
  const face = rig.faces[index];
  const cs = getComputedStyle(face);
  const avail = face.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  const used = rig.inners[index].getBoundingClientRect().height;
  if (!(avail > 0)) return EMPTY;
  return { used, avail, fill: used / avail, overflow: used > avail + 0.5 };
}

/**
 * Measures real text against the real fold size using a hidden, fixed-size copy of the paper.
 * Because the paper is laid out in em units, results hold at every screen size.
 */
export function useFoldMeasurer() {
  const rigRef = useRef<Rig | null>(null);
  const [ready, setReady] = useState(false);
  const [fontVersion, setFontVersion] = useState(0);

  useEffect(() => {
    const host = document.createElement("div");
    host.className = letter.rig;
    host.setAttribute("aria-hidden", "true");
    const faces: HTMLDivElement[] = [];
    const inners: HTMLDivElement[] = [];
    for (let i = 0; i < 3; i++) {
      const panel = document.createElement("div");
      panel.className = letter.rigPanel;
      const face = document.createElement("div");
      face.className = cn(letter.rigFace, letter.type);
      const inner = document.createElement("div");
      face.appendChild(inner);
      panel.appendChild(face);
      host.appendChild(panel);
      faces.push(face);
      inners.push(inner);
    }
    document.body.appendChild(host);
    rigRef.current = { host, faces, inners };

    let alive = true;
    const bump = () => alive && setFontVersion((v) => v + 1);
    document.fonts.ready.then(() => {
      if (!alive) return;
      setReady(true);
      bump();
    });
    document.fonts.addEventListener("loadingdone", bump);

    return () => {
      alive = false;
      document.fonts.removeEventListener("loadingdone", bump);
      host.remove();
      rigRef.current = null;
    };
  }, []);

  const measure = useCallback((content: SheetContent): FoldFit[] => {
    const rig = rigRef.current;
    if (!rig) return [EMPTY, EMPTY, EMPTY];
    return [0, 1, 2].map((i) => measureOne(rig, i, content));
  }, []);

  /** Longest prefix of `text` that still fits fold `index` (given the rest of the content). */
  const fitText = useCallback(
    (index: number, text: string, content: SheetContent): string => {
      const rig = rigRef.current;
      if (!rig) return text;
      const fits = (t: string) => {
        const panels = content.panels.map((p, i) => (i === index ? t : p));
        return !measureOne(rig, index, { ...content, panels }).overflow;
      };
      if (fits(text)) return text;
      let lo = 0;
      let hi = text.length;
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2);
        if (fits(text.slice(0, mid))) lo = mid;
        else hi = mid - 1;
      }
      return text.slice(0, lo);
    },
    [],
  );

  return { ready, fontVersion, measure, fitText };
}
