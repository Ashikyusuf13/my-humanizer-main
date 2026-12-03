export type TonePresetId = 'natural' | 'casual' | 'professional' | 'academic' | 'creative'

export type IntensityLevel = 'very_deep'

export interface TonePreset {
  id: TonePresetId
  label: string
  description: string
  instruction: string
}

export interface TextMetrics {
  wordCount: number
  sentenceCount: number
  avgSentenceWords: number
  burstinessScore: number
  emDashCount: number
  flaggedPatterns: string[]
  singleLineRatio: number
  styleScore: number
}

export const MAX_INPUT_CHARS = 12000

export const TONE_PRESETS: TonePreset[] = [
  {
    id: 'natural',
    label: 'Natural',
    description: 'Plain, grounded human voice with zero AI polish.',
    instruction:
      'Write in an authentic, ordinary human voice—plain verbs (is/are/has), varied sentence lengths, natural contractions, and genuine human perspective rather than sterile neutrality.',
  },
  {
    id: 'casual',
    label: 'Casual',
    description: 'Relaxed spoken cadence as if telling someone directly.',
    instruction:
      'Write like someone speaking naturally to a friend—everyday words, contractions, relaxed rhythm, and zero literary or corporate flourish.',
  },
  {
    id: 'professional',
    label: 'Professional',
    description: 'Direct workplace writing without buzzwords or puffery.',
    instruction:
      'Write like a sharp, practical colleague—clear, concrete, and concise, stripping out promotional hype, copula avoidance, and padded transitions.',
  },
  {
    id: 'academic',
    label: 'Academic',
    description: 'Rigorous prose free of significance inflation and AI filler.',
    instruction:
      'Write like an actual domain researcher—direct claims, varied syntax, simple linking verbs where natural, and zero inflated significance or superficial "-ing" clauses.',
  },
  {
    id: 'creative',
    label: 'Creative',
    description: 'Lived-in storytelling without melodrama or comma-stacked clichés.',
    instruction:
      'Write like a grounded human storyteller—concrete details, uneven natural pacing, plain dialogue tags, and none of the cinematic clichés or participial tails LLMs default to.',
  },
]

export const VERY_DEEP_CONFIG = {
  id: 'very_deep' as const,
  label: 'Very Deep (Always On)',
  description:
    'Maximum 2-pass humanization + self-critique active on every rewrite for full human-like cadence.',
  passes: 2 as const,
  instruction:
    'Rewrite from the ground up with maximum human authenticity: completely recast sentence order and syntax, strip all AI polish and literary clichés, mix short blunt beats with longer natural thoughts, use plain verbs (is/are/has), and write with lived-in human voice.',
}

export const SAMPLE_AI_TEXT = `In today's fast-paced digital landscape, artificial intelligence serves as a testament to how rapidly modern communication is evolving, seamlessly reshaping how teams create content. Furthermore, it is important to note that automated tools are not just efficiency boosters—they are transformative catalysts, highlighting the critical need for authentic human connection. Moreover, from marketing copy to technical documentation, organizations must navigate this intricate tapestry carefully. Despite these challenges, the future looks bright for writers who embrace innovation.`

