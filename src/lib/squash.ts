export interface SquashFolder {
  _type: 'test-case-folder' | 'project'
  id: number
  name: string
  path?: string
  description?: string
  created_by?: string
  created_on?: string
  last_modified_by?: string
  last_modified_on?: string
  project?: { id: number; name: string }
  _links?: { self: { href: string }; content?: { href: string } }
}

export interface SquashTestCase {
  _type: 'test-case' | 'scripted-test-case' | 'keyword-test-case'
  id: number
  name: string
  reference?: string
  description?: string
  prerequisite?: string
  importance?: string
  status?: string
  nature?: { code: string }
  type?: { code: string }
  path?: string
  created_by?: string
  created_on?: string
  last_modified_by?: string
  last_modified_on?: string
  project?: { id: number; name: string }
  steps?: SquashTestStep[]
  parameters?: unknown[]
  custom_fields?: unknown[]
  _links?: { self: { href: string } }
}

export interface SquashTestStep {
  _type: 'action-step' | 'call-step'
  id: number
  action?: string
  expected_result?: string
  index: number
  called_test_case?: { id: number; name: string }
  _links?: { self: { href: string } }
}

export interface SquashPaginatedResponse<T> {
  _embedded: Record<string, T[]>
  _links?: { self: { href: string }; next?: { href: string }; prev?: { href: string } }
  page: { size: number; totalElements: number; totalPages: number; number: number }
}

export interface TreeFolder {
  _type: 'test-case-folder'
  id: number
  name: string
  path?: string
  _links?: { self: { href: string }; content?: { href: string } }
  children: TreeItem[]
  isExpanded: boolean
  isLoaded: boolean
}

export interface TreeTestCase {
  _type: 'test-case' | 'scripted-test-case' | 'keyword-test-case'
  id: number
  name: string
  reference?: string
  importance?: string
  status?: string
}

export type TreeItem = TreeFolder | TreeTestCase

interface RawItem {
  _type: string
  id: number
  name: string
  reference?: string
  importance?: string
  status?: string
  _links?: { self: { href: string }; content?: { href: string } }
}

interface TreeApiFolder {
  _type: string
  id: number
  name: string
  url?: string
  children?: TreeApiFolder[]
}

function isTreeFolder(item: TreeItem): item is TreeFolder {
  return item._type === 'test-case-folder'
}

function mapItem(item: RawItem): TreeItem {
  if (item._type === 'test-case-folder') {
    return {
      _type: 'test-case-folder',
      id: item.id,
      name: item.name,
      _links: item._links,
      children: [],
      isExpanded: false,
      isLoaded: false,
    }
  }
  return {
    _type: item._type as TreeTestCase['_type'],
    id: item.id,
    name: item.name,
    reference: item.reference,
    importance: item.importance,
    status: item.status,
  }
}

function mapTreeFolder(folder: TreeApiFolder): TreeFolder {
  return {
    _type: 'test-case-folder',
    id: folder.id,
    name: folder.name,
    children: (folder.children || []).map(mapTreeFolder),
    isExpanded: false,
    isLoaded: false,
  }
}

export class SquashClient {
  private baseUrl: string
  private token: string
  private projectId: string
  private rootFolderId: string

  constructor(baseUrl: string, token: string, projectId: string, rootFolderId?: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '')
    this.token = token
    this.projectId = projectId
    this.rootFolderId = rootFolderId || ''
  }

  private headers() {
    return {
      'Authorization': `Bearer ${this.token}`,
      'Accept': 'application/json',
    }
  }

  private apiPath(path: string): string {
    return `/api/squash${path}`
  }

  private async request<T>(path: string): Promise<T> {
    const res = await fetch(this.apiPath(path), { headers: this.headers() })
    if (!res.ok) {
      throw new Error(`Squash API error: ${res.status} ${res.statusText}`)
    }
    return res.json()
  }

  async getFolderTree(): Promise<TreeFolder[]> {
    const res = await fetch(
      this.apiPath(`/test-case-folders/tree/${this.projectId}`),
      { headers: this.headers() }
    )
    if (!res.ok) {
      throw new Error(`Squash API error: ${res.status} ${res.statusText}`)
    }
    const data: Array<{ _type: string; id: number; name: string; folders?: TreeApiFolder[] }> = await res.json()
    const project = data.find(p => String(p.id) === String(this.projectId))
    if (!project?.folders) return []

    const allFolders = project.folders.map(mapTreeFolder)

    if (!this.rootFolderId) return allFolders

    const findFolderById = (folders: TreeFolder[]): TreeFolder | null => {
      for (const f of folders) {
        if (String(f.id) === String(this.rootFolderId)) return f
        const found = findFolderById(f.children.filter(isTreeFolder) as TreeFolder[])
        if (found) return found
      }
      return null
    }

    const root = findFolderById(allFolders)
    if (!root) return allFolders
    return root.children.filter(isTreeFolder) as TreeFolder[]
  }

  async getFolderContents(folderId: number, page = 0, size = 50): Promise<SquashPaginatedResponse<RawItem>> {
    return this.request(`/test-case-folders/${folderId}/content?page=${page}&size=${size}`)
  }

  async getTestCase(testCaseId: number): Promise<SquashTestCase> {
    return this.request(`/test-cases/${testCaseId}?fields=*,steps[*],project[name]`)
  }

  async loadSubfolder(folderId: number): Promise<TreeItem[]> {
    const res = await this.getFolderContents(folderId, 0, 100)
    const items = res._embedded?.content || []
    return items.map(mapItem)
  }
}
