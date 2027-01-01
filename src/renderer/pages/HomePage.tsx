import { Search } from 'lucide-react'
import { useState } from 'react'
import type { PrivacyState } from '@shared/types'

export function HomePage({ tabId, privacy }: { tabId: number; privacy: PrivacyState }) {
  const [query, setQuery] = useState('')
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col justify-center gap-6 px-6 pb-24">
      <h1 className="font-display text-5xl font-semibold tracking-tight">Zypher</h1>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (query.trim()) void window.zypher.go(tabId, query)
        }}
        className="relative"
      >
        <Search size={18} aria-hidden className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
        <input
          aria-label="Search the web"
          placeholder="Search Google or enter an address"
          spellCheck={false}
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="h-12 w-full rounded-lg bg-field pr-4 pl-11 text-base select-text placeholder:text-muted"
        />
      </form>
      <p className="text-muted">{privacyMessage(privacy)}</p>
    </div>
  )
}

function privacyMessage({ enabled, status }: PrivacyState): string {
  if (!enabled) return 'Ad and tracker blocking is off. Use the shield to turn it on.'
  if (status === 'loading') return 'Loading filter lists. Ads are not blocked yet.'
  if (status === 'unavailable') {
    return 'Filter lists could not be downloaded, so ads are not being blocked. Check your connection and restart Zypher.'
  }
  return 'Ads and trackers are being blocked.'
}
