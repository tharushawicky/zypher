import { X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { siteOf } from '@shared/site'
import type { BlockCounts, BlockedHost, PrivacyState, TabState } from '@shared/types'
import { IconButton } from './IconButton'
import { Switch } from './Switch'

interface Props {
  tab: TabState
  privacy: PrivacyState
  onClose: () => void
}

export function PrivacyPanel({ tab, privacy, onClose }: Props) {
  const site = siteOf(tab.url)
  return (
    <aside
      aria-label="Privacy"
      onKeyDown={(event) => event.key === 'Escape' && onClose()}
      className="flex w-80 shrink-0 flex-col gap-6 overflow-y-auto border-l border-hover bg-surface px-4 pt-2 pb-6"
    >
      <header className="flex items-center justify-between">
        <h2 className="font-display text-lg font-semibold">Privacy</h2>
        <IconButton icon={X} label="Close privacy panel" onClick={onClose} />
      </header>

      <div>
        <Switch
          label="Block ads and trackers"
          checked={privacy.enabled}
          onChange={(enabled) => void window.zypher.setBlocking(enabled)}
        />
        {site && privacy.enabled && (
          <Switch
            label={`Block on ${site}`}
            checked={!privacy.allowedSites.includes(site)}
            onChange={async (enabled) => {
              await window.zypher.setSiteBlocking(site, enabled)
              // The change only reaches a page when it loads.
              await window.zypher.reload(tab.id)
            }}
          />
        )}
      </div>

      {site && (
        <Section title="This page">
          <Counts counts={tab.blocked} />
          <BlockedHosts tab={tab} />
        </Section>
      )}
      <Section title="Today">
        <Counts counts={privacy.today} />
      </Section>
      <Section title="All time">
        <Counts counts={privacy.allTime} />
      </Section>
      <FilterLists filters={privacy.filters} />
      {privacy.allowedSites.length > 0 && <AllowedSites sites={privacy.allowedSites} />}
    </aside>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Counts({ counts }: { counts: BlockCounts }) {
  return (
    <dl className="grid grid-cols-[1fr_auto] gap-y-1 tabular-nums">
      <dt className="text-muted">Ads blocked</dt>
      <dd>{counts.ads.toLocaleString()}</dd>
      <dt className="text-muted">Trackers blocked</dt>
      <dd>{counts.trackers.toLocaleString()}</dd>
    </dl>
  )
}

function BlockedHosts({ tab }: { tab: TabState }) {
  const [hosts, setHosts] = useState<BlockedHost[]>([])
  const { ads, trackers } = tab.blocked
  useEffect(() => {
    let current = true
    void window.zypher.getBlockedHosts(tab.id).then((next) => current && setHosts(next))
    return () => {
      current = false
    }
  }, [tab.id, tab.url, ads, trackers])

  if (hosts.length === 0) return null
  return (
    <details>
      <summary className="rounded-md py-1 text-muted">Blocked servers ({hosts.length})</summary>
      <ul className="mt-1 flex flex-col gap-1.5">
        {hosts.map(({ host, kind, count }) => (
          <li key={`${kind} ${host}`} className="flex justify-between gap-3">
            <span className="min-w-0 break-all select-text">{host}</span>
            <span className="shrink-0 text-muted tabular-nums">
              {kind === 'ad' ? 'Ad' : 'Tracker'} × {count}
            </span>
          </li>
        ))}
      </ul>
    </details>
  )
}

function FilterLists({ filters }: { filters: PrivacyState['filters'] }) {
  return (
    <Section title="Filter lists">
      <p role="status" className={filters.lastUpdateFailed && !filters.isUpdating ? 'text-warning' : 'text-muted'}>
        {filterMessage(filters)}
      </p>
      <button
        type="button"
        disabled={filters.isUpdating}
        onClick={() => void window.zypher.updateFilters()}
        className="self-start rounded-md bg-field px-3 py-1.5 hover:bg-hover disabled:opacity-50"
      >
        Update now
      </button>
    </Section>
  )
}

function filterMessage({ updatedAt, isUpdating, lastUpdateFailed }: PrivacyState['filters']): string {
  if (isUpdating) return 'Updating…'
  const updated = updatedAt
    ? `Updated ${new Date(updatedAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}.`
    : 'Not downloaded yet.'
  return lastUpdateFailed ? `The last update failed. ${updated} Zypher will try again soon.` : updated
}

function AllowedSites({ sites }: { sites: string[] }) {
  return (
    <Section title="Blocking is off for">
      <ul className="flex flex-col">
        {sites.map((site) => (
          <li key={site} className="flex items-center justify-between gap-2">
            <span className="min-w-0 break-all">{site}</span>
            <IconButton
              icon={X}
              label={`Block on ${site} again`}
              onClick={() => void window.zypher.setSiteBlocking(site, true)}
            />
          </li>
        ))}
      </ul>
    </Section>
  )
}
