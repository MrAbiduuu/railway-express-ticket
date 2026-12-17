"use client"

import { useState } from "react"
import { Bot, LoaderCircle, Send, User } from "lucide-react"
import { cn } from "cn"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"

type ChatMessage = {
  id: string
  role: "user" | "assistant"
  content: string
}

const initialMessages: ChatMessage[] = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Hi! I can help with questions about trains, bookings, and your account. What would you like to know?",
  },
]

function ChatPanel() {
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [input, setInput] = useState("")
  const [isSending, setIsSending] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text || isSending) return

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: text,
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsSending(true)

    try {
      const apiUrl =
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
      const res = await fetch(`${apiUrl}/api/v1/chats/general`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      })

      const data = (await res.json()) as { message?: string }

      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: data.message ?? "No response received.",
        },
      ])
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `${Date.now()}-assistant`,
          role: "assistant",
          content: "Sorry, something went wrong. Please try again.",
        },
      ])
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[11px] font-semibold tracking-[0.22em] text-signal-strong uppercase">
          Assistant
        </p>
        <h1 className="mt-3 font-heading text-[clamp(2rem,4.8vw,3.2rem)] leading-[0.98] font-extrabold tracking-[-0.055em] text-foreground">
          Chat
        </h1>
        <p className="mt-4 max-w-2xl text-[15px] leading-7 text-muted-foreground">
          Ask a question and get help from the Trackline assistant.
        </p>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-6">
          <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
            Trackline assistant
          </CardTitle>
          <CardDescription className="text-[13.5px]">
            Send a message to start the conversation.
          </CardDescription>
        </CardHeader>

        <CardContent className="p-0">
          <div
            className="flex h-[min(60vh,560px)] flex-col"
            aria-label="Chat conversation"
          >
            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
              {messages.map((message) => {
                const isUser = message.role === "user"
                return (
                  <div
                    key={message.id}
                    className={cn(
                      "flex items-start gap-3",
                      isUser ? "justify-end" : "justify-start"
                    )}
                  >
                    {!isUser ? (
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary text-signal">
                        <Bot
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.8}
                        />
                      </span>
                    ) : null}

                    <div
                      className={cn(
                        "max-w-[85%] rounded-lg px-4 py-3 text-sm leading-6 sm:max-w-[75%]",
                        isUser
                          ? "bg-primary text-primary-foreground"
                          : "border border-border bg-muted/40 text-foreground"
                      )}
                    >
                      <p className="sr-only">
                        {isUser ? "You said" : "Assistant said"}
                      </p>
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>

                    {isUser ? (
                      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm border border-border bg-background text-muted-foreground">
                        <User
                          aria-hidden="true"
                          className="size-4"
                          strokeWidth={1.8}
                        />
                      </span>
                    ) : null}
                  </div>
                )
              })}
              {isSending ? (
                <div className="flex items-start gap-3" aria-live="polite">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-sm bg-primary text-signal">
                    <Bot aria-hidden="true" className="size-4" strokeWidth={1.8} />
                  </span>
                  <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
                    <LoaderCircle
                      aria-hidden="true"
                      className="size-4 animate-spin text-signal-strong motion-reduce:animate-none"
                      strokeWidth={2}
                    />
                    <span>Thinking...</span>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="border-t border-border bg-card px-5 py-4 sm:px-6">
              <form onSubmit={handleSubmit} className="flex items-center gap-3">
                <label htmlFor="chat-message" className="sr-only">
                  Message
                </label>
                <Input
                  id="chat-message"
                  name="message"
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder="Type your message..."
                  autoComplete="off"
                  className="h-10 flex-1"
                  disabled={isSending}
                />
                <Button
                  type="submit"
                  size="lg"
                  className="h-10 px-4"
                  disabled={!input.trim() || isSending}
                >
                  <Send aria-hidden="true" className="size-4" strokeWidth={2} />
                  Send
                </Button>
              </form>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export { ChatPanel }
