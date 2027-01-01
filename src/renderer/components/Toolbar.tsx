import { ArrowLeft, ArrowRight, House, RotateCw, Shield, ShieldOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { PrivacyState, TabState } from '@shared/types'
import { IconButton } from './IconButton'

export function Toolbar({ tab, privacy }: { tab: TabState; privacy: PrivacyState }) {
  const { zypher } = window
  return (
    <div role="toolbar" aria-label="Navigation" className="flex h-11 shrink-0 items-center gap-1 bg-surface px-2">
      <IconButton icon={ArrowLeft} label="Back" disabled={!tab.canGoBack} onClick={() => void zypher.back(tab.id)} />
      <IconButton
        icon={ArrowRight}
        label="Forward"
        disabled={!tab.canGoForward}
        onClick={() => void zypher.forward(tab.id)}
      />
      {tab.isLoading ? (
        <IconButton icon={X} label="Stop" onClick={() => void zypher.stop(tab.id)} />
      ) : (
        <IconButton icon={RotateCw} label="Reload" disabled={tab.isHome} onClick={() => void zypher.reload(tab.id)} />
      )}
      <IconButton icon={House} label="Home" onClick={() => void zypher.home(tab.id)} />
      <AddressBar tab={tab} />
      <BlockerButton count={tab.blockedCount} privacy={privacy} />
    </div>
  )
}

function AddressBar({ tab }: { tab: TabState }) {
  const input = useRef<HTMLInputElement>(null)
  /** Text being typed, or null to show the page's own address. */
  const [draft, setDraft] = useState<string | null>(null)

  useEffect(
    () =>
      window.zypher.onFocusAddress(() => {
        input.current?.focus()
        input.current?.select()
      }),
    []
  )

  return (
    <form
      className="mx-1 min-w-0 flex-1"
      onSubmit={(event) => {
        event.preventDefault()
        if (!draft?.trim() && !tab.url) return
        void window.zypher.go(tab.id, draft ?? tab.url)
        setDraft(null)
        input.current?.blur()
      }}
    >
      <input
        ref={input}
        autoFocus={tab.isHome}
        aria-label="Address and search"
        placeholder="Search Google or enter an address"
        spellCheck={false}
        autoComplete="off"
        value={draft ?? tab.url}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={() => setDraft(null)}
        onKeyDown={(event) => event.key === 'Escape' && setDraft(null)}
        className="h-8 w-full rounded-md bg-field px-3 select-text placeholder:text-muted"
      />
    </form>
  )
}

function BlockerButton({ count, privacy }: { count: number; privacy: PrivacyState }) {
  const active = privacy.enabled && privacy.status === 'ready'
  const label = !privacy.enabled
    ? 'Blocking is off. Turn on'
    : privacy.status === 'ready'
      ? `${count} blocked on this page. Turn blocking off`
      : privacy.status === 'loading'
        ? 'Loading filter lists'
        : 'Filter lists could not be loaded. Nothing is being blocked'
  const Icon = active ? Shield : ShieldOff
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={() => void window.zypher.setBlocking(!privacy.enabled)}
      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 hover:bg-hover ${active ? 'text-accent' : 'text-warning'}`}
    >
      <Icon size={16} aria-hidden />
      {active && <span className="min-w-4 text-left tabular-nums">{count}</span>}
    </button>
  )
}
