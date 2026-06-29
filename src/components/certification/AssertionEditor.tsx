'use client'

import { useState } from 'react'
import { AssertionDef } from '@/app/certification/page'
import {
  Plus,
  Trash2,
  ChevronRight,
  Database,
  Globe,
  Code,
  Link2,
} from 'lucide-react'
import { getExpressionDescriptions } from '@/lib/expressions'

const dbOperators = [
  'Equals', 'Contains', 'Regex', 'Exists', 'Not Exists',
  'Greater Than', 'Less Than', 'Between', 'Null', 'Not Null',
]

const restOperators = [
  'Equals', 'Contains', 'Exists', 'Regex', 'Array Length',
  'JSON Schema', 'Status Code', 'Response Time',
]

const transforms = [
  { value: '', label: 'None (direct comparison)' },
  { value: 'LEN', label: 'Length (string)' },
  { value: 'ROUND:0', label: 'Round (0 decimals)' },
  { value: 'ROUND:2', label: 'Round (2 decimals)' },
  { value: 'LOWER', label: 'Lowercase' },
  { value: 'UPPER', label: 'Uppercase' },
  { value: 'TRIM', label: 'Trim whitespace' },
  { value: 'EPOCH', label: 'To Epoch millis' },
  { value: 'ISO_DATE', label: 'To ISO date (YYYY-MM-DD)' },
  { value: 'TRUNCATE:10', label: 'Truncate to 10 chars' },
  { value: 'TZ_CONVERT:UTC:America/New_York', label: 'TZ: UTC → Eastern' },
  { value: 'TZ_CONVERT:UTC:Europe/London', label: 'TZ: UTC → London' },
  { value: 'TZ_CONVERT:UTC:Asia/Tokyo', label: 'TZ: UTC → Tokyo' },
]

interface AssertionEditorProps {
  flowId: string
  assertions: AssertionDef[]
  template?: string
  resolvedTemplateValues?: Record<string, string>
  apiEndpoint?: string
  onChange: (a: AssertionDef[]) => void
  onContinue: () => void
}

