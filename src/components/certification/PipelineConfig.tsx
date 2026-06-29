'use client'

import { useState } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { resolveExpressions } from '@/lib/expressions'
import { PipelineConfigState } from '@/app/certification/page'
import {
  Play,
  ChevronDown,
  ChevronUp,
  Loader2,
  CheckCircle2,
  AlertCircle,
  XCircle,
} from 'lucide-react'

interface ValidationRule {
  field: string
  message: string
}

function validate(
  config: PipelineConfigState,
  state: { template: string; assertions: unknown[] },
  flow: { id: string },
  producer: { id: string } | undefined,
  event: { id: string } | undefined,
): ValidationRule[] {
  const errors: ValidationRule[] = []

  if (!config.branch?.trim()) {
    errors.push({ field: 'branch', message: 'Git branch is required' })
  }

  if (!config.executionName?.trim()) {
    errors.push({ field: 'executionName', message: 'Execution name is required' })
  }

  if (flow.id !== 'data-out-rest') {
    if (!producer?.id) {
      errors.push({ field: 'producer', message: 'Select a producer' })
    }
    if (!event?.id) {
      errors.push({ field: 'event', message: 'Select an event' })
    }
  }

  if (flow.id !== 'data-out-rest' && !state.template?.trim()) {
    errors.push({ field: 'template', message: 'Event template is required' })
  }

  if (state.assertions.length === 0) {
    errors.push({ field: 'assertions', message: 'Add at least one assertion' })
  }

  return errors
}

