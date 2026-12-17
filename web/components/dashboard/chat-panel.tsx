"use client"

import { useState } from "react"
import { Bot, Send, User } from "lucide-react"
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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = input.trim()
    if (!text) return

    const userMessage: ChatMessage = {
      id: `${Date.now()}-user`,
      role: "user",
      content: text,
    }

    // Placeholder response for now. Replace this with an API call later.
    const assistantMessage: ChatMessage = {
      id: `${Date.now()}-assistant`,
      role: "assistant",
      content:
        "Thanks for your message. This chat is not connected to the backend yet.",
    }

    setMessages((prev) => [...prev, userMessage, assistantMessage])
    setInput("")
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
          Ask a question and get help. Responses will come from the backend once
          it&apos;s connected.
        </p>
      </div>

      <Card className="gap-0 overflow-hidden py-0">
        <CardHeader className="border-b border-border px-5 py-5 sm:px-6">
          <CardTitle className="font-heading text-xl font-extrabold tracking-[-0.03em]">
            Trackline assistant
          </CardTitle>
          <CardDescription className="text-[13.5px]">
            A simple chat interface. Messages stay on this page for now.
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
                />
                <Button
                  type="submit"
                  size="lg"
                  className="h-10 px-4"
                  disabled={!input.trim()}
                >
                  <Send aria-hidden="true" className="size-4" strokeWidth={2} />
                  Send
                </Button>
              </form>
              <p className="mt-2 text-[11px] text-muted-foreground">
                Press Enter to send. Backend connection will be added later.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export { ChatPanel }
