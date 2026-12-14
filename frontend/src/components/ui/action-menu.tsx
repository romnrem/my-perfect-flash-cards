import { useRef, type RefObject } from 'react'
import { Settings, type LucideIcon } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { Button } from './button'

type Action = {
  label: string
  icon: LucideIcon
  select: () => void
  destructive?: boolean
}

export function ActionMenu({ label, triggerRef, actions }: {
  label: string
  triggerRef: RefObject<HTMLButtonElement | null>
  actions: Action[]
}) {
  const openingDialog = useRef(false)

  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          ref={triggerRef}
          type="button"
          size="icon"
          variant="ghost"
          className="icon-button action-trigger"
          aria-label={label}
          title={label}
        >
          <Settings aria-hidden="true" />
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="action-menu"
          align="end"
          sideOffset={6}
          collisionPadding={12}
          onCloseAutoFocus={(event) => {
            if (openingDialog.current) event.preventDefault()
            openingDialog.current = false
          }}
        >
          {actions.map(({ label: actionLabel, icon: Icon, select, destructive }) => (
            <DropdownMenu.Item
              key={actionLabel}
              className={destructive ? 'action-item action-item-danger' : 'action-item'}
              onSelect={() => {
                openingDialog.current = true
                select()
              }}
            >
              <Icon size={16} aria-hidden="true" />
              {actionLabel}
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
