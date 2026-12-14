import { useState } from 'react'
import { Alert, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { CardData } from './cards'

type DeleteCardDialogProps = {
  card: CardData
  onDeleted: (cardId: number) => void
  onCancel: () => void
  restoreFocus: () => void
}

export function DeleteCardDialog({ card, onDeleted, onCancel, restoreFocus }: DeleteCardDialogProps) {
  const [status, setStatus] = useState<'idle' | 'deleting' | 'error'>('idle')
  const isDeleting = status === 'deleting'
  const isWord = card.parent_id === null
  const label = isWord ? 'Удалить слово' : 'Удалить фразу'

  async function deleteCard() {
    if (isDeleting) return
    setStatus('deleting')

    try {
      const response = await fetch(`/api/cards/${card.id}`, { method: 'DELETE' })
      // Повтор после потерянного ответа может вернуть 404, если карточка уже удалена.
      if (response.status !== 204 && response.status !== 404) {
        throw new Error(`DELETE /api/cards/${card.id}: ${response.status}`)
      }
    } catch {
      setStatus('error')
      return
    }

    onDeleted(card.id)
  }

  return (
    <AlertDialog open onOpenChange={(open) => {
      if (!open && !isDeleting) onCancel()
    }}>
      <AlertDialogContent
        className="delete-dialog"
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-2xl">{label}?</AlertDialogTitle>
          <AlertDialogDescription>
            <span className="mb-2 block line-clamp-3 wrap-break-word font-medium text-foreground">
              {card.en_text ?? card.ru_text}
            </span>
            {isWord
              ? 'Будут удалены слово, все его фразы и оценки за эти карточки.'
              : 'Будут удалены эта фраза и её оценки.'}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {status === 'error' && (
          <Alert variant="destructive">
            <AlertTitle>{isWord ? 'Не удалось удалить слово' : 'Не удалось удалить фразу'}</AlertTitle>
          </Alert>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel className="control" disabled={isDeleting}>Отмена</AlertDialogCancel>
          <Button type="button" variant="destructive" className="control" disabled={isDeleting} onClick={deleteCard}>
            {isDeleting ? 'Удаляем…' : label}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
