import type { Metadata } from "next";
import { Suspense } from "react";
import { MessagesClient } from "@/components/messages/MessagesClient";
import { Spinner } from "@/components/ui/States";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesPage() {
  return <Suspense fallback={<div className="grid place-items-center p-10"><Spinner /></div>}><MessagesClient /></Suspense>;
}
