import { faker } from '@faker-js/faker'

type ExpressionFn = (args?: string) => string

const builtins: Record<string, ExpressionFn> = {
  UUID: () => faker.string.uuid(),
  RANDOMSTRING: (len?: string) => {
    const length = parseInt(len || '8', 10)
    return faker.string.alphanumeric(length)
  },
  RANDOMINT: (range?: string) => {
    const parts = (range || '').split(':').map(Number)
    const min = Number.isFinite(parts[0]) ? parts[0] : 0
    const max = Number.isFinite(parts[1]) ? parts[1] : 100
    return faker.number.int({ min, max }).toString()
  },
  RANDOMLONG: (range?: string) => {
    const parts = (range || '').split(':').map(Number)
    const min = Number.isFinite(parts[0]) ? parts[0] : 0
    const max = Number.isFinite(parts[1]) ? parts[1] : 999999999
    return faker.number.int({ min, max }).toString()
  },
  RANDOMDOUBLE: (range?: string) => {
    const parts = (range || '').split(':').map(Number)
    const min = Number.isFinite(parts[0]) ? parts[0] : 0
    const max = Number.isFinite(parts[1]) ? parts[1] : 100
    return faker.number.float({ min, max, fractionDigits: 2 }).toString()
  },
  RANDOMBOOLEAN: () => faker.datatype.boolean().toString(),
  RANDOMDATE: () => faker.date.anytime().toISOString(),
  NOW: () => new Date().toISOString(),
  TODAY: () => new Date().toISOString().split('T')[0],
  SHA256: (input?: string) => {
    const data = input || faker.string.alphanumeric(16)
    let hash = 0
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i)
      hash = ((hash << 5) - hash) + char
      hash |= 0
    }
    return Math.abs(hash).toString(16).padStart(64, '0').slice(0, 64)
  },
  BASE64: (input?: string) => btoa(input || faker.lorem.words()),
  LOWER: (input?: string) => (input || '').toLowerCase(),
  UPPER: (input?: string) => (input || '').toUpperCase(),
  TRIM: (input?: string) => (input || '').trim(),
  SUBSTRING: (input?: string) => {
    const [str = '', start = '0', end] = (input || '').split(':')
    return end ? str.slice(Number(start), Number(end)) : str.slice(Number(start))
  },
  LEN: (input?: string) => (input || '').length.toString(),
  ROUND: (input?: string) => {
    const parts = (input || '').split(':')
    const val = parseFloat(parts[0] || '0')
    const decimals = parseInt(parts[1] || '0', 10)
    return val.toFixed(decimals)
  },
  TRUNCATE: (input?: string) => {
    const [str = '', len = '0'] = (input || '').split(':')
    return str.slice(0, Number(len))
  },
  REPLACE: (input?: string) => {
    const [str = '', from = '', to = ''] = (input || '').split(':')
    return str.split(from).join(to)
  },
  TZ_CONVERT: (input?: string) => {
    const [dateStr = '', fromTz = 'UTC', toTz = 'UTC'] = (input || '').split(':')
    try {
      const date = new Date(dateStr || new Date().toISOString())
      return date.toLocaleString('sv-SE', { timeZone: toTz })
    } catch {
      return dateStr
    }
  },
  EPOCH: (input?: string) => {
    try {
      return new Date(input || new Date().toISOString()).getTime().toString()
    } catch {
      return '0'
    }
  },
  ISO_DATE: (input?: string) => {
    try {
      return new Date(input || Date.now()).toISOString().split('T')[0]
    } catch {
      return ''
    }
  },
}

function resolveFakerExpression(expr: string): string {
  const match = expr.match(/^faker\.(.+)$/)
  if (!match) return ''

  const chain = match[1].split('.')
  let current: unknown = faker

  for (const part of chain) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part]
    } else {
      return ''
    }
  }

  if (typeof current === 'function') {
    try {
      return String(current())
    } catch {
      return ''
    }
  }

  return String(current)
}

