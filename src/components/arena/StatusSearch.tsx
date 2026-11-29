"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";

/** Search the status list by (part of) a username; results update as you type. */
export function StatusSearch() {
  const tx = useT();
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState(params.get("q") ?? "");
  const first = useRef(true);

  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (q.trim()) next.set("q", q.trim()); else next.delete("q");
      router.replace(`${path}?${next.toString()}`, { scroll: false });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} maxLength={40}
        placeholder={tx("Search by username…")} aria-label={tx("Search by username")}
        className="input w-full pl-9 pr-9" />
      {q && <button type="button" onClick={() => setQ("")} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-fg" aria-label={tx("Clear")}><X className="h-4 w-4" /></button>}
    </label>
  );
}
