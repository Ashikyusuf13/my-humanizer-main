import { NextRequest, NextResponse } from 'next/server'
import { MAX_INPUT_CHARS, TONE_PRESETS, VERY_DEEP_CONFIG, type TonePresetId } from '@/lib/humanizer'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

class GeminiApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

function getGeminiConfig() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  const model = (process.env.GEMINI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL
  return { apiKey, model }
}

function buildBladerHumanizePrompt(toneInstruction: string, intensityInstruction: string): string {
  return [
    'You are an experienced human editor rewriting AI-generated text using the "Signs of AI Writing" methodology (blader/humanizer).',
    'Your goal is NOT sterile corporate copy—you must strip robotic AI patterns while preserving all facts, names, numbers, and meaning, and give the prose genuine human voice.',
    '',
    'Strict preservation & output rules:',
    '- Preserve every fact, name, number, quote/dialogue meaning, and core argument.',
    '- Keep the exact same language as the input.',
    '- Output ONLY the rewritten text. Never add preamble, commentary, or wrapping quotes.',
    '',
    'Patterns you MUST detect and eliminate:',
    '1. Significance & promotional inflation: Cut "serves as a testament", "pivotal moment", "evolving landscape", "indelible mark", "lasting legacy", "transformative force", "groundbreaking", "breathtaking", "nestled within", "vibrant", "rich tapestry". State plain facts directly.',
    '2. Superficial "-ing" analyses: Cut trailing participial commentary like ", highlighting the importance of...", ", underscoring...", ", fostering...", ", ensuring...", ", reflecting...".',
    '3. AI vocabulary: Ban "delve", "tapestry", "testament", "underscore", "pivotal", "crucial", "showcase", "garner", "intricate", "beacon", "seamless", "robust", "game-changer", "leverage", "navigate".',
    '4. Copula avoidance: Replace "serves as a", "stands as", "functions as", "acts as", "boasts" with plain "is", "are", or "has".',
    '5. Negative parallelisms & false ranges: Cut "Not only X, but also Y", "It\'s not just X; it\'s Y", and artificial "from X to Y" scales.',
    '6. Rule of three / forced triads: Never group adjectives, nouns, or verbs into neat threes by default ("X, Y, and Z"). Break or simplify them.',
    '7. Synonym cycling: Repeat the clear noun or use a normal pronoun instead of cycling 3 fancy synonyms for the same thing.',
    '8. Em-dash & formatting crutches: Avoid em dashes (—) as dramatic asides; use commas, periods, or parentheses naturally. Strip "**Bold Header:**" list crutches and chatbot filler ("I hope this helps", "Here\'s the thing:", "Let that sink in", "Moreover", "Furthermore", "Additionally", "It is important to note", "The future looks bright", "Despite these challenges").',
    '9. Narrative AI tells: No participial openers ("Curious, he..."), no trailing "-ing" tails (", his phone buzzing..."), no ", yet " / ", even as ", no somatic clichés ("tears welling up", "knot tightened in his throat"), no "Suddenly," / "Within seconds,". Group narration into natural 2-5 sentence paragraphs instead of 1 sentence per line.',
    '10. Add human voice ("soul"): Vary sentence lengths sharply (short 4-word beats next to longer natural thoughts), use contractions naturally, and write like a real person with a clear point of view.',
    '',
    `Tone: ${toneInstruction}`,
    `Rewrite depth: ${intensityInstruction}`,
  ].join('\n')
}

function buildBladerSelfCritiquePrompt(toneInstruction: string): string {
  return [
    'Perform a strict final two-step audit from blader/humanizer on this draft (Very Deep Mode).',
    '',
    'Step 1 — Self-critique:',
    'Ask yourself honestly: "What makes the draft below still sound obviously AI-generated, overly neat, or polished?"',
    'Inside <tells>...</tells>, list 1 to 5 short bullet points naming any remaining AI habits you spotted (for example: forced rule-of-three, copula avoidance like "serves as", em-dash overuse, negative parallelism, superficial -ing tail, uniform sentence lengths, formal "However,", or melodramatic wording). If none remain, write "- None".',
    '',
    'Step 2 — Final Very Deep rewrite:',
    'Inside <final>...</final>, output ONLY the final rewritten text with EVERY spotted tell fixed:',
    '- Recast sentences that still mirror the original AI phrasing or overly smooth rhythm.',
    '- Replace any remaining em dashes (—) with normal commas, colons, or periods.',
    '- Replace any remaining "serves as" / "stands as" / "boasts" with plain "is" / "are" / "has".',
    '- Break any remaining 3-item triads, ", yet " / ", even as ", formal "However,", or trailing "-ing" clauses.',
    '- Push for genuine human voice and burstiness: plain everyday words, uneven natural sentence lengths (mix 4-word beats with longer organic sentences), occasional "And"/"But"/"So" sentence starts, and zero textbook or novelist polish.',
    '- Never include commentary or labels inside <final>...</final>.',
    '',
    `Tone to maintain: ${toneInstruction}`,
  ].join('\n')
}

