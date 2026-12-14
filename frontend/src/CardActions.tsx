import { useRef, useState } from 'react'
import { ChartNoAxesColumn, Layers, Pencil, Trash2 } from 'lucide-react'
import { ActionMenu } from '@/components/ui/action-menu'
import { CardForm } from './CardForm'
import { DeleteCardDialog } from './DeleteCardDialog'
import { StatsDialog } from './StudyStats'
import type { CardData } from './cards'

type CardAction = 'card-stats' | 'deck-stats' | 'edit' | 'delete'

export function CardActions({ card, onUpdated, onDeleted }: {
  card: CardData
  onUpdated: (card: CardData) => void
  onDeleted: (cardId: number) => void
}) {
  const [dialog, setDialog] = useState<CardAction | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const isWord = card.parent_id === null

  function closeDialog() {
    setDialog(null)
  }

  function restoreFocus() {
    triggerRef.current?.focus({ preventScroll: true })
  }

  return (
    <>
      <ActionMenu
        label={`Действия для «${card.en_text ?? card.ru_text}»`}
        triggerRef={triggerRef}
        actions={[
          { label: 'Статистика карточки', icon: ChartNoAxesColumn, select: () => setDialog('card-stats') },
          ...(isWord
            ? [{ label: 'Статистика мини-колоды', icon: Layers, select: () => setDialog('deck-stats') }]
            : []),
          { label: isWord ? 'Редактировать слово' : 'Редактировать фразу', icon: Pencil, select: () => setDialog('edit') },
          { label: isWord ? 'Удалить слово' : 'Удалить фразу', icon: Trash2, select: () => setDialog('delete'), destructive: true },
        ]}
      />
      {dialog === 'edit' && (
        <CardForm
          cardToEdit={card}
          onSaved={(updatedCard) => {
            onUpdated(updatedCard)
            closeDialog()
          }}
          onCancel={closeDialog}
          restoreFocus={restoreFocus}
        />
      )}
      {dialog === 'delete' && (
        <DeleteCardDialog
          card={card}
          onDeleted={onDeleted}
          onCancel={closeDialog}
          restoreFocus={restoreFocus}
        />
      )}
      {(dialog === 'card-stats' || dialog === 'deck-stats') && (
        <StatsDialog
          scope={{ kind: dialog === 'card-stats' ? 'card' : 'deck', card }}
          onClose={closeDialog}
          restoreFocus={restoreFocus}
        />
      )}
    </>
  )
}
