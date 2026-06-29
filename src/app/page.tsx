'use client'

import { useApp } from '@/components/ThemeProvider'
import { GitLabClient, GitLabPipeline } from '@/lib/gitlab'
import { formatDate, formatDuration, statusColor, statusDot } from '@/lib/utils'
import { useCallback, useEffect, useState, useMemo } from 'react'
import {
  Activity,
  CheckCircle2,
  XCircle,
  Clock,
  BarChart3,
  Database,
  Globe,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react'
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend,
  AreaChart, Area, XAxis, YAxis, CartesianGrid,
} from 'recharts'

interface DashboardMetrics {
  total: number
  successRate: number
  failed: number
  avgDuration: number
  avgAssertions: number
  avgApiValidations: number
  avgDbValidations: number
  topProducers: { name: string; count: number }[]
  topEvents: { name: string; count: number }[]
}

type TimeFilter = '1d' | '7d' | '2w' | '1m' | '3m' | 'all'

const timeFilterOptions: { label: string; value: TimeFilter }[] = [
  { label: 'Last Day', value: '1d' },
  { label: 'Last 7 Days', value: '7d' },
  { label: 'Last 2 Weeks', value: '2w' },
  { label: 'Last Month', value: '1m' },
  { label: 'Last 3 Months', value: '3m' },
  { label: 'All Time', value: 'all' },
]

function filterByTime(pipelines: GitLabPipeline[], filter: TimeFilter): GitLabPipeline[] {
  if (filter === 'all') return pipelines
  const now = new Date()
  const cutoff = new Date(now)
  switch (filter) {
    case '1d': cutoff.setDate(now.getDate() - 1); break
    case '7d': cutoff.setDate(now.getDate() - 7); break
    case '2w': cutoff.setDate(now.getDate() - 14); break
    case '1m': cutoff.setMonth(now.getMonth() - 1); break
    case '3m': cutoff.setMonth(now.getMonth() - 3); break
  }
  return pipelines.filter(p => new Date(p.created_at) >= cutoff)
}

function buildPieData(pipelines: GitLabPipeline[]) {
  const counts: Record<string, number> = {}
  pipelines.forEach(p => {
    const key = p.status === 'success' ? 'Passed' : p.status === 'failed' ? 'Failed' : p.status
    counts[key] = (counts[key] || 0) + 1
  })
  return Object.entries(counts).map(([name, value]) => ({ name, value }))
}

const PIE_COLORS: Record<string, string> = {
  Passed: '#10b981',
  Failed: '#ef4444',
  running: '#3b82f6',
  canceled: '#94a3b8',
  created: '#94a3b8',
  pending: '#f59e0b',
}

function buildTrendData(pipelines: GitLabPipeline[]) {
  const buckets: Record<string, { passed: number; failed: number }> = {}
  const sorted = [...pipelines].sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  sorted.forEach(p => {
    const d = new Date(p.created_at)
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!buckets[key]) buckets[key] = { passed: 0, failed: 0 }
    if (p.status === 'success') buckets[key].passed++
    else if (p.status === 'failed') buckets[key].failed++
  })

  return Object.entries(buckets).map(([date, { passed, failed }]) => ({
    date,
    passed,
    failed,
    total: passed + failed,
  }))
}

