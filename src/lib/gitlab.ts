export interface GitLabPipeline {
  id: number
  iid: number
  project_id: number
  status: string
  source: string
  ref: string
  sha: string
  created_at: string
  updated_at: string
  started_at: string | null
  finished_at: string | null
  duration: number | null
  user: {
    name: string
    username: string
    avatar_url: string
  }
  variables?: GitLabVariable[]
}

export interface GitLabVariable {
  key: string
  value: string
  protected: boolean
  masked: boolean
}

export interface GitLabJob {
  id: number
  name: string
  stage: string
  status: string
  started_at: string | null
  finished_at: string | null
  duration: number | null
  failure_reason?: string
  pipeline: {
    id: number
  }
  artifacts_file?: {
    filename: string
    size: number
  }
}

export interface GitLabArtifact {
  file_type: string
  size: number
  filename: string
  file_format: string
}

export class GitLabClient {
  private baseUrl: string
  private projectId: string
  private token: string

  constructor(baseUrl: string, projectId: string, token: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.projectId = projectId
    this.token = token
  }

  private headers() {
    return {
      'PRIVATE-TOKEN': this.token,
      'Content-Type': 'application/json',
    }
  }

  private async request<T>(path: string): Promise<T> {
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}${path}`
    const res = await fetch(url, { headers: this.headers() })
    if (!res.ok) {
      throw new Error(`GitLab API error: ${res.status} ${res.statusText}`)
    }
    return res.json()
  }

  async getPipelines(perPage = 100, page = 1, scope?: string): Promise<GitLabPipeline[]> {
    const params = new URLSearchParams({
      per_page: perPage.toString(),
      page: page.toString(),
      order_by: 'id',
      sort: 'desc',
    })
    if (scope) params.append('scope', scope)
    return this.request<GitLabPipeline[]>(`/pipelines?${params}`)
  }

  async getPipeline(pipelineId: number): Promise<GitLabPipeline> {
    return this.request<GitLabPipeline>(`/pipelines/${pipelineId}`)
  }

  async getPipelineJobs(pipelineId: number): Promise<GitLabJob[]> {
    return this.request<GitLabJob[]>(`/pipelines/${pipelineId}/jobs`)
  }

  async getJobLogs(jobId: number): Promise<string> {
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}/jobs/${jobId}/trace`
    const res = await fetch(url, { headers: this.headers() })
    if (!res.ok) throw new Error(`Failed to fetch job logs: ${res.status}`)
    return res.text()
  }

  async getJobArtifacts(jobId: number): Promise<GitLabArtifact[]> {
    return this.request<GitLabArtifact[]>(`/jobs/${jobId}/artifacts`)
  }

  async downloadArtifact(jobId: number, path: string): Promise<Blob> {
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}/jobs/${jobId}/artifacts/${path}`
    const res = await fetch(url, { headers: this.headers() })
    if (!res.ok) throw new Error(`Failed to download artifact: ${res.status}`)
    return res.blob()
  }

  async createPipeline(ref: string, variables?: Record<string, string>): Promise<GitLabPipeline> {
    const body: Record<string, unknown> = { ref }
    if (variables && Object.keys(variables).length > 0) {
      body.variables = Object.entries(variables).map(([key, value]) => ({
        key,
        value,
        protected: false,
        masked: false,
      }))
    }
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}/pipeline`
    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers(),
      body: JSON.stringify(body),
    })
    if (!res.ok) throw new Error(`Failed to create pipeline: ${res.status}`)
    return res.json()
  }

  async cancelPipeline(pipelineId: number): Promise<void> {
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}/pipelines/${pipelineId}/cancel`
    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers(),
    })
    if (!res.ok) throw new Error(`Failed to cancel pipeline: ${res.status}`)
  }

  async retryPipeline(pipelineId: number): Promise<GitLabPipeline> {
    const url = `${this.baseUrl}/api/v4/projects/${this.projectId}/pipelines/${pipelineId}/retry`
    const res = await fetch(url, {
      method: 'POST',
      headers: this.headers(),
    })
    if (!res.ok) throw new Error(`Failed to retry pipeline: ${res.status}`)
    return res.json()
  }

  async triggerPipeline(
    projectId: string,
    pat: string,
    ref: string,
    variables: Record<string, string>
  ): Promise<GitLabPipeline> {
    const formData = new URLSearchParams()
    formData.append('token', pat)
    formData.append('ref', ref)
    for (const [key, value] of Object.entries(variables)) {
      formData.append(`variables[${key}]`, value)
    }
    const url = `${this.baseUrl}/api/v4/projects/${projectId}/trigger/pipeline`
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    })
    if (!res.ok) {
      const body = await res.text()
      let msg = `Failed to trigger pipeline: ${res.status}`
      try { msg = JSON.parse(body).message || msg } catch { /* use default */ }
      throw new Error(msg)
    }
    return res.json()
  }
}