export function resolveExpressions(template: string, variables: Record<string, string> = {}, resolvedTemplateValues: Record<string, string> = {}): string {
  return template.replace(/\$\{\{([^}]+)\}\}/g, (match, expr) => {
    const trimmed = expr.trim()

    if (trimmed.startsWith('ref:')) {
      const refPath = trimmed.slice(4).trim()
      if (resolvedTemplateValues[refPath] !== undefined) {
        return resolvedTemplateValues[refPath]
      }
      return match
    }

    if (trimmed.startsWith('faker.')) {
      return resolveFakerExpression(trimmed)
    }

    if (trimmed.includes(':')) {
      const [name, ...argParts] = trimmed.split(':')
      const arg = argParts.join(':')
      const fn = builtins[name.toUpperCase()]
      if (fn) return fn(arg)
    }

    const fn = builtins[trimmed.toUpperCase()]
    if (fn) return fn()

    if (variables[trimmed] !== undefined) {
      return variables[trimmed]
    }

    return match
  })
}

export function previewTemplate(template: string, variables: Record<string, string> = {}, resolvedTemplateValues: Record<string, string> = {}): string {
  const resolved = resolveExpressions(template, variables, resolvedTemplateValues)
  try {
    const parsed = JSON.parse(resolved)
    return JSON.stringify(parsed, null, 2)
  } catch {
    return resolved
  }
}

export function getExpressionDescriptions(): { name: string; syntax: string; description: string }[] {
  return [
    { name: 'UUID', syntax: '${{UUID}}', description: 'Generates a UUID v4' },
    { name: 'RANDOMSTRING', syntax: '${{RANDOMSTRING:8}}', description: 'Random alphanumeric string of given length' },
    { name: 'RANDOMINT', syntax: '${{RANDOMINT:min:max}}', description: 'Random integer in range' },
    { name: 'RANDOMLONG', syntax: '${{RANDOMLONG:min:max}}', description: 'Random long integer in range' },
    { name: 'RANDOMDOUBLE', syntax: '${{RANDOMDOUBLE:min:max}}', description: 'Random float with 2 decimals' },
    { name: 'RANDOMBOOLEAN', syntax: '${{RANDOMBOOLEAN}}', description: 'Random true/false' },
    { name: 'RANDOMDATE', syntax: '${{RANDOMDATE}}', description: 'Random ISO date' },
    { name: 'NOW', syntax: '${{NOW}}', description: 'Current ISO timestamp' },
    { name: 'TODAY', syntax: '${{TODAY}}', description: 'Current date (YYYY-MM-DD)' },
    { name: 'LEN', syntax: '${{LEN:text}}', description: 'Length of string' },
    { name: 'ROUND', syntax: '${{ROUND:value:decimals}}', description: 'Round number to decimals' },
    { name: 'TRUNCATE', syntax: '${{TRUNCATE:text:len}}', description: 'Truncate string to length' },
    { name: 'REPLACE', syntax: '${{REPLACE:text:from:to}}', description: 'Replace substring' },
    { name: 'TZ_CONVERT', syntax: '${{TZ_CONVERT:date:fromTz:toTz}}', description: 'Convert timezone' },
    { name: 'EPOCH', syntax: '${{EPOCH:date}}', description: 'Convert to epoch millis' },
    { name: 'ISO_DATE', syntax: '${{ISO_DATE:date}}', description: 'Format as ISO date' },
    { name: 'SHA256', syntax: '${{SHA256}}', description: 'SHA256 hash of input or random string' },
    { name: 'BASE64', syntax: '${{BASE64:text}}', description: 'Base64 encode input' },
    { name: 'LOWER', syntax: '${{LOWER:text}}', description: 'Convert to lowercase' },
    { name: 'UPPER', syntax: '${{UPPER:text}}', description: 'Convert to uppercase' },
    { name: 'TRIM', syntax: '${{TRIM:text}}', description: 'Trim whitespace' },
    { name: 'SUBSTRING', syntax: '${{SUBSTRING:text:start:end}}', description: 'Extract substring' },
    { name: 'Ref Event Attr', syntax: '${{ref:data.orderId}}', description: 'Reference generated event attribute' },
    { name: 'Faker API', syntax: '${{faker.person.firstName}}', description: 'Any faker method' },
  ]
}
