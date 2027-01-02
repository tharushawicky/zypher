import { ArrowLeft, ArrowRight, House, RotateCw, Shield, ShieldOff, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { siteOf } from '@shared/site'
import type { PrivacyState, TabState } from '@shared/types'
import { IconButton } from './IconButton'

interface Props {
  tab: TabState
  privacy: PrivacyState
  privacyOpen: boolean
  onTogglePrivacy: () => void
}

export function Toolbar({ tab, privacy, privacyOpen, onTogglePrivacy }: Props) {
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
      <PrivacyButton tab={tab} privacy={privacy} open={privacyOpen} onClick={onTogglePrivacy} />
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

interface PrivacyButtonProps {
  tab: TabState
  privacy: PrivacyState
  open: boolean
  onClick: () => void
}

function PrivacyButton({ tab, privacy, open, onClick }: PrivacyButtonProps) {
  const count = tab.blocked.ads + tab.blocked.trackers
  const problem = blockingProblem(tab, privacy)
  const label = `Privacy: ${problem ?? `${count} blocked on this page`}`
  const Icon = problem ? ShieldOff : Shield
  return (
    <button
      type="button"
      aria-label={label}
      aria-expanded={open}
      title={label}
      onClick={onClick}
      className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md px-2 hover:bg-hover ${
        open ? 'bg-hover' : ''
      } ${problem ? 'text-warning' : 'text-accent'}`}
    >
      <Icon size={16} aria-hidden />
      {!problem && <span className="min-w-4 text-left tabular-nums">{count}</span>}
    </button>
  )
}

/** Why nothing is being blocked here, or null when blocking is working. */
function blockingProblem(tab: TabState, privacy: PrivacyState): string | null {
  if (!privacy.enabled) return 'blocking is off'
  if (privacy.status === 'loading') return 'loading filter lists'
  if (privacy.status === 'unavailable') return 'filter lists could not be downloaded'
  const site = siteOf(tab.url)
  return site && privacy.allowedSites.includes(site) ? 'blocking is off for this site' : null
}
