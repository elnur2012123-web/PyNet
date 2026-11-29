"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Megaphone, X } from "lucide-react";
import { useLocale, useT } from "@/components/i18n/LocaleProvider";

interface Banner { id: string; title: string; body: string; link: string | null; kind: string }
const KEY = "pynest-banners-closed";
const closedIds = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? "[]"); } catch { return []; } };

/** Global announcements shown at the top of every page until they end or the reader closes them. */
export function SiteBanner() {
  const tx = useT();
  const locale = useLocale();
  const [banners, setBanners] = useState<Banner[]>([]);
  const [closed, setClosed] = useState<string[]>([]);

  useEffect(() => {
    setClosed(closedIds());
    let alive = true;
    const load = () => fetch(`/api/announcements?lang=${locale}`).then((r) => r.json())
      .then((d: { announcements?: Banner[] }) => { if (alive) setBanners(d.announcements ?? []); }).catch(() => {});
    load();
    const t = setInterval(load, 5 * 60_000);
    return () => { alive = false; clearInterval(t); };
  }, [locale]);

  const close = (id: string) => {
    const next = [...closed, id].slice(-50);
    setClosed(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* closed for this visit only */ }
  };

  const shown = banners.filter((b) => !closed.includes(b.id));
  if (!shown.length) return null;
  return (
    <div className="space-y-px">
      {shown.map((b) => (
        <div key={b.id} role="status" className={`flex items-start gap-3 border-b px-4 py-2.5 text-sm sm:px-6 ${b.kind === "fix" ? "border-warn/30 bg-warn/10" : "border-accent/30 bg-accent/10"}`}>
          <Megaphone className={`mt-0.5 h-4 w-4 shrink-0 ${b.kind === "fix" ? "text-warn" : "text-accent"}`} />
          <p className="min-w-0 flex-1">
            <b>{b.title}</b>
            {b.body && <span className="text-fg/80"> — {b.body}</span>}
            {b.link && <>{" "}<Link href={b.link} className="link whitespace-nowrap">{tx("Take a look")} →</Link></>}
          </p>
          <button onClick={() => close(b.id)} className="rounded-lg p-0.5 text-muted hover:bg-elevated hover:text-fg" aria-label={tx("Close")} title={tx("Close")}><X className="h-4 w-4" /></button>
        </div>
      ))}
    </div>
  );
}
