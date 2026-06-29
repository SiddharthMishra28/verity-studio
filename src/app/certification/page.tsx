'use client'

import { useState } from 'react'
import { useApp } from '@/components/ThemeProvider'
import { FlowSelection } from '@/components/certification/FlowSelection'
import { WorkflowGraph } from '@/components/certification/WorkflowGraph'
import { ProducerSelection } from '@/components/certification/ProducerSelection'
import { EventSelection } from '@/components/certification/EventSelection'
import { EventTemplateEditor } from '@/components/certification/EventTemplateEditor'
import { AssertionEditor } from '@/components/certification/AssertionEditor'
import { PipelineConfig } from '@/components/certification/PipelineConfig'
import { StepIndicator } from '@/components/certification/StepIndicator'
import { SquashTestPicker } from '@/components/squash/SquashTestPicker'
import { Link as LinkIcon } from 'lucide-react'

export interface CertificationState {
  flowId: string | null
  squashTestId: string
  squashTestCase: string
  producerId: string | null
  eventId: string | null
  template: string
  assertions: AssertionDef[]
  pipelineConfig: PipelineConfigState
  resolvedTemplateValues: Record<string, string>
}

export interface AssertionDef {
  id: string
  type: 'database' | 'rest' | 'db-to-rest'
  sourceJsonPath?: string
  table?: string
  column?: string
  transform?: string
  operator: string
  expectedValue: string
  endpoint?: string
  method?: string
  headers?: Record<string, string>
  jsonPath?: string
  sqlQuery?: string
}

export interface PipelineConfigState {
  environment: string
  branch: string
  executionName: string
  timeout: number
  enableProducer: boolean
  enableDbValidation: boolean
  enableRestValidation: boolean
  enableLogCollection: boolean
  apiEndpoint: string
  variables: Record<string, string>
}

function getStepsForFlow(flowId: string | null): string[] {
  switch (flowId) {
    case 'data-in':
      return ['Flow', 'Producer & Event', 'Template', 'DB Assertions', 'Test Report']
    case 'full-validation':
      return ['Flow', 'Producer & Event', 'Template', 'Assertions', 'Test Report']
    case 'data-out-rest':
      return ['Flow', 'API Config', 'DB → REST Mapping', 'Test Report']
    default:
      return ['Flow']
  }
}

