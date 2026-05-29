import { useEffect, useRef, useCallback, useState } from 'react'
import { Search, X } from 'lucide-react'
import { useStore } from '../../store'
import type { SearchResult } from '@owsso/studio-types'

const KIND_LABEL: Record<SearchResult['kind'], string> = {
  client: 'Client',
  project: 'Project',
  task: 'Task',
  invoice: 'Invoice',
}

export function SearchPalette() {
  const {
    searchOpen,
    setSearchOpen,
    searchQuery,
    setSearchQuery,
    searchResults,
    searchLoading,
    runSearch,
    setActiveTab,
    setBusinessSubView,
    selectBusinessClient,
    navigateToFinance,
  } = useStore()

  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    if (searchOpen) {
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [searchOpen])

  useEffect(() => {
    if (!searchOpen) return
    const t = window.setTimeout(() => void runSearch(searchQuery), 180)
    return () => window.clearTimeout(t)
  }, [searchQuery, searchOpen, runSearch])

  const selectResult = useCallback(
    (result: SearchResult) => {
      setSearchOpen(false)
      if (result.kind === 'client') {
        setActiveTab('business')
        void setBusinessSubView('clients')
        void selectBusinessClient(result.id)
        return
      }
      if (result.kind === 'project') {
        setActiveTab('home')
        return
      }
      if (result.kind === 'invoice') {
        void navigateToFinance()
        return
      }
      setActiveTab('task-board')
    },
    [setSearchOpen, setActiveTab, setBusinessSubView, selectBusinessClient, navigateToFinance]
  )

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      setSearchOpen(false)
      return
    }
    if (searchResults.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => Math.min(i + 1, searchResults.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => Math.max(i - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const hit = searchResults[activeIndex]
      if (hit) selectResult(hit)
    }
  }

  useEffect(() => {
    const el = listRef.current?.children[activeIndex] as HTMLElement | undefined
    el?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, searchResults.length])

  if (!searchOpen) return null

  return (
    <div
      className="fixed inset-0 z-[200] flex items-start justify-center bg-black/60 pt-[12vh] px-4"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false)
      }}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-border bg-dark shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Search studio"
        data-testid="search-palette"
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-border px-3 py-2.5">
          <Search size={18} className="text-muted" />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search clients, projects, tasks, invoices…"
            className="flex-1 bg-transparent text-body text-primary-text outline-none placeholder:text-muted"
            aria-autocomplete="list"
            aria-controls="search-results-list"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            className="rounded p-1 text-muted hover:text-primary-text"
            aria-label="Close search"
          >
            <X size={16} />
          </button>
        </div>

        <ul
          id="search-results-list"
          ref={listRef}
          className="max-h-[min(50vh,20rem)] overflow-auto py-1"
          role="listbox"
        >
          {searchLoading ? (
            <li className="px-4 py-3 text-body-sm text-muted">Searching…</li>
          ) : searchQuery.trim().length < 2 ? (
            <li className="px-4 py-3 text-body-sm text-muted">Type at least 2 characters</li>
          ) : searchResults.length === 0 ? (
            <li className="px-4 py-3 text-body-sm text-muted">No matches</li>
          ) : (
            searchResults.map((r, idx) => (
              <li key={`${r.kind}:${r.id}`} role="option" aria-selected={idx === activeIndex}>
                <button
                  type="button"
                  onClick={() => selectResult(r)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${
                    idx === activeIndex ? 'bg-accent/15' : 'hover:bg-surface/40'
                  }`}
                >
                  <span className="w-14 flex-shrink-0 text-caption font-mono uppercase text-muted">
                    {KIND_LABEL[r.kind]}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-sm text-primary-text">{r.title}</span>
                    {r.subtitle ? (
                      <span className="block truncate text-caption text-muted">{r.subtitle}</span>
                    ) : null}
                  </span>
                  {r.meta ? <span className="text-caption text-muted">{r.meta}</span> : null}
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="border-t border-border px-4 py-2 text-caption text-muted">
          ↑↓ navigate · Enter select · Esc close · ⌘K toggle
        </div>
      </div>
    </div>
  )
}
