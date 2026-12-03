'use client'

import { useMemo, useState, type KeyboardEvent } from 'react'
import {
  analyzeTextMetrics,
  MAX_INPUT_CHARS,
  SAMPLE_AI_TEXT,
  TONE_PRESETS,
  VERY_DEEP_CONFIG,
  type TonePresetId,
} from '@/lib/humanizer'

interface HumanizerWorkspaceProps {
  initialConfigured: boolean
  initialModel: string
}

export function HumanizerWorkspace({ initialConfigured, initialModel }: HumanizerWorkspaceProps) {
  const [inputText, setInputText] = useState('')
  const [outputText, setOutputText] = useState('')
  const [tone, setTone] = useState<TonePresetId>('natural')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [configured, setConfigured] = useState(initialConfigured)
  const [activeModel, setActiveModel] = useState(initialModel)
  const [lastAppliedTone, setLastAppliedTone] = useState<TonePresetId | null>(null)
  const [initialDraft, setInitialDraft] = useState<string | null>(null)
  const [critiqueTells, setCritiqueTells] = useState<string[]>([])
  const [outputView, setOutputView] = useState<'final' | 'steps'>('final')

  const selectedTone = TONE_PRESETS.find((preset) => preset.id === tone) ?? TONE_PRESETS[0]

  const inputMetrics = useMemo(() => analyzeTextMetrics(inputText), [inputText])
  const outputMetrics = useMemo(() => analyzeTextMetrics(outputText), [outputText])

  const inputChars = inputText.length
  const outputChars = outputText.length
  const isOverLimit = inputChars > MAX_INPUT_CHARS

  async function handleHumanize() {
    if (!inputText.trim() || isLoading || isOverLimit) return

    setIsLoading(true)
    setError(null)
    setCopied(false)

    try {
      const response = await fetch('/api/humanize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: inputText,
          tone,
        }),
      })

      const data = (await response.json().catch(() => null)) as {
        humanizedText?: string
        initialDraft?: string | null
        critiqueTells?: string[]
        model?: string
        tone?: TonePresetId
        passes?: number
        error?: string
        code?: string
      } | null

      if (!response.ok) {
        if (data?.code === 'MISSING_API_KEY') {
          setConfigured(false)
        }
        setError(data?.error || 'Something went wrong while humanizing your text.')
        return
      }

      if (data?.humanizedText) {
        setOutputText(data.humanizedText)
        setInitialDraft(data.initialDraft ?? null)
        setCritiqueTells(Array.isArray(data.critiqueTells) ? data.critiqueTells : [])
        setOutputView('final')
        setConfigured(true)
        if (data.model) setActiveModel(data.model)
        setLastAppliedTone(data.tone ?? tone)
      }
    } catch {
      setError('Network error while contacting the server. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault()
      void handleHumanize()
    }
  }

  async function handleCopy() {
    if (!outputText) return
    try {
      await navigator.clipboard.writeText(outputText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setError('Could not copy to clipboard. Please select and copy manually.')
    }
  }

  function handleLoadSample() {
    setInputText(SAMPLE_AI_TEXT)
    setError(null)
  }

  function handleClear() {
    setInputText('')
    setOutputText('')
    setInitialDraft(null)
    setCritiqueTells([])
    setOutputView('final')
    setError(null)
    setCopied(false)
    setLastAppliedTone(null)
  }

  function handleUseAsInput() {
    if (!outputText) return
    setInputText(outputText)
    setOutputText('')
    setInitialDraft(null)
    setCritiqueTells([])
    setOutputView('final')
    setError(null)
    setCopied(false)
    setLastAppliedTone(null)
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <header className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm">
              MH
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              My Humanizer
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-slate-600">
            Two-pass AI humanizer built to remove robotic phrasing, clichés, and uniform cadence.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <span
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
              configured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${configured ? 'bg-emerald-500' : 'bg-amber-500'}`}
            />
            {configured ? `Gemini Ready (${activeModel})` : 'API Key Needed in .env.local'}
          </span>
        </div>
      </header>

      {/* Setup Banner when API key is missing */}
      {!configured && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-900">
          <p className="font-semibold">Google Gemini API Key not configured yet</p>
          <p className="mt-1 text-amber-800">
            Open{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">.env.local</code>{' '}
            in the project root, set{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              GEMINI_API_KEY=your_key
            </code>
            , and restart{' '}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">pnpm dev</code>.
          </p>
        </div>
      )}

      {/* Controls Bar */}
      <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          {/* Tone Presets */}
          <div className="flex-1">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Tone &amp; Style
              </span>
              <span className="text-xs text-slate-500">{selectedTone.description}</span>
            </div>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Tone presets">
              {TONE_PRESETS.map((preset) => {
                const isSelected = preset.id === tone
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setTone(preset.id)}
                    className={`cursor-pointer rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      isSelected
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Locked Very Deep Mode Indicator */}
          <div className="lg:w-72">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Rewrite Depth
              </span>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                2-Pass Active
              </span>
            </div>
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-3.5 py-2.5">
              <p className="text-xs font-semibold text-indigo-950">{VERY_DEEP_CONFIG.label}</p>
              <p className="mt-0.5 text-xs text-indigo-800/80">{VERY_DEEP_CONFIG.description}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="mb-6 flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setError(null)}
            className="cursor-pointer text-xs font-semibold text-rose-700 hover:text-rose-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Side-by-Side Editor */}
      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Input Panel */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <label htmlFor="source-text" className="text-sm font-semibold text-slate-800">
              Original Content
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleLoadSample}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-600 transition hover:bg-indigo-50"
              >
                Try Sample
              </button>
              {inputText && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <textarea
            id="source-text"
            value={inputText}
            onChange={(event) => setInputText(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Paste your AI-generated draft, story, email, or essay here..."
            className="min-h-72 flex-1 resize-none bg-transparent p-4 text-sm leading-relaxed text-slate-800 placeholder:text-slate-400 focus:outline-none sm:min-h-96 sm:text-base"
          />

          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
            <span>
              {inputMetrics.wordCount.toLocaleString()}{' '}
              {inputMetrics.wordCount === 1 ? 'word' : 'words'}
            </span>
            <span className={isOverLimit ? 'font-semibold text-rose-600' : ''}>
              {inputChars.toLocaleString()} / {MAX_INPUT_CHARS.toLocaleString()} chars
            </span>
          </div>
        </div>

        {/* Output Panel */}
        <div className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-slate-800">Humanized Output</span>
              {lastAppliedTone && outputText && (
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 capitalize">
                  {lastAppliedTone} · Very Deep
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {outputText && initialDraft && (
                <div className="mr-1 inline-flex rounded-lg bg-slate-100 p-0.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setOutputView('final')}
                    className={`cursor-pointer rounded-md px-2 py-0.5 font-medium transition ${
                      outputView === 'final'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Final
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutputView('steps')}
                    className={`cursor-pointer rounded-md px-2 py-0.5 font-medium transition ${
                      outputView === 'steps'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    3 Steps
                  </button>
                </div>
              )}
              {outputText && (
                <>
                  <button
                    type="button"
                    onClick={handleUseAsInput}
                    className="cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-800"
                  >
                    Use as Input
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                      copied
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {copied ? 'Copied!' : 'Copy'}
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="min-h-72 flex-1 p-4 sm:min-h-96">
            {isLoading ? (
              <div className="flex h-full flex-col justify-center gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-indigo-600">
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
                  Running Very Deep 2-pass human rewrite &amp; self-critique...
                </div>
                <div className="space-y-2.5 pt-2">
                  <div className="h-3.5 w-11/12 animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-4/5 animate-pulse rounded bg-slate-100" />
                  <div className="h-3.5 w-9/12 animate-pulse rounded bg-slate-100" />
                </div>
              </div>
            ) : outputText && outputView === 'steps' && initialDraft ? (
              <div className="space-y-4 text-sm leading-relaxed text-slate-800">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    1. Initial Rewritten Version
                  </p>
                  <div className="whitespace-pre-wrap text-slate-700">{initialDraft}</div>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                  <p className="mb-1.5 text-xs font-semibold tracking-wide text-amber-800 uppercase">
                    2. AI-Writing Patterns That Remained
                  </p>
                  {critiqueTells.length > 0 ? (
                    <ul className="space-y-1 text-xs text-amber-900">
                      {critiqueTells.map((tell) => (
                        <li key={tell} className="flex items-start gap-1.5">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-600" />
                          <span>{tell}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-amber-900">No major remaining AI tells flagged.</p>
                  )}
                </div>

                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
                  <p className="mb-1.5 text-xs font-semibold tracking-wide text-emerald-800 uppercase">
                    3. Final Humanized Version
                  </p>
                  <div className="whitespace-pre-wrap text-slate-900">{outputText}</div>
                </div>
              </div>
            ) : outputText ? (
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 sm:text-base">
                {outputText}
              </div>
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-slate-400">
                <p className="text-sm font-medium text-slate-500">
                  Your humanized text will appear here
                </p>
                <p className="mt-1 max-w-xs text-xs text-slate-400">
                  Choose a tone above, paste your text on the left, and click Humanize Text.
                </p>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-2.5 text-xs text-slate-500">
            <span>
              {outputMetrics.wordCount.toLocaleString()}{' '}
              {outputMetrics.wordCount === 1 ? 'word' : 'words'}
            </span>
            <span>{outputChars.toLocaleString()} chars</span>
          </div>
        </div>
      </div>

      {/* Primary Action Bar */}
      <div className="mt-6 flex flex-col items-center justify-between gap-3 sm:flex-row">
        <p className="text-xs text-slate-500">
          Tip: Press{' '}
          <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px]">
            Ctrl
          </kbd>{' '}
          +{' '}
          <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[11px]">
            Enter
          </kbd>{' '}
          inside the input box to humanize quickly.
        </p>

        <button
          type="button"
          onClick={() => void handleHumanize()}
          disabled={!inputText.trim() || isLoading || isOverLimit}
          className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:w-auto"
        >
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              Humanizing...
            </>
          ) : (
            'Humanize Text'
          )}
        </button>
      </div>

      {/* Local Writing Cadence & AI-Tell Audit */}
      {(inputMetrics.wordCount > 0 || outputMetrics.wordCount > 0) && (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
          <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="text-xs font-semibold tracking-wide text-slate-600 uppercase">
              Local Cadence &amp; AI-Tell Check
            </h2>
            <span className="text-xs text-slate-400">
              Heuristic check of sentence variety, paragraphing, and common AI clichés (not an
              external GPTZero guarantee)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Original Metrics */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Original Draft</span>
                <span className="text-xs font-semibold text-slate-600">
                  Naturalness: {inputMetrics.styleScore}/100
                </span>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span>Sentence variety: {inputMetrics.burstinessScore}/100</span>
                <span>Avg length: {inputMetrics.avgSentenceWords} words</span>
                {inputMetrics.singleLineRatio > 60 && (
                  <span className="text-amber-700">
                    1-sentence lines: {inputMetrics.singleLineRatio}%
                  </span>
                )}
              </div>
              {inputMetrics.flaggedPatterns.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {inputMetrics.flaggedPatterns.map((pattern) => (
                    <span
                      key={pattern}
                      className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                    >
                      AI tell: {pattern}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Output Metrics */}
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">Humanized Output</span>
                {outputMetrics.wordCount > 0 ? (
                  <span
                    className={`text-xs font-semibold ${
                      outputMetrics.styleScore >= 75
                        ? 'text-emerald-700'
                        : outputMetrics.styleScore >= 55
                          ? 'text-indigo-700'
                          : 'text-amber-700'
                    }`}
                  >
                    Naturalness: {outputMetrics.styleScore}/100
                  </span>
                ) : (
                  <span className="text-xs text-slate-400">Run humanizer to compare</span>
                )}
              </div>
              {outputMetrics.wordCount > 0 && (
                <>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span>Sentence variety: {outputMetrics.burstinessScore}/100</span>
                    <span>Avg length: {outputMetrics.avgSentenceWords} words</span>
                    {outputMetrics.singleLineRatio > 60 ? (
                      <span className="text-amber-700">
                        1-sentence lines: {outputMetrics.singleLineRatio}%
                      </span>
                    ) : (
                      <span className="text-emerald-700">Natural paragraphs</span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {outputMetrics.flaggedPatterns.length === 0 ? (
                      <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                        0 common AI clichés detected
                      </span>
                    ) : (
                      outputMetrics.flaggedPatterns.map((pattern) => (
                        <span
                          key={pattern}
                          className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800"
                        >
                          Remaining tell: {pattern}
                        </span>
                      ))
                    )}
                  </div>
                  {critiqueTells.length > 0 && (
                    <div className="mt-3 border-t border-slate-200/80 pt-2.5">
                      <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                        Pass-2 Self-Critique Fixed:
                      </p>
                      <ul className="space-y-1 text-xs text-slate-600">
                        {critiqueTells.map((tell) => (
                          <li key={tell} className="flex items-start gap-1.5">
                            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                            <span>{tell}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
