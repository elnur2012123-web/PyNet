"use client";
import { useCallback, useEffect, useRef } from "react";

/**
 * During a running contest, counts how the solution got into the editor: characters typed vs
 * pasted, the last big paste and when it happened, and how long the contest tab was left
 * (hidden or not focused). Only numbers are kept — never the clipboard text. They're sent with
 * contest submissions and help the cheat detector tell typed code from pasted AI answers.
 */
export function useEditorTelemetry(active: boolean) {
  const t = useRef({ typed: 0, pasted: 0, pastes: 0, lastPaste: 0, lastPasteAt: 0, awayMs: 0, awayCount: 0, awaySince: 0, firstEditAt: 0 });

  useEffect(() => {
    if (!active) return;
    const leave = () => { if (!t.current.awaySince) { t.current.awaySince = Date.now(); t.current.awayCount++; } };
    const back = () => { if (t.current.awaySince) { t.current.awayMs += Date.now() - t.current.awaySince; t.current.awaySince = 0; } };
    const vis = () => (document.visibilityState === "hidden" ? leave() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    return () => { document.removeEventListener("visibilitychange", vis); window.removeEventListener("blur", leave); window.removeEventListener("focus", back); };
  }, [active]);

  const edited = () => { if (!t.current.firstEditAt) t.current.firstEditAt = Date.now(); };
  /** Put on the element that wraps the editor. */
  const handlers = {
    onPasteCapture: (e: React.ClipboardEvent) => {
      if (!active) return;
      const n = e.clipboardData?.getData("text")?.length ?? 0;
      if (!n) return;
      edited();
      t.current.pasted += n; t.current.pastes++;
      t.current.lastPaste = n; t.current.lastPasteAt = Date.now();
    },
    onKeyDownCapture: (e: React.KeyboardEvent) => {
      if (!active || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key.length === 1 || e.key === "Enter" || e.key === "Tab") { edited(); t.current.typed++; }
    },
  };

  /** Numbers to send with a submission. */
  const snapshot = useCallback(() => {
    const c = t.current, now = Date.now();
    return {
      typed: c.typed, pasted: c.pasted, pastes: c.pastes, lastPaste: c.lastPaste,
      lastPasteAgoMs: c.lastPasteAt ? now - c.lastPasteAt : -1,
      awayMs: c.awayMs + (c.awaySince ? now - c.awaySince : 0), awayCount: c.awayCount,
      editMs: c.firstEditAt ? now - c.firstEditAt : 0,
    };
  }, []);
  /** Start counting again for the next problem/submission. */
  const reset = useCallback(() => { t.current = { typed: 0, pasted: 0, pastes: 0, lastPaste: 0, lastPasteAt: 0, awayMs: 0, awayCount: 0, awaySince: 0, firstEditAt: 0 }; }, []);
  return { handlers, snapshot, reset };
}
