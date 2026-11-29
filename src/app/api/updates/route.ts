import { CODE_UPDATES, type UpdateEntry } from "@/content/updates";
import { getServerSupabase } from "@/lib/supabase/server";
import { getLocale } from "@/i18n/server";
import { localizeWritten } from "@/i18n/content";

export const dynamic = "force-dynamic";

/** Release notes from the code + published announcements from the database, newest first, in the reader's language. */
export async function GET() {
  let dbUpdates: (UpdateEntry & { lang: string })[] = [];
  const supabase = await getServerSupabase();
  if (supabase) {
    const { data } = await supabase.from("announcements").select("*").eq("published", true).order("created_at", { ascending: false }).limit(50);
    dbUpdates = ((data ?? []) as { id: string; title: string; body: string; link: string | null; kind: UpdateEntry["kind"]; created_at: string; publish_at?: string | null; lang?: string }[])
      .map((a) => ({ id: `db-${a.id}`, date: a.publish_at ?? a.created_at, title: a.title, body: a.body, link: a.link ?? undefined, kind: a.kind, lang: a.lang ?? "en" }));
  }
  const all = [...dbUpdates, ...CODE_UPDATES.map((u) => ({ ...u, lang: "en" }))].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 50);
  const localized = await localizeWritten(await getLocale(), all, ["title", "body"], (u) => u.lang);
  return Response.json(
    { updates: localized.map((u) => ({ id: u.id, date: u.date, title: u.title, body: u.body, link: u.link, kind: u.kind })) },
    { headers: { "Cache-Control": "private, max-age=60", Vary: "Cookie" } },
  );
}
