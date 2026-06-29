import { NextRequest, NextResponse } from 'next/server'

const SQUASH_BASE = process.env.NEXT_PUBLIC_SQUASH_URL || 'https://demo.squashtest.org/squash'
const MAX_REDIRECTS = 5

async function proxyFetch(
  targetUrl: string,
  auth: string | null,
  redirectCount = 0
): Promise<Response> {
  if (redirectCount > MAX_REDIRECTS) {
    throw new Error('Too many redirects')
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  }
  if (auth) {
    headers.Authorization = auth
  }

  const res = await fetch(targetUrl, { headers, redirect: 'manual' })

  if (res.status >= 300 && res.status < 400) {
    const location = res.headers.get('location')
    if (location) {
      const redirectUrl = location.startsWith('http')
        ? location
        : `${new URL(targetUrl).origin}${location}`
      return proxyFetch(redirectUrl, auth, redirectCount + 1)
    }
  }

  return res
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params
  const squashPath = path.join('/')
  const targetUrl = `${SQUASH_BASE}/api/rest/latest/${squashPath}`
  const auth = request.headers.get('authorization')

  try {
    const res = await proxyFetch(targetUrl, auth)
    const body = await res.text()

    return new NextResponse(body, {
      status: res.status,
      headers: {
        'Content-Type': res.headers.get('content-type') || 'application/json',
      },
    })
  } catch (err) {
    return NextResponse.json(
      { error: 'Proxy error', message: err instanceof Error ? err.message : 'Unknown error' },
      { status: 502 }
    )
  }
}
