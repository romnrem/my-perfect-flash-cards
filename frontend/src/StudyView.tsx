import { useEffect, useRef } from 'react'
import { ArrowLeft, ArrowLeftRight, RotateCw } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { StatsMetrics } from './StudyStats'
import { oppositeSide, type StudyOrder, type StudySession, type StudySide } from './study'
import { useStudySession } from './useStudySession'

type StudyViewProps = {
  initialSide: StudySide
  order: StudyOrder
  restored: StudySession | null
  onBack: () => void
}

export function StudyView({ initialSide, order, restored, onBack }: StudyViewProps) {
  const { queue, isSaving, answer, retryAnswer, retryQueue, flip, swap } = useStudySession(initialSide, order, restored)
  const backButtonRef = useRef<HTMLButtonElement>(null)
  const cardButtonRef = useRef<HTMLButtonElement>(null)
  const session = queue.status === 'ready' ? queue.session : null
  const currentCard = session?.cards[session.cardIndex]
  const hasPending = Boolean(session?.pending)
  const isFlipped = session?.isFlipped ?? false
  const finished = session !== null && session.cards.length > 0 && session.cardIndex === session.cards.length
  const frontSide = session?.frontSide ?? initialSide
  const backSide = oppositeSide(frontSide)
  const visibleSide = isFlipped ? backSide : frontSide

  useEffect(() => {
    if (currentCard) cardButtonRef.current?.focus()
    if (finished) backButtonRef.current?.focus()
  }, [currentCard, finished])

  useEffect(() => {
    if (!currentCard || hasPending) return

    function handleKey(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return

      if (event.code === 'Space') {
        // Если кнопка уже в фокусе, Space активирует её обычным способом.
        if (event.target !== document.body && event.target !== document.documentElement) return
        event.preventDefault()
        if (!event.repeat) cardButtonRef.current?.click()
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        if (!event.repeat) answer(event.key === 'ArrowLeft' ? 'incorrect' : 'correct')
      }
    }

    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [answer, currentCard, hasPending])

  function swapDirection() {
    swap()
    cardButtonRef.current?.focus()
  }

  return (
    <div className="app-width workspace study-workspace">
      <div className="page-header">
        <div>
          <Button ref={backButtonRef} type="button" variant="ghost" className="control back-button" autoFocus disabled={isSaving} onClick={onBack}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            К библиотеке
          </Button>
          <h1 className="page-title">Тренировка</h1>
        </div>
        {currentCard && (
          <div className="flex items-center gap-3">
            <span role="status" className="study-direction">
              {frontSide.toUpperCase()} → {backSide.toUpperCase()}
            </span>
            <Button type="button" variant="outline" className="control" aria-label="Swap — поменять направление" disabled={hasPending} onClick={swapDirection}>
              <ArrowLeftRight data-icon="inline-start" aria-hidden="true" />
              Swap
            </Button>
          </div>
        )}
      </div>

      {queue.status === 'loading' && (
        <div role="status" className="mx-auto max-w-2xl space-y-3">
          <p className="text-sm text-muted-foreground">Загружаем очередь тренировки…</p>
          <Skeleton aria-hidden="true" className="h-56 bg-muted" />
        </div>
      )}

      {queue.status === 'error' && (
        <Alert variant="destructive">
          <AlertTitle>Не удалось загрузить очередь тренировки</AlertTitle>
          <AlertDescription>
            <Button className="mt-2" variant="outline" onClick={retryQueue}>Повторить</Button>
          </AlertDescription>
        </Alert>
      )}

      {session && currentCard && (
        <div>
          <div className="study-progress">
            <p>Карточка {session.cardIndex + 1} из {session.cards.length}</p>
            <progress aria-label="Пройдено карточек" value={session.cardIndex} max={session.cards.length} />
          </div>
          <Card role="region" aria-label="Карточка тренировки" className="study-card overflow-visible py-0">
            <CardContent className="p-0">
              <Button
                ref={cardButtonRef}
                type="button"
                variant="ghost"
                className="study-card-button h-auto w-full rounded-xl whitespace-normal"
                aria-describedby="study-flip-hint"
                disabled={hasPending}
                onClick={flip}
              >
                <span aria-live="polite" aria-atomic="true" className="study-face">
                  <span className={visibleSide === 'ru' ? 'language-tag language-tag-ru' : 'language-tag'}>
                    {visibleSide === 'ru' ? 'Русская сторона' : 'Английская сторона'}
                  </span>
                  <span lang={visibleSide} className="study-face-text">
                    {visibleSide === 'ru' ? currentCard.ru_text : currentCard.en_text}
                  </span>
                </span>
              </Button>
            </CardContent>
          </Card>
          <div className="study-actions">
            <Button type="button" variant="outline" className="control" aria-keyshortcuts="ArrowLeft" disabled={hasPending} onClick={() => answer('incorrect')}>
              <span aria-hidden="true">←</span> Не знаю
            </Button>
            <Button type="button" variant="outline" className="control" disabled={hasPending} onClick={() => answer('skipped')}>
              Пропустить
            </Button>
            <Button type="button" className="control" aria-keyshortcuts="ArrowRight" disabled={hasPending} onClick={() => answer('correct')}>
              Знаю <span aria-hidden="true">→</span>
            </Button>
          </div>
          <p id="study-flip-hint" className="study-hint">
            <RotateCw size={15} aria-hidden="true" />
            <span>Нажмите на карточку или клавишу <kbd>Space</kbd></span>
          </p>
          {isSaving && <p role="status" className="mt-4 text-sm text-muted-foreground">Сохраняем ответ…</p>}
          {hasPending && !isSaving && (
            <Alert variant="destructive" className="mt-4">
              <AlertTitle>Не удалось подтвердить сохранение ответа</AlertTitle>
              <AlertDescription>
                <Button className="mt-2" variant="outline" autoFocus onClick={retryAnswer}>Повторить</Button>
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      {session?.cards.length === 0 && (
        <Alert>
          <AlertTitle>Пока нет карточек для тренировки</AlertTitle>
          <AlertDescription>Заполните обе стороны хотя бы у одного слова.</AlertDescription>
        </Alert>
      )}

      {finished && (
        <Card role="region" aria-label="Итог тренировки" className="study-summary">
          <CardContent>
            <h2 className="mb-4 font-heading text-2xl font-semibold">Итог тренировки</h2>
            <StatsMetrics counts={session.counts} />
          </CardContent>
        </Card>
      )}
    </div>
  )
}