const AI_TELL_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  // Stock AI vocabulary (blader/humanizer)
  {
    label: 'AI buzzword',
    regex:
      /\b(delv(e|es|ed|ing)|tapestry|testament|underscore[sd]?|pivotal|showcase[sd]?|garner(ed|ing)?|intricate|vibrant|beacon|foster(ed|ing)?|seamless(ly)?|game-changer|groundbreaking|breathtaking|nestled)\b/i,
  },
  {
    label: 'evolving/fast-paced landscape',
    regex: /\b(fast-paced|evolving|digital|modern)\s+(world|landscape|era)\b/i,
  },
  // Copula avoidance
  {
    label: 'copula avoidance (serves/stands as)',
    regex: /\b(serves|stands|functions|acts)\s+as\s+(a|an|the)\b|\bboasts\s+(a|an)\b/i,
  },
  // Significance & promotional inflation
  {
    label: 'significance inflation',
    regex:
      /\b(indelible mark|lasting legacy|watershed moment|transformative (force|catalyst)|future looks bright|only time will tell)\b/i,
  },
  // Negative parallelisms
  {
    label: 'negative parallelism (not just/only)',
    regex: /\b(not only\b[\s\S]{1,80}\bbut also|it'?s not just\b[\s\S]{1,60}(it'?s|but))\b/i,
  },
  // Superficial -ing analyses
  {
    label: 'superficial -ing tail',
    regex:
      /,\s+(highlighting|underscoring|ensuring|fostering|reflecting|demonstrating|symbolizing|emphasizing|reshaping)\b/i,
  },
  // Formulaic transitions & filler
  {
    label: 'formulaic transition',
    regex:
      /^(moreover|furthermore|additionally|consequently|despite these challenges|looking ahead),?\b/im,
  },
  {
    label: 'filler / throat-clearing',
    regex: /\b(it is (important|worth) to note|here'?s the thing|let that sink in|at its core)\b/i,
  },
  // Vague attributions
  {
    label: 'vague attribution',
    regex: /\b(experts (say|agree|warn)|many observers|some critics argue)\b/i,
  },
  // Narrative AI tells
  {
    label: 'AI buzzword',
    regex:
      /\b(delv(e|es|ed|ing)|tapestry|testament|underscore[sd]?|pivotal|showcase[sd]?|garner(ed|ing)?|intricate|vibrant|beacon|foster(ed|ing)?|seamless(ly)?|game-changer|groundbreaking|breathtaking|nestled)\b/i,
  },
  {
    label: 'evolving/fast-paced landscape',
    regex: /\b(fast-paced|evolving|digital|modern)\s+(world|landscape|era)\b/i,
  },
  // Copula avoidance
  {
    label: 'copula avoidance (serves/stands as)',
    regex: /\b(serves|stands|functions|acts)\s+as\s+(a|an|the)\b|\bboasts\s+(a|an)\b/i,
  },
  // Significance & promotional inflation
  {
    label: 'significance inflation',
    regex:
      /\b(indelible mark|lasting legacy|watershed moment|transformative (force|catalyst)|future looks bright|only time will tell)\b/i,
  },
  // Negative parallelisms
  {
    label: 'negative parallelism (not just/only)',
    regex: /\b(not only\b[\s\S]{1,80}\bbut also|it'?s not just\b[\s\S]{1,60}(it'?s|but))\b/i,
  },
  // Superficial -ing analyses
  {
    label: 'superficial -ing tail',
    regex:
      /,\s+(highlighting|underscoring|ensuring|fostering|reflecting|demonstrating|symbolizing|emphasizing|reshaping)\b/i,
  },
  // Formulaic transitions & filler
  {
    label: 'formulaic transition',
    regex:
      /^(moreover|furthermore|additionally|consequently|despite these challenges|looking ahead),?\b/im,
  },
  {
    label: 'filler / throat-clearing',
    regex: /\b(it is (important|worth) to note|here'?s the thing|let that sink in|at its core)\b/i,
  },
  // Vague attributions
  {
    label: 'vague attribution',
    regex: /\b(experts (say|agree|warn)|many observers|some critics argue)\b/i,
  },
  // Narrative AI tells
  {
    label: 'participial opener',
    regex:
      /^(curious|hesitant|determined|startled|confused|exhausted|surprised|nervous),\s+(he|she|they|it)\b/im,
  },
  {
    label: 'suddenly / within seconds',
    regex: /^(suddenly|within seconds|without warning|before he knew it|all at once),?\b/im,
  },
  {
    label: 'AI body cliché',
    regex:
      /\b(tears welling up|knot tightened in (his|her|their) throat|heart pounded|eyes widened)\b/i,
  },
  {
    label: 'literary ", yet" / ", even as"',
    regex: /,\s+(yet|even as)\s+/i,
  },
  {
    label: '3-verb/item triad',
    regex: /\b\w+ed\b[^.!?]{2,35},\s+\w+ed\b[^.!?]{2,35},\s+and\s+\w+ed\b/i,
  },
]

export function analyzeTextMetrics(text: string): TextMetrics {
  const trimmed = text.trim()
  if (!trimmed) {
    return {
      wordCount: 0,
      sentenceCount: 0,
      avgSentenceWords: 0,
      burstinessScore: 0,
      emDashCount: 0,
      flaggedPatterns: [],
      singleLineRatio: 0,
      styleScore: 0,
    }
  }

  const words = trimmed.split(/\s+/)
  const wordCount = words.length

  const sentences = trimmed
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)

  const sentenceLengths = sentences.map((s) => s.split(/\s+/).length)
  const sentenceCount = sentenceLengths.length
  const avgSentenceWords =
    sentenceCount > 0
      ? Number((sentenceLengths.reduce((acc, n) => acc + n, 0) / sentenceCount).toFixed(1))
      : 0

  let burstinessScore = 0
  if (sentenceCount > 1 && avgSentenceWords > 0) {
    const variance =
      sentenceLengths.reduce((acc, len) => acc + (len - avgSentenceWords) ** 2, 0) / sentenceCount
    const stdDev = Math.sqrt(variance)
    const coeffVar = stdDev / avgSentenceWords
    burstinessScore = Math.min(100, Math.round(coeffVar * 140))
  }

  const emDashCount = (trimmed.match(/—/g) ?? []).length

  const lines = trimmed
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)

  const singleSentenceLines = lines.filter((line) => {
    const lineSentences = line.split(/[.!?]+/).filter((part) => part.trim().length > 0)
    return lineSentences.length <= 1
  })
  const singleLineRatio =
    lines.length > 2 ? Math.round((singleSentenceLines.length / lines.length) * 100) : 0

  const flaggedPatterns = AI_TELL_PATTERNS.filter((item) => item.regex.test(trimmed)).map(
    (item) => item.label,
  )
  if (emDashCount >= 2) {
    flaggedPatterns.push(`em-dash overuse (${emDashCount}×)`)
  }

  const patternPenalty = Math.min(60, flaggedPatterns.length * 11)
  const linePenalty = singleLineRatio > 75 ? 20 : singleLineRatio > 55 ? 10 : 0
  const varietyComponent = Math.round(burstinessScore * 0.6)
  const baseNaturalness = 40
  const styleScore = Math.max(
    5,
    Math.min(98, baseNaturalness + varietyComponent - patternPenalty - linePenalty),
  )

  return {
    wordCount,
    sentenceCount,
    avgSentenceWords,
    burstinessScore,
    emDashCount,
    flaggedPatterns,
    singleLineRatio,
    styleScore,
  }
}
