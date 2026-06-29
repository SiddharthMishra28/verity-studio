'use client'

export function StepIndicator({
  steps,
  current,
}: {
  steps: string[]
  current: number
}) {
  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-2">
      {steps.map((step, i) => {
        const isComplete = i < current
        const isCurrent = i === current

        return (
          <div key={step} className="flex items-center gap-2">
            <div className="flex items-center gap-2">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium transition-colors ${
                  isComplete
                    ? 'bg-brand-600 text-white'
                    : isCurrent
                    ? 'bg-brand-600/20 text-brand-600 dark:text-brand-400 ring-2 ring-brand-500'
                    : 'bg-surface-2 text-[var(--text-muted)]'
                }`}
              >
                {isComplete ? '✓' : i + 1}
              </div>
              <span
                className={`text-sm whitespace-nowrap ${
                  isCurrent
                    ? 'text-[var(--text-primary)] font-medium'
                    : isComplete
                    ? 'text-[var(--text-secondary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {step}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={`w-8 h-px ${
                  isComplete ? 'bg-brand-500' : 'bg-[var(--border)]'
                }`}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
