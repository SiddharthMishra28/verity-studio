'use client'

import { Database, Layers, Globe, CheckCircle2 } from 'lucide-react'

interface Flow {
  id: string
  name: string
  description: string
  icon: string
  stages: string[]
  color: string
}

interface FlowSelectionProps {
  flows: Flow[]
  selected: string | null
  onSelect: (id: string) => void
}

export function FlowSelection({
  flows,
  selected,
  onSelect,
}: FlowSelectionProps) {
  return (
    <div className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--text-primary)]">Select Validation Flow</h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {flows.map(flow => {
          const Icon = flow.icon === 'database' ? Database : flow.icon === 'globe' ? Globe : Layers
          const isSelected = selected === flow.id

          return (
            <button
              key={flow.id}
              onClick={() => onSelect(flow.id)}
              className={`card-hover text-left relative overflow-hidden group ${
                isSelected
                  ? 'ring-2 ring-brand-500 border-brand-500'
                  : ''
              }`}
            >
              {isSelected && (
                <div className="absolute top-3 right-3">
                  <CheckCircle2 size={20} className="text-brand-500" />
                </div>
              )}

              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-transform group-hover:scale-110"
                style={{ backgroundColor: `${flow.color}20` }}
              >
                <Icon size={24} style={{ color: flow.color }} />
              </div>

              <h3 className="text-base font-semibold text-[var(--text-primary)] mb-2">
                {flow.name}
              </h3>
              <p className="text-sm text-[var(--text-muted)] mb-4">{flow.description}</p>

              <div className="flex items-center gap-2 flex-wrap">
                {flow.stages.map((stage, i) => (
                  <span key={stage} className="flex items-center gap-1">
                    <span className="badge-neutral text-[10px] px-2 py-0.5 capitalize">
                      {stage.replace(/-/g, ' ')}
                    </span>
                    {i < flow.stages.length - 1 && (
                      <span className="text-[var(--text-muted)] text-xs">→</span>
                    )}
                  </span>
                ))}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
