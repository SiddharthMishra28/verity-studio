'use client'

import { useApp } from '@/components/ThemeProvider'
import { useState } from 'react'
import { Settings, Info } from 'lucide-react'

export default function SettingsPage() {
  const app = useApp()
  const [config] = useState({
    gitlabUrl: app.gitlabUrl,
    projectId: app.gitlabProjectId,
    branch: app.gitlabBranch,
    pollingInterval: app.pollingInterval.toString(),
    artifactPaths: app.artifactPaths,
    htmlReportPath: app.htmlReportPath,
    maxPipelines: app.maxPipelines.toString(),
    squashUrl: app.squashUrl,
    squashToken: app.squashToken,
    squashProjectId: app.squashProjectId,
    squashRootFolderId: app.squashRootFolderId,
  })

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-[var(--text-primary)]">Settings</h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Configure via <code className="bg-surface-2 px-1.5 py-0.5 rounded font-mono text-xs">.env.local</code> and rebuild to apply changes
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* GitLab Configuration */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
            <Settings size={18} className="text-[var(--text-secondary)]" />
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">
              GitLab Configuration
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="label">GitLab Base URL</label>
              <input
                type="url"
                value={config.gitlabUrl}
                className="input"
                disabled
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">
                NEXT_PUBLIC_GITLAB_URL
              </p>
            </div>

            <div>
              <label className="label">Project ID</label>
              <input
                type="text"
                value={config.projectId}
                className="input font-mono"
                disabled
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">
                NEXT_PUBLIC_GITLAB_PROJECT_ID
              </p>
            </div>

            <div>
              <label className="label">Default Branch</label>
              <input
                type="text"
                value={config.branch}
                className="input font-mono"
                disabled
              />
            </div>

            <div>
              <label className="label">Access Token</label>
              <div className="relative">
                <input
                  type="password"
                  value="••••••••••••••••"
                  className="input pr-10"
                  disabled
                />
                <Info
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Polling Interval (ms)</label>
                <input
                  type="number"
                  value={config.pollingInterval}
                  className="input"
                  disabled
                />
              </div>
              <div>
                <label className="label">Max Pipelines</label>
                <input
                  type="number"
                  value={config.maxPipelines}
                  className="input"
                  disabled
                />
              </div>
            </div>

            <div>
              <label className="label">Artifact Paths</label>
              <input
                type="text"
                value={config.artifactPaths}
                className="input font-mono text-xs"
                disabled
              />
            </div>

            <div>
              <label className="label">HTML Report Path</label>
              <input
                type="text"
                value={config.htmlReportPath}
                className="input font-mono text-xs"
                disabled
              />
            </div>
          </div>
        </div>

        {/* Squash TM Configuration */}
        <div className="card space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-[var(--border)]">
            <Settings size={18} className="text-[var(--text-secondary)]" />
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">
              Squash TM Configuration
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="label">Squash TM Base URL</label>
              <input
                type="url"
                value={config.squashUrl}
                className="input"
                disabled
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">
                NEXT_PUBLIC_SQUASH_URL
              </p>
            </div>

            <div>
              <label className="label">Project ID</label>
              <input
                type="text"
                value={config.squashProjectId}
                className="input font-mono"
                disabled
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">
                NEXT_PUBLIC_SQUASH_PROJECT_ID
              </p>
            </div>

            <div>
              <label className="label">Root Test Case Folder ID</label>
              <input
                type="text"
                value={config.squashRootFolderId}
                className="input font-mono"
                disabled
              />
              <p className="text-xs text-[var(--text-muted)] mt-1">
                NEXT_PUBLIC_SQUASH_ROOT_FOLDER_ID
              </p>
            </div>

            <div>
              <label className="label">API Token</label>
              <div className="relative">
                <input
                  type="password"
                  value="••••••••••••••••"
                  className="input pr-10"
                  disabled
                />
                <Info
                  size={14}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
