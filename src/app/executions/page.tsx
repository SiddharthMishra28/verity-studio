'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { GitLabClient, GitLabPipeline, GitLabJob } from '@/lib/gitlab'
import { formatDate, formatDuration, statusColor, statusDot } from '@/lib/utils'
import {
  Activity,
  RefreshCw,
  XCircle,
  RotateCcw,
  FileText,
  Clock,
  Loader2,
  Search,
  ChevronDown,
  ChevronRight,
  History,
} from 'lucide-react'

const TERMINAL = ['success', 'failed', 'canceled', 'skipped']
const COUNTS = [10, 20, 50]

export default function ExecutionsPage() {
  const { gitlabUrl, gitlabProjectId, gitlabToken, pollingInterval, triggerProjectId } = useApp()
  const [pipelines, setPipelines] = useState<GitLabPipeline[]>([])
  const [runningIds, setRunningIds] = useState<Set<number>>(new Set())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pipelineId, setPipelineId] = useState('')
  const [expandedId, setExpandedId] = useState<number | null>(null)
  const [jobs, setJobs] = useState<Record<number, GitLabJob[]>>({})
  const [selectedJob, setSelectedJob] = useState<GitLabJob | null>(null)
  const [jobLogs, setJobLogs] = useState('')
  const [logsLoading, setLogsLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [fetchCount, setFetchCount] = useState(20)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const activeProjectId = triggerProjectId || gitlabProjectId
  const client = new GitLabClient(gitlabUrl, activeProjectId, gitlabToken)

  const fetchPipelines = useCallback(async (count: number) => {
    try {
      const [recent, running, pending] = await Promise.all([
        client.getPipelines(count, 1),
        client.getPipelines(20, 1, 'running'),
        client.getPipelines(20, 1, 'pending'),
      ])
      const seen = new Set<number>()
      const merged: GitLabPipeline[] = []
      const active = [...running, ...pending]
      for (const p of active) {
        if (!seen.has(p.id)) { seen.add(p.id); merged.push(p) }
      }
      for (const p of recent) {
        if (!seen.has(p.id)) { seen.add(p.id); merged.push(p) }
      }
      merged.sort((a, b) => b.id - a.id)
      setPipelines(merged)
      setRunningIds(new Set(active.map(p => p.id)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch pipelines')
    }
  }, [gitlabUrl, activeProjectId, gitlabToken])

  const refreshLive = useCallback(async () => {
    try {
      const [running, pending] = await Promise.all([
        client.getPipelines(20, 1, 'running'),
        client.getPipelines(20, 1, 'pending'),
      ])
      const active = [...running, ...pending]
      const activeIds = new Set(active.map(p => p.id))
      setRunningIds(activeIds)
      setPipelines(prev => {
        const byId = new Map(prev.map(p => [p.id, p]))
        for (const p of active) byId.set(p.id, p)
        for (const [id, p] of byId) {
          if (activeIds.has(id)) continue
          if (TERMINAL.includes(p.status)) {
            const stillRecent = prev.some(x => x.id === id)
            if (!stillRecent) byId.delete(id)
          }
        }
        const result = Array.from(byId.values())
        result.sort((a, b) => b.id - a.id)
        return result
      })
    } catch { /* silent */ }
  }, [gitlabUrl, activeProjectId, gitlabToken])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await fetchPipelines(fetchCount)
      setLoading(false)
    }
    init()
    intervalRef.current = setInterval(refreshLive, pollingInterval)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [fetchPipelines, refreshLive, pollingInterval, fetchCount])

  const changeCount = async (count: number) => {
    setFetchCount(count)
    setLoading(true)
    await fetchPipelines(count)
    setLoading(false)
  }

  const handleTrackById = async () => {
    const id = parseInt(pipelineId, 10)
    if (!id) return
    try {
      setError(null)
      const [p, j] = await Promise.all([client.getPipeline(id), client.getPipelineJobs(id)])
      setPipelines(prev => prev.some(x => x.id === p.id) ? prev : [p, ...prev])
      setJobs(prev => ({ ...prev, [p.id]: j }))
      setExpandedId(p.id)
      setPipelineId('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch pipeline')
    }
  }

  const toggleExpand = async (p: GitLabPipeline) => {
    if (expandedId === p.id) { setExpandedId(null); return }
    setExpandedId(p.id)
    if (!jobs[p.id]) {
      try {
        const j = await client.getPipelineJobs(p.id)
        setJobs(prev => ({ ...prev, [p.id]: j }))
      } catch { /* silent */ }
    }
  }

  const handleCancel = async (p: GitLabPipeline) => {
    await client.cancelPipeline(p.id)
    const updated = await client.getPipeline(p.id)
    setPipelines(prev => prev.map(x => x.id === updated.id ? updated : x))
  }

  const handleRetry = async (p: GitLabPipeline) => {
    const updated = await client.retryPipeline(p.id)
    setPipelines(prev => [updated, ...prev.filter(x => x.id !== p.id)])
  }

  const viewLogs = async (job: GitLabJob) => {
    setSelectedJob(job)
    setLogsLoading(true)
    try { setJobLogs(await client.getJobLogs(job.id)) }
    catch { setJobLogs('Failed to load logs') }
    finally { setLogsLoading(false) }
  }

  const filtered = pipelines.filter(p => {
    if (statusFilter && p.status !== statusFilter) return false
    if (search) {
      const q = search.toLowerCase()
      if (!p.id.toString().includes(q) && !p.ref.toLowerCase().includes(q) && !p.user?.username?.toLowerCase().includes(q))
        return false
    }
    return true
  })

  const stageOrder = ['build', 'test', 'verify', 'report', 'deploy']

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Executions</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Live pipeline monitoring and execution history
        </p>
      </div>

      <div className="card">
        <div className="flex items-center gap-3 flex-wrap">
          <input
            type="text"
            value={pipelineId}
            onChange={e => setPipelineId(e.target.value)}
            placeholder="Track by Pipeline ID..."
            className="input flex-1 min-w-[180px]"
            onKeyDown={e => e.key === 'Enter' && handleTrackById()}
          />
          <button onClick={handleTrackById} disabled={!pipelineId} className="btn-primary text-xs">
            <Activity size={14} /> Track
          </button>
          <div className="flex items-center gap-1 ml-auto">
            {COUNTS.map(c => (
              <button
                key={c}
                onClick={() => changeCount(c)}
                className={`text-xs px-2 py-1 rounded ${fetchCount === c ? 'bg-brand-600/10 text-brand-600 dark:text-brand-400 font-medium' : 'text-[var(--text-muted)] hover:bg-surface-2'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-8 text-xs w-40"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="input text-xs w-auto"
          >
            <option value="">All Status</option>
            <option value="running">Running</option>
            <option value="success">Success</option>
            <option value="failed">Failed</option>
            <option value="canceled">Canceled</option>
          </select>
          <button onClick={() => fetchPipelines(fetchCount)} className="btn-ghost text-xs p-2">
            <RefreshCw size={14} />
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-red-200 bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400">
          <div className="flex items-center justify-between">
            <p className="text-sm">{error}</p>
            <button onClick={() => setError(null)} className="text-red-500"><XCircle size={14} /></button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-16 skeleton rounded-lg" />)}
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
            const isLive = runningIds.has(p.id)
            const pJobs = jobs[p.id] || []

            return (
              <div key={p.id} className="card overflow-hidden">
                <button
                  onClick={() => toggleExpand(p)}
                  className="flex items-center justify-between w-full text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className={statusDot(p.status)} />
                    <span className="text-sm font-mono text-brand-600 dark:text-brand-400">#{p.id}</span>
                    <span className="text-xs text-[var(--text-muted)] truncate max-w-[200px]">{p.ref}</span>
                    {isLive && <Loader2 size={12} className="animate-spin text-blue-500" />}
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`text-xs ${statusColor(p.status)}`}>{p.status}</span>
                    <span className="text-xs text-[var(--text-muted)]">
                      {p.duration != null ? formatDuration(p.duration) : '—'}
                    </span>
                    <span className="text-xs text-[var(--text-muted)]">{formatDate(p.created_at)}</span>
                    {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </div>
                </button>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-[var(--border)] space-y-3 animate-slide-down">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                      <div>
                        <span className="text-[var(--text-muted)]">Duration</span>
                        <p className="text-[var(--text-primary)] font-medium">
                          {p.duration != null ? formatDuration(p.duration) : '—'}
                        </p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Branch</span>
                        <p className="text-[var(--text-primary)] font-mono">{p.ref}</p>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">Triggered By</span>
                        <p className="text-[var(--text-primary)]">{p.user?.username || '—'}</p>
                      </div>
                      <div className="flex gap-2 items-end justify-end">
                        <button onClick={() => handleCancel(p)} className="btn-danger text-xs" disabled={!isLive}>
                          <XCircle size={12} /> Cancel
                        </button>
                        <button onClick={() => handleRetry(p)} className="btn-secondary text-xs">
                          <RotateCcw size={12} /> Retry
                        </button>
                      </div>
                    </div>

                    {pJobs.length > 0 && (
                      <div>
                        <div className="flex items-center gap-1.5 mb-2 overflow-x-auto">
                          {stageOrder.map(stage => {
                            const stageJobs = pJobs.filter(j => j.stage === stage)
                            const running = stageJobs.some(j => j.status === 'running')
                            const complete = stageJobs.every(j => j.status === 'success' || j.status === 'skipped')
                            const failed = stageJobs.some(j => j.status === 'failed')
                            return (
                              <span
                                key={stage}
                                className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                                  failed ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                  : complete ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                  : running ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 animate-pulse'
                                  : 'bg-surface-2 text-[var(--text-muted)]'
                                }`}
                              >
                                {stage}
                              </span>
                            )
                          })}
                        </div>

                        <div className="space-y-1">
                          {pJobs.map(job => (
                            <div key={job.id} className="flex items-center justify-between p-2 rounded bg-surface-1 text-xs">
                              <div className="flex items-center gap-2">
                                <span className={statusDot(job.status)} />
                                <span className="text-[var(--text-primary)]">{job.name}</span>
                                <span className="text-[var(--text-muted)]">
                                  {job.stage} • {job.duration != null ? formatDuration(job.duration) : '—'}
                                </span>
                              </div>
                              <button onClick={() => viewLogs(job)} className="btn-ghost text-[10px]">
                                <FileText size={10} /> Logs
                              </button>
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

      {selectedJob && (
        <div className="card">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-medium text-[var(--text-secondary)]">Logs: {selectedJob.name}</h3>
            <button onClick={() => setSelectedJob(null)} className="btn-ghost text-xs">Close</button>
          </div>
          <div className="bg-black rounded-lg p-4 max-h-96 overflow-auto scrollbar-thin">
            <pre className="text-xs font-mono text-green-400 whitespace-pre-wrap">
              {logsLoading ? 'Loading logs...' : jobLogs}
            </pre>
          </div>
        </div>
      )}
    </div>
  )
}
