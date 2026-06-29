'use client'

import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import { useApp } from '@/components/ThemeProvider'
import {
  SquashClient,
  TreeItem,
  TreeFolder,
  TreeTestCase,
} from '@/lib/squash'
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  FileText,
  Loader2,
  Search,
  X,
  Link as LinkIcon,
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
  onSelectTest,
  selectedTestId,
  loadingFolders,
  onToggle,
  depth = 0,
}: {
  node: TreeFolder
  onSelectTest: (tc: TreeTestCase) => void
  selectedTestId: number | null
  loadingFolders: Set<number>
  onToggle: (folderId: number) => void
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
                onSelectTest={onSelectTest}
                selectedTestId={selectedTestId}
                loadingFolders={loadingFolders}
                onToggle={onToggle}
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

interface SquashTestPickerProps {
  open: boolean
  onClose: () => void
  onSelect: (testCase: TreeTestCase) => void
  selectedTestId?: number | null
}

export function SquashTestPicker({ open, onClose, onSelect, selectedTestId }: SquashTestPickerProps) {
  const { squashUrl, squashToken, squashProjectId, squashRootFolderId } = useApp()
  const [tree, setTree] = useState<TreeFolder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [loadingFolders, setLoadingFolders] = useState<Set<number>>(new Set())
  const [panelWidth, setPanelWidth] = useState(480)
  const dragging = useRef(false)
  const dragStartX = useRef(0)
  const dragStartWidth = useRef(0)
  const treeRef = useRef<TreeFolder[]>([])
  treeRef.current = tree

  const client = useMemo(
    () => squashUrl && squashToken
      ? new SquashClient(squashUrl, squashToken, squashProjectId, squashRootFolderId || undefined)
      : null,
    [squashUrl, squashToken, squashProjectId, squashRootFolderId]
  )

  const fetchTree = useCallback(async () => {
    if (!client) { setLoading(false); return }
    try {
      setLoading(true)
      setError(null)
      const folders = await client.getFolderTree()
      setTree(folders)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tree')
    } finally {
      setLoading(false)
    }
  }, [client])

  useEffect(() => {
    if (open) fetchTree()
  }, [open, fetchTree])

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
      setError(err instanceof Error ? err.message : 'Failed to load folder')
    } finally {
      setLoadingFolders(prev => { const n = new Set(prev); n.delete(folderId); return n })
    }
  }

  const handleSelect = (tc: TreeTestCase) => {
    onSelect(tc)
    onClose()
  }

  const onDragStart = (e: React.MouseEvent) => {
    e.preventDefault()
    dragging.current = true
    dragStartX.current = e.clientX
    dragStartWidth.current = panelWidth
    document.addEventListener('mousemove', onDragMove)
    document.addEventListener('mouseup', onDragEnd)
  }

  const onDragMove = (e: MouseEvent) => {
    if (!dragging.current) return
    const delta = dragStartX.current - e.clientX
    const newWidth = Math.min(Math.max(dragStartWidth.current + delta, 320), Math.min(window.innerWidth - 80, 900))
    setPanelWidth(newWidth)
  }

  const onDragEnd = () => {
    dragging.current = false
    document.removeEventListener('mousemove', onDragMove)
    document.removeEventListener('mouseup', onDragEnd)
  }

  const filteredTree = filterTree(tree, search)

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        className="relative bg-[var(--surface-1)] shadow-xl flex flex-col animate-slide-in-right"
        style={{ width: panelWidth, maxWidth: '90vw' }}
      >
        <div
          className="absolute left-0 top-0 bottom-0 w-1.5 cursor-col-resize hover:bg-brand-500/40 active:bg-brand-500/60 transition-colors z-10"
          onMouseDown={onDragStart}
        />
        <div className="flex items-center justify-between p-4 border-b border-[var(--border)]">
          <div className="flex items-center gap-2">
            <LinkIcon size={16} className="text-brand-600 dark:text-brand-400" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Link Squash Test</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-surface-2">
            <X size={16} className="text-[var(--text-muted)]" />
          </button>
        </div>

        <div className="p-3 border-b border-[var(--border)]">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search test cases..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input pl-8 text-xs py-1.5"
              autoFocus
            />
          </div>
        </div>

        <div className="flex-1 overflow-auto scrollbar-thin p-1">
          {error && (
            <div className="p-3 text-xs text-red-500 bg-red-50 dark:bg-red-900/10 rounded-lg mb-2">
              {error}
            </div>
          )}

          {loading && (
            <div className="space-y-1">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="h-8 skeleton rounded" />
              ))}
            </div>
          )}

          {!loading && !error && tree.length === 0 && (
            <div className="text-center py-8 text-xs text-[var(--text-muted)]">No folders found</div>
          )}

          {filteredTree.map(folder => (
            <FolderNode
              key={folder.id}
              node={folder}
              onSelectTest={handleSelect}
              selectedTestId={selectedTestId ?? null}
              loadingFolders={loadingFolders}
              onToggle={handleToggle}
            />
          ))}
        </div>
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
    if (item.id === folderId) return { ...item, isExpanded: !item.isExpanded }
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
        ...f, children: [], isExpanded: false, isLoaded: false,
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
        const filteredTC = folder.children.filter(
          c => isTestCase(c) && (c.name.toLowerCase().includes(q) || c.reference?.toLowerCase().includes(q))
        )
        const filteredSub = filterFolders(folder.children.filter(isFolder) as TreeFolder[])
        const nameMatches = folder.name.toLowerCase().includes(q)
        const children = [...filteredSub, ...filteredTC] as TreeItem[]
        if (children.length === 0 && !nameMatches) return null
        return { ...folder, children, isExpanded: true, isLoaded: true } as TreeFolder
      })
      .filter((f): f is TreeFolder => f !== null)
  }
  return filterFolders(items)
}
