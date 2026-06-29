'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { GitLabClient, GitLabPipeline, GitLabJob } from '@/lib/gitlab'
import { formatDuration, statusColor, statusDot } from '@/lib/utils'
import {
  Activity,
  RefreshCw,
  XCircle,
  RotateCcw,
  FileText,
  Clock,
  Loader2,
} from 'lucide-react'

const TERMINAL_STATUSES = ['success', 'failed', 'canceled', 'skipped']

export default function PipelinePage() {
  const { gitlabUrl, gitlabProjectId, gitlabToken, pollingInterval } = useApp()
  const [pipelineId, setPipelineId] = useState('')
  const [activePipelines, setActivePipelines] = useState<GitLabPipeline[]>([])
  const [pipelineJobs, setPipelineJobs] = useState<Record<number, GitLabJob[]>>({})
  const [selectedPipelineId, setSelectedPipelineId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedJob, setSelectedJob] = useState<GitLabJob | null>(null)
  const [jobLogs, setJobLogs] = useState('')
  const [logsLoading, setLogsLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const client = new GitLabClient(gitlabUrl, gitlabProjectId, gitlabToken)

  const fetchActivePipelines = useCallback(async () => {
    try {
      const [running, pending] = await Promise.all([
        client.getPipelines(20, 1, 'running'),
        client.getPipelines(20, 1, 'pending'),
      ])
      const seen = new Set<number>()
      const active: GitLabPipeline[] = []
      for (const p of [...running, ...pending]) {
        if (!seen.has(p.id)) {
          seen.add(p.id)
          active.push(p)
        }
      }
      active.sort((a, b) => b.id - a.id)
      setActivePipelines(prev => {
        const prevIds = new Set(prev.map(p => p.id))
        const merged = [...active]
        for (const p of prev) {
          if (!seen.has(p.id) && !prevIds.has(p.id)) {
            merged.push(p)
          }
        }
        return merged
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch pipelines')
    }
  }, [gitlabUrl, gitlabProjectId, gitlabToken])

  const refreshPipelines = useCallback(async () => {
    try {
      const [running, pending, recentlyFinished] = await Promise.all([
        client.getPipelines(20, 1, 'running'),
        client.getPipelines(20, 1, 'pending'),
        client.getPipelines(10, 1),
      ])
      const seen = new Set<number>()
      const active: GitLabPipeline[] = []
      for (const p of [...running, ...pending]) {
        if (!seen.has(p.id)) {
          seen.add(p.id)
          active.push(p)
        }
      }
      for (const p of recentlyFinished) {
        if (TERMINAL_STATUSES.includes(p.status)) {
          if (!seen.has(p.id)) {
            seen.add(p.id)
            active.push(p)
          }
        }
      }
      active.sort((a, b) => b.id - a.id)
      setActivePipelines(prev => {
        const keptTerminal = prev.filter(
          p => TERMINAL_STATUSES.includes(p.status) && !seen.has(p.id)
        )
        return [...active, ...keptTerminal]
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to refresh pipelines')
    }
  }, [gitlabUrl, gitlabProjectId, gitlabToken])

  const startPolling = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    intervalRef.current = setInterval(async () => {
      await refreshPipelines()
    }, pollingInterval)
  }, [refreshPipelines, pollingInterval])

  useEffect(() => {
    const init = async () => {
      setLoading(true)
      await fetchActivePipelines()
      setLoading(false)
      startPolling()
    }
    init()
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [fetchActivePipelines, startPolling])

  const handleTrackById = async () => {
    const id = parseInt(pipelineId, 10)
    if (!id) return
    try {
      setError(null)
      const [p, j] = await Promise.all([client.getPipeline(id), client.getPipelineJobs(id)])
      setActivePipelines(prev => {
        if (prev.some(x => x.id === p.id)) return prev
        return [p, ...prev]
      })
      setPipelineJobs(prev => ({ ...prev, [p.id]: j }))
      setSelectedPipelineId(p.id)
      setPipelineId('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch pipeline')
    }
  }

  const selectPipeline = async (pipeline: GitLabPipeline) => {
    setSelectedPipelineId(pipeline.id)
    if (!pipelineJobs[pipeline.id]) {
      try {
        const j = await client.getPipelineJobs(pipeline.id)
        setPipelineJobs(prev => ({ ...prev, [pipeline.id]: j }))
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch jobs')
      }
    }
  }

  const handleCancel = async (pipeline: GitLabPipeline) => {
    await client.cancelPipeline(pipeline.id)
    const p = await client.getPipeline(pipeline.id)
    setActivePipelines(prev => prev.map(x => (x.id === p.id ? p : x)))
  }

  const handleRetry = async (pipeline: GitLabPipeline) => {
    const p = await client.retryPipeline(pipeline.id)
    setActivePipelines(prev => [p, ...prev.filter(x => x.id !== pipeline.id)])
  }

  const viewLogs = async (job: GitLabJob) => {
    setSelectedJob(job)
    setLogsLoading(true)
    try {
      const logs = await client.getJobLogs(job.id)
      setJobLogs(logs)
    } catch {
      setJobLogs('Failed to load logs')
    } finally {
      setLogsLoading(false)
    }
  }

  const removePipeline = (id: number) => {
    setActivePipelines(prev => prev.filter(p => p.id !== id))
    if (selectedPipelineId === id) setSelectedPipelineId(null)
  }

  const selectedPipeline = activePipelines.find(p => p.id === selectedPipelineId) || null
  const selectedJobs = selectedPipelineId ? pipelineJobs[selectedPipelineId] || [] : []

  const stageOrder = ['build', 'test', 'verify', 'report', 'deploy']
  const currentStageIndex = selectedPipeline
    ? stageOrder.findIndex(s => selectedJobs.some(j => j.stage === s && j.status === 'running'))
    : -1

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Live Pipeline Status</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Monitor active and recent GitLab pipelines
        </p>
      </div>

      <div className="card">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={pipelineId}
            onChange={e => setPipelineId(e.target.value)}
            placeholder="Track by Pipeline ID..."
            className="input flex-1"
            onKeyDown={e => e.key === 'Enter' && handleTrackById()}
          />
          <button onClick={handleTrackById} disabled={!pipelineId} className="btn-primary">
            <Activity size={16} />
            Track
          </button>
          <button onClick={refreshPipelines} className="btn-ghost">
            <RefreshCw size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="card border-red-200 bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400">
          <div className="flex items-center justify-between">
            <p className="text-sm">{error}</p>
            <button onClick={() => setError(null)} className="text-red-500 hover:text-red-700">
              <XCircle size={14} />
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline list */}
        <div className="lg:col-span-1 space-y-2">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-medium text-[var(--text-secondary)]">
              Pipelines ({activePipelines.length})
            </h3>
            {loading && <Loader2 size={14} className="animate-spin text-[var(--text-muted)]" />}
          </div>

          {activePipelines.length === 0 && !loading && (
            <div className="card text-center py-8">
              <Activity size={32} className="mx-auto text-[var(--text-muted)] mb-2" />
              <p className="text-xs text-[var(--text-muted)]">No active pipelines</p>
            </div>
          )}

          {activePipelines.map(p => {
            const isActive = !TERMINAL_STATUSES.includes(p.status)
            const isSelected = selectedPipelineId === p.id
            return (
              <div
                key={p.id}
                onClick={() => selectPipeline(p)}
                className={`card cursor-pointer transition-all hover:border-[var(--border-hover)] ${
                  isSelected ? 'ring-2 ring-brand-500/30 border-brand-500/50' : ''
                } ${isActive ? 'border-l-2 border-l-blue-500' : 'border-l-2 border-l-[var(--border)]'}`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={statusDot(p.status)} />
                    <span className="text-sm font-medium text-[var(--text-primary)]">#{p.id}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {isActive && <Loader2 size={12} className="animate-spin text-blue-500" />}
                    <button
                      onClick={e => { e.stopPropagation(); removePipeline(p.id) }}
                      className="text-[var(--text-muted)] hover:text-red-500 p-0.5"
                    >
                      <XCircle size={12} />
                    </button>
                  </div>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1 truncate">{p.ref}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${statusColor(p.status)}`}>
                    {p.status}
                  </span>
                  {p.duration != null && (
                    <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-0.5">
                      <Clock size={10} /> {formatDuration(p.duration)}
                    </span>
                  )}
                </div>
              </div>
            )
          })}
        </div>

        {/* Pipeline detail */}
        <div className="lg:col-span-2">
          {!selectedPipeline && (
            <div className="empty-state h-64">
              <Activity size={48} className="empty-state-icon" />
              <p className="text-[var(--text-muted)]">Select a pipeline to view details</p>
            </div>
          )}

          {selectedPipeline && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="card">
                  <p className="text-[10px] text-[var(--text-muted)] mb-1">Pipeline</p>
                  <p className="text-lg font-bold text-[var(--text-primary)]">#{selectedPipeline.id}</p>
                </div>
                <div className="card">
                  <p className="text-[10px] text-[var(--text-muted)] mb-1">Status</p>
                  <span className={`flex items-center gap-1.5 text-sm font-medium ${statusColor(selectedPipeline.status)}`}>
                    <span className={statusDot(selectedPipeline.status)} />
                    {selectedPipeline.status}
                  </span>
                </div>
                <div className="card">
                  <p className="text-[10px] text-[var(--text-muted)] mb-1">Duration</p>
                  <p className="text-lg font-bold text-[var(--text-primary)]">
                    {selectedPipeline.duration != null ? formatDuration(selectedPipeline.duration) : '—'}
                  </p>
                </div>
                <div className="card">
                  <p className="text-[10px] text-[var(--text-muted)] mb-1">Branch</p>
                  <p className="text-sm font-mono text-[var(--text-primary)] truncate">{selectedPipeline.ref}</p>
                </div>
              </div>

              {selectedJobs.length > 0 && (
                <div className="card">
                  <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-3">Stages</h3>
                  <div className="flex items-center gap-2 overflow-x-auto">
                    {stageOrder.map((stage, i) => {
                      const stageJobs = selectedJobs.filter(j => j.stage === stage)
                      const isRunning = stageJobs.some(j => j.status === 'running')
                      const isComplete = stageJobs.every(j => j.status === 'success' || j.status === 'skipped')
                      const isFailed = stageJobs.some(j => j.status === 'failed')

                      return (
                        <div key={stage} className="flex items-center gap-2">
                          <div
                            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                              isFailed
                                ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                                : isComplete
                                ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                                : isRunning
                                ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 animate-pulse'
                                : 'bg-surface-2 text-[var(--text-muted)]'
                            }`}
                          >
                            {stage}
                          </div>
                          {i < stageOrder.length - 1 && (
                            <div className="w-4 h-px bg-[var(--border)]" />
                          )}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <div className="card">
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-xs font-medium text-[var(--text-secondary)]">Jobs</h3>
                  <div className="flex gap-1.5">
                    <button
                      onClick={() => handleCancel(selectedPipeline)}
                      className="btn-danger text-xs"
                      disabled={TERMINAL_STATUSES.includes(selectedPipeline.status)}
                    >
                      <XCircle size={12} /> Cancel
                    </button>
                    <button onClick={() => handleRetry(selectedPipeline)} className="btn-secondary text-xs">
                      <RotateCcw size={12} /> Retry
                    </button>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {selectedJobs.map(job => (
                    <div
                      key={job.id}
                      className="flex items-center justify-between p-2.5 rounded-lg bg-surface-1 border border-[var(--border)]"
                    >
                      <div className="flex items-center gap-2.5">
                        <span className={statusDot(job.status)} />
                        <div>
                          <p className="text-sm font-medium text-[var(--text-primary)]">{job.name}</p>
                          <p className="text-[10px] text-[var(--text-muted)]">
                            {job.stage} • {job.duration != null ? formatDuration(job.duration) : '—'}
                          </p>
                        </div>
                      </div>
                      <button onClick={() => viewLogs(job)} className="btn-ghost text-xs">
                        <FileText size={12} /> Logs
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {selectedJob && (
                <div className="card">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-medium text-[var(--text-secondary)]">
                      Logs: {selectedJob.name}
                    </h3>
                    <button onClick={() => setSelectedJob(null)} className="btn-ghost text-xs">
                      Close
                    </button>
                  </div>
                  <div className="bg-black rounded-lg p-4 max-h-96 overflow-auto scrollbar-thin">
                    <pre className="text-xs font-mono text-green-400 whitespace-pre-wrap">
                      {logsLoading ? 'Loading logs...' : jobLogs}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
