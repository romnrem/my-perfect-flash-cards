import type { CardData } from './cards'

export type StudySide = 'en' | 'ru'
export type StudyOrder = 'weakest' | 'random'
export type StudyOutcome = 'correct' | 'incorrect' | 'skipped'
export type StudyCounts = Record<StudyOutcome, number>
export type AttemptStats = StudyCounts & { accuracy: number | null }

export type StudyStats = {
  library: AttemptStats
  cards: Record<string, AttemptStats>
  decks: Record<string, AttemptStats>
}

export type StudyAttempt = {
  id: string
  data: { card_id: number; outcome: StudyOutcome }
}

export type StudySession = {
  cards: CardData[]
  cardIndex: number
  frontSide: StudySide
  isFlipped: boolean
  counts: StudyCounts
  pending: StudyAttempt | null
}

const SESSION_KEY = 'my-perfect-flash-cards.study.v1'

export function oppositeSide(side: StudySide): StudySide {
  return side === 'en' ? 'ru' : 'en'
}

export function readStudySession(): StudySession | null {
  try {
    const saved: StudySession | null = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null')
    if (saved && Array.isArray(saved.cards) && Number.isInteger(saved.cardIndex) &&
      saved.cardIndex >= 0 && saved.cardIndex <= saved.cards.length && saved.counts &&
      (saved.frontSide === 'en' || saved.frontSide === 'ru')) {
      return saved
    }
  } catch {
    // Недоступное или повреждённое хранилище не мешает начать новую тренировку.
  }
  return null
}

export function writeStudySession(session: StudySession | null) {
  try {
    if (session) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  } catch {
    // Состояние остаётся доступным в React, пока открыто приложение.
  }
}
