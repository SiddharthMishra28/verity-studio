'use client'

import { useState, useEffect, useCallback } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { GitLabClient, GitLabPipeline } from '@/lib/gitlab'
import { formatDate, formatDuration, statusColor, statusDot } from '@/lib/utils'
import {
  History,
  Search,
  ChevronDown,
  ChevronRight,
  Filter,
  RefreshCw,
} from 'lucide-react'

export default function HistoryPage() {
  const { gitlabUrl, gitlabProjectId, gitlabToken, maxPipelines, metadata } = useApp()
  const [pipelines, setPipelines] = useState<GitLabPipeline[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [filters, setFilters] = useState({
    status: '',
    branch: '',
    producer: '',
    event: '',
  })
  const [search, setSearch] = useState('')

  const client = new GitLabClient(gitlabUrl, gitlabProjectId, gitlabToken)

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const data = await client.getPipelines(maxPipelines)
      setPipelines(data)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [gitlabUrl, gitlabProjectId, gitlabToken, maxPipelines])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const filtered = pipelines.filter(p => {
    if (filters.status && p.status !== filters.status) return false
    if (filters.branch && p.ref !== filters.branch) return false
    if (search) {
      const q = search.toLowerCase()
      if (
        !p.id.toString().includes(q) &&
        !p.ref.toLowerCase().includes(q) &&
        !p.user?.username?.toLowerCase().includes(q)
      )
        return false
    }
    return true
  })

  const branches = [...new Set(pipelines.map(p => p.ref))]

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Execution History</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Browse and filter past pipeline executions
          </p>
        </div>
        <button onClick={fetchData} className="btn-secondary">
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search by ID, branch, or user..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-9"
            />
          </div>

          <select
            value={filters.status}
            onChange={e => setFilters(f => ({ ...f, status: e.target.value }))}
            className="input w-auto"
          >
            <option value="">All Statuses</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="running">Running</option>
            <option value="canceled">Canceled</option>
          </select>

          <select
            value={filters.branch}
            onChange={e => setFilters(f => ({ ...f, branch: e.target.value }))}
            className="input w-auto"
          >
            <option value="">All Branches</option>
            {branches.map(b => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-14 skeleton rounded-lg" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <History size={48} className="empty-state-icon" />
          <p className="text-[var(--text-muted)]">No executions found</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(p => {
            const isExpanded = expandedId === p.id
            const producerVar = p.variables?.find(v => v.key === 'PRODUCER')?.value
            const eventVar = p.variables?.find(v => v.key === 'EVENT_ID')?.value
            const flowVar = p.variables?.find(v => v.key === 'FLOW_NAME')?.value

            return (
              <div key={p.id} className="card overflow-hidden">
                <button
                  onClick={() => setExpandedId(isExpanded ? null : p.id)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <div className="flex items-center gap-4">
                    <span className={statusDot(p.status)} />
                    <div>
                      <span className="text-sm font-mono text-brand-600 dark:text-brand-400">
                        #{p.id}
                      </span>
                      <span className="text-sm text-[var(--text-muted)] ml-3">{p.ref}</span>
                    </div>
                    {flowVar && (
                      <span className="badge-info text-[10px]">{flowVar}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-xs ${statusColor(p.status)}`}>{p.status}</span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {p.duration != null ? formatDuration(p.duration) : '—'}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {formatDate(p.created_at)}
                    </span>
                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-[var(--border)] space-y-3 animate-slide-down">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <span className="text-[var(--text-muted)]">Producer</span>
                        <p className="text-[var(--text-primary)] font-medium">{producerVar || '—'}</p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Event</span>
                        <p className="text-[var(--text-primary)] font-medium">{eventVar || '—'}</p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Triggered By</span>
                        <p className="text-[var(--text-primary)] font-medium">
                          {p.user?.username || '—'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Pipeline</span>
                        <a
                          href={`${gitlabUrl}/${gitlabProjectId.replace(/\//g, '%2F')}/-/pipelines/${p.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand-600 dark:text-brand-400 hover:underline"
                        >
                          View in GitLab →
                        </a>
                      </div>
                    </div>

                    {p.variables && p.variables.length > 0 && (
                      <div>
                        <h4 className="text-xs font-medium text-[var(--text-muted)] mb-2">
                          Pipeline Variables
                        </h4>
                        <div className="bg-surface-2 rounded-lg p-3 font-mono text-xs max-h-48 overflow-auto scrollbar-thin">
                          {p.variables.map(v => (
                            <div key={v.key} className="flex gap-2">
                              <span className="text-brand-600 dark:text-brand-400">{v.key}:</span>
                              <span className="text-[var(--text-secondary)]">
                                {v.key.includes('TEMPLATE') || v.key.includes('ASSERTIONS')
                                  ? '[Complex Object]'
                                  : v.value}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
