'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'

type Theme = 'light' | 'dark'

interface Flow {
  id: string
  name: string
  description: string
  icon: string
  stages: string[]
  color: string
}

interface Producer {
  id: string
  name: string
  icon: string
  description: string
  kafkaTopic: string
  supportedEvents: string[]
}

interface EventDef {
  id: string
  producerId: string
  version: string
  description: string
  schemaVersion: string
  category: string
  templateRef: string
}

interface AppMetadata {
  flows: Flow[]
  producers: Producer[]
  events: EventDef[]
  templates: Record<string, string>
}

interface AppContextType {
  theme: Theme
  toggleTheme: () => void
  metadata: AppMetadata
  gitlabUrl: string
  gitlabProjectId: string
  gitlabToken: string
  gitlabBranch: string
  pollingInterval: number
  artifactPaths: string
  htmlReportPath: string
  maxPipelines: number
  squashUrl: string
  squashToken: string
  squashProjectId: string
  squashRootFolderId: string
  showSquashTests: boolean
  triggerProjectId: string
  triggerPat: string
}

const AppContext = createContext<AppContextType | undefined>(undefined)

export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used within ThemeProvider')
  return ctx
}

export function ThemeProvider({
  children,
  metadata,
}: {
  children: ReactNode
  metadata: AppMetadata
}) {
  const [theme, setTheme] = useState<Theme>('dark')

  useEffect(() => {
    const stored = localStorage.getItem('verity-theme') as Theme | null
    if (stored) setTheme(stored)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('verity-theme', theme)
  }, [theme])

  const toggleTheme = () => setTheme(t => (t === 'dark' ? 'light' : 'dark'))

  const value: AppContextType = {
    theme,
    toggleTheme,
    metadata,
    gitlabUrl: process.env.NEXT_PUBLIC_GITLAB_URL || '',
    gitlabProjectId: process.env.NEXT_PUBLIC_GITLAB_PROJECT_ID || '',
    gitlabToken: process.env.NEXT_PUBLIC_GITLAB_ACCESS_TOKEN || '',
    gitlabBranch: process.env.NEXT_PUBLIC_GITLAB_DEFAULT_BRANCH || 'main',
    pollingInterval: parseInt(process.env.NEXT_PUBLIC_GITLAB_POLLING_INTERVAL || '5000'),
    artifactPaths: process.env.NEXT_PUBLIC_GITLAB_ARTIFACT_PATHS || 'reports/',
    htmlReportPath: process.env.NEXT_PUBLIC_GITLAB_HTML_REPORT_PATH || 'reports/certification.html',
    maxPipelines: parseInt(process.env.NEXT_PUBLIC_GITLAB_MAX_PIPELINES || '100'),
    squashUrl: process.env.NEXT_PUBLIC_SQUASH_URL || '',
    squashToken: process.env.NEXT_PUBLIC_SQUASH_TOKEN || '',
    squashProjectId: process.env.NEXT_PUBLIC_SQUASH_PROJECT_ID || '1',
    squashRootFolderId: process.env.NEXT_PUBLIC_SQUASH_ROOT_FOLDER_ID || '',
    showSquashTests: process.env.NEXT_PUBLIC_SHOW_SQUASH_TESTS === 'true',
    triggerProjectId: process.env.NEXT_PUBLIC_GITLAB_TRIGGER_PIPELINE_PROJECT_ID || '',
    triggerPat: process.env.GITLAB_TRIGGER_PIPELINE_PAT || '',
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
