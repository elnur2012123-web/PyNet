"use client";
import { useEffect, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase/client";

/** Why a message can't be sent, as shown to the user (English key; translated with tx). */
export const DM_REASON: Record<string, string> = {
  not_signed_in: "Sign in to send messages.",
  not_found: "User not found.",
  self: "You can't message yourself.",
  banned: "Your account can't send messages right now.",
  you_blocked: "You blocked this person. Unblock them to write.",
  closed: "This person doesn't accept messages.",
  friends_only: "This person only accepts messages from friends.",
  in_contest: "Messages are paused while you're in a running round.",
  they_in_contest: "This person is in a running round. Try again after it ends.",
  slow_down: "You're sending messages too fast. Please wait a little.",
  too_long: "The message is too long (2000 characters at most).",
  empty: "Write something first.",
};
export function dmError(message: string | undefined): string {
  const code = /dm:(\w+)/.exec(message ?? "")?.[1];
  return (code && DM_REASON[code]) || "Could not send the message.";
}

/** Fired on the window when a new message arrives or messages are read, so every view refreshes. */
export const DM_EVENT = "pynest:dm";

/**
 * Number of unread messages for the signed-in user. Updates live (Supabase Realtime) and
 * also checks every minute and when the tab comes back, in case the live connection drops.
 */
export function useUnreadMessages(userId: string | undefined) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const sb = getBrowserSupabase();
    if (!sb || !userId) { setCount(0); return; }
    let alive = true;
    const load = () => sb.rpc("unread_message_count").then(({ data }) => { if (alive && typeof data === "number") setCount(data); });
    load();
    const channel = sb.channel(`dm-inbox-${userId}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages", filter: `recipient_id=eq.${userId}` }, () => {
        load();
        window.dispatchEvent(new Event(DM_EVENT));
      })
      .subscribe();
    const onEvent = () => load();
    const onVisible = () => { if (document.visibilityState === "visible") load(); };
    window.addEventListener(DM_EVENT, onEvent);
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(() => { if (document.visibilityState === "visible") load(); }, 60_000);
    return () => {
      alive = false;
      sb.removeChannel(channel);
      window.removeEventListener(DM_EVENT, onEvent);
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
    };
  }, [userId]);
  return count;
}