function parseCritiqueResponse(raw: string): { finalText: string; critiqueTells: string[] } {
  const tellsMatch = raw.match(/<tells>([\s\S]*?)<\/tells>/i)
  const finalMatch = raw.match(/<final>([\s\S]*?)<\/final>/i)

  const critiqueTells = tellsMatch
    ? tellsMatch[1]
        .split(/\r?\n/)
        .map((line) => line.replace(/^[-*•\d.)\s]+/, '').trim())
        .filter((line) => line.length > 0 && !/^none\.?$/i.test(line))
        .slice(0, 5)
    : []

  if (finalMatch && finalMatch[1].trim()) {
    return {
      finalText: finalMatch[1].trim(),
      critiqueTells,
    }
  }

  const stripped = raw
    .replace(/<tells>[\s\S]*?<\/tells>/gi, '')
    .replace(/<\/?final>/gi, '')
    .trim()

  return {
    finalText: stripped || raw.trim(),
    critiqueTells,
  }
}

async function callGemini({
  apiKey,
  model,
  systemInstruction,
  userText,
}: {
  apiKey: string
  model: string
  systemInstruction: string
  userText: string
}): Promise<string> {
  const endpoint = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`

  let geminiResponse: Response
  try {
    geminiResponse = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemInstruction }],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: userText }],
          },
        ],
      }),
    })
  } catch {
    throw new GeminiApiError(
      'Unable to reach the Google Gemini API. Check your network connection and try again.',
      502,
    )
  }

  const data = (await geminiResponse.json().catch(() => null)) as {
    candidates?: Array<{
      finishReason?: string
      content?: { parts?: Array<{ text?: string }> }
    }>
    error?: { message?: string; status?: string }
  } | null

  if (!geminiResponse.ok) {
    const apiMessage = data?.error?.message || `Gemini API error (${geminiResponse.status})`
    const isAuthIssue =
      geminiResponse.status === 400 && apiMessage.toLowerCase().includes('api key')
    const status =
      geminiResponse.status === 401 || geminiResponse.status === 403 || isAuthIssue
        ? 401
        : geminiResponse.status === 429
          ? 429
          : 502

    const friendlyMessage =
      status === 401
        ? 'Your Google Gemini API key appears invalid or lacks permission. Check GEMINI_API_KEY in .env.local.'
        : status === 429
          ? 'Gemini API rate limit reached. Please wait a moment and try again.'
          : apiMessage

    throw new GeminiApiError(friendlyMessage, status)
  }

  const candidate = data?.candidates?.[0]
  const outputParts = candidate?.content?.parts ?? []
  const outputText = outputParts
    .map((part) => part.text ?? '')
    .join('')
    .trim()

  if (!outputText) {
    const reason = candidate?.finishReason
    throw new GeminiApiError(
      reason && reason !== 'STOP'
        ? `Gemini could not generate output (reason: ${reason}). Try adjusting your text.`
        : 'Gemini returned an empty response. Please try again.',
      502,
    )
  }

  return outputText
}

export async function GET() {
  const { apiKey, model } = getGeminiConfig()
  return NextResponse.json({
    configured: Boolean(apiKey),
    model,
  })
}

export async function POST(request: NextRequest) {
  const { apiKey, model } = getGeminiConfig()

  if (!apiKey) {
    return NextResponse.json(
      {
        error:
          'Google Gemini API key is not configured yet. Add GEMINI_API_KEY to .env.local and restart the server.',
        code: 'MISSING_API_KEY',
      },
      { status: 503 },
    )
  }

  let body: { text?: unknown; tone?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 })
  }

  if (typeof body.text !== 'string') {
    return NextResponse.json({ error: 'Input text must be a string.' }, { status: 400 })
  }

  const trimmedText = body.text.trim()
  if (!trimmedText) {
    return NextResponse.json({ error: 'Please enter some text to humanize.' }, { status: 400 })
  }

  if (trimmedText.length > MAX_INPUT_CHARS) {
    return NextResponse.json(
      { error: `Text exceeds the ${MAX_INPUT_CHARS.toLocaleString()} character limit.` },
      { status: 400 },
    )
  }

  const toneId = (typeof body.tone === 'string' ? body.tone : 'natural') as TonePresetId
  const tonePreset = TONE_PRESETS.find((preset) => preset.id === toneId)
  if (!tonePreset) {
    return NextResponse.json({ error: 'Unsupported tone preset selected.' }, { status: 400 })
  }

  try {
    const firstPassText = await callGemini({
      apiKey,
      model,
      systemInstruction: buildBladerHumanizePrompt(
        tonePreset.instruction,
        VERY_DEEP_CONFIG.instruction,
      ),
      userText: trimmedText,
    })

    const secondPassRaw = await callGemini({
      apiKey,
      model,
      systemInstruction: buildBladerSelfCritiquePrompt(tonePreset.instruction),
      userText: firstPassText,
    })
    const { finalText: humanizedText, critiqueTells } = parseCritiqueResponse(secondPassRaw)

    return NextResponse.json({
      humanizedText,
      initialDraft: firstPassText,
      critiqueTells,
      model,
      tone: tonePreset.id,
      intensity: VERY_DEEP_CONFIG.id,
      passes: VERY_DEEP_CONFIG.passes,
    })
  } catch (error) {
    if (error instanceof GeminiApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status })
    }
    console.error('Humanize API request failed:', error)
    return NextResponse.json(
      { error: 'Unexpected error while humanizing text. Please try again.' },
      { status: 500 },
    )
  }
}
