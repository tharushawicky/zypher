import { Globe, LoaderCircle, Plus, X } from 'lucide-react'
import type { TabState } from '@shared/types'
import { IconButton } from './IconButton'

export function TabBar({ tabs, activeTabId }: { tabs: TabState[]; activeTabId: number }) {
  return (
    // Right padding keeps tabs clear of the Windows minimise/maximise/close buttons.
    <div className="drag flex h-10 shrink-0 items-end gap-1 pr-36 pl-2">
      <div role="tablist" aria-label="Open tabs" className="flex min-w-0 items-end gap-1">
        {tabs.map((tab) => (
          <Tab key={tab.id} tab={tab} active={tab.id === activeTabId} />
        ))}
      </div>
      <IconButton icon={Plus} label="New tab" onClick={() => void window.zypher.createTab()} />
    </div>
  )
}

function Tab({ tab, active }: { tab: TabState; active: boolean }) {
  return (
    <div
      className={`no-drag group flex h-8 w-52 min-w-10 shrink items-center rounded-t-lg ${
        active ? 'bg-surface' : 'text-muted hover:bg-hover'
      }`}
      onAuxClick={(event) => event.button === 1 && void window.zypher.closeTab(tab.id)}
    >
      <button
        type="button"
        role="tab"
        aria-selected={active}
        title={tab.title}
        onClick={() => void window.zypher.activateTab(tab.id)}
        className="flex h-full min-w-0 flex-1 items-center gap-2 rounded-t-lg pl-3 text-left"
      >
        <TabIcon tab={tab} />
        <span className="truncate">{tab.title}</span>
      </button>
      <button
        type="button"
        aria-label={`Close ${tab.title}`}
        onClick={() => void window.zypher.closeTab(tab.id)}
        className={`mr-1.5 grid size-5 shrink-0 place-items-center rounded hover:bg-hover focus-visible:opacity-100 group-hover:opacity-100 ${
          active ? '' : 'opacity-0'
        }`}
      >
        <X size={13} aria-hidden />
      </button>
    </div>
  )
}

function TabIcon({ tab }: { tab: TabState }) {
  if (tab.isLoading) {
    return <LoaderCircle size={14} aria-label="Loading" className="shrink-0 animate-spin motion-reduce:animate-none" />
  }
  if (tab.favicon) return <img src={tab.favicon} alt="" className="size-3.5 shrink-0" />
  return <Globe size={14} aria-hidden className="shrink-0" />
}