export function PipelineConfig({
  config,
  onChange,
  state,
  flow,
  producer,
  event,
}: {
  config: PipelineConfigState
  onChange: (c: PipelineConfigState) => void
  state: { template: string; assertions: unknown[] }
  flow: { id: string; name: string }
  producer: { id: string; name: string; kafkaTopic: string } | undefined
  event: { id: string; version: string } | undefined
}) {
  const { gitlabUrl, gitlabProjectId } = useApp()
  const [expanded, setExpanded] = useState(true)
  const [running, setRunning] = useState(false)
  const [result, setResult] = useState<{ success: boolean; pipelineId?: number; projectId?: string; error?: string } | null>(null)
  const [validationErrors, setValidationErrors] = useState<ValidationRule[]>([])

  const handleRun = async () => {
    setResult(null)

    const errors = validate(config, state, flow, producer, event)
    setValidationErrors(errors)
    if (errors.length > 0) return

    try {
      setRunning(true)

      const resolvedTemplate = resolveExpressions(state.template)

      const payload = {
        flowId: flow.id,
        flowName: flow.name,
        producerId: producer?.id || '',
        producerTopic: producer?.kafkaTopic || '',
        eventId: event?.id || '',
        eventVersion: event?.version || '',
        eventTemplate: resolvedTemplate,
        assertions: state.assertions,
        environment: config.environment,
        executionName: config.executionName,
        timeout: config.timeout,
        stages: {
          producer: config.enableProducer,
          databaseValidation: config.enableDbValidation,
          restValidation: config.enableRestValidation,
          logCollection: config.enableLogCollection,
        },
        apiEndpoint: config.apiEndpoint,
        variables: config.variables,
      }

      const res = await fetch('/api/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branch: config.branch,
          variables: { TEST_RUN_CONFIG: JSON.stringify(payload) },
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Pipeline trigger failed')
      }

      setResult({ success: true, pipelineId: data.id, projectId: data.project_id })
      setValidationErrors([])
    } catch (err) {
      setResult({ success: false, error: err instanceof Error ? err.message : 'Pipeline trigger failed' })
    } finally {
      setRunning(false)
    }
  }

  const hasValidationErrors = validationErrors.length > 0

  return (
    <div className="card sticky top-6">
      <button
        onClick={() => setExpanded(!expanded)}
        className="flex items-center justify-between w-full"
      >
        <h3 className="text-sm font-medium text-[var(--text-secondary)]">Pipeline Configuration</h3>
        {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>

      {expanded && (
        <div className="mt-4 space-y-4">
          <div>
            <label className="label">Environment</label>
            <select
              value={config.environment}
              onChange={e => onChange({ ...config, environment: e.target.value })}
              className="input"
            >
              {['development', 'staging', 'production'].map(env => (
                <option key={env} value={env}>{env}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="label">Git Branch <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={config.branch}
              onChange={e => onChange({ ...config, branch: e.target.value })}
              className={`input font-mono text-xs ${validationErrors.some(e => e.field === 'branch') ? 'border-red-500 focus:ring-red-500' : ''}`}
              placeholder="e.g. main, feature/my-branch"
            />
          </div>

          <div>
            <label className="label">Execution Name <span className="text-red-500">*</span></label>
            <input
              type="text"
              value={config.executionName}
              onChange={e => onChange({ ...config, executionName: e.target.value })}
              className={`input ${validationErrors.some(e => e.field === 'executionName') ? 'border-red-500 focus:ring-red-500' : ''}`}
              placeholder={`exec-${Date.now()}`}
            />
          </div>

          <div>
            <label className="label">Timeout (seconds)</label>
            <input
              type="number"
              value={config.timeout}
              onChange={e => onChange({ ...config, timeout: parseInt(e.target.value) || 300 })}
              className="input"
              min={60}
              max={3600}
            />
          </div>

          <div className="space-y-2">
            <label className="label">Pipeline Stages</label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableProducer}
                onChange={e => onChange({ ...config, enableProducer: e.target.checked })}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm text-[var(--text-secondary)]">Producer</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableDbValidation}
                onChange={e => onChange({ ...config, enableDbValidation: e.target.checked })}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm text-[var(--text-secondary)]">Database Validation</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableRestValidation}
                onChange={e => onChange({ ...config, enableRestValidation: e.target.checked })}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm text-[var(--text-secondary)]">REST Validation</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.enableLogCollection}
                onChange={e => onChange({ ...config, enableLogCollection: e.target.checked })}
                className="rounded border-[var(--border)] text-brand-600 focus:ring-brand-500"
              />
              <span className="text-sm text-[var(--text-secondary)]">Log Collection</span>
            </label>
          </div>

          {hasValidationErrors && (
            <div className="p-3 rounded-lg bg-red-50 dark:bg-red-900/10 border border-red-200 dark:border-red-800">
              <div className="flex items-center gap-2 mb-2">
                <AlertCircle size={14} className="text-red-600 dark:text-red-400" />
                <span className="text-xs font-medium text-red-700 dark:text-red-400">
                  Please fix {validationErrors.length} validation {validationErrors.length === 1 ? 'error' : 'errors'}
                </span>
              </div>
              <ul className="space-y-1">
                {validationErrors.map((err, i) => (
                  <li key={i} className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
                    <XCircle size={10} className="flex-shrink-0" />
                    {err.message}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result && (
            <div
              className={`p-3 rounded-lg text-sm ${
                result.success
                  ? 'bg-emerald-50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-red-50 dark:bg-red-900/10 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-800'
              }`}
            >
              <div className="flex items-center gap-2">
                {result.success ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {result.success ? (
                  <span>
                    Pipeline #{result.pipelineId} triggered!{' '}
                    <a
                      href={`${gitlabUrl}/${result.projectId || gitlabProjectId}/-/pipelines/${result.pipelineId}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      View in GitLab
                    </a>
                  </span>
                ) : (
                  <span>{result.error}</span>
                )}
              </div>
            </div>
          )}

          <button
            onClick={handleRun}
            disabled={running || !config.branch}
            className="btn-primary w-full"
          >
            {running ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Triggering Pipeline...
              </>
            ) : (
              <>
                <Play size={16} />
                Run Pipeline
              </>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
