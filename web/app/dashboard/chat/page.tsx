import type { Metadata } from "next"

import { ChatPanel } from "@/components/dashboard/chat-panel"

export const metadata: Metadata = {
  title: "Chat | Trackline",
  description: "Chat assistant for Trackline.",
}

export default function DashboardChatPage() {
  return <ChatPanel />
}
