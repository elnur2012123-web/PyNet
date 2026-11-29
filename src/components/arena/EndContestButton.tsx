"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2, OctagonX } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";

/** Stop a running round right now (staff with the "End contests" permission). */
export function EndContestButton({ contestId, title }: { contestId: number; title: string }) {
  const tx = useT();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const end = async () => {
    if (!confirm(`${tx("End this round now?")}\n\n${title}\n\n${tx("Submissions stop counting at once and the final standings are calculated. This can't be undone.")}`)) return;
    setBusy(true); setErr("");
    const r = await fetch("/api/admin/arena", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "end_contest", id: contestId }) });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) { setErr(j.error || "Could not end the round."); return; }
    router.refresh();
  };
  return (
    <div className="border-t border-border pt-3">
      <button onClick={end} disabled={busy} className="btn-danger btn-sm w-full">
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <OctagonX className="h-4 w-4" />} {tx("End contest now")}
      </button>
      {err && <p className="mt-1 text-xs text-danger">{err}</p>}
    </div>
  );
}
