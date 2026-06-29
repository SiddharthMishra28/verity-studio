import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: string | Date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

export function formatDuration(seconds: number) {
  if (seconds < 60) return `${seconds}s`
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`
}

export function truncate(str: string, len: number) {
  return str.length > len ? str.slice(0, len) + '...' : str
}

export function statusColor(status: string) {
  switch (status?.toLowerCase()) {
    case 'success':
    case 'passed':
    case 'completed':
    case 'created':
      return 'badge-success'
    case 'failed':
    case 'error':
    case 'canceled':
      return 'badge-error'
    case 'running':
    case 'pending':
    case 'created':
      return 'badge-info'
    case 'skipped':
    case 'warning':
      return 'badge-warning'
    default:
      return 'badge-neutral'
  }
}

export function statusDot(status: string) {
  switch (status?.toLowerCase()) {
    case 'success':
    case 'passed':
    case 'completed':
      return 'status-passed'
    case 'failed':
    case 'error':
      return 'status-failed'
    case 'running':
    case 'pending':
      return 'status-running'
    default:
      return 'status-waiting'
  }
}