export default function DashboardPage() {
  const { gitlabUrl, gitlabProjectId, gitlabToken, maxPipelines, triggerProjectId } = useApp()
  const [pipelines, setPipelines] = useState<GitLabPipeline[]>([])
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all')

  const activeProjectId = triggerProjectId || gitlabProjectId
  const client = new GitLabClient(gitlabUrl, activeProjectId, gitlabToken)

  const fetchData = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await client.getPipelines(maxPipelines)
      setPipelines(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch pipelines')
    } finally {
      setLoading(false)
    }
  }, [gitlabUrl, activeProjectId, gitlabToken, maxPipelines])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  function computeMetrics(data: GitLabPipeline[]) {
    const success = data.filter(p => p.status === 'success')
    const failed = data.filter(p => p.status === 'failed')
    const durations = data.filter(p => p.duration != null).map(p => p.duration!)
    const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0

    const producerCounts: Record<string, number> = {}
    const eventCounts: Record<string, number> = {}

    data.forEach(p => {
      if (p.variables) {
        const producer = p.variables.find(v => v.key === 'PRODUCER')?.value
        const event = p.variables.find(v => v.key === 'EVENT')?.value
        if (producer) producerCounts[producer] = (producerCounts[producer] || 0) + 1
        if (event) eventCounts[event] = (eventCounts[event] || 0) + 1
      }
    })

    const topProducers = Object.entries(producerCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }))

    const topEvents = Object.entries(eventCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }))

    setMetrics({
      total: data.length,
      successRate: data.length > 0 ? (success.length / data.length) * 100 : 0,
      failed: failed.length,
      avgDuration,
      avgAssertions: 0,
      avgApiValidations: 0,
      avgDbValidations: 0,
      topProducers,
      topEvents,
    })
  }

  const timeFilteredPipelines = useMemo(() => filterByTime(pipelines, timeFilter), [pipelines, timeFilter])
  const pieData = useMemo(() => buildPieData(timeFilteredPipelines), [timeFilteredPipelines])
  const trendData = useMemo(() => buildTrendData(timeFilteredPipelines), [timeFilteredPipelines])

  useEffect(() => {
    computeMetrics(timeFilteredPipelines)
  }, [timeFilteredPipelines])

  const filtered = timeFilteredPipelines.filter(p => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      p.id.toString().includes(q) ||
      p.ref.toLowerCase().includes(q) ||
      p.status.toLowerCase().includes(q) ||
      p.user?.username?.toLowerCase().includes(q)
    )
  })

  const perPage = 20
  const totalPages = Math.ceil(filtered.length / perPage)
  const paginated = filtered.slice((page - 1) * perPage, page * perPage)

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Dashboard</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Pipeline health and execution metrics from GitLab
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="btn-secondary flex items-center gap-2"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="card border-red-200 bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400">
          <p className="text-sm">{error}</p>
        </div>
      )}

      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            icon={<Activity size={20} />}
            label="Total Executions"
            value={metrics.total}
            color="text-blue-500"
          />
          <MetricCard
            icon={<TrendingUp size={20} />}
            label="Success Rate"
            value={`${metrics.successRate.toFixed(1)}%`}
            color="text-emerald-500"
          />
          <MetricCard
            icon={<XCircle size={20} />}
            label="Failed Pipelines"
            value={metrics.failed}
            color="text-red-500"
          />
          <MetricCard
            icon={<Clock size={20} />}
            label="Avg Duration"
            value={formatDuration(Math.round(metrics.avgDuration))}
            color="text-amber-500"
          />
        </div>
      )}

      {/* Time filter + Charts */}
      <div className="card">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-3">
          <h3 className="text-sm font-medium text-[var(--text-secondary)]">Pipeline Overview</h3>
          <div className="flex gap-1 flex-wrap">
            {timeFilterOptions.map(opt => (
              <button
                key={opt.value}
                onClick={() => setTimeFilter(opt.value)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  timeFilter === opt.value
                    ? 'bg-brand-600 text-white'
                    : 'bg-surface-2 text-[var(--text-secondary)] hover:bg-surface-3'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="h-[240px] skeleton rounded-lg" />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Pie Chart */}
            <div>
              <h4 className="text-xs font-medium text-[var(--text-muted)] mb-3">Status Distribution</h4>
              <div className="h-[240px]">
                {pieData.length === 0 ? (
                  <div className="empty-state h-full">
                    <p className="text-[var(--text-muted)] text-sm">No data for selected period</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={pieData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={90}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {pieData.map((entry) => (
                          <Cell
                            key={entry.name}
                            fill={PIE_COLORS[entry.name] || '#6366f1'}
                            stroke="transparent"
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: 'var(--surface-1)',
                          border: '1px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        formatter={(value, name) => [`${value} pipelines`, name]}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value) => <span className="text-[var(--text-secondary)]">{value}</span>}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Trend Chart */}
            <div>
              <h4 className="text-xs font-medium text-[var(--text-muted)] mb-3">Pass Trend Over Time</h4>
              <div className="h-[240px]">
                {trendData.length === 0 ? (
                  <div className="empty-state h-full">
                    <p className="text-[var(--text-muted)] text-sm">No data for selected period</p>
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendData}>
                      <defs>
                        <linearGradient id="passedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="failedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                          <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                        tickFormatter={(v: string) => {
                          const d = new Date(v)
                          return `${d.getMonth() + 1}/${d.getDate()}`
                        }}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fontSize: 10, fill: 'var(--text-muted)' }}
                        allowDecimals={false}
                      />
                      <Tooltip
                        contentStyle={{
                          background: 'var(--surface-1)',
                          border: '1px solid var(--border)',
                          borderRadius: '8px',
                          fontSize: '12px',
                        }}
                        labelFormatter={(label) => new Date(String(label)).toLocaleDateString()}
                        formatter={(value, name) => [`${value}`, name === 'passed' ? 'Passed' : 'Failed']}
                      />
                      <Legend
                        wrapperStyle={{ fontSize: '12px' }}
                        formatter={(value) => <span className="text-[var(--text-secondary)]">{value === 'passed' ? 'Passed' : 'Failed'}</span>}
                      />
                      <Area
                        type="monotone"
                        dataKey="passed"
                        stroke="#10b981"
                        strokeWidth={2}
                        fill="url(#passedGrad)"
                      />
                      <Area
                        type="monotone"
                        dataKey="failed"
                        stroke="#ef4444"
                        strokeWidth={2}
                        fill="url(#failedGrad)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {metrics && (metrics.topProducers.length > 0 || metrics.topEvents.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="card">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3 flex items-center gap-2">
              <BarChart3 size={16} /> Top Producers
            </h3>
            <div className="space-y-2">
              {metrics.topProducers.map(p => (
                <div key={p.name} className="flex items-center justify-between text-sm">
                  <span className="text-[var(--text-primary)] truncate">{p.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-brand-500 rounded-full"
                        style={{
                          width: `${(p.count / Math.max(...metrics.topProducers.map(x => x.count))) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-[var(--text-muted)] w-8 text-right">{p.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3 flex items-center gap-2">
              <BarChart3 size={16} /> Top Events
            </h3>
            <div className="space-y-2">
              {metrics.topEvents.map(e => (
                <div key={e.name} className="flex items-center justify-between text-sm">
                  <span className="text-[var(--text-primary)] truncate">{e.name}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-surface-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-500 rounded-full"
                        style={{
                          width: `${(e.count / Math.max(...metrics.topEvents.map(x => x.count))) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-[var(--text-muted)] w-8 text-right">{e.count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-[var(--text-secondary)]">Recent Executions</h3>
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search pipelines..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1) }}
              className="input pl-9 w-64"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-12 skeleton rounded-lg" />
            ))}
          </div>
        ) : paginated.length === 0 ? (
          <div className="empty-state">
            <Activity size={48} className="empty-state-icon" />
            <p className="text-[var(--text-muted)]">No pipelines found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Pipeline</th>
                    <th>Branch</th>
                    <th>Status</th>
                    <th>Duration</th>
                    <th>Triggered By</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.map(p => (
                    <tr key={p.id}>
                      <td>
                        <a
                          href={`${gitlabUrl}/${activeProjectId.replace(/\//g, '%2F')}/-/pipelines/${p.id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-brand-600 dark:text-brand-400 hover:underline font-mono text-xs"
                        >
                          #{p.id}
                        </a>
                      </td>
                      <td>
                        <span className="badge-neutral font-mono text-xs">{p.ref}</span>
                      </td>
                      <td>
                        <span className={`flex items-center gap-1.5 ${statusColor(p.status)}`}>
                          <span className={statusDot(p.status)} />
                          {p.status}
                        </span>
                      </td>
                      <td className="text-[var(--text-secondary)]">
                        {p.duration != null ? formatDuration(p.duration) : '—'}
                      </td>
                      <td className="text-[var(--text-secondary)]">
                        {p.user?.username || '—'}
                      </td>
                      <td className="text-[var(--text-muted)] text-xs">
                        {formatDate(p.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--border)]">
                <span className="text-xs text-[var(--text-muted)]">
                  Page {page} of {totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="btn-ghost text-xs"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="btn-ghost text-xs"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function MetricCard({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string | number
  color: string
}) {
  return (
    <div className="card flex items-center gap-4">
      <div className={`p-3 rounded-lg bg-surface-2 ${color}`}>{icon}</div>
      <div>
        <p className="text-2xl font-bold text-[var(--text-primary)]">{value}</p>
        <p className="text-xs text-[var(--text-muted)]">{label}</p>
      </div>
    </div>
  )
}
