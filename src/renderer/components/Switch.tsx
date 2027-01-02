interface Props {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
}

export function Switch({ label, checked, onChange }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-md py-1.5 text-left"
    >
      <span className="min-w-0 break-words">{label}</span>
      <span
        aria-hidden
        className={`flex h-5 w-9 shrink-0 items-center rounded-full border px-0.5 ${
          checked ? 'justify-end border-accent bg-accent' : 'border-muted bg-field'
        }`}
      >
        <span className={`size-3.5 rounded-full ${checked ? 'bg-surface' : 'bg-muted'}`} />
      </span>
    </button>
  )
}
