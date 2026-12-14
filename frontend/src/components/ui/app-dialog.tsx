import type { ReactNode } from 'react'
import { X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { cn } from '@/lib/utils'
import { Button } from './button'

type AppDialogProps = {
  title: string
  description: string
  children: ReactNode
  onClose: () => void
  restoreFocus: () => void
  busy?: boolean
  className?: string
}

export function AppDialog({ title, description, children, onClose, restoreFocus, busy, className }: AppDialogProps) {
  return (
    <Dialog.Root open onOpenChange={(open) => {
      if (!open && !busy) onClose()
    }}>
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className={cn('app-dialog', className)}
          onPointerDownOutside={(event) => event.preventDefault()}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            restoreFocus()
          }}
        >
          <div className="dialog-header">
            <Dialog.Title className="dialog-title">{title}</Dialog.Title>
            <Dialog.Description className="dialog-description">{description}</Dialog.Description>
          </div>
          {children}
          <Dialog.Close asChild>
            <Button type="button" className="icon-button dialog-close" variant="ghost" size="icon" aria-label="Закрыть" disabled={busy}>
              <X aria-hidden="true" />
            </Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
