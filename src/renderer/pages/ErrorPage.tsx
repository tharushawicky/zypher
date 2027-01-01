import type { TabError, TabState } from '@shared/types'

export function ErrorPage({ tab, error }: { tab: TabState; error: TabError }) {
  return (
    <div role="alert" className="mx-auto flex min-h-full max-w-xl flex-col items-start justify-center gap-4 px-6 pb-24">
      <h1 className="font-display text-2xl font-semibold">This page didn’t load</h1>
      <p className="break-all select-text">{tab.url}</p>
      <p className="text-muted select-text">{error.description}</p>
      <button
        type="button"
        onClick={() => void window.zypher.reload(tab.id)}
        className="rounded-md bg-accent px-4 py-2 font-semibold text-surface"
      >
        Try again
      </button>
    </div>
  )
}
