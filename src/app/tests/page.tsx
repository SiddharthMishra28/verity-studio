'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useApp } from '@/components/ThemeProvider'
import {
  SquashClient,
  TreeItem,
  TreeFolder,
  TreeTestCase,
  SquashTestCase,
} from '@/lib/squash'
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileText,
  RefreshCw,
  Loader2,
  Search,
  ExternalLink,
  Tag,
  Clock,
  User,
} from 'lucide-react'

function isFolder(item: TreeItem): item is TreeFolder {
  return item._type === 'test-case-folder'
}

function isTestCase(item: TreeItem): item is TreeTestCase {
  return item._type !== 'test-case-folder'
}

const importanceColors: Record<string, string> = {
  VERY_HIGH: 'badge-error',
  HIGH: 'badge-warning',
  MEDIUM: 'badge-info',
  LOW: 'badge-neutral',
  VERY_LOW: 'badge-neutral',
}

function FolderNode({
  node,
  onToggle,
  onSelectTest,
  selectedTestId,
  loadingFolders,
  depth = 0,
}: {
  node: TreeFolder
  onToggle: (folderId: number) => void
  onSelectTest: (testCase: TreeTestCase) => void
  selectedTestId: number | null
  loadingFolders: Set<number>
  depth?: number
}) {
  const isLoading = loadingFolders.has(node.id)

  return (
    <div>
      <button
        onClick={() => onToggle(node.id)}
        className="flex items-center gap-1.5 w-full text-left py-1 px-2 rounded hover:bg-surface-2 transition-colors text-sm"
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
      >
        {isLoading ? (
          <Loader2 size={14} className="text-[var(--text-muted)] flex-shrink-0 animate-spin" />
        ) : node.isExpanded ? (
          <ChevronDown size={14} className="text-[var(--text-muted)] flex-shrink-0" />
        ) : (
          <ChevronRight size={14} className="text-[var(--text-muted)] flex-shrink-0" />
        )}
        {node.isExpanded ? (
          <FolderOpen size={14} className="text-amber-500 flex-shrink-0" />
        ) : (
          <Folder size={14} className="text-amber-500 flex-shrink-0" />
        )}
        <span className="truncate text-[var(--text-primary)]">{node.name}</span>
      </button>

      {node.isExpanded && node.isLoaded && (
        <div>
          {node.children.map(item =>
            isFolder(item) ? (
              <FolderNode
                key={`folder-${item.id}`}
                node={item}
                onToggle={onToggle}
                onSelectTest={onSelectTest}
                selectedTestId={selectedTestId}
                loadingFolders={loadingFolders}
                depth={depth + 1}
              />
            ) : isTestCase(item) ? (
              <button
                key={`tc-${item.id}`}
                onClick={() => onSelectTest(item)}
                className={`flex items-center gap-1.5 w-full text-left py-1 px-2 rounded hover:bg-surface-2 transition-colors text-sm ${
                  selectedTestId === item.id ? 'bg-brand-600/10 text-brand-600 dark:text-brand-400' : ''
                }`}
                style={{ paddingLeft: `${(depth + 1) * 16 + 8}px` }}
              >
                <FileText size={14} className="text-[var(--text-muted)] flex-shrink-0" />
                <span className="truncate">
                  {item.reference && (
                    <span className="font-mono text-[var(--text-muted)] mr-1">{item.reference}</span>
                  )}
                  {item.name}
                </span>
                {item.importance && (
                  <span className={`text-[9px] px-1 py-0.5 rounded flex-shrink-0 ${importanceColors[item.importance] || 'badge-neutral'}`}>
                    {item.importance.replace('VERY_', '')}
                  </span>
                )}
              </button>
            ) : null
          )}
        </div>
      )}
    </div>
  )
}

