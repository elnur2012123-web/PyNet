import { getStaff } from "@/lib/server/moderation";
import { error, json, readJson, sameOrigin } from "@/lib/server/http";

export const dynamic = "force-dynamic";

const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max).trim() : "");
const KINDS = ["update", "feature", "fix", "event"];
const LANGS = ["en", "uz", "uz-Cyrl", "ru"];
const asLang = (v: unknown) => (LANGS.includes(String(v)) ? String(v) : "en");
const MIGRATION = "Run the migrations 0022_announcements.sql and 0024_scheduled_announcements.sql in Supabase first.";
/** Optional "publish at" time: empty = now; otherwise in the future and at most 60 days ahead. */
function publishTime(v: unknown): { at: string | null; err?: string } {
  if (v === undefined || v === null || v === "") return { at: null };
  const d = new Date(String(v));
  if (isNaN(d.getTime())) return { at: null, err: "That publish time isn't a valid date." };
  if (d.getTime() < Date.now() + 30_000) return { at: null };
  if (d.getTime() > Date.now() + 60 * 86400e3) return { at: null, err: "You can schedule at most 60 days ahead." };
  return { at: d.toISOString() };
}
const utc = (iso: string) => iso.slice(0, 16).replace("T", " ") + " UTC";

/** Recent global announcements (for the admin list). */
export async function GET() {
  const staff = await getStaff();
  if (!staff?.can("post_announcements")) return error("Your role can't post announcements.", 403);
  const { data, error: e } = await staff.admin.from("announcements")
    .select("id, title, body, link, kind, lang, published, banner, banner_until, publish_at, created_at").order("created_at", { ascending: false }).limit(30);
  if (e) return error(/banner|publish_at/.test(e.message) ? MIGRATION : "Could not load announcements.", 500);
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
      const when = publishTime(body.publishAt);
      if (when.err) return error(when.err);
      // Optional: only for one contestant (a private warning). Nobody else sees it.
      const to = String(body.to ?? "").trim().replace(/^@/, "");
      let target: { id: string; username: string } | null = null;
      if (to) {
        const { data: p } = await admin.from("profiles").select("id, username").eq("username", to).maybeSingle();
        if (!p) return error(`No user called @${to}.`, 404);
        target = p as { id: string; username: string };
      }
      const { data, error: e } = await admin.from("contest_announcements").insert({ contest_id: contestId, body: text, lang: asLang(body.lang), created_by: user.id, publish_at: when.at, ...(target ? { target_user_id: target.id } : {}) }).select("id").single();
      if (e && target && /target_user_id/.test(e.message)) return error("Run the migration 0033_private_contest_messages.sql in Supabase first.", 500);
      if (e || !data) return error(e && /contest_announcements|publish_at/.test(e.message) ? MIGRATION : "Could not post it.", 500);
      await log("contest_announce", `#${contestId}${target ? ` (private, to @${target.username})` : ""}${when.at ? ` (scheduled for ${utc(when.at)})` : ""}: ${text.slice(0, 200)}`);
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
    const when = publishTime(body.publishAt);
    if (when.err) return error(when.err);
    const start = when.at ? new Date(when.at).getTime() : Date.now();
    const banner = body.banner === true;
    let bannerUntil: string | null = null;
    if (banner) {
      const until = new Date(String(body.bannerUntil));
      if (isNaN(until.getTime()) || until.getTime() < start + 60_000) return error(when.at ? "The banner must stop showing after the publish time." : "Choose when the banner should stop showing (in the future).");
      if (until.getTime() > Date.now() + 90 * 86400e3) return error("A banner can show for at most 90 days.");
      bannerUntil = until.toISOString();
    }
    const { data, error: e } = await admin.from("announcements").insert({
      title, body: text, link: link || null, kind: KINDS.includes(String(body.kind)) ? body.kind : "update",
      lang: asLang(body.lang), published: body.inBell !== false, banner, banner_until: bannerUntil, created_by: user.id, publish_at: when.at,
    }).select("id").single();
    if (e || !data) return error(e && /banner|created_by|publish_at/.test(e.message) ? MIGRATION : "Could not post it.", 500);
    await log("announce", `${title}${when.at ? ` (scheduled for ${utc(when.at)})` : ""}${banner ? ` (banner until ${utc(bannerUntil!)})` : ""}`);
    return json({ id: data.id, publishAt: when.at });
  }
  if (action === "publish_now") {
    const { data } = await admin.from("announcements").update({ publish_at: new Date().toISOString() }).eq("id", String(body.id)).select("title").maybeSingle();
    if (!data) return error("Announcement not found", 404);
    await log("announce_publish_now", data.title);
    return json({ ok: true });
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
