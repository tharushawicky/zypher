import type { LucideIcon } from 'lucide-react'

interface Props {
  icon: LucideIcon
  label: string
  onClick: () => void
  disabled?: boolean
}

export function IconButton({ icon: Icon, label, onClick, disabled }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className="no-drag grid size-8 shrink-0 place-items-center rounded-md hover:bg-hover disabled:opacity-35 disabled:hover:bg-transparent"
    >
      <Icon size={16} aria-hidden />
    </button>
  )
}
