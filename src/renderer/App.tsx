import { useEffect, useRef, useState } from 'react'
import type { BrowserState } from '@shared/types'
import { PrivacyPanel } from './components/PrivacyPanel'
import { TabBar } from './components/TabBar'
import { Toolbar } from './components/Toolbar'
import { ErrorPage } from './pages/ErrorPage'
import { HomePage } from './pages/HomePage'

export function App() {
  const state = useBrowserState()
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const contentRef = useContentBounds(state !== null)
  const tab = state?.tabs.find((candidate) => candidate.id === state.activeTabId)
  if (!state || !tab) return null

  return (
    <div className="flex h-full flex-col">
      <TabBar tabs={state.tabs} activeTabId={tab.id} />
      <Toolbar
        key={tab.id}
        tab={tab}
        privacy={state.privacy}
        privacyOpen={privacyOpen}
        onTogglePrivacy={() => setPrivacyOpen(!privacyOpen)}
      />
      <div className="flex min-h-0 flex-1">
        {/* Web pages are native views drawn over this element, so panels go beside it, never on top. */}
        <main ref={contentRef} className="min-w-0 flex-1 overflow-auto bg-surface">
          {tab.isHome && <HomePage key={tab.id} tabId={tab.id} privacy={state.privacy} />}
          {tab.error && <ErrorPage tab={tab} error={tab.error} />}
        </main>
        {privacyOpen && (
          <PrivacyPanel tab={tab} privacy={state.privacy} onClose={() => setPrivacyOpen(false)} />
        )}
      </div>
    </div>
  )
}

function useBrowserState(): BrowserState | null {
  const [state, setState] = useState<BrowserState | null>(null)
  useEffect(() => {
    const unsubscribe = window.zypher.onState(setState)
    // A pushed update that arrives first is newer than this reply.
    void window.zypher.getState().then((initial) => setState((current) => current ?? initial))
    return unsubscribe
  }, [])
  return state
}

/** Tells the main process where to draw web pages, now and whenever the layout moves. */
function useContentBounds(mounted: boolean) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      const { x, y, width, height } = element.getBoundingClientRect()
      void window.zypher.setContentBounds({ x, y, width, height })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [mounted])
  return ref
}
