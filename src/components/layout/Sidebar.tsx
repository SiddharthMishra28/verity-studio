'use client'

import { usePathname } from 'next/navigation'
import Link from 'next/link'
import {
  LayoutDashboard,
  Beaker,
  FlaskConical,
  Activity,
  Award,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { useState } from 'react'
import { useApp } from '@/components/ThemeProvider'

const navItems = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/certification', label: 'New Flow', icon: Beaker },
  { href: '/tests', label: 'Tests', icon: FlaskConical },
  { href: '/executions', label: 'Executions', icon: Activity },
  { href: '/releases', label: 'Release Certification', icon: Award },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const { showSquashTests } = useApp()

  const visibleItems = navItems.filter(item =>
    item.href === '/tests' ? showSquashTests : true
  )

  return (
    <aside
      className={`flex flex-col border-r border-[var(--border)] bg-[var(--surface-1)] transition-all duration-300 ${
        collapsed ? 'w-16' : 'w-60'
      }`}
    >
      <div className="flex items-center h-14 px-4 border-b border-[var(--border)]">
        {!collapsed && (
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs font-bold">V</span>
            </div>
            <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
              Verity Studio
            </span>
          </div>
        )}
        {collapsed && (
          <div className="w-7 h-7 rounded-lg bg-brand-600 flex items-center justify-center mx-auto">
            <span className="text-white text-xs font-bold">V</span>
          </div>
        )}
      </div>

      <nav className="flex-1 py-3 px-2 space-y-1">
        {visibleItems.map(item => {
          const isActive =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href)
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group ${
                isActive
                  ? 'bg-brand-600/10 text-brand-600 dark:text-brand-400'
                  : 'text-[var(--text-secondary)] hover:bg-surface-2 hover:text-[var(--text-primary)]'
              } ${collapsed ? 'justify-center' : ''}`}
              title={collapsed ? item.label : undefined}
            >
              <Icon
                size={18}
                className={`flex-shrink-0 ${
                  isActive
                    ? 'text-brand-600 dark:text-brand-400'
                    : 'text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]'
                }`}
              />
              {!collapsed && <span className="truncate">{item.label}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="p-2 border-t border-[var(--border)]">
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center justify-center w-full py-2 rounded-lg text-[var(--text-muted)] hover:bg-surface-2 hover:text-[var(--text-secondary)] transition-colors"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  )
}
