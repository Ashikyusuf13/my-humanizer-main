import { HumanizerWorkspace } from '@/components/HumanizerWorkspace'

export const dynamic = 'force-dynamic'

export default function HomePage() {
  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim()
  const model =
    (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim() || 'gemini-3.5-flash-lite'

  return <HumanizerWorkspace initialConfigured={Boolean(apiKey)} initialModel={model} />
}
