'use client'

import { useState, useEffect, useCallback } from 'react'
import dynamic from 'next/dynamic'
import { useApp } from '@/components/ThemeProvider'
import { previewTemplate, resolveExpressions, getExpressionDescriptions } from '@/lib/expressions'
import {
  Check,
  Sparkles,
  Eye,
  EyeOff,
  Upload,
  Download,
  RotateCcw,
  ChevronRight,
  Info,
} from 'lucide-react'

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false })

export function EventTemplateEditor({
  eventId,
  template,
  onChange,
  onResolvedValues,
  onContinue,
}: {
  eventId: string
  template: string
  onChange: (t: string) => void
  onResolvedValues?: (values: Record<string, string>) => void
  onContinue: () => void
}) {
  const { metadata } = useApp()
  const [preview, setPreview] = useState(false)
  const [previewResult, setPreviewResult] = useState('')
  const [showExpressions, setShowExpressions] = useState(false)
  const [localTemplate, setLocalTemplate] = useState(template)

  const event = metadata.events.find(e => e.id === eventId)

  useEffect(() => {
    if (!localTemplate && event) {
      const templateKey = event.templateRef.replace('.json', '')
      const templateContent = metadata.templates[templateKey]
      if (templateContent) {
        setLocalTemplate(templateContent)
        onChange(templateContent)
      } else {
        const empty = JSON.stringify({ eventId: `\${{UUID}}`, eventType: eventId.toUpperCase().replace(/-/g, '_') }, null, 2)
        setLocalTemplate(empty)
        onChange(empty)
      }
    }
  }, [eventId, event, metadata.templates])

  const handlePreview = useCallback(() => {
    const resolved = resolveExpressions(localTemplate)
    setPreviewResult(resolved)
    setPreview(true)

    try {
      const parsed = JSON.parse(resolved)
      const flatValues: Record<string, string> = {}
      const flatten = (obj: unknown, prefix: string) => {
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          for (const [key, val] of Object.entries(obj as Record<string, unknown>)) {
            flatten(val, prefix ? `${prefix}.${key}` : key)
          }
        } else {
          flatValues[prefix] = String(obj ?? '')
        }
      }
      flatten(parsed, '')
      onResolvedValues?.(flatValues)
    } catch {
      onResolvedValues?.({})
    }
  }, [localTemplate, onResolvedValues])

  const handleValidate = useCallback(() => {
    try {
      JSON.parse(localTemplate)
      alert('JSON is valid!')
    } catch (e) {
      alert(`Invalid JSON: ${(e as Error).message}`)
    }
  }, [localTemplate])

  const handleBeautify = useCallback(() => {
    try {
      const parsed = JSON.parse(localTemplate)
      const beautified = JSON.stringify(parsed, null, 2)
      setLocalTemplate(beautified)
      onChange(beautified)
    } catch {
      // ignore if invalid
    }
  }, [localTemplate, onChange])

  const handleImport = useCallback(() => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (file) {
        const reader = new FileReader()
        reader.onload = (ev) => {
          const content = ev.target?.result as string
          setLocalTemplate(content)
          onChange(content)
        }
        reader.readAsText(file)
      }
    }
    input.click()
  }, [onChange])

  const handleExport = useCallback(() => {
    const blob = new Blob([localTemplate], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${eventId}-template.json`
    a.click()
    URL.revokeObjectURL(url)
  }, [localTemplate, eventId])

  const handleReset = useCallback(() => {
    if (event) {
      const templateKey = event.templateRef.replace('.json', '')
      const templateContent = metadata.templates[templateKey]
      if (templateContent) {
        setLocalTemplate(templateContent)
        onChange(templateContent)
      }
    }
  }, [event, onChange, metadata.templates])

  const expressions = getExpressionDescriptions()

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">
          Event Template
          <span className="text-sm font-normal text-[var(--text-muted)] ml-2">{eventId}</span>
        </h2>
        <button onClick={onContinue} className="btn-primary">
          Continue <ChevronRight size={14} />
        </button>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--border)] bg-surface-1 flex-wrap">
          <button onClick={handleValidate} className="btn-ghost text-xs">
            <Check size={14} /> Validate
          </button>
          <button onClick={handleBeautify} className="btn-ghost text-xs">
            <Sparkles size={14} /> Beautify
          </button>
          <button
            onClick={() => {
              if (preview) {
                setPreview(false)
              } else {
                handlePreview()
              }
            }}
            className="btn-ghost text-xs"
          >
            {preview ? <EyeOff size={14} /> : <Eye size={14} />}
            {preview ? 'Editor' : 'Preview'}
          </button>
          <div className="w-px h-5 bg-[var(--border)]" />
          <button onClick={handleImport} className="btn-ghost text-xs">
            <Upload size={14} /> Import
          </button>
          <button onClick={handleExport} className="btn-ghost text-xs">
            <Download size={14} /> Export
          </button>
          <button onClick={handleReset} className="btn-ghost text-xs">
            <RotateCcw size={14} /> Reset
          </button>
          <div className="flex-1" />
          <button
            onClick={() => setShowExpressions(!showExpressions)}
            className="btn-ghost text-xs"
          >
            <Info size={14} /> Expressions
          </button>
        </div>

        {showExpressions && (
          <div className="px-4 py-3 border-b border-[var(--border)] bg-surface-1 max-h-48 overflow-y-auto scrollbar-thin">
            <h4 className="text-xs font-medium text-[var(--text-secondary)] mb-2">
              Available Expressions
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-1">
              {expressions.map(exp => (
                <div key={exp.name} className="text-xs p-1.5 rounded bg-surface-2">
                  <code className="text-brand-600 dark:text-brand-400 font-mono text-[10px]">
                    {exp.syntax}
                  </code>
                  <span className="text-[var(--text-muted)] ml-1">{exp.description}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="h-[400px]">
          {preview ? (
            <div className="p-4 h-full overflow-auto scrollbar-thin">
              <pre className="text-xs font-mono text-[var(--text-primary)] whitespace-pre-wrap">
                {previewResult || 'No preview available'}
              </pre>
            </div>
          ) : (
            <MonacoEditor
              height="100%"
              language="json"
              theme="vs-dark"
              value={localTemplate}
              onChange={v => {
                setLocalTemplate(v || '')
                onChange(v || '')
              }}
              options={{
                minimap: { enabled: false },
                fontSize: 13,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
                wordWrap: 'on',
                automaticLayout: true,
                tabSize: 2,
                formatOnPaste: true,
                formatOnType: true,
              }}
            />
          )}
        </div>
      </div>
    </div>
  )
}
