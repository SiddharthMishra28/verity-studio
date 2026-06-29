'use client'

import { useState, useEffect } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { GitLabClient, GitLabPipeline, GitLabJob } from '@/lib/gitlab'
import { formatDate, statusColor } from '@/lib/utils'
import {
  Award,
  Plus,
  Download,
  Trash2,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react'

interface ReleasePackage {
  id: string
  name: string
  version: string
  createdAt: string
  pipelineIds: number[]
  status: 'draft' | 'certified'
}

export default function ReleasesPage() {
  const { gitlabUrl, gitlabProjectId, gitlabToken, maxPipelines, triggerProjectId } = useApp()
  const [pipelines, setPipelines] = useState<GitLabPipeline[]>([])
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [releases, setReleases] = useState<ReleasePackage[]>([])
  const [showCreate, setShowCreate] = useState(false)
  const [releaseName, setReleaseName] = useState('')
  const [releaseVersion, setReleaseVersion] = useState('')

  const activeProjectId = triggerProjectId || gitlabProjectId
  const client = new GitLabClient(gitlabUrl, activeProjectId, gitlabToken)

  useEffect(() => {
    client.getPipelines(maxPipelines).then(setPipelines).catch(() => {})
    const stored = localStorage.getItem('verity-releases')
    if (stored) setReleases(JSON.parse(stored))
  }, [])

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const createRelease = () => {
    if (!releaseName || !releaseVersion) return
    const release: ReleasePackage = {
      id: `rel-${Date.now()}`,
      name: releaseName,
      version: releaseVersion,
      createdAt: new Date().toISOString(),
      pipelineIds: [...selectedIds],
      status: 'draft',
    }
    const next = [...releases, release]
    setReleases(next)
    localStorage.setItem('verity-releases', JSON.stringify(next))
    setShowCreate(false)
    setReleaseName('')
    setReleaseVersion('')
    setSelectedIds(new Set())
  }

  const exportRelease = async (release: ReleasePackage) => {
    const selectedPipelines = pipelines.filter(p => release.pipelineIds.includes(p.id))

    const pipelineJobs: Record<number, GitLabJob[]> = {}
    for (const p of selectedPipelines) {
      try {
        pipelineJobs[p.id] = await client.getPipelineJobs(p.id)
      } catch {
        pipelineJobs[p.id] = []
      }
    }

    const encodedProjectId = activeProjectId.replace(/\//g, '%2F')

    const pipelineLinks = selectedPipelines.map(p => {
      const pJobs = pipelineJobs[p.id] || []
      const successJobs = pJobs.filter(j => j.status === 'success' && j.artifacts_file)
      if (successJobs.length === 0) {
        return `${gitlabUrl}/${encodedProjectId}/-/pipelines/${p.id}`
      }
      const reportJob = successJobs.find(j =>
        j.stage === 'report' ||
        j.name.toLowerCase().includes('report') ||
        j.name.toLowerCase().includes('html')
      )
      const targetJob = reportJob || successJobs[0]
      return `${gitlabUrl}/${encodedProjectId}/-/jobs/${targetJob.id}/artifacts/file/reports/certification.html`
    })

    const pipelineJobLinks = selectedPipelines.map(p => {
      const pJobs = pipelineJobs[p.id] || []
      const successJobs = pJobs.filter(j => j.status === 'success' && j.artifacts_file)
      if (successJobs.length === 0) {
        return `${gitlabUrl}/${encodedProjectId}/-/pipelines/${p.id}/jobs`
      }
      return `${gitlabUrl}/${encodedProjectId}/-/jobs/${successJobs[0].id}/artifacts/browse`
    })

    const html = `<!DOCTYPE html>
<html><head><title>${release.name} ${release.version} - Certification Report</title>
<style>
  body { font-family: -apple-system, sans-serif; max-width: 900px; margin: 0 auto; padding: 2rem; color: #1e293b; }
  h1 { color: #4f46e5; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.5rem; }
  .meta { color: #64748b; font-size: 0.875rem; margin-bottom: 2rem; }
  table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
  th, td { padding: 0.75rem; text-align: left; border-bottom: 1px solid #e2e8f0; }
  th { background: #f8fafc; font-weight: 600; font-size: 0.75rem; text-transform: uppercase; }
  .success { color: #059669; } .failed { color: #dc2626; }
  .summary { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin: 1.5rem 0; }
  .stat { background: #f8fafc; padding: 1rem; border-radius: 8px; text-align: center; }
  .stat .value { font-size: 1.5rem; font-weight: bold; color: #4f46e5; }
  .stat .label { font-size: 0.75rem; color: #64748b; }
  a { color: #4f46e5; text-decoration: none; }
  a:hover { text-decoration: underline; }
</style></head>
<body>
<h1>Release Certification Report</h1>
<div class="meta">
  <p><strong>Release:</strong> ${release.name} ${release.version}</p>
  <p><strong>Date:</strong> ${formatDate(release.createdAt)}</p>
  <p><strong>Pipelines:</strong> ${release.pipelineIds.length}</p>
  <p><strong>Project:</strong> ${activeProjectId}</p>
</div>
<div class="summary">
  <div class="stat"><div class="value">${selectedPipelines.length}</div><div class="label">Total Pipelines</div></div>
  <div class="stat"><div class="value">${selectedPipelines.filter(p => p.status === 'success').length}</div><div class="label">Passed</div></div>
  <div class="stat"><div class="value">${selectedPipelines.filter(p => p.status === 'failed').length}</div><div class="label">Failed</div></div>
  <div class="stat"><div class="value">${selectedPipelines.length > 0 ? ((selectedPipelines.filter(p => p.status === 'success').length / selectedPipelines.length) * 100).toFixed(0) : 0}%</div><div class="label">Pass Rate</div></div>
</div>
<table>
  <thead><tr><th>Pipeline</th><th>Branch</th><th>Status</th><th>Created</th><th>Report</th><th>Artifacts</th></tr></thead>
  <tbody>
    ${selectedPipelines.map((p, i) => `<tr>
      <td><a href="${gitlabUrl}/${encodedProjectId}/-/pipelines/${p.id}" target="_blank">#${p.id}</a></td>
      <td>${p.ref}</td>
      <td class="${p.status === 'success' ? 'success' : 'failed'}">${p.status}</td>
      <td>${formatDate(p.created_at)}</td>
      <td><a href="${pipelineLinks[i]}" target="_blank">HTML Report</a></td>
      <td><a href="${pipelineJobLinks[i]}" target="_blank">Browse</a></td>
    </tr>`).join('')}
  </tbody>
</table>
<p style="margin-top:2rem;color:#64748b;font-size:0.75rem;">Generated by Verity Studio</p>
</body></html>`

    const blob = new Blob([html], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${release.name}-${release.version}-certification.html`
    a.click()
    URL.revokeObjectURL(url)
  }

  const deleteRelease = (id: string) => {
    const next = releases.filter(r => r.id !== id)
    setReleases(next)
    localStorage.setItem('verity-releases', JSON.stringify(next))
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">Release Certification</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Group executions into release packages for sign-off
          </p>
        </div>
        <button
          onClick={() => setShowCreate(true)}
          disabled={selectedIds.size === 0}
          className="btn-primary"
        >
          <Plus size={14} /> Create Release ({selectedIds.size} selected)
        </button>
      </div>

      {showCreate && (
        <div className="card border-brand-200 dark:border-brand-800">
          <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">New Release Package</h3>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Release Name</label>
              <input
                type="text"
                value={releaseName}
                onChange={e => setReleaseName(e.target.value)}
                className="input"
                placeholder="Q1-2024-Release"
              />
            </div>
            <div>
              <label className="label">Version</label>
              <input
                type="text"
                value={releaseVersion}
                onChange={e => setReleaseVersion(e.target.value)}
                className="input"
                placeholder="1.0.0"
              />
            </div>
          </div>
          <div className="flex gap-2 mt-3">
            <button onClick={createRelease} className="btn-primary text-xs">
              Create
            </button>
            <button onClick={() => setShowCreate(false)} className="btn-ghost text-xs">
              Cancel
            </button>
          </div>
        </div>
      )}

      <div className="card">
        <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">
          Select Executions
        </h3>
        <div className="space-y-2 max-h-96 overflow-y-auto scrollbar-thin">
          {pipelines.filter(p => p.status === 'success' || p.status === 'failed').map(p => (
            <label
              key={p.id}
              className="flex items-center gap-3 p-3 rounded-lg border border-[var(--border)] hover:bg-surface-1 cursor-pointer transition-colors"
            >
              <input
                type="checkbox"
                checked={selectedIds.has(p.id)}
                onChange={() => toggleSelect(p.id)}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-brand-500"
              />
              <span className={statusColor(p.status)} style={{ fontSize: '10px' }}>
                {p.status === 'success' ? <CheckCircle2 size={12} /> : <XCircle size={12} />}
              </span>
              <span className="text-sm font-mono text-brand-600 dark:text-brand-400">#{p.id}</span>
              <span className="text-xs text-[var(--text-muted)]">{p.ref}</span>
              <span className="flex-1" />
              <span className="text-xs text-[var(--text-muted)]">{formatDate(p.created_at)}</span>
            </label>
          ))}
        </div>
      </div>

      {releases.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-lg font-semibold text-[var(--text-primary)]">Release Packages</h3>
          {releases.map(release => {
            const successCount = pipelines
              .filter(p => release.pipelineIds.includes(p.id) && p.status === 'success')
              .length
            const total = release.pipelineIds.length

            return (
              <div key={release.id} className="card">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Award size={20} className="text-brand-500" />
                    <div>
                      <h4 className="text-sm font-medium text-[var(--text-primary)]">
                        {release.name} <span className="text-[var(--text-muted)]">v{release.version}</span>
                      </h4>
                      <p className="text-xs text-[var(--text-muted)]">
                        {total} pipelines • {successCount} passed • {formatDate(release.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => exportRelease(release)} className="btn-secondary text-xs">
                      <Download size={14} /> Export HTML
                    </button>
                    <button onClick={() => deleteRelease(release.id)} className="btn-ghost text-xs text-red-500">
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
