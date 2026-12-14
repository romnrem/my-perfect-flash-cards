import { useCallback, useEffect, useRef, useState } from 'react'
import { BookOpen, ChartNoAxesColumn, ChevronRight, Play, Plus } from 'lucide-react'
import { ActionMenu } from '@/components/ui/action-menu'
import { AppDialog } from '@/components/ui/app-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { CardActions } from './CardActions'
import { CardForm } from './CardForm'
import { StatsDialog } from './StudyStats'
import { StudyView } from './StudyView'
import { ThemeToggle } from './ThemeToggle'
import { WordDetailsView } from './WordDetailsView'
import type { CardData } from './cards'
import { readStudySession, writeStudySession, type StudyOrder, type StudySession, type StudySide } from './study'

type LibraryState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; cards: CardData[] }

type Screen =
  | { kind: 'library' }
  | { kind: 'word'; wordId: number }
  | { kind: 'study'; restored?: StudySession }

function App() {
  const [library, setLibrary] = useState<LibraryState>({ status: 'loading' })
  const [requestNumber, setRequestNumber] = useState(0)
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [showLibraryStats, setShowLibraryStats] = useState(false)
  const [showStudySetup, setShowStudySetup] = useState(false)
  const [screen, setScreen] = useState<Screen>(() => {
    const restored = readStudySession()
    return restored ? { kind: 'study', restored } : { kind: 'library' }
  })
  const [studyStartSide, setStudyStartSide] = useState<StudySide>('en')
  const [studyOrder, setStudyOrder] = useState<StudyOrder>('weakest')
  const createButtonRef = useRef<HTMLButtonElement>(null)
  const libraryActionsRef = useRef<HTMLButtonElement>(null)
  const studySetupRef = useRef<HTMLButtonElement>(null)
  const libraryScrollTop = useRef(0)
  const restoreLibraryScroll = useCallback((list: HTMLDivElement | null) => {
    if (list) list.scrollTop = libraryScrollTop.current
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadCards() {
      try {
        const response = await fetch('/api/cards', { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`GET /api/cards: ${response.status}`)
        }

        const cards: CardData[] = await response.json()
        if (!Array.isArray(cards)) {
          throw new Error('Список карточек должен быть массивом')
        }

        if (!controller.signal.aborted) {
          setLibrary({ status: 'ready', cards })
        }
      } catch {
        if (!controller.signal.aborted) {
          setLibrary({ status: 'error' })
        }
      }
    }

    void loadCards()
    return () => controller.abort()
  }, [requestNumber])

  function retry() {
    setLibrary({ status: 'loading' })
    setRequestNumber((previous) => previous + 1)
  }

  function closeCreateForm() {
    setShowCreateForm(false)
  }

  function addCreatedWord(card: CardData) {
    setLibrary((previous) => {
      if (previous.status !== 'ready') return previous
      return { status: 'ready', cards: [...previous.cards, card] }
    })
    closeCreateForm()
    requestAnimationFrame(() => {
      document.getElementById(`open-word-${card.id}`)?.scrollIntoView({ block: 'nearest' })
    })
  }

  function updateLibraryWord(word: CardData) {
    setLibrary((previous) => {
      if (previous.status !== 'ready') return previous
      return {
        status: 'ready',
        cards: previous.cards.map((card) => card.id === word.id ? word : card),
      }
    })
  }

  function removeDeletedWord(wordId: number) {
    setLibrary((previous) => {
      if (previous.status !== 'ready') return previous
      return { status: 'ready', cards: previous.cards.filter((card) => card.id !== wordId) }
    })
    if (screen.kind === 'word') setScreen({ kind: 'library' })
    requestAnimationFrame(() => createButtonRef.current?.focus({ preventScroll: true }))
  }

  function returnToLibrary() {
    const triggerId = screen.kind === 'word' ? `open-word-${screen.wordId}` : 'open-study-setup'
    if (screen.kind === 'study') writeStudySession(null)
    setScreen({ kind: 'library' })
    requestAnimationFrame(() => {
      const trigger = document.getElementById(triggerId)
      trigger?.focus({ preventScroll: true })
      trigger?.scrollIntoView({ block: 'nearest' })
    })
  }

  function chooseStudyStartSide(side: string) {
    if (side === 'en' || side === 'ru') setStudyStartSide(side)
  }

  function chooseStudyOrder(order: string) {
    if (order === 'weakest' || order === 'random') setStudyOrder(order)
  }

  function startStudy() {
    setShowStudySetup(false)
    setScreen({ kind: 'study' })
  }

  const isStudying = screen.kind === 'study'

  return (
    <div className="app-shell">
      <header className="masthead" hidden={isStudying}>
        <div className="app-width masthead-inner">
          <div className="brand-lockup">
            <img className="brand-mark" src="/english-lion.png" alt="" width="68" height="67" />
            <span className="brand-title" lang="en">My Perfect Flash Cards</span>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <div className={isStudying ? 'app-content' : 'app-content app-content--damask'}>
        <main className="app-main" key={screen.kind}>
          {screen.kind === 'study' && (
            <StudyView initialSide={studyStartSide} order={studyOrder} restored={screen.restored ?? null} onBack={returnToLibrary} />
          )}

          {screen.kind === 'word' && (
            <WordDetailsView
              key={screen.wordId}
              wordId={screen.wordId}
              onBack={returnToLibrary}
              onWordUpdated={updateLibraryWord}
              onWordDeleted={removeDeletedWord}
            />
          )}

          {screen.kind === 'library' && (
            <div className="app-width workspace library-workspace">
              <div className="page-header edition-heading">
                <div>
                  <h1 className="page-title">Библиотека</h1>
                  <p className="page-description">Откройте слово, чтобы добавить к нему фразы.</p>
                </div>
                {library.status === 'ready' && (
                  <div className="page-actions">
                    <ActionMenu
                      label="Действия библиотеки"
                      triggerRef={libraryActionsRef}
                      actions={[{ label: 'Статистика библиотеки', icon: ChartNoAxesColumn, select: () => setShowLibraryStats(true) }]}
                    />
                    <Button
                      ref={studySetupRef}
                      id="open-study-setup"
                      type="button"
                      variant="outline"
                      className="control study-setup-trigger"
                      aria-haspopup="dialog"
                      onClick={() => setShowStudySetup(true)}
                    >
                      <Play data-icon="inline-start" aria-hidden="true" />
                      Тренировка
                    </Button>
                    <Button ref={createButtonRef} className="control" onClick={() => setShowCreateForm(true)}>
                      <Plus data-icon="inline-start" aria-hidden="true" />
                      Новое слово
                    </Button>
                  </div>
                )}
              </div>

              {showCreateForm && (
                <CardForm
                  onSaved={addCreatedWord}
                  onCancel={closeCreateForm}
                  restoreFocus={() => createButtonRef.current?.focus({ preventScroll: true })}
                />
              )}
              {showLibraryStats && (
                <StatsDialog
                  scope={{ kind: 'library' }}
                  onClose={() => setShowLibraryStats(false)}
                  restoreFocus={() => libraryActionsRef.current?.focus({ preventScroll: true })}
                />
              )}
              {showStudySetup && (
                <AppDialog
                  title="Тренировка"
                  description="В тренировку попадут карточки с двумя заполненными сторонами."
                  onClose={() => setShowStudySetup(false)}
                  restoreFocus={() => studySetupRef.current?.focus({ preventScroll: true })}
                >
                  <div className="study-setup-options">
                    <div className="study-option">
                      <label htmlFor="study-order">Порядок карточек</label>
                      <Select value={studyOrder} onValueChange={chooseStudyOrder}>
                        <SelectTrigger id="study-order" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="z-[60]">
                          <SelectItem value="weakest">Сначала слабые</SelectItem>
                          <SelectItem value="random">Случайно</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="study-option">
                      <label htmlFor="study-start-side">Начальная сторона</label>
                      <Select value={studyStartSide} onValueChange={chooseStudyStartSide}>
                        <SelectTrigger id="study-start-side" className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent position="popper" className="z-[60]">
                          <SelectItem value="en">Английская · EN</SelectItem>
                          <SelectItem value="ru">Русская · RU</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="dialog-footer">
                    <Button id="start-study" className="control" onClick={startStudy}>
                      <Play data-icon="inline-start" aria-hidden="true" />
                      Начать тренировку
                    </Button>
                  </div>
                </AppDialog>
              )}

              {library.status === 'loading' && (
                <div role="status" className="space-y-3">
                  <p className="text-sm text-muted-foreground">Загружаем карточки…</p>
                  <Skeleton aria-hidden="true" className="h-36 bg-muted" />
                </div>
              )}

              {library.status === 'error' && (
                <Alert variant="destructive">
                  <AlertTitle>Не удалось загрузить библиотеку</AlertTitle>
                  <AlertDescription>
                    <Button className="mt-2" variant="outline" onClick={retry}>
                      Повторить
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              {library.status === 'ready' && (
                <section className="collection-panel" aria-labelledby="library-words">
                  <div className="collection-heading">
                    <h2 id="library-words">Слова</h2>
                    <span className="collection-count">{library.cards.length}</span>
                  </div>
                  {library.cards.length === 0 ? (
                    <div className="collection-empty">
                      <BookOpen size={24} aria-hidden="true" />
                      <p>Библиотека пока пуста</p>
                      <p>Добавьте первое слово или выражение.</p>
                    </div>
                  ) : (
                    <div
                      ref={restoreLibraryScroll}
                      className="collection-scroll"
                      onScroll={(event) => { libraryScrollTop.current = event.currentTarget.scrollTop }}
                    >
                      <ul aria-label="Карточки слов">
                        {library.cards.map((card) => (
                          <li key={card.id} className="word-row">
                            <button
                              id={`open-word-${card.id}`}
                              type="button"
                              className="open-word"
                              aria-label={`Открыть карточку «${card.en_text ?? card.ru_text}»`}
                              onClick={() => setScreen({ kind: 'word', wordId: card.id })}
                            >
                              <span className={card.en_text ? 'language-tag' : 'language-tag language-tag-ru'} aria-hidden="true">
                                {card.en_text ? 'EN' : 'RU'}
                              </span>
                              <span className="word-row-copy">
                                <span className="word-title" lang={card.en_text ? 'en' : 'ru'}>{card.en_text ?? card.ru_text}</span>
                                {card.en_text && card.ru_text
                                  ? <span className="word-translation" lang="ru">{card.ru_text}</span>
                                  : <span className="word-translation">{card.en_text ? 'Нет русской стороны' : 'Нет английской стороны'}</span>}
                              </span>
                              <ChevronRight className="row-chevron" size={17} aria-hidden="true" />
                            </button>
                            <CardActions card={card} onUpdated={updateLibraryWord} onDeleted={removeDeletedWord} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}

export default App
