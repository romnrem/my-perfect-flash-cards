import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, MessageSquare, Plus } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { CardActions } from './CardActions'
import { CardForm } from './CardForm'
import { CardSides } from './CardSides'
import type { CardData, CardDetails } from './cards'

type DetailsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; details: CardDetails }

type WordDetailsViewProps = {
  wordId: number
  onBack: () => void
  onWordUpdated: (word: CardData) => void
  onWordDeleted: (wordId: number) => void
}

export function WordDetailsView({ wordId, onBack, onWordUpdated, onWordDeleted }: WordDetailsViewProps) {
  const [view, setView] = useState<DetailsState>({ status: 'loading' })
  const [requestNumber, setRequestNumber] = useState(0)
  const [showPhraseForm, setShowPhraseForm] = useState(false)
  const createPhraseRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadDetails() {
      try {
        const response = await fetch(`/api/cards/${wordId}`, { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`GET /api/cards/${wordId}: ${response.status}`)
        }

        const details: CardDetails = await response.json()
        if (!details.word || !Array.isArray(details.phrases)) {
          throw new Error('В ответе API нужны слово и список фраз')
        }

        if (!controller.signal.aborted) {
          setView({ status: 'ready', details })
        }
      } catch {
        if (!controller.signal.aborted) {
          setView({ status: 'error' })
        }
      }
    }

    void loadDetails()
    return () => controller.abort()
  }, [wordId, requestNumber])

  function retry() {
    setView({ status: 'loading' })
    setRequestNumber((previous) => previous + 1)
  }

  function focusCreatePhrase() {
    createPhraseRef.current?.focus({ preventScroll: true })
  }

  function addCreatedPhrase(phrase: CardData) {
    setView((previous) => {
      if (previous.status !== 'ready') return previous
      return {
        status: 'ready',
        details: { ...previous.details, phrases: [...previous.details.phrases, phrase] },
      }
    })
    setShowPhraseForm(false)
    requestAnimationFrame(() => {
      document.getElementById(`phrase-${phrase.id}`)?.scrollIntoView({ block: 'nearest' })
    })
  }

  function updateCard(card: CardData) {
    setView((previous) => {
      if (previous.status !== 'ready') return previous

      const { details } = previous
      return {
        status: 'ready',
        details: details.word.id === card.id
          ? { ...details, word: card }
          : { ...details, phrases: details.phrases.map((phrase) => phrase.id === card.id ? card : phrase) },
      }
    })
    if (card.id === wordId) onWordUpdated(card)
  }

  function removeDeletedCard(cardId: number) {
    if (cardId === wordId) {
      onWordDeleted(wordId)
      return
    }

    setView((previous) => {
      if (previous.status !== 'ready') return previous
      return {
        status: 'ready',
        details: {
          ...previous.details,
          phrases: previous.details.phrases.filter((phrase) => phrase.id !== cardId),
        },
      }
    })
    requestAnimationFrame(focusCreatePhrase)
  }

  return (
    <div className="app-width workspace collection-view word-workspace">
      <div className="page-header edition-heading">
        <div>
          <Button type="button" variant="ghost" className="control back-button" autoFocus onClick={onBack}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            К библиотеке
          </Button>
          <h1 className="page-title">Мини-колода</h1>
        </div>
      </div>

      {view.status === 'loading' && (
        <div role="status" className="space-y-3">
          <p className="text-sm text-muted-foreground">Загружаем слово и фразы…</p>
          <Skeleton aria-hidden="true" className="h-36 bg-muted" />
        </div>
      )}

      {view.status === 'error' && (
        <Alert variant="destructive">
          <AlertTitle>Не удалось загрузить слово и фразы</AlertTitle>
          <AlertDescription>
            <Button className="mt-2" variant="outline" onClick={retry}>Повторить</Button>
          </AlertDescription>
        </Alert>
      )}

      {view.status === 'ready' && (
        <>
          <section className="featured-word" aria-label="Карточка слова">
            <CardSides card={view.details.word} />
            <CardActions card={view.details.word} onUpdated={updateCard} onDeleted={removeDeletedCard} />
          </section>

          <section aria-labelledby="word-phrases" className="collection-panel phrase-panel">
            <div className="collection-heading">
              <h2 id="word-phrases">Фразы</h2>
              <span className="collection-count">{view.details.phrases.length}</span>
              <Button ref={createPhraseRef} className="control add-phrase" onClick={() => setShowPhraseForm(true)}>
                <Plus data-icon="inline-start" aria-hidden="true" />
                Новая фраза
              </Button>
            </div>
            {showPhraseForm && (
              <CardForm
                parentWordId={wordId}
                onSaved={addCreatedPhrase}
                onCancel={() => setShowPhraseForm(false)}
                restoreFocus={focusCreatePhrase}
              />
            )}
            {view.details.phrases.length === 0 ? (
              <div className="collection-empty">
                <MessageSquare size={24} aria-hidden="true" />
                <p>У этого слова пока нет фраз</p>
                <p>Добавьте пример, чтобы учить слово в контексте.</p>
              </div>
            ) : (
              <div className="collection-scroll">
                <ul aria-label="Карточки фраз">
                  {view.details.phrases.map((phrase) => (
                    <li key={phrase.id} id={`phrase-${phrase.id}`} className="phrase-row">
                      <CardSides card={phrase} />
                      <CardActions card={phrase} onUpdated={updateCard} onDeleted={removeDeletedCard} />
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
