interface ParsedTestResult {
  total: number
  passed: number
  failed: number
  skipped: number
  duration: number
  testCases: TestCase[]
}

interface TestCase {
  name: string
  status: string
  duration: number
  message?: string
}

export function parseJUnitXml(xml: string): ParsedTestResult {
  const parser = new DOMParser()
  const doc = parser.parseFromString(xml, 'text/xml')

  const testsuite = doc.querySelector('testsuite')
  const total = parseInt(testsuite?.getAttribute('tests') || '0', 10)
  const failed = parseInt(testsuite?.getAttribute('failures') || '0', 10)
  const errors = parseInt(testsuite?.getAttribute('errors') || '0', 10)
  const skipped = parseInt(testsuite?.getAttribute('skipped') || '0', 10)
  const duration = parseFloat(testsuite?.getAttribute('time') || '0')

  const testCases: TestCase[] = []
  doc.querySelectorAll('testcase').forEach(tc => {
    const failure = tc.querySelector('failure')
    const error = tc.querySelector('error')
    const skip = tc.querySelector('skipped')

    let status = 'passed'
    let message: string | undefined
    if (failure) {
      status = 'failed'
      message = failure.getAttribute('message') || undefined
    } else if (error) {
      status = 'failed'
      message = error.getAttribute('message') || undefined
    } else if (skip) {
      status = 'skipped'
    }

    testCases.push({
      name: tc.getAttribute('name') || 'Unknown',
      status,
      duration: parseFloat(tc.getAttribute('time') || '0'),
      message,
    })
  })

  return {
    total,
    passed: total - failed - errors - skipped,
    failed: failed + errors,
    skipped,
    duration,
    testCases,
  }
}

export function parseCucumberJson(json: string): ParsedTestResult {
  try {
    const data = JSON.parse(json)
    const features = Array.isArray(data) ? data : [data]

    let total = 0
    let passed = 0
    let failed = 0
    let skipped = 0
    let duration = 0
    const testCases: TestCase[] = []

    for (const feature of features) {
      for (const element of feature.elements || []) {
        for (const step of element.steps || []) {
          total++
          const result = step.result || {}
          const d = result.duration || 0
          duration += d / 1_000_000_000

          if (result.status === 'passed') {
            passed++
            testCases.push({ name: step.name, status: 'passed', duration: d / 1_000_000_000 })
          } else if (result.status === 'failed') {
            failed++
            testCases.push({ name: step.name, status: 'failed', duration: d / 1_000_000_000, message: result.error_message })
          } else {
            skipped++
            testCases.push({ name: step.name, status: 'skipped', duration: 0 })
          }
        }
      }
    }

    return { total, passed, failed, skipped, duration, testCases }
  } catch {
    return { total: 0, passed: 0, failed: 0, skipped: 0, duration: 0, testCases: [] }
  }
}
