import { useId, useState, type SubmitEvent } from 'react'
import { AppDialog } from '@/components/ui/app-dialog'
import { Alert, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import type { CardData } from './cards'

type CardFormProps = {
  onSaved: (card: CardData) => void
  onCancel: () => void
  restoreFocus: () => void
} & (
  | { cardToEdit: CardData; parentWordId?: never }
  | { cardToEdit?: never; parentWordId?: number }
)

export function CardForm({ cardToEdit, parentWordId, onSaved, onCancel, restoreFocus }: CardFormProps) {
  const formId = useId()
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isPhrase = cardToEdit ? cardToEdit.parent_id !== null : parentWordId !== undefined
  const createEndpoint = parentWordId === undefined ? '/api/cards' : `/api/cards/${parentWordId}/phrases`
  const endpoint = cardToEdit ? `/api/cards/${cardToEdit.id}` : createEndpoint
  const method = cardToEdit ? 'PATCH' : 'POST'
  const title = cardToEdit
    ? `Редактировать ${isPhrase ? 'фразу' : 'слово'}`
    : isPhrase ? 'Новая фраза' : 'Новое слово'

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSaving) return

    const formData = new FormData(event.currentTarget)
    const enText = String(formData.get('en_text') ?? '').trim() || null
    const ruText = String(formData.get('ru_text') ?? '').trim() || null

    if (!enText && !ruText) {
      setError('Заполните хотя бы одну сторону')
      return
    }

    const changes = {
      en_text: enText === cardToEdit?.en_text ? undefined : enText,
      ru_text: ruText === cardToEdit?.ru_text ? undefined : ruText,
    }
    if (changes.en_text === undefined && changes.ru_text === undefined) {
      onCancel()
      return
    }

    setError(null)
    setIsSaving(true)
    try {
      const response = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      })

      if (!response.ok) {
        throw new Error(`${method} ${endpoint}: ${response.status}`)
      }

      const card: CardData = await response.json()
      onSaved(card)
    } catch {
      setError(isPhrase ? 'Не удалось сохранить фразу' : 'Не удалось сохранить слово')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <AppDialog
      title={title}
      description="Можно сохранить одну сторону. Для тренировки нужны обе."
      onClose={onCancel}
      restoreFocus={restoreFocus}
      busy={isSaving}
      className="card-form-dialog"
    >
      <form aria-label={title} autoComplete="off" onSubmit={handleSubmit}>
        <fieldset disabled={isSaving} className="card-form">
          <div className="card-form-fields">
            <div className="form-side">
              <label htmlFor={`${formId}-en`}>
                <span className="language-tag">EN</span> Английская сторона
              </label>
              <Textarea
                id={`${formId}-en`}
                name="en_text"
                lang="en"
                rows={4}
                placeholder={isPhrase ? 'Например, I’m getting used to it.' : 'Например, get used to'}
                defaultValue={cardToEdit?.en_text ?? ''}
              />
            </div>
            <div className="form-side">
              <label htmlFor={`${formId}-ru`}>
                <span className="language-tag language-tag-ru">RU</span> Русская сторона
              </label>
              <Textarea
                id={`${formId}-ru`}
                name="ru_text"
                lang="ru"
                rows={4}
                placeholder={isPhrase ? 'Например, Я к этому привыкаю.' : 'Например, привыкать к'}
                defaultValue={cardToEdit?.ru_text ?? ''}
              />
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>{error}</AlertTitle>
            </Alert>
          )}

          <div className="dialog-footer">
            <Button type="button" variant="outline" className="control" onClick={onCancel}>Отмена</Button>
            <Button type="submit" className="control">{isSaving ? 'Сохраняем…' : 'Сохранить'}</Button>
          </div>
        </fieldset>
      </form>
    </AppDialog>
  )
}
