import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  const { branch, variables } = await req.json()

  const projectId = process.env.GITLAB_TRIGGER_PIPELINE_PROJECT_ID
  const pat = process.env.GITLAB_TRIGGER_PIPELINE_PAT

  if (!projectId || !pat) {
    return NextResponse.json(
      { error: 'Pipeline trigger not configured. Set GITLAB_TRIGGER_PIPELINE_PROJECT_ID and GITLAB_TRIGGER_PIPELINE_PAT in .env.local.' },
      { status: 500 }
    )
  }

  if (!branch) {
    return NextResponse.json({ error: 'Branch is required' }, { status: 400 })
  }

  const url = `https://gitlab.com/api/v4/projects/${projectId}/pipeline?ref=${encodeURIComponent(branch)}`

  const body: Record<string, unknown> = {}
  if (variables && Object.keys(variables).length > 0) {
    body.variables = Object.entries(variables as Record<string, string>).map(([key, value]) => ({
      key,
      value,
      variable_type: 'env_var',
    }))
  }

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'PRIVATE-TOKEN': pat,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const text = await res.text()
    let msg = `GitLab API error: ${res.status}`
    try {
      const parsed = JSON.parse(text)
      msg = parsed.message || parsed.error || msg
    } catch { /* use default */ }
    return NextResponse.json({ error: msg }, { status: res.status })
  }

  const pipeline = await res.json()
  return NextResponse.json({ id: pipeline.id, web_url: pipeline.web_url, project_id: projectId })
}
