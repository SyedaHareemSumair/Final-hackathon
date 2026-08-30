
const KEYWORD_RULES = [
  { keywords: ['charge', 'refund', 'payment', 'billed', 'invoice', 'subscription'], category: 'Billing', priority: 'High' },
  { keywords: ['bug', 'error', 'crash', 'not working', "doesn't work", 'broken', 'login', 'password'], category: 'Technical', priority: 'Medium' },
  { keywords: ['account', 'profile', 'email change', 'delete my account', 'locked out'], category: 'Account', priority: 'Medium' },
]

function keywordTriage(subject, description) {
  const text = `${subject} ${description}`.toLowerCase()
  const match = KEYWORD_RULES.find((rule) => rule.keywords.some((k) => text.includes(k)))
  const category = match?.category || 'General'
  const priority = match?.priority || 'Low'
  const summary = description.length > 140 ? `${description.slice(0, 140)}…` : description
  return { category, priority, summary: `Possible ${category.toLowerCase()} issue: ${summary}` }
}

async function claudeTriage(subject, description) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': process.env.AI_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 200,
      system:
        'You triage customer support tickets. Reply with ONLY compact JSON: {"category":"Billing|Technical|Account|General","priority":"High|Medium|Low","summary":"one sentence"}. No markdown, no extra text.',
      messages: [{ role: 'user', content: `Subject: ${subject}\nDescription: ${description}` }],
    }),
  })
  if (!res.ok) throw new Error(`AI request failed: ${res.status}`)
  const data = await res.json()
  const text = data.content?.find((b) => b.type === 'text')?.text || '{}'
  const parsed = JSON.parse(text.replace(/```json|```/g, '').trim())
  if (!parsed.category || !parsed.priority) throw new Error('Malformed AI response')
  return parsed
}

export async function triageTicket(subject, description) {
  if (process.env.AI_API_KEY && process.env.AI_PROVIDER === 'anthropic') {
    try {
      return await claudeTriage(subject, description)
    } catch (err) {
      console.error('AI triage failed, falling back to keyword triage:', err.message)
      return keywordTriage(subject, description)
    }
  }
  return keywordTriage(subject, description)
}