export default function TestsPage() {
  const { squashUrl, squashToken, squashProjectId, squashRootFolderId } = useApp()
  const [tree, setTree] = useState<TreeFolder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedTest, setSelectedTest] = useState<SquashTestCase | null>(null)
  const [loadingTest, setLoadingTest] = useState(false)
  const [selectedTestId, setSelectedTestId] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [loadingFolders, setLoadingFolders] = useState<Set<number>>(new Set())
  const treeRef = useRef<TreeFolder[]>([])
  treeRef.current = tree

  const client = useMemo(
    () => squashUrl && squashToken
      ? new SquashClient(squashUrl, squashToken, squashProjectId, squashRootFolderId || undefined)
      : null,
    [squashUrl, squashToken, squashProjectId, squashRootFolderId]
  )

  const fetchTree = useCallback(async () => {
    if (!client) {
      setLoading(false)
      return
    }
    try {
      setLoading(true)
      setError(null)
      const folders = await client.getFolderTree()
      setTree(folders)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Squash TM tree')
    } finally {
      setLoading(false)
    }
  }, [client])

  useEffect(() => {
    fetchTree()
  }, [fetchTree])

  const handleToggle = async (folderId: number) => {
    const currentTree = treeRef.current
    const target = findFolder(currentTree, folderId)

    if (target?.isLoaded) {
      setTree(prev => toggleExpanded(prev, folderId) as TreeFolder[])
      return
    }

    if (!client) return

    setLoadingFolders(prev => new Set(prev).add(folderId))
    try {
      const children = await client.loadSubfolder(folderId)
      setTree(prev => mergeChildren(prev, folderId, children) as TreeFolder[])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load folder contents')
    } finally {
      setLoadingFolders(prev => {
        const next = new Set(prev)
        next.delete(folderId)
        return next
      })
    }
  }

  const handleSelectTest = async (testCase: TreeTestCase) => {
    if (!client) return
    setSelectedTestId(testCase.id)
    setLoadingTest(true)
    try {
      const full = await client.getTestCase(testCase.id)
      setSelectedTest(full)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load test case')
    } finally {
      setLoadingTest(false)
    }
  }

  const filteredTree = filterTree(tree, search)

  return (
    <div className="h-[calc(100vh-56px)] flex animate-fade-in">
      {/* Left panel: Tree */}
      <div className="w-80 border-r border-[var(--border)] bg-[var(--surface-1)] flex flex-col flex-shrink-0">
        <div className="p-3 border-b border-[var(--border)] space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Test Cases</h2>
            <button onClick={fetchTree} disabled={loading} className="btn-ghost text-xs p-1">
              {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            </button>
          </div>
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search test cases..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-8 text-xs py-1.5"
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin p-1">
          {error && (
            <div className="p-3 text-xs text-red-500 bg-red-50 dark:bg-red-900/10 rounded-lg mb-2">
              {error}
            </div>
          )}

          {!client && (
            <div className="empty-state py-8">
              <p className="text-xs text-[var(--text-muted)] text-center">
                Configure Squash TM in Settings
              </p>
            </div>
          )}

          {client && loading && (
            <div className="space-y-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-8 skeleton rounded" />
              ))}
            </div>
          )}

          {client && !loading && tree.length === 0 && !error && (
            <div className="empty-state py-8">
              <p className="text-xs text-[var(--text-muted)]">No folders found</p>
            </div>
          )}

          {filteredTree.map(folder => (
            <FolderNode
              key={folder.id}
              node={folder}
              onToggle={handleToggle}
              onSelectTest={handleSelectTest}
              selectedTestId={selectedTestId}
              loadingFolders={loadingFolders}
            />
          ))}
        </div>
      </div>

      {/* Right panel: Test case detail */}
      <div className="flex-1 overflow-auto scrollbar-thin bg-[var(--surface-0)]">
        {!selectedTest && !loadingTest && (
          <div className="empty-state h-full">
            <FileText size={48} className="empty-state-icon" />
            <p className="text-[var(--text-muted)]">Select a test case from the tree</p>
          </div>
        )}

        {loadingTest && (
          <div className="flex items-center justify-center h-full">
            <Loader2 size={24} className="animate-spin text-[var(--text-muted)]" />
          </div>
        )}

        {selectedTest && !loadingTest && (
          <div className="p-6 space-y-6">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  {selectedTest.reference && (
                    <span className="badge-neutral text-xs font-mono">{selectedTest.reference}</span>
                  )}
                  {selectedTest.importance && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded ${importanceColors[selectedTest.importance] || 'badge-neutral'}`}>
                      {selectedTest.importance.replace('_', ' ')}
                    </span>
                  )}
                  {selectedTest.status && (
                    <span className="badge-info text-[10px]">{selectedTest.status}</span>
                  )}
                </div>
                <h1 className="text-xl font-bold text-[var(--text-primary)]">{selectedTest.name}</h1>
                {selectedTest.path && (
                  <p className="text-xs text-[var(--text-muted)] font-mono mt-1">{selectedTest.path}</p>
                )}
              </div>
              <a
                href={`${squashUrl}/test-case-workspace/test-case/${selectedTest.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-ghost text-xs flex items-center gap-1"
              >
                <ExternalLink size={12} /> Open in Squash
              </a>
            </div>

            {/* Metadata */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="card p-3">
                <p className="text-[10px] text-[var(--text-muted)] mb-1">Nature</p>
                <p className="text-sm text-[var(--text-primary)]">{selectedTest.nature?.code?.replace('NAT_', '').replace(/_/g, ' ') || '—'}</p>
              </div>
              <div className="card p-3">
                <p className="text-[10px] text-[var(--text-muted)] mb-1">Type</p>
                <p className="text-sm text-[var(--text-primary)]">{selectedTest.type?.code?.replace('TYP_', '').replace(/_/g, ' ') || '—'}</p>
              </div>
              <div className="card p-3">
                <p className="text-[10px] text-[var(--text-muted)] mb-1 flex items-center gap-1"><User size={10} /> Created by</p>
                <p className="text-sm text-[var(--text-primary)]">{selectedTest.created_by || '—'}</p>
              </div>
              <div className="card p-3">
                <p className="text-[10px] text-[var(--text-muted)] mb-1 flex items-center gap-1"><Clock size={10} /> Modified</p>
                <p className="text-sm text-[var(--text-primary)]">{selectedTest.last_modified_on ? new Date(selectedTest.last_modified_on).toLocaleDateString() : '—'}</p>
              </div>
            </div>

            {/* Description */}
            {selectedTest.description && (
              <div className="card">
                <h3 className="text-xs font-medium text-[var(--text-secondary)] mb-2">Description</h3>
                <div
                  className="text-sm text-[var(--text-primary)] prose prose-sm max-w-none"
                  dangerouslySetInnerHTML={{ __html: selectedTest.description }}
                />
              </div>
            )}

            {/* Prerequisite */}
            {selectedTest.prerequisite && (
              <div className="card border-amber-200 dark:border-amber-800">
                <h3 className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-1">
                  <Tag size={12} /> Prerequisite
                </h3>
                <div
                  className="text-sm text-[var(--text-primary)]"
                  dangerouslySetInnerHTML={{ __html: selectedTest.prerequisite }}
                />
              </div>
            )}

            {/* Steps */}
            {selectedTest.steps && selectedTest.steps.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-sm font-medium text-[var(--text-secondary)]">
                  Test Steps ({selectedTest.steps.length})
                </h3>
                {selectedTest.steps.map((step, i) => (
                  <div key={step.id} className="card">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="w-6 h-6 rounded-full bg-brand-600/10 text-brand-600 dark:text-brand-400 flex items-center justify-center text-xs font-medium">
                        {i + 1}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">{step._type.replace('-', ' ')}</span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] text-[var(--text-muted)] mb-1">Action</p>
                        <div
                          className="text-sm text-[var(--text-primary)]"
                          dangerouslySetInnerHTML={{ __html: step.action || '—' }}
                        />
                      </div>
                      <div>
                        <p className="text-[10px] text-[var(--text-muted)] mb-1">Expected Result</p>
                        <div
                          className="text-sm text-[var(--text-primary)]"
                          dangerouslySetInnerHTML={{ __html: step.expected_result || '—' }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function findFolder(items: TreeItem[], id: number): TreeFolder | null {
  for (const item of items) {
    if (isFolder(item)) {
      if (item.id === id) return item
      const found = findFolder(item.children, id)
      if (found) return found
    }
  }
  return null
}

function toggleExpanded(items: TreeItem[], folderId: number): TreeItem[] {
  return items.map(item => {
    if (!isFolder(item)) return item
    if (item.id === folderId) {
      return { ...item, isExpanded: !item.isExpanded }
    }
    return { ...item, children: toggleExpanded(item.children, folderId) }
  })
}

function mergeChildren(items: TreeItem[], folderId: number, newChildren: TreeItem[]): TreeItem[] {
  return items.map(item => {
    if (!isFolder(item)) return item
    if (item.id === folderId) {
      const existingFolders = item.children.filter(isFolder)
      const existingTestCases = item.children.filter(isTestCase)
      const newFolders = newChildren.filter(isFolder).map(f => ({
        ...f,
        children: [],
        isExpanded: false,
        isLoaded: false,
      }))
      const newTestCases = newChildren.filter(isTestCase)
      const folderIds = new Set(newFolders.map(f => f.id))
      const mergedFolders = [...existingFolders.filter(f => !folderIds.has(f.id)), ...newFolders]
      const tcIds = new Set(newTestCases.map(tc => tc.id))
      const mergedTestCases = [...existingTestCases.filter(tc => !tcIds.has(tc.id)), ...newTestCases]
      return {
        ...item,
        children: [...mergedFolders, ...mergedTestCases] as TreeItem[],
        isExpanded: true,
        isLoaded: true,
      }
    }
    return { ...item, children: mergeChildren(item.children, folderId, newChildren) }
  })
}

function filterTree(items: TreeFolder[], search: string): TreeFolder[] {
  if (!search) return items
  const q = search.toLowerCase()

  function filterFolders(folders: TreeFolder[]): TreeFolder[] {
    return folders
      .map(folder => {
        const filteredTestCases = folder.children.filter(
          c => isTestCase(c) && (c.name.toLowerCase().includes(q) || c.reference?.toLowerCase().includes(q))
        )
        const filteredSubFolders = filterFolders(folder.children.filter(isFolder) as TreeFolder[])
        const nameMatches = folder.name.toLowerCase().includes(q)
        const children = [...filteredSubFolders, ...filteredTestCases] as TreeItem[]
        if (children.length === 0 && !nameMatches) return null
        return {
          ...folder,
          children,
          isExpanded: true,
          isLoaded: true,
        } as TreeFolder
      })
      .filter((f): f is TreeFolder => f !== null)
  }

  return filterFolders(items)
}