export default function CertificationPage() {
  const { metadata, gitlabBranch } = useApp()
  const [currentStep, setCurrentStep] = useState(0)
  const [importKey, setImportKey] = useState(0)
  const [squashPickerOpen, setSquashPickerOpen] = useState(false)
  const [state, setState] = useState<CertificationState>({
    flowId: null,
    squashTestId: '',
    squashTestCase: '',
    producerId: null,
    eventId: null,
    template: '',
    assertions: [],
    resolvedTemplateValues: {},
    pipelineConfig: {
      environment: 'staging',
      branch: gitlabBranch,
      executionName: '',
      timeout: 300,
      enableProducer: true,
      enableDbValidation: true,
      enableRestValidation: true,
      enableLogCollection: true,
      apiEndpoint: '/api/v1',
      variables: {},
    },
  })

  const update = (partial: Partial<CertificationState>) => {
    setState(prev => ({ ...prev, ...partial }))
  }

  const selectedFlow = metadata.flows.find(f => f.id === state.flowId)
  const selectedProducer = metadata.producers.find(p => p.id === state.producerId)
  const selectedEvent = metadata.events.find(e => e.id === state.eventId)

  const availableEvents = state.producerId
    ? metadata.events.filter(e => e.producerId === state.producerId)
    : []

  const steps = getStepsForFlow(state.flowId)
  const lastStepIndex = steps.length - 1
  const isComplete = currentStep >= lastStepIndex

  const handleImportFlow = (json: string) => {
    try {
      const imported = JSON.parse(json)
      const squashId = imported.squashTestId || imported.metadata?.squashTestId || ''
      const squashCase = imported.squashTestCase || imported.metadata?.squashTestCase || ''
      const resolvedVals = imported.resolvedTemplateValues || imported.eventTemplate?.resolvedValues || {}
      const pip = imported.pipelineConfig || imported.pipeline || {}
      const stages = pip.stages || {}
      const mergedPipeline = {
        environment: pip.environment || 'staging',
        branch: pip.branch || 'main',
        executionName: pip.executionName || '',
        timeout: pip.timeout || 300,
        enableProducer: stages.producer ?? pip.enableProducer ?? true,
        enableDbValidation: stages.databaseValidation ?? pip.enableDbValidation ?? true,
        enableRestValidation: stages.restValidation ?? pip.enableRestValidation ?? true,
        enableLogCollection: stages.logCollection ?? pip.enableLogCollection ?? true,
        apiEndpoint: pip.apiEndpoint || '/api/v1',
        variables: pip.variables || {},
      }
      setState(prev => ({
        ...prev,
        flowId: imported.flowId || imported.metadata?.flowType || null,
        squashTestId: squashId,
        squashTestCase: squashCase,
        producerId: imported.producerId || imported.producer?.id || null,
        eventId: imported.eventId || imported.event?.id || null,
        template: imported.template || imported.eventTemplate?.raw || '',
        assertions: imported.assertions || imported.validation?.assertions || [],
        resolvedTemplateValues: resolvedVals,
        pipelineConfig: mergedPipeline,
      }))
      const flowId = imported.flowId || imported.metadata?.flowType || null
      if (flowId) {
        const idx = getStepsForFlow(flowId).indexOf('Test Report')
        setCurrentStep(idx >= 0 ? idx : 1)
      }
      setImportKey(k => k + 1)
    } catch {
      alert('Invalid JSON file')
    }
  }

  const handleExportFlow = () => {
    const data = {
      $schema: './flow-schema.json',
      $version: '1.0.0',
      metadata: {
        flowType: state.flowId,
        squashTestId: state.squashTestId,
        squashTestCase: state.squashTestCase,
        exportedAt: new Date().toISOString(),
        exportedBy: 'Verity Studio',
      },
      producer: state.producerId ? {
        id: state.producerId,
        name: selectedProducer?.name || '',
        kafkaTopic: selectedProducer?.kafkaTopic || '',
      } : undefined,
      event: state.eventId ? {
        id: state.eventId,
        version: selectedEvent?.version || '',
        category: selectedEvent?.category || '',
      } : undefined,
      eventTemplate: {
        raw: state.template,
        resolvedValues: state.resolvedTemplateValues,
      },
      validation: {
        type: state.flowId === 'data-out-rest' ? 'db-to-rest' : state.flowId === 'full-validation' ? 'full' : 'database',
        assertions: state.assertions,
      },
      pipeline: {
        environment: state.pipelineConfig.environment,
        branch: state.pipelineConfig.branch,
        executionName: state.pipelineConfig.executionName,
        timeout: state.pipelineConfig.timeout,
        stages: {
          producer: state.pipelineConfig.enableProducer,
          databaseValidation: state.pipelineConfig.enableDbValidation,
          restValidation: state.pipelineConfig.enableRestValidation,
          logCollection: state.pipelineConfig.enableLogCollection,
        },
        apiEndpoint: state.pipelineConfig.apiEndpoint,
        variables: state.pipelineConfig.variables,
      },
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `flow-${state.flowId || 'untitled'}-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const hasFlowSelected = state.flowId !== null
  const showConfigPanels = hasFlowSelected

  const renderConfigPanels = () => {
    if (!hasFlowSelected) return null

    switch (state.flowId) {
      case 'data-in':
        return renderDataInPanels()
      case 'full-validation':
        return renderFullValidationPanels()
      case 'data-out-rest':
        return renderDataOutPanels()
      default:
        return null
    }
  }

  const renderDataInPanels = () => (
    <div className="space-y-6">
      <WorkflowGraph flow={selectedFlow!} state={state} />

      {currentStep >= 1 && (
        <div className="card">
          <h2 className="text-sm font-medium text-[var(--text-secondary)] mb-4">
            Producer & Event
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProducerSelection
              producers={metadata.producers}
              selected={state.producerId}
              onSelect={id => update({ producerId: id, eventId: null })}
            />
            <EventSelection
              events={availableEvents}
              selected={state.eventId}
              onSelect={id => {
                update({ eventId: id })
                if (currentStep < 2) setCurrentStep(2)
              }}
              disabled={!state.producerId}
            />
          </div>
          {state.producerId && state.eventId && (
            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>
                {selectedProducer?.name} → <span className="font-mono">{selectedEvent?.id}</span>
              </span>
              <button
                onClick={() => setCurrentStep(2)}
                className="text-brand-600 dark:text-brand-400 hover:underline"
              >
                Edit template →
              </button>
            </div>
          )}
        </div>
      )}

      {currentStep >= 2 && state.eventId && (
        <EventTemplateEditor
          eventId={state.eventId}
          template={state.template}
          onChange={t => update({ template: t })}
          onResolvedValues={vals => update({ resolvedTemplateValues: vals })}
          onContinue={() => setCurrentStep(3)}
        />
      )}

      {currentStep >= 3 && (
        <AssertionEditor
          flowId={state.flowId!}
          assertions={state.assertions}
          template={state.template}
          resolvedTemplateValues={state.resolvedTemplateValues}
          onChange={a => update({ assertions: a })}
          onContinue={() => setCurrentStep(4)}
        />
      )}
    </div>
  )

  const renderFullValidationPanels = () => (
    <div className="space-y-6">
      <WorkflowGraph flow={selectedFlow!} state={state} />

      {currentStep >= 1 && (
        <div className="card">
          <h2 className="text-sm font-medium text-[var(--text-secondary)] mb-4">
            Producer & Event
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ProducerSelection
              producers={metadata.producers}
              selected={state.producerId}
              onSelect={id => update({ producerId: id, eventId: null })}
            />
            <EventSelection
              events={availableEvents}
              selected={state.eventId}
              onSelect={id => {
                update({ eventId: id })
                if (currentStep < 2) setCurrentStep(2)
              }}
              disabled={!state.producerId}
            />
          </div>
          {state.producerId && state.eventId && (
            <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>
                {selectedProducer?.name} → <span className="font-mono">{selectedEvent?.id}</span>
              </span>
              <button
                onClick={() => setCurrentStep(2)}
                className="text-brand-600 dark:text-brand-400 hover:underline"
              >
                Edit template →
              </button>
            </div>
          )}
        </div>
      )}

      {currentStep >= 2 && state.eventId && (
        <EventTemplateEditor
          eventId={state.eventId}
          template={state.template}
          onChange={t => update({ template: t })}
          onResolvedValues={vals => update({ resolvedTemplateValues: vals })}
          onContinue={() => setCurrentStep(3)}
        />
      )}

      {currentStep >= 3 && (
        <AssertionEditor
          flowId={state.flowId!}
          assertions={state.assertions}
          template={state.template}
          resolvedTemplateValues={state.resolvedTemplateValues}
          onChange={a => update({ assertions: a })}
          onContinue={() => setCurrentStep(4)}
        />
      )}
    </div>
  )

  const renderDataOutPanels = () => (
    <div className="space-y-6">
      <WorkflowGraph flow={selectedFlow!} state={state} />

      {currentStep >= 1 && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">
              API Endpoint Configuration
            </h2>
            <button
              onClick={() => setCurrentStep(2)}
              className="btn-primary text-xs"
            >
              Continue →
            </button>
          </div>
          <p className="text-xs text-[var(--text-muted)] mb-3">
            Single API endpoint called per run. All DB-to-REST mappings below validate against this response.
          </p>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="label">Method</label>
              <select
                value={state.pipelineConfig.apiEndpoint ? (state.pipelineConfig.variables['API_METHOD'] || 'GET') : 'GET'}
                onChange={e => update({
                  pipelineConfig: { ...state.pipelineConfig, variables: { ...state.pipelineConfig.variables, API_METHOD: e.target.value } }
                })}
                className="input"
              >
                {['GET', 'POST', 'PUT', 'PATCH'].map(m => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className="label">Endpoint Path</label>
              <input
                type="text"
                value={state.pipelineConfig.apiEndpoint}
                onChange={e => update({
                  pipelineConfig: { ...state.pipelineConfig, apiEndpoint: e.target.value }
                })}
                className="input font-mono text-xs"
                placeholder="/api/v1/orders/{orderId}"
              />
            </div>
          </div>
        </div>
      )}

      {currentStep >= 2 && (
        <AssertionEditor
          flowId={state.flowId!}
          assertions={state.assertions}
          apiEndpoint={state.pipelineConfig.apiEndpoint}
          onChange={a => update({ assertions: a })}
          onContinue={() => setCurrentStep(3)}
        />
      )}
    </div>
  )

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[var(--text-primary)]">New Flow</h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Configure and run a validation pipeline
          </p>
        </div>
        <div className="flex items-center gap-2">
            <button onClick={() => {
              const input = document.createElement('input')
              input.type = 'file'
              input.accept = '.json'
              input.onchange = (e) => {
                const file = (e.target as HTMLInputElement).files?.[0]
                if (file) {
                  const reader = new FileReader()
                  reader.onload = (ev) => handleImportFlow(ev.target?.result as string)
                  reader.readAsText(file)
                }
              }
              input.click()
            }} className="btn-ghost text-xs">
              Import Flow
            </button>
            <button onClick={handleExportFlow} className="btn-ghost text-xs">
              Export Flow
            </button>
          </div>
      </div>

      {hasFlowSelected && <StepIndicator steps={steps} current={currentStep} />}

      <FlowSelection
        flows={metadata.flows}
        selected={state.flowId}
        onSelect={id => {
          update({ flowId: id, producerId: null, eventId: null, assertions: [], template: '' })
          setCurrentStep(1)
        }}
      />

      {hasFlowSelected && (
        <div className="card">
          <div className="flex items-center gap-3 mb-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1">
              <div>
                <label className="label">Squash Test Id</label>
                <input
                  type="text"
                  value={state.squashTestId}
                  onChange={e => update({ squashTestId: e.target.value })}
                  className="input font-mono text-xs"
                  placeholder="e.g. 5055"
                />
              </div>
              <div>
                <label className="label">Squash Test Case</label>
                <input
                  type="text"
                  value={state.squashTestCase}
                  onChange={e => update({ squashTestCase: e.target.value })}
                  className="input font-mono text-xs"
                  placeholder="e.g. Cannot create an account when GDPR not checked"
                />
              </div>
            </div>
            <button
              onClick={() => setSquashPickerOpen(true)}
              className="btn-secondary text-xs flex items-center gap-1.5 mt-5 flex-shrink-0"
            >
              <LinkIcon size={14} />
              Link Squash Test
            </button>
          </div>
        </div>
      )}

      <SquashTestPicker
        open={squashPickerOpen}
        onClose={() => setSquashPickerOpen(false)}
        selectedTestId={state.squashTestId ? parseInt(state.squashTestId, 10) : null}
        onSelect={tc => {
          update({
            squashTestId: String(tc.id),
            squashTestCase: tc.name,
          })
        }}
      />

      <div key={`config-${importKey}`}>
        {renderConfigPanels()}
      </div>

      {showConfigPanels && (
        <div className="border-t border-[var(--border)] pt-6 space-y-6">
          <div className="card">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
              <SummaryRow label="Flow" value={selectedFlow?.name || '—'} />
              {state.flowId !== 'data-out-rest' && (
                <SummaryRow label="Producer" value={selectedProducer?.name || '—'} />
              )}
              {state.flowId !== 'data-out-rest' && (
                <SummaryRow label="Event" value={selectedEvent?.id || '—'} />
              )}
              <SummaryRow label="Assertions" value={`${state.assertions.length} configured`} />
              <SummaryRow label="Branch" value={state.pipelineConfig.branch || '—'} />
            </div>
          </div>

          <PipelineConfig
            config={state.pipelineConfig}
            onChange={c => update({ pipelineConfig: c })}
            state={state}
            flow={selectedFlow!}
            producer={selectedProducer}
            event={selectedEvent}
          />
        </div>
      )}
    </div>
  )
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <span className="text-xs text-[var(--text-muted)]">{label}</span>
      <span className="text-sm text-[var(--text-primary)] font-medium">{value}</span>
    </div>
  )
}
