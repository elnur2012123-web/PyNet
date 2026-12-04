"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Ban, Flag, MessageCircle, MoreVertical, Search, Send, Trash2 } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { T } from "@/components/i18n/T";
import { useProgress } from "@/components/providers/ProgressProvider";
import { getBrowserSupabase } from "@/lib/supabase/client";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState, Spinner } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { DM_EVENT, DM_REASON, dmError } from "./dm";

interface Conversation {
  user_id: string; username: string; display_name: string | null; avatar_url: string | null;
  last_body: string; last_at: string; last_from_me: boolean; unread: number; blocked: boolean;
}
interface Target { user_id: string; username: string; display_name: string | null; avatar_url: string | null; blocked_reason: string | null }
interface Msg { id: number; from_me: boolean; body: string; created_at: string; read_at: string | null }

const MAX = 2000;

function shortTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  if (now.getTime() - d.getTime() < 6 * 86400e3) return d.toLocaleDateString(undefined, { weekday: "short" });
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });

export function MessagesClient() {
  const tx = useT();
  const p = useProgress();
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const to = params.get("to");
  const sb = getBrowserSupabase();
  const me = p.profile?.id;

  const [convos, setConvos] = useState<Conversation[] | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [targetMissing, setTargetMissing] = useState(false);
  const [msgs, setMsgs] = useState<Msg[] | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const stick = useRef(true);

  const loadConvos = useCallback(async () => {
    if (!sb) return;
    const { data } = await sb.rpc("get_conversations");
    setConvos((data ?? []) as Conversation[]);
  }, [sb]);

  // who the open chat is with
  const loadTarget = useCallback(async () => {
    if (!sb || !to) { setTarget(null); return; }
    const { data } = await sb.rpc("dm_target", { p_username: to });
    const row = (Array.isArray(data) ? data[0] : data) as Target | undefined;
    setTarget(row ?? null);
    setTargetMissing(!row);
  }, [sb, to]);

  const loadThread = useCallback(async () => {
    if (!sb || !target) return;
    const { data } = await sb.rpc("get_thread", { p_other: target.user_id });
    const rows = (data ?? []) as Msg[];
    setMsgs((old) => {
      // keep older pages that were loaded with "Show older"
      if (!old?.length || !rows.length) return rows;
      const firstNew = rows[0].id;
      return [...old.filter((m) => m.id < firstNew), ...rows];
    });
    setHasOlder((h) => h || rows.length === 50);
    if (rows.some((m) => !m.from_me && !m.read_at)) {
      await sb.rpc("mark_thread_read", { p_other: target.user_id });
      window.dispatchEvent(new Event(DM_EVENT));
    }
  }, [sb, target]);

  useEffect(() => { if (p.mode === "account") loadConvos(); }, [p.mode, loadConvos]);
  useEffect(() => { setMsgs(null); setHasOlder(false); setTargetMissing(false); setMenu(false); stick.current = true; loadTarget(); }, [loadTarget]);
  useEffect(() => { loadThread(); }, [loadThread]);

  // live: refresh on new messages / reads, and every 15 s while the tab is open
  useEffect(() => {
    const refresh = () => { loadConvos(); loadThread(); };
    window.addEventListener(DM_EVENT, refresh);
    const timer = setInterval(() => { if (document.visibilityState === "visible") refresh(); }, 15_000);
    return () => { window.removeEventListener(DM_EVENT, refresh); clearInterval(timer); };
  }, [loadConvos, loadThread]);

  useEffect(() => { if (stick.current) bottom.current?.scrollIntoView({ block: "end" }); }, [msgs]);

  const older = async () => {
    if (!sb || !target || !msgs?.length) return;
    stick.current = false;
    const { data } = await sb.rpc("get_thread", { p_other: target.user_id, p_before: msgs[0].id });
    const rows = (data ?? []) as Msg[];
    setMsgs((old) => [...rows, ...(old ?? [])]);
    setHasOlder(rows.length === 50);
  };

  const send = async () => {
    const body = draft.trim();
    if (!sb || !target || !body || sending) return;
    setSending(true);
    const { error } = await sb.rpc("send_message", { p_to: target.user_id, p_body: body });
    setSending(false);
    if (error) { toast({ kind: "error", title: tx(dmError(error.message)) }); loadTarget(); return; }
    setDraft("");
    stick.current = true;
    loadThread();
    loadConvos();
  };

  const unsend = async (id: number) => {
    if (!sb || !confirm(tx("Delete this message for both of you?"))) return;
    const { error } = await sb.from("direct_messages").delete().eq("id", id);
    if (error) toast({ kind: "error", title: tx("Could not delete the message.") });
    setMsgs((old) => old?.filter((m) => m.id !== id) ?? null);
    loadConvos();
  };

  const report = async (id: number) => {
    if (!sb) return;
    const reason = prompt(tx("Why are you reporting this message? Staff will see this message (only this one)."));
    if (reason === null) return;
    const { error } = await sb.rpc("report_message", { p_id: id, p_reason: reason });
    toast(error ? { kind: "error", title: tx("Could not send the report.") } : { kind: "success", title: tx("Thanks — the report was sent to the moderators.") });
  };

  const setBlocked = async (block: boolean) => {
    if (!sb || !target || !me) return;
    setMenu(false);
    if (block && !confirm(tx("Block this person? They won't be able to message you, and you won't be able to message them."))) return;
    const { error } = block
      ? await sb.from("user_blocks").insert({ blocker_id: me, blocked_id: target.user_id })
      : await sb.from("user_blocks").delete().eq("blocker_id", me).eq("blocked_id", target.user_id);
    if (error && error.code !== "23505") { toast({ kind: "error", title: tx("Something went wrong. Please try again.") }); return; }
    toast({ kind: "success", title: block ? tx("Blocked") : tx("Unblocked") });
    loadTarget();
    loadConvos();
  };

  const startChat = (e: React.FormEvent) => {
    e.preventDefault();
    const name = q.trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{3,20}$/.test(name)) { toast({ kind: "error", title: tx("Type a username (3–20 letters, numbers or _).") }); return; }
    setQ("");
    router.push(`/messages?to=${encodeURIComponent(name)}`);
  };

  const shown = useMemo(() => {
    const f = q.trim().replace(/^@/, "").toLowerCase();
    return (convos ?? []).filter((c) => !f || c.username.toLowerCase().includes(f) || (c.display_name ?? "").toLowerCase().includes(f));
  }, [convos, q]);

  if (p.ready && p.mode !== "account") {
    return <EmptyState icon={<MessageCircle className="h-8 w-8" />} title={tx("Messages")} body={p.authConfigured ? tx("Sign in to message other learners.") : tx("Messages need accounts (Supabase) to be configured.")}
      action={p.authConfigured ? <Link href="/signin?next=/messages" className="btn-primary btn-sm"><T k="Sign in" /></Link> : undefined} />;
  }

  const reason = target?.blocked_reason ?? null;
  const name = target ? target.display_name || target.username : "";

  return (
    <div className="space-y-4">
      <h1 className="h1"><T k="Messages" /></h1>
      <div className="card grid h-[calc(100dvh-12rem)] min-h-[420px] overflow-hidden md:grid-cols-[300px_1fr]">
        {/* conversations */}
        <aside className={`flex min-h-0 flex-col border-border md:border-r ${to ? "hidden md:flex" : "flex"}`}>
          <form onSubmit={startChat} className="border-b border-border p-3">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input className="input pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tx("Search or type a @username")} aria-label={tx("Search or type a @username")} />
            </label>
            {q.trim().length >= 3 && <button className="mt-2 w-full text-left text-xs text-accent hover:underline"><T k="Start a chat with" />{" "}@{q.trim().replace(/^@/, "")} →</button>}
          </form>
          <ul className="thin-scroll min-h-0 flex-1 divide-y divide-border overflow-y-auto">
            {convos === null && <li className="grid place-items-center p-6"><Spinner /></li>}
            {convos?.length === 0 && <li className="p-6 text-center text-sm text-muted"><T k="No messages yet. Type a username above, or press “Message” on someone's profile." /></li>}
            {shown.map((c) => (
              <li key={c.user_id}>
                <Link href={`/messages?to=${c.username}`} className={`flex items-center gap-3 px-3 py-3 hover:bg-elevated ${to?.toLowerCase() === c.username.toLowerCase() ? "bg-accent/10" : ""}`}>
                  <Avatar src={c.avatar_url} name={c.display_name || c.username} size={40} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className={`truncate text-sm ${c.unread ? "font-semibold" : "font-medium"}`}>{c.display_name || c.username}</p>
                      <time className="shrink-0 text-xs text-muted" dateTime={c.last_at}>{shortTime(c.last_at)}</time>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <p className={`truncate text-xs ${c.unread ? "text-fg" : "text-muted"}`}>{c.blocked ? <i><T k="Blocked" /></i> : <>{c.last_from_me && <T k="You:" />}{c.last_from_me && " "}{c.last_body}</>}</p>
                      {c.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-white">{c.unread}</span>}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </aside>

        {/* the open chat */}
        <section className={`min-h-0 flex-col ${to ? "flex" : "hidden md:flex"}`}>
          {!to && <div className="grid flex-1 place-items-center p-6 text-center text-sm text-muted"><div><MessageCircle className="mx-auto mb-2 h-8 w-8" /><T k="Choose a conversation, or start a new one." /></div></div>}
          {to && targetMissing && <div className="grid flex-1 place-items-center p-6 text-center text-sm text-muted"><div><p><T k="User not found." /></p><Link href="/messages" className="link mt-2 inline-block"><T k="Back to messages" /></Link></div></div>}
          {to && !targetMissing && !target && <div className="grid flex-1 place-items-center"><Spinner /></div>}
          {target && (
            <>
              <header className="flex items-center gap-3 border-b border-border px-3 py-2.5">
                <Link href="/messages" className="btn-ghost btn-sm h-8 w-8 !p-0 md:hidden" aria-label={tx("Back to messages")}><ArrowLeft className="h-4 w-4" /></Link>
                <Avatar src={target.avatar_url} name={name} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{name}</p>
                  <Link href={`/profile/${target.username}`} className="text-xs text-muted hover:underline">@{target.username}</Link>
                </div>
                <div className="relative">
                  <button onClick={() => setMenu((m) => !m)} className="btn-ghost btn-sm h-8 w-8 !p-0" aria-label={tx("More")} aria-expanded={menu}><MoreVertical className="h-4 w-4" /></button>
                  {menu && (
                    <div className="card absolute right-0 top-10 z-20 w-48 overflow-hidden py-1 text-sm">
                      <Link href={`/profile/${target.username}`} className="block px-3 py-2 hover:bg-elevated"><T k="View profile" /></Link>
                      {reason === "you_blocked"
                        ? <button onClick={() => setBlocked(false)} className="block w-full px-3 py-2 text-left hover:bg-elevated"><T k="Unblock" /></button>
                        : <button onClick={() => setBlocked(true)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-danger hover:bg-elevated"><Ban className="h-3.5 w-3.5" /> <T k="Block" /></button>}
                    </div>
                  )}
                </div>
              </header>

              <div className="thin-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-3 py-4"
                onScroll={(e) => { const el = e.currentTarget; stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
                {hasOlder && <div className="pb-2 text-center"><button onClick={older} className="text-xs text-accent hover:underline"><T k="Show older messages" /></button></div>}
                {msgs === null && <div className="grid place-items-center p-6"><Spinner /></div>}
                {msgs?.length === 0 && <p className="p-6 text-center text-sm text-muted"><T k="Say hello! Be kind — messages can be reported to the moderators." /></p>}
                {msgs?.map((m, i) => {
                  const newDay = i === 0 || new Date(msgs[i - 1].created_at).toDateString() !== new Date(m.created_at).toDateString();
                  const lastMine = m.from_me && !msgs.slice(i + 1).some((x) => x.from_me);
                  return (
                    <div key={m.id}>
                      {newDay && <p className="py-2 text-center text-xs text-muted">{dayLabel(m.created_at)}</p>}
                      <div className={`group flex items-end gap-1.5 ${m.from_me ? "justify-end" : "justify-start"}`}>
                        {m.from_me && <button onClick={() => unsend(m.id)} className="invisible rounded p-1 text-muted hover:text-danger group-hover:visible focus:visible" aria-label={tx("Delete message")} title={tx("Delete message")}><Trash2 className="h-3.5 w-3.5" /></button>}
                        <div className={`max-w-[78%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm ${m.from_me ? "rounded-br-md bg-accent text-white" : "rounded-bl-md bg-elevated"}`}>
                          {m.body}
                          <span className={`ml-2 inline-block text-[10px] ${m.from_me ? "text-white/70" : "text-muted"}`}>{new Date(m.created_at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</span>
                        </div>
                        {!m.from_me && <button onClick={() => report(m.id)} className="invisible rounded p-1 text-muted hover:text-danger group-hover:visible focus:visible" aria-label={tx("Report message")} title={tx("Report message")}><Flag className="h-3.5 w-3.5" /></button>}
                      </div>
                      {lastMine && m.read_at && <p className="pr-1 pt-0.5 text-right text-[10px] text-muted"><T k="Seen" /></p>}
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>

              {reason ? (
                <div className="border-t border-border bg-elevated/60 px-4 py-3 text-center text-sm text-muted">
                  {tx(DM_REASON[reason] ?? "You can't message this person.")}
                  {reason === "you_blocked" && <>{" "}<button onClick={() => setBlocked(false)} className="link"><T k="Unblock" /></button></>}
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); send(); }} className="flex items-end gap-2 border-t border-border p-3">
                  <div className="flex-1">
                    <textarea className="input max-h-40 min-h-[42px] resize-none" rows={1} value={draft} maxLength={MAX}
                      onChange={(e) => setDraft(e.target.value)} placeholder={tx("Write a message…")} aria-label={tx("Write a message…")}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
                    {draft.length > MAX - 200 && <p className="mt-1 text-right text-[11px] text-muted">{draft.length}/{MAX}</p>}
                  </div>
                  <button className="btn-primary h-[42px] w-[42px] !p-0" disabled={!draft.trim() || sending} aria-label={tx("Send")}>{sending ? <Spinner /> : <Send className="h-4 w-4" />}</button>
                </form>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
