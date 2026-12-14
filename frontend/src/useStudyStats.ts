import { useEffect, useState } from 'react'
import type { StudyStats } from './study'

export type StatsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; stats: StudyStats }

export function useStudyStats() {
  const [state, setState] = useState<StatsState>({ status: 'loading' })
  const [requestNumber, setRequestNumber] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadStats() {
      try {
        const response = await fetch('/api/stats', { signal: controller.signal })
        if (!response.ok) throw new Error(`GET /api/stats: ${response.status}`)

        const stats: StudyStats = await response.json()
        if (!stats.library || !stats.cards || !stats.decks) throw new Error('В ответе API нужны все разделы статистики')
        if (!controller.signal.aborted) setState({ status: 'ready', stats })
      } catch {
        if (!controller.signal.aborted) setState({ status: 'error' })
      }
    }

    void loadStats()
    return () => controller.abort()
  }, [requestNumber])

  function refresh() {
    setState({ status: 'loading' })
    setRequestNumber((previous) => previous + 1)
  }

  return { state, refresh }
}
