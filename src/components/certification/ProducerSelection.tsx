'use client'

import { useState, useRef, useEffect } from 'react'
import {
  User,
  ShoppingCart,
  CreditCard,
  Package,
  Bell,
  ChevronDown,
  Search,
  X,
} from 'lucide-react'

interface Producer {
  id: string
  name: string
  icon: string
  description: string
  kafkaTopic: string
  supportedEvents: string[]
}

const iconMap: Record<string, React.ReactNode> = {
  user: <User size={14} />,
  'shopping-cart': <ShoppingCart size={14} />,
  'credit-card': <CreditCard size={14} />,
  package: <Package size={14} />,
  bell: <Bell size={14} />,
}

export function ProducerSelection({
  producers,
  selected,
  onSelect,
}: {
  producers: Producer[]
  selected: string | null
  onSelect: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const selectedProducer = producers.find(p => p.id === selected)

  const filtered = producers.filter(
    p =>
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.kafkaTopic.toLowerCase().includes(search.toLowerCase()) ||
      p.description.toLowerCase().includes(search.toLowerCase())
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
      <label className="label">Producer</label>
      <button
        onClick={() => {
          setOpen(!open)
          setTimeout(() => inputRef.current?.focus(), 0)
        }}
        className="input flex items-center justify-between gap-2 cursor-pointer text-left"
      >
        {selectedProducer ? (
          <span className="flex items-center gap-2 min-w-0">
            <span className="text-[var(--text-muted)] flex-shrink-0">
              {iconMap[selectedProducer.icon] || <Package size={14} />}
            </span>
            <span className="truncate">{selectedProducer.name}</span>
            <span className="badge-neutral text-[10px] font-mono flex-shrink-0">
              {selectedProducer.kafkaTopic}
            </span>
          </span>
        ) : (
          <span className="text-[var(--text-muted)]">Select a producer...</span>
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
              placeholder="Search producers..."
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
                No producers found
              </div>
            ) : (
              filtered.map(producer => (
                <button
                  key={producer.id}
                  onClick={() => handleSelect(producer.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-left hover:bg-surface-2 transition-colors ${
                    selected === producer.id ? 'bg-brand-600/5' : ''
                  }`}
                >
                  <span className="text-[var(--text-muted)] flex-shrink-0">
                    {iconMap[producer.icon] || <Package size={14} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm text-[var(--text-primary)] truncate">
                      {producer.name}
                    </div>
                    <div className="text-[10px] text-[var(--text-muted)] truncate">
                      {producer.description}
                    </div>
                  </div>
                  <span className="badge-neutral text-[10px] font-mono flex-shrink-0">
                    {producer.kafkaTopic}
                  </span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
