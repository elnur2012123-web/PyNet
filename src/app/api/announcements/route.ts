import { getServerSupabase } from "@/lib/supabase/server";
import { getLocale } from "@/i18n/server";
import { localizeWritten } from "@/i18n/content";

export const dynamic = "force-dynamic";

/**
 * Public, translated into the reader's language.
 *   /api/announcements               → banners showing on every page right now
 *   /api/announcements?contest=12    → announcements of round 12, newest first
 */
export async function GET(req: Request) {
  const sb = await getServerSupabase();
  if (!sb) return Response.json({ announcements: [] });
  const contest = Number(new URL(req.url).searchParams.get("contest"));
  const locale = await getLocale();

  if (Number.isInteger(contest) && contest > 0) {
    const q = (cols: string) => sb.from("contest_announcements").select(cols).eq("contest_id", contest).order("created_at", { ascending: false }).limit(60);
    let { data, error: e } = await q("id, body, lang, created_at, publish_at, target_user_id");
    if (e) ({ data, error: e } = await q("id, body, lang, created_at, publish_at")); // before migration 0033
    if (e) ({ data } = await q("id, body, lang, created_at")); // before migration 0024
    // Private messages: the reader only gets their own (the database makes sure); staff see all, with the name.
    const targets = [...new Set(((data ?? []) as unknown as { target_user_id?: string | null }[]).map((r) => r.target_user_id).filter(Boolean) as string[])];
    const { data: auth } = targets.length ? await sb.auth.getClaims() : { data: null };
    const me = auth?.claims?.sub ?? null;
    const { data: names } = targets.length ? await sb.from("profiles").select("id, username").in("id", targets) : { data: [] };
    const nameOf = new Map(((names ?? []) as { id: string; username: string }[]).map((p) => [p.id, p.username]));
    const now = Date.now();
    // Shown at their publish time; staff also get the scheduled ones (marked) so they can check them.
    const rows = ((data ?? []) as unknown as { id: string; body: string; lang: string; created_at: string; publish_at?: string | null; target_user_id?: string | null }[])
      .map((r) => ({
        id: r.id, body: r.body, lang: r.lang, created_at: r.publish_at ?? r.created_at, scheduled: Boolean(r.publish_at && new Date(r.publish_at).getTime() > now),
        // "you" for the recipient, the username for staff, nothing for everyone else (they never get private rows)
        privateTo: r.target_user_id ? (r.target_user_id === me ? "you" : nameOf.get(r.target_user_id) ?? "someone") : null,
      }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 50);
    const out = await localizeWritten(locale, rows, ["body"], (r) => r.lang);
    return Response.json({ announcements: out }, { headers: { "Cache-Control": "no-store" } });
  }

  const { data } = await sb.from("announcements").select("id, title, body, link, kind, lang, banner_until, created_at")
    .eq("banner", true).gt("banner_until", new Date().toISOString()).order("created_at", { ascending: false }).limit(3);
  const rows = (data ?? []) as { id: string; title: string; body: string; link: string | null; kind: string; lang: string; banner_until: string; created_at: string }[];
  const out = await localizeWritten(locale, rows, ["title", "body"], (r) => r.lang);
  return Response.json(
    { announcements: out },
    { headers: { "Cache-Control": "private, max-age=60" } },
  );
}
