import { AppDialog } from '@/components/ui/app-dialog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import type { CardData } from './cards'
import type { StudyCounts } from './study'
import { useStudyStats, type StatsState } from './useStudyStats'

const percentage = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 })

export function StatsMetrics({ counts, accuracy }: { counts: StudyCounts; accuracy?: number | null }) {
  const metrics: { label: string; value: string | number }[] = [
    { label: 'Правильные', value: counts.correct },
    { label: 'Неправильные', value: counts.incorrect },
    { label: 'Пропущенные', value: counts.skipped },
  ]
  if (accuracy !== undefined) {
    metrics.push({ label: 'Точность', value: accuracy === null ? '—' : `${percentage.format(accuracy * 100)}%` })
  }

  return (
    <dl className="stats-metrics">
      {metrics.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  )
}

function StatsLoadNotice({ state, onRetry }: { state: StatsState; onRetry: () => void }) {
  if (state.status === 'loading') {
    return (
      <div role="status" className="space-y-2">
        <p className="text-sm text-muted-foreground">Загружаем статистику…</p>
        <Skeleton aria-hidden="true" className="h-14 bg-muted" />
      </div>
    )
  }
  if (state.status === 'error') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Не удалось загрузить статистику</AlertTitle>
        <AlertDescription>
          <Button className="mt-2" variant="outline" onClick={onRetry}>Повторить</Button>
        </AlertDescription>
      </Alert>
    )
  }
  return null
}

type StatsScope = { kind: 'library' } | { kind: 'card' | 'deck'; card: CardData }

const statsTitles = {
  library: 'Статистика библиотеки',
  card: 'Статистика карточки',
  deck: 'Статистика мини-колоды',
}

export function StatsDialog({ scope, onClose, restoreFocus }: {
  scope: StatsScope
  onClose: () => void
  restoreFocus: () => void
}) {
  const { state, refresh } = useStudyStats()
  const description = scope.kind === 'library'
    ? 'Результаты тренировок по всем карточкам.'
    : scope.card.en_text ?? scope.card.ru_text ?? ''
  const counts = state.status !== 'ready' ? undefined
    : scope.kind === 'library' ? state.stats.library
    : scope.kind === 'card' ? state.stats.cards[scope.card.id] : state.stats.decks[scope.card.id]

  return (
    <AppDialog title={statsTitles[scope.kind]} description={description} onClose={onClose} restoreFocus={restoreFocus}>
      <StatsLoadNotice state={state} onRetry={refresh} />
      {state.status === 'ready' && (
        counts
          ? <StatsMetrics counts={counts} accuracy={counts.accuracy} />
          : <p className="text-sm text-muted-foreground">Статистика недоступна.</p>
      )}
    </AppDialog>
  )
}
