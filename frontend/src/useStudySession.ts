import { useCallback, useEffect, useRef, useState } from 'react'
import type { CardDetails } from './cards'
import {
  oppositeSide,
  writeStudySession,
  type StudyAttempt,
  type StudyOrder,
  type StudyOutcome,
  type StudySession,
  type StudySide,
} from './study'

type QueueState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; session: StudySession }

export function useStudySession(initialSide: StudySide, order: StudyOrder, restored: StudySession | null) {
  const [queue, setQueue] = useState<QueueState>(restored
    ? { status: 'ready', session: restored }
    : { status: 'loading' })
  const [requestNumber, setRequestNumber] = useState(0)
  const [isSaving, setIsSaving] = useState(false)
  const sessionRef = useRef(restored)
  const savingRef = useRef(false)

  const commitSession = useCallback((session: StudySession) => {
    sessionRef.current = session
    writeStudySession(session)
    setQueue({ status: 'ready', session })
  }, [])

  useEffect(() => {
    if (restored) return
    const controller = new AbortController()

    async function loadQueue() {
      try {
        const response = await fetch(`/api/study/queue?order=${order}`, { signal: controller.signal })
        if (!response.ok) throw new Error(`GET /api/study/queue: ${response.status}`)

        const decks: CardDetails[] = await response.json()
        const cards = decks.flatMap(({ word, phrases }) => [word, ...phrases])
        if (!controller.signal.aborted) {
          commitSession({
            cards,
            cardIndex: 0,
            frontSide: initialSide,
            isFlipped: false,
            counts: { correct: 0, incorrect: 0, skipped: 0 },
            pending: null,
          })
        }
      } catch {
        if (!controller.signal.aborted) setQueue({ status: 'error' })
      }
    }

    void loadQueue()
    return () => controller.abort()
  }, [commitSession, initialSide, order, requestNumber, restored])

  const submitAttempt = useCallback(async (session: StudySession, attempt: StudyAttempt) => {
    if (savingRef.current) return
    savingRef.current = true
    setIsSaving(true)
    // Сохраняем ID до запроса, чтобы повтор после перезагрузки был безопасным.
    commitSession({ ...session, pending: attempt })

    try {
      const response = await fetch(`/api/study/attempts/${attempt.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attempt.data),
      })
      if (response.status !== 201 && response.status !== 200) {
        throw new Error(`PUT /api/study/attempts/${attempt.id}: ${response.status}`)
      }

      const { outcome } = attempt.data
      commitSession({
        ...session,
        cardIndex: session.cardIndex + 1,
        isFlipped: false,
        counts: { ...session.counts, [outcome]: session.counts[outcome] + 1 },
        pending: null,
      })
    } catch {
      // pending сохраняет тот же ID и тело для следующей отправки.
    } finally {
      savingRef.current = false
      setIsSaving(false)
    }
  }, [commitSession])

  const answer = useCallback((outcome: StudyOutcome) => {
    const session = sessionRef.current
    if (!session || session.pending) return

    const card = session.cards[session.cardIndex]
    if (!card) return
    void submitAttempt(session, { id: crypto.randomUUID(), data: { card_id: card.id, outcome } })
  }, [submitAttempt])

  function retryAnswer() {
    const session = sessionRef.current
    if (session?.pending) void submitAttempt(session, session.pending)
  }

  function retryQueue() {
    setQueue({ status: 'loading' })
    setRequestNumber((previous) => previous + 1)
  }

  function flip() {
    const session = sessionRef.current
    if (session && !session.pending) commitSession({ ...session, isFlipped: !session.isFlipped })
  }

  function swap() {
    const session = sessionRef.current
    if (session && !session.pending) {
      commitSession({ ...session, frontSide: oppositeSide(session.frontSide), isFlipped: false })
    }
  }

  return { queue, isSaving, answer, retryAnswer, retryQueue, flip, swap }
}
