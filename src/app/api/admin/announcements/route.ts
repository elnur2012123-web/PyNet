import { getStaff } from "@/lib/server/moderation";
import { error, json, readJson, sameOrigin } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).trim() : "");
const KINDS = ["update", "feature", "fix", "event"];
const LANGS = ["en", "uz", "uz-Cyrl", "ru"];
const asLang = (v: unknown) => (LANGS.includes(String(v)) ? String(v) : "en");

/** Recent global announcements (for the admin list). */
export async function GET() {
  const staff = await getStaff();
  if (!staff?.can("post_announcements")) return error("Your role can't post announcements.", 403);
  const { data, error: e } = await staff.admin.from("announcements")
    .select("id, title, body, link, kind, lang, published, banner, banner_until, created_at").order("created_at", { ascending: false }).limit(30);
  if (e) return error(/banner/.test(e.message) ? "Run the migration 0022_announcements.sql in Supabase first." : "Could not load announcements.", 500);
  return json({ announcements: data ?? [] });
}

/**
 * Global:  create | delete | end_banner        (needs "post_announcements")
 * Contest: contest_post | contest_delete       (needs "host_contests")
 */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return error("Bad origin", 403);
  const staff = await getStaff();
  if (!staff) return error("Staff only", 403);
  const { admin, user } = staff;
  const body = await readJson<Record<string, unknown>>(req, 20_000);
  if (!body) return error("Invalid request");
  const action = String(body.action ?? "");
  const log = (what: string, details: string) =>
    admin.from("moderation_log").insert({ actor_id: user.id, action: what, details }).then(() => null, () => null);

  if (action.startsWith("contest_")) {
    if (!staff.can("host_contests")) return error("Your role can't post contest announcements.", 403);
    if (action === "contest_post") {
      const contestId = Number(body.contestId);
      const text = str(body.body, 1000);
      if (!text) return error("Write the announcement first.");
      const { data: c } = await admin.from("contests").select("id, title").eq("id", contestId).maybeSingle();
      if (!c) return error("Round not found", 404);
      const { data, error: e } = await admin.from("contest_announcements").insert({ contest_id: contestId, body: text, lang: asLang(body.lang), created_by: user.id }).select("id").single();
      if (e || !data) return error(e && /contest_announcements/.test(e.message) ? "Run the migration 0022_announcements.sql in Supabase first." : "Could not post it.", 500);
      await log("contest_announce", `#${contestId}: ${text.slice(0, 200)}`);
      return json({ id: data.id });
    }
    if (action === "contest_delete") {
      const { data } = await admin.from("contest_announcements").delete().eq("id", String(body.id)).select("contest_id, body").maybeSingle();
      if (!data) return error("Announcement not found", 404);
      await log("contest_announce_delete", `#${data.contest_id}: ${String(data.body).slice(0, 200)}`);
      return json({ ok: true });
    }
    return error("Unknown action");
  }

  if (!staff.can("post_announcements")) return error("Your role can't post announcements.", 403);

  if (action === "create") {
    const title = str(body.title, 120);
    const text = str(body.body, 2000);
    const link = str(body.link, 500);
    if (!title) return error("Give the announcement a title.");
    if (link && !/^(\/|https:\/\/)/.test(link)) return error("The link must start with / (a page on PyNest) or https://");
    const banner = body.banner === true;
    let bannerUntil: string | null = null;
    if (banner) {
      const until = new Date(String(body.bannerUntil));
      if (isNaN(until.getTime()) || until.getTime() < Date.now() + 60_000) return error("Choose when the banner should stop showing (in the future).");
      if (until.getTime() > Date.now() + 90 * 86400e3) return error("A banner can show for at most 90 days.");
      bannerUntil = until.toISOString();
    }
    const { data, error: e } = await admin.from("announcements").insert({
      title, body: text, link: link || null, kind: KINDS.includes(String(body.kind)) ? body.kind : "update",
      lang: asLang(body.lang), published: body.inBell !== false, banner, banner_until: bannerUntil, created_by: user.id,
    }).select("id").single();
    if (e || !data) return error(e && /banner|created_by/.test(e.message) ? "Run the migration 0022_announcements.sql in Supabase first." : "Could not post it.", 500);
    await log("announce", `${title}${banner ? ` (banner until ${bannerUntil!.slice(0, 16).replace("T", " ")} UTC)` : ""}`);
    return json({ id: data.id });
  }
  if (action === "end_banner") {
    const { data } = await admin.from("announcements").update({ banner: false }).eq("id", String(body.id)).select("title").maybeSingle();
    if (!data) return error("Announcement not found", 404);
    await log("announce_banner_end", data.title);
    return json({ ok: true });
  }
  if (action === "delete") {
    const { data } = await admin.from("announcements").delete().eq("id", String(body.id)).select("title").maybeSingle();
    if (!data) return error("Announcement not found", 404);
    await log("announce_delete", data.title);
    return json({ ok: true });
  }
  return error("Unknown action");
}
