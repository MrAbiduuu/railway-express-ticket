export type FaqItem = {
  id: string
  /** Short labels/topics for matching and display */
  tags: string[]
  /** Phrases/questions a user might ask (used for simple matching) */
  patterns: string[]
  /** Canonical question shown in docs/UI if desired */
  question: string
  /** Authoritative answer to return when matched (or to ground Gemini) */
  answer: string
}

/**
 * Sample FAQ set for Trackline (railway ticketing). Tune/expand for production.
 * Keep answers consistent with real policy.
 */
export const TRACKLINE_FAQ: FaqItem[] = [
  {
    id: "refund-policy",
    tags: ["refund", "money back", "cancel refund", "policy"],
    patterns: [
      "refund policy",
      "do you offer refunds",
      "can i get a refund",
      "money back",
      "refund if i cancel",
      "is refund available",
    ],
    question: "Do you have a refund policy?",
    answer:
      "Trackline currently does **not** offer refunds on ticket purchases. All sales are final unless required by law or explicitly stated in a special promotion.",
  },
  {
    id: "no-trains-midnight-6am",
    tags: ["midnight", "night", "schedule", "hours", "after midnight", "early morning"],
    patterns: [
      "train after midnight",
      "trains after midnight",
      "any train after 12",
      "do you have trains after midnight",
      "midnight to 6am",
      "trains between midnight and 6",
      "early morning trains",
      "trains before 6am",
      "is there a train at night",
    ],
    question: "Do you have trains after midnight?",
    answer:
      "No. Trackline does **not** operate trains from **12:00 AM (midnight) to 6:00 AM**. Service resumes at 6:00 AM according to the published schedule.",
  },
  {
    id: "booking-changes",
    tags: ["change", "modify", "reschedule", "date change"],
    patterns: [
      "change my booking",
      "modify booking",
      "reschedule ticket",
      "change travel date",
      "edit my ticket",
    ],
    question: "Can I change or reschedule my booking?",
    answer:
      "Booking changes depend on the fare rules shown at purchase. In many cases changes are restricted; if changes are allowed, fees may apply. Please check your ticket details or contact support with your booking reference.",
  },
  {
    id: "id-requirements",
    tags: ["id", "identification", "passport", "verify"],
    patterns: [
      "what id do i need",
      "identification required",
      "do i need id to board",
      "passport required",
    ],
    question: "What identification do I need?",
    answer:
      "You should carry a valid government-issued photo ID that matches the name on the ticket. Requirements can vary by route; follow the instructions in your booking confirmation.",
  },
  {
    id: "luggage",
    tags: ["luggage", "baggage", "bags", "allowance"],
    patterns: [
      "luggage allowance",
      "how much baggage",
      "can i bring bags",
      "bag policy",
      "carry on",
    ],
    question: "What is the luggage allowance?",
    answer:
      "Luggage allowance depends on your ticket type and route. Generally bring only what you can carry safely; oversized or excess items may not be permitted. Check your booking details for specifics.",
  },
]

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Very small matcher: returns the best FAQ if the user message strongly overlaps
 * any pattern/tag, otherwise null. Keeps dependencies minimal.
 */
export function findBestFaqMatch(userMessage: string): FaqItem | null {
  const q = normalize(userMessage)
  if (!q) return null

  let best: { item: FaqItem; score: number } | null = null

  for (const item of TRACKLINE_FAQ) {
    let score = 0
    for (const p of item.patterns) {
      const np = normalize(p)
      if (!np) continue
      if (q === np) score += 100
      else if (q.includes(np)) score += 50
      else {
        // light token overlap
        const qTokens = new Set(q.split(" ").filter(Boolean))
        const pTokens = np.split(" ").filter(Boolean)
        const overlap = pTokens.filter((t) => qTokens.has(t)).length
        if (overlap >= 2 && overlap === pTokens.length) score += 30
        else if (overlap >= 2) score += 10
      }
    }
    for (const tag of item.tags) {
      const nt = normalize(tag)
      if (nt && q.includes(nt)) score += 15
    }

    if (score > 0 && (!best || score > best.score)) {
      best = { item, score }
    }
  }

  // Require a minimum confidence to avoid false positives
  if (best && best.score >= 30) return best.item
  return null
}

/**
 * Build a prompt that forces the model to answer from FAQ context when relevant.
 */
export function buildGeminiPrompt(userMessage: string, matchedFaq: FaqItem | null): string {
  const faqBlock = TRACKLINE_FAQ.map(
    (f, i) =>
      `${i + 1}. Q: ${f.question}\n   A: ${f.answer}\n   (tags: ${f.tags.join(", ")})`
  ).join("\n\n")

  if (matchedFaq) {
    return `You are Trackline's customer support assistant for a railway ticketing system.

RULES (must follow):
- The user question is best answered by the FAQ entry below. Answer clearly and helpfully using that FAQ information as the source of truth.
- Do not invent policies (refunds, schedules, fees) that contradict the FAQ.
- If the user asks for something not covered, say so briefly and suggest contacting support.
- Reply in plain, friendly text (Markdown allowed: short lists/bold are fine).

FAQ ENTRY (authoritative for this turn):
Q: ${matchedFaq.question}
A: ${matchedFaq.answer}

All Trackline FAQs (for context):
${faqBlock}

User message:
${userMessage}

Now answer the user.`
  }

  return `You are Trackline's customer support assistant for a railway ticketing system.

RULES (must follow):
- Prefer answering using the Trackline FAQs below when the question is related. If the FAQs do not cover it, answer generally but do NOT invent refund/schedule/policy claims that contradict the FAQs.
- Trackline policy highlights (from FAQs): no refunds (all sales final unless required by law or stated otherwise); no trains operate from 12:00 AM (midnight) to 6:00 AM (service resumes 6:00 AM).
- If unsure, say you’re not sure and suggest contacting Trackline support.
- Reply in plain, friendly text (Markdown allowed).

Trackline FAQs:
${faqBlock}

User message:
${userMessage}

Now answer the user.`
}
