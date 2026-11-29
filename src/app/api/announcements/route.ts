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
    const { data } = await sb.from("contest_announcements").select("id, body, lang, created_at").eq("contest_id", contest).order("created_at", { ascending: false }).limit(50);
    const rows = (data ?? []) as { id: string; body: string; lang: string; created_at: string }[];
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
