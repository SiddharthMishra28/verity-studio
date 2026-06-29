'use client'

import { useApp } from '@/components/ThemeProvider'
import { Sun, Moon, Search, Command } from 'lucide-react'
import { useState, useEffect } from 'react'

export function TopBar() {
  const { theme, toggleTheme } = useApp()
  const [searchOpen, setSearchOpen] = useState(false)

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault()
        setSearchOpen(!searchOpen)
      }
      if (e.key === 'Escape') setSearchOpen(false)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [searchOpen])

  return (
    <header className="h-14 border-b border-[var(--border)] bg-[var(--surface-1)] flex items-center justify-between px-4 flex-shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={() => setSearchOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-surface-2 text-[var(--text-muted)] text-sm hover:border-[var(--border-hover)] transition-colors w-64"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Search...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[var(--border)] text-[10px] font-mono">
            <Command size={10} />K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-surface-2 text-xs text-[var(--text-muted)]">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          GitLab Connected
        </div>

        <button
          onClick={toggleTheme}
          className="p-2 rounded-lg text-[var(--text-secondary)] hover:bg-surface-2 transition-colors"
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-start justify-center pt-[20vh]"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-[var(--surface-1)] rounded-xl border border-[var(--border)] shadow-2xl overflow-hidden animate-slide-down"
            onClick={e => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[var(--border)]">
              <Search size={18} className="text-[var(--text-muted)]" />
              <input
                type="text"
                placeholder="Search pages, producers, events..."
                className="flex-1 bg-transparent text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none"
                autoFocus
              />
              <kbd className="px-1.5 py-0.5 rounded border border-[var(--border)] text-[10px] font-mono text-[var(--text-muted)]">
                ESC
              </kbd>
            </div>
            <div className="p-3 text-sm text-[var(--text-muted)] text-center">
              No results found
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