export function AssertionEditor({
  flowId,
  assertions,
  template,
  resolvedTemplateValues = {},
  apiEndpoint = '/api/v1',
  onChange,
  onContinue,
}: AssertionEditorProps) {
  const [advancedMode, setAdvancedMode] = useState(false)
  const expressions = getExpressionDescriptions()

  const isDataIn = flowId === 'data-in'
  const isFullValidation = flowId === 'full-validation'
  const isDataOut = flowId === 'data-out-rest'
  const operators = isDataIn ? dbOperators : restOperators

  const addAssertion = (type: AssertionDef['type']) => {
    const newAssertion: AssertionDef = {
      id: `assert-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      operator: operators[0],
      expectedValue: '',
      ...(type === 'database'
        ? { table: '', column: '', sourceJsonPath: '$.' }
        : type === 'rest'
        ? { endpoint: '', method: 'GET', jsonPath: '$.' }
        : { sourceJsonPath: '$.', jsonPath: '$.' }),
    }
    onChange([...assertions, newAssertion])
  }

  const updateAssertion = (id: string, partial: Partial<AssertionDef>) => {
    onChange(assertions.map(a => (a.id === id ? { ...a, ...partial } : a)))
  }

  const removeAssertion = (id: string) => {
    onChange(assertions.filter(a => a.id !== id))
  }

  const dbAssertions = assertions.filter(a => a.type === 'database')
  const restAssertions = assertions.filter(a => a.type === 'rest' || a.type === 'db-to-rest')

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          {isDataIn && 'Database Assertions'}
          {isFullValidation && 'Validation Assertions'}
          {isDataOut && 'Database → REST API Mapping'}
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setAdvancedMode(!advancedMode)}
            className="btn-ghost text-xs"
          >
            <Code size={14} />
            {advancedMode ? 'Simple' : 'Advanced'} Mode
          </button>
          <button onClick={onContinue} className="btn-primary">
            Continue <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {template && (
        <div className="card bg-surface-0 border-dashed">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-xs text-[var(--text-muted)] mb-1">
                Reference generated event attributes using{' '}
                <code className="text-brand-600 dark:text-brand-400 font-mono">${'{ref:json.path}'}</code> syntax.
              </p>
              <p className="text-xs text-[var(--text-muted)]">
                Example: <code className="text-brand-600 dark:text-brand-400 font-mono">${'{ref:data.orderId}'}</code> resolves to the
                value generated at <code className="font-mono">data.orderId</code> in the template during this run.
              </p>
            </div>
            {Object.keys(resolvedTemplateValues).length > 0 && (
              <button
                type="button"
                className="btn-ghost text-[10px] flex-shrink-0"
                onClick={(e) => {
                  const el = (e.currentTarget as HTMLElement).nextElementSibling
                  if (el) el.classList.toggle('hidden')
                }}
              >
                Show Generated Values
              </button>
            )}
          </div>
          {Object.keys(resolvedTemplateValues).length > 0 && (
            <div className="hidden mt-3 max-h-40 overflow-y-auto scrollbar-thin bg-surface-2 rounded-lg p-3">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
                {Object.entries(resolvedTemplateValues).map(([path, value]) => (
                  <div key={path} className="text-[10px] font-mono">
                    <span className="text-brand-600 dark:text-brand-400">${'{ref:' + path + '}'}</span>
                    <span className="text-[var(--text-muted)]"> → </span>
                    <span className="text-[var(--text-secondary)]">{value.length > 30 ? value.slice(0, 30) + '…' : value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* DATA-IN: Database Assertions only */}
      {isDataIn && (
        <div className="space-y-3">
          {dbAssertions.map((assertion, index) => (
            <div key={assertion.id} className="card">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-2">
                  <Database size={12} /> DB Assertion {index + 1}
                </span>
                <button
                  onClick={() => removeAssertion(assertion.id)}
                  className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>

              <DataInAssertionRow
                assertion={assertion}
                operators={operators}
                advanced={advancedMode}
                onChange={partial => updateAssertion(assertion.id, partial)}
              />
            </div>
          ))}

          <button onClick={() => addAssertion('database')} className="btn-secondary w-full">
            <Plus size={14} /> Add Database Assertion
          </button>
        </div>
      )}

      {/* FULL-VALIDATION: Both DB + REST */}
      {isFullValidation && (
        <div className="space-y-6">
          <div className="space-y-3">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-2">
              <Database size={14} /> Database Assertions
            </h3>
            {dbAssertions.map((assertion, index) => (
              <div key={assertion.id} className="card">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-2">
                    <Database size={12} /> DB Assertion {index + 1}
                  </span>
                  <button
                    onClick={() => removeAssertion(assertion.id)}
                    className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <DataInAssertionRow
                  assertion={assertion}
                  operators={dbOperators}
                  advanced={advancedMode}
                  onChange={partial => updateAssertion(assertion.id, partial)}
                />
              </div>
            ))}
            <button onClick={() => addAssertion('database')} className="btn-secondary w-full">
              <Plus size={14} /> Add Database Assertion
            </button>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-medium text-[var(--text-secondary)] flex items-center gap-2">
              <Globe size={14} /> REST Response Assertions
            </h3>
            {restAssertions.map((assertion, index) => (
              <div key={assertion.id} className="card">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-2">
                    <Globe size={12} /> REST Assertion {index + 1}
                  </span>
                  <button
                    onClick={() => removeAssertion(assertion.id)}
                    className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <RestAssertionRow
                  assertion={assertion}
                  operators={restOperators}
                  onChange={partial => updateAssertion(assertion.id, partial)}
                />
              </div>
            ))}
            <button onClick={() => addAssertion('rest')} className="btn-secondary w-full">
              <Plus size={14} /> Add REST Assertion
            </button>
          </div>
        </div>
      )}

      {/* DATA-OUT: DB-to-REST mapping */}
      {isDataOut && (
        <div className="space-y-3">
          {assertions.map((assertion, index) => (
            <DataOutMappingCard
              key={assertion.id}
              assertion={assertion}
              index={index}
              onUpdate={(partial) => updateAssertion(assertion.id, partial)}
              onRemove={() => removeAssertion(assertion.id)}
            />
          ))}

          <button onClick={() => addAssertion('db-to-rest')} className="btn-secondary w-full">
            <Plus size={14} /> Add DB → REST Mapping
          </button>
        </div>
      )}

      <ExpressionReference expressions={expressions} />
    </div>
  )
}

function DataInAssertionRow({
  assertion,
  operators,
  advanced,
  onChange,
}: {
  assertion: AssertionDef
  operators: string[]
  advanced: boolean
  onChange: (p: Partial<AssertionDef>) => void
}) {
  if (advanced) {
    return (
      <div className="space-y-3">
        <div>
          <label className="label">SQL Query</label>
          <textarea
            value={assertion.sqlQuery || ''}
            onChange={e => onChange({ sqlQuery: e.target.value })}
            className="input font-mono text-xs h-24 resize-y"
            placeholder="SELECT COUNT(*) FROM orders WHERE status = 'COMPLETED' AND customer_id = '${{ref:data.customerId}}'"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Operator</label>
            <select
              value={assertion.operator}
              onChange={e => onChange({ operator: e.target.value })}
              className="input"
            >
              {operators.map(op => (
                <option key={op} value={op}>{op}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Expected Value</label>
            <input
              type="text"
              value={assertion.expectedValue}
              onChange={e => onChange({ expectedValue: e.target.value })}
              className="input font-mono text-xs"
              placeholder="${{ref:data.orderId}} or literal value"
            />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div>
          <label className="label">Event JSONPath (Source)</label>
          <input
            type="text"
            value={assertion.sourceJsonPath || ''}
            onChange={e => onChange({ sourceJsonPath: e.target.value })}
            className="input font-mono text-xs"
            placeholder="$.data.orderId"
          />
        </div>
        <div>
          <label className="label">DB Table.Column (Target)</label>
          <div className="flex gap-1">
            <input
              type="text"
              value={assertion.table || ''}
              onChange={e => onChange({ table: e.target.value })}
              className="input font-mono text-xs"
              placeholder="orders"
            />
            <input
              type="text"
              value={assertion.column || ''}
              onChange={e => onChange({ column: e.target.value })}
              className="input font-mono text-xs"
              placeholder="id"
            />
          </div>
        </div>
        <div>
          <label className="label">Transform</label>
          <select
            value={assertion.transform || ''}
            onChange={e => onChange({ transform: e.target.value })}
            className="input text-xs"
          >
            {transforms.map(t => (
              <option key={t.value} value={t.value}>{t.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Operator</label>
          <select
            value={assertion.operator}
            onChange={e => onChange({ operator: e.target.value })}
            className="input"
          >
            {operators.map(op => (
              <option key={op} value={op}>{op}</option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="label">Expected Value (or reference to event attribute)</label>
        <input
          type="text"
          value={assertion.expectedValue}
          onChange={e => onChange({ expectedValue: e.target.value })}
          className="input font-mono text-xs"
          placeholder="${{ref:data.orderId}} for dynamic, or COMPLETED for literal"
        />
      </div>
    </div>
  )
}

function RestAssertionRow({
  assertion,
  operators,
  onChange,
}: {
  assertion: AssertionDef
  operators: string[]
  onChange: (p: Partial<AssertionDef>) => void
}) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="label">Endpoint</label>
          <input
            type="text"
            value={assertion.endpoint || ''}
            onChange={e => onChange({ endpoint: e.target.value })}
            className="input font-mono text-xs"
            placeholder="/api/v1/orders/{orderId}"
          />
        </div>
        <div>
          <label className="label">Method</label>
          <select
            value={assertion.method || 'GET'}
            onChange={e => onChange({ method: e.target.value })}
            className="input"
          >
            {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map(m => (
              <option key={m} value={m}>{m}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">JSONPath</label>
          <input
            type="text"
            value={assertion.jsonPath || ''}
            onChange={e => onChange({ jsonPath: e.target.value })}
            className="input font-mono text-xs"
            placeholder="$.status"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="label">Operator</label>
          <select
            value={assertion.operator}
            onChange={e => onChange({ operator: e.target.value })}
            className="input"
          >
            {operators.map(op => (
              <option key={op} value={op}>{op}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Expected Value</label>
          <input
            type="text"
            value={assertion.expectedValue}
            onChange={e => onChange({ expectedValue: e.target.value })}
            className="input font-mono text-xs"
            placeholder="${{ref:data.status}} or literal"
          />
        </div>
      </div>
    </div>
  )
}

function DataOutMappingCard({
  assertion,
  index,
  onUpdate,
  onRemove,
}: {
  assertion: AssertionDef
  index: number
  onUpdate: (p: Partial<AssertionDef>) => void
  onRemove: () => void
}) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-medium text-[var(--text-muted)] flex items-center gap-2">
          <Link2 size={12} /> Mapping {index + 1}
        </span>
        <button
          onClick={onRemove}
          className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
        >
          <Trash2 size={14} />
        </button>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="label flex items-center gap-1">
              <Database size={10} /> Source (Database)
            </label>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                value={assertion.table || ''}
                onChange={e => onUpdate({ table: e.target.value })}
                className="input font-mono text-xs"
                placeholder="Table"
              />
              <input
                type="text"
                value={assertion.column || ''}
                onChange={e => onUpdate({ column: e.target.value })}
                className="input font-mono text-xs"
                placeholder="Column"
              />
              <select
                value={assertion.transform || ''}
                onChange={e => onUpdate({ transform: e.target.value })}
                className="input text-xs"
              >
                {transforms.map(t => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="label flex items-center gap-1">
              <Globe size={10} /> Target (API Response)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={assertion.jsonPath || ''}
                onChange={e => onUpdate({ jsonPath: e.target.value })}
                className="input font-mono text-xs"
                placeholder="$.responseField"
              />
              <select
                value={assertion.operator}
                onChange={e => onUpdate({ operator: e.target.value })}
                className="input text-xs"
              >
                {dbOperators.map(op => (
                  <option key={op} value={op}>{op}</option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <div>
          <label className="label">Expected Value Override (optional)</label>
          <input
            type="text"
            value={assertion.expectedValue}
            onChange={e => onUpdate({ expectedValue: e.target.value })}
            className="input font-mono text-xs"
            placeholder="Leave empty to compare DB value vs API response value directly"
          />
        </div>
      </div>
    </div>
  )
}

function ExpressionReference({ expressions }: { expressions: ReturnType<typeof getExpressionDescriptions> }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="card bg-surface-0">
      <button onClick={() => setOpen(!open)} className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
        <Code size={14} /> Available Expressions & References
        <span className="text-[var(--text-muted)]">{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-1 max-h-48 overflow-y-auto scrollbar-thin">
          {expressions.map(exp => (
            <div key={exp.name} className="text-xs p-1.5 rounded bg-surface-2">
              <code className="text-brand-600 dark:text-brand-400 font-mono text-[10px]">
                {exp.syntax}
              </code>
              <span className="text-[var(--text-muted)] ml-1">{exp.description}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
