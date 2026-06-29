'use client'

import { useState, useRef, useEffect } from 'react'
import { ChevronDown, Search, X, Tag } from 'lucide-react'

interface EventDef {
  id: string
  producerId: string
  version: string
  description: string
  schemaVersion: string
  category: string
  templateRef: string
}

const categoryColors: Record<string, string> = {
  lifecycle: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  transaction: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  fulfillment: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  financial: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  inventory: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  alert: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  communication: 'bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400',
}

export function EventSelection({
  events,
  selected,
  onSelect,
  disabled,
}: {
  events: EventDef[]
  selected: string | null
  onSelect: (id: string) => void
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedEvent = events.find(e => e.id === selected)

  const filtered = events.filter(
    e =>
      !search ||
      e.id.toLowerCase().includes(search.toLowerCase()) ||
      e.description.toLowerCase().includes(search.toLowerCase()) ||
      e.category.toLowerCase().includes(search.toLowerCase())
  )

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
        setSearch('')
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSelect = (id: string) => {
    onSelect(id)
    setOpen(false)
    setSearch('')
  }

  return (
    <div ref={ref} className="relative">
      <label className="label">Event</label>
      <button
        onClick={() => {
          if (disabled) return
          setOpen(!open)
          setTimeout(() => inputRef.current?.focus(), 0)
        }}
        disabled={disabled}
        className={`input flex items-center justify-between gap-2 cursor-pointer text-left ${
          disabled ? 'opacity-50 cursor-not-allowed' : ''
        }`}
      >
        {selectedEvent ? (
          <span className="flex items-center gap-2 min-w-0">
            <span className="truncate font-mono text-xs">{selectedEvent.id}</span>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded-full flex-shrink-0 ${
                categoryColors[selectedEvent.category] || 'badge-neutral'
              }`}
            >
              {selectedEvent.category}
            </span>
            <span className="badge-neutral text-[10px] flex-shrink-0">v{selectedEvent.version}</span>
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">
            {disabled ? 'Select a producer first...' : 'Select an event...'}
          </span>
        )}
        <ChevronDown
          size={14}
          className={`text-[var(--text-muted)] flex-shrink-0 transition-transform ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-[var(--surface-1)] border border-[var(--border)] rounded-lg shadow-xl overflow-hidden animate-slide-down">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--border)]">
            <Search size={14} className="text-[var(--text-muted)] flex-shrink-0" />
            <input
              ref={inputRef}
              type="text"
              placeholder="Search events..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
            />
            {search && (
              <button onClick={() => setSearch('')} className="text-[var(--text-muted)] hover:text-[var(--text-secondary)]">
                <X size={12} />
              </button>
            )}
          </div>
          <div className="max-h-64 overflow-y-auto scrollbar-thin">
            {filtered.length === 0 ? (
              <div className="px-3 py-4 text-sm text-[var(--text-muted)] text-center">
                No events found
              </div>
            ) : (
              filtered.map(event => (
                <button
                  key={event.id}
                  onClick={() => handleSelect(event.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-2 transition-colors ${
                    selected === event.id ? 'bg-brand-600/5' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-mono text-[var(--text-primary)] truncate">
                      {event.id}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {event.description}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                        categoryColors[event.category] || 'badge-neutral'
                      }`}
                    >
                      {event.category}
                    </span>
                    <span className="badge-neutral text-[10px]">v{event.version}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
