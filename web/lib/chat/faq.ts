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
export type ChatDataIntent =
  | { kind: "latest_booking_confirmation"; needsAuth: true; allowedRoles: Array<"PASSENGER" | "OPERATOR" | "ADMIN"> }
  | { kind: "latest_transaction_id"; needsAuth: true; allowedRoles: Array<"PASSENGER" | "OPERATOR" | "ADMIN"> }
  | { kind: "last_payment_transaction_id"; needsAuth: true; allowedRoles: Array<"OPERATOR" | "ADMIN"> }

export function detectChatDataIntent(userMessage: string): ChatDataIntent | null {
  const q = normalize(userMessage)

  // Passenger/self: latest booking confirmation
  if (
    /\b(latest|last|most recent)\b/.test(q) &&
    /\b(booking|ticket)\b/.test(q) &&
    /\b(confirmation|confirmation number|confirm number|booking reference|reference number|pnr)\b/.test(q)
  ) {
    return { kind: "latest_booking_confirmation", needsAuth: true, allowedRoles: ["PASSENGER", "OPERATOR", "ADMIN"] }
  }
  if (/\bmy\b/.test(q) && /\b(latest|last)\b/.test(q) && /\b(confirmation|booking reference|pnr)\b/.test(q)) {
    return { kind: "latest_booking_confirmation", needsAuth: true, allowedRoles: ["PASSENGER", "OPERATOR", "ADMIN"] }
  }

  // Latest transaction id (any). Passengers can ask for their own latest transaction.
  if (
    /\b(latest|last|most recent)\b/.test(q) &&
    /\b(transaction|txn)\b/.test(q) &&
    /\b(id|number|reference|ref)\b/.test(q)
  ) {
    return { kind: "latest_transaction_id", needsAuth: true, allowedRoles: ["PASSENGER", "OPERATOR", "ADMIN"] }
  }

  // Admin/operator: last payment transaction id (explicit)
  if (
    (/\b(admin|operator)\b/.test(q) || /\blast\b/.test(q)) &&
    /\b(payment)\b/.test(q) &&
    /\b(transaction|txn)\b/.test(q) &&
    /\b(id|number|reference|ref)\b/.test(q)
  ) {
    return { kind: "last_payment_transaction_id", needsAuth: true, allowedRoles: ["OPERATOR", "ADMIN"] }
  }
  if (/\b(last|latest)\b/.test(q) && /\bpayment\b/.test(q) && /\b(transaction|txn)\b/.test(q)) {
    // Default: allow admin/operator intent label; backend must still enforce role.
    return { kind: "last_payment_transaction_id", needsAuth: true, allowedRoles: ["OPERATOR", "ADMIN"] }
  }

  return null
}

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
 *
 * NOTE (data access / “intelligent” chat):
 * - Any answers involving *personal* data (latest booking confirmation, transaction IDs for the
 *   signed-in user) MUST be produced by the backend after verifying the session (cookies) and
 *   querying the database. Do not let the model invent IDs.
 * - Role rules (enforce server-side): PASSENGER can only access their own latest booking/transactions.
 *   OPERATOR/ADMIN may access operational/payment lookup features you explicitly allow (e.g. last
 *   payment transaction ID) — define and enforce scopes in the API, not in the model.
 * - Recommended flow in POST /api/v1/chats/general:
 *   1) Authenticate user from request (better-auth session). If unauthenticated, refuse data lookups.
 *   2) Detect intents (regex/keywords) like “latest booking”, “confirmation number”, “last transaction id”, “last payment”.
 *   3) Fetch from your ticketing/payment DB using the verified user id/role.
 *   4) Call Gemini with a prompt that includes only the retrieved facts (and FAQs) and instructs it
 *      to answer plainly without fabricating missing fields.
 */
export type ChatDataContext = {
  signedIn: boolean
  role?: "PASSENGER" | "OPERATOR" | "ADMIN"
  intent?: ChatDataIntent["kind"]
  /** Pre-fetched, verified facts from your DB (never let the model guess these) */
  facts?: Record<string, string | number | null | undefined>
}

export function buildGeminiPrompt(
  userMessage: string,
  matchedFaq: FaqItem | null,
  dataContext?: ChatDataContext
): string {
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

  const ctxLines: string[] = []
  if (dataContext) {
    ctxLines.push(`Signed in: ${dataContext.signedIn ? "yes" : "no"}`)
    if (dataContext.role) ctxLines.push(`Role: ${dataContext.role}`)
    if (dataContext.intent) ctxLines.push(`Detected data intent: ${dataContext.intent}`)
    if (dataContext.facts && Object.keys(dataContext.facts).length > 0) {
      ctxLines.push("Verified data from database (use ONLY these facts; do not add others):")
      for (const [k, v] of Object.entries(dataContext.facts)) {
        ctxLines.push(`- ${k}: ${v == null || v === "" ? "(not found)" : String(v)}`)
      }
    } else if (dataContext.intent && dataContext.signedIn) {
      ctxLines.push(
        "No verified records were returned for this intent (database lookup returned nothing or was not performed). Say that clearly; do not invent IDs."
      )
    }
  }

  return `You are Trackline's customer support assistant for a railway ticketing system.

RULES (must follow):
- Prefer answering using the Trackline FAQs below when the question is related. If the FAQs do not cover it, answer generally but do NOT invent refund/schedule/policy claims that contradict the FAQs.
- Trackline policy highlights (from FAQs): no refunds (all sales final unless required by law or stated otherwise); no trains operate from 12:00 AM (midnight) to 6:00 AM (service resumes 6:00 AM).
- Never fabricate booking IDs, confirmation numbers, transaction IDs, payment amounts, or personal records. Only state IDs/numbers that appear in "Verified data from database" below. If required data is missing, explain what is needed (sign-in/role/lookup) without guessing.
- If unsure, say you’re not sure and suggest contacting Trackline support.
- Reply in plain, friendly text (Markdown allowed).

Trackline FAQs:
${faqBlock}

${ctxLines.length ? `Session/data context (from server):\n${ctxLines.join("\n")}\n` : ""}
User message:
${userMessage}

Now answer the user.`
}
