"use client";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { useT } from "@/components/i18n/LocaleProvider";
import { useProgress } from "@/components/providers/ProgressProvider";
import { useUnreadMessages } from "./dm";

/** Header button to the inbox, with the number of unread messages. */
export function MessagesButton() {
  const tx = useT();
  const p = useProgress();
  const unread = useUnreadMessages(p.mode === "account" ? p.profile?.id : undefined);
  if (p.mode !== "account") return null;
  return (
    <Link href="/messages" className="btn-ghost btn-sm relative h-9 w-9 !p-0" aria-label={unread ? `${tx("Messages")} — ${unread}` : tx("Messages")} title={tx("Messages")}>
      <MessageCircle className="h-[18px] w-[18px]" />
      {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-bold leading-none text-white">{unread > 99 ? "99+" : unread}</span>}
    </Link>
  );
}
