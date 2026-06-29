import fs from 'fs'
import path from 'path'
import type { Metadata } from 'next'
import { ThemeProvider } from '@/components/ThemeProvider'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import './globals.css'

export const metadata: Metadata = {
  title: process.env.NEXT_PUBLIC_APP_TITLE || 'Verity Studio',
  description: 'Event Certification Studio - QA Pipeline Orchestration',
}

function loadMetadata() {
  const metaDir = path.join(process.cwd(), 'metadata')
  const load = (file: string) => {
    try {
      const raw = fs.readFileSync(path.join(metaDir, file), 'utf-8')
      return JSON.parse(raw)
    } catch {
      return []
    }
  }

  const templates: Record<string, string> = {}
  const templatesDir = path.join(metaDir, 'templates')
  try {
    const files = fs.readdirSync(templatesDir)
    for (const file of files) {
      if (file.endsWith('.json')) {
        const raw = fs.readFileSync(path.join(templatesDir, file), 'utf-8')
        templates[file.replace('.json', '')] = raw
      }
    }
  } catch {}

  return {
    flows: load('flows.json'),
    producers: load('producers.json'),
    events: load('events.json'),
    templates,
  }
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const metadata = loadMetadata()

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider metadata={metadata}>
          <div className="flex h-screen overflow-hidden">
            <Sidebar />
            <div className="flex flex-col flex-1 min-w-0">
              <TopBar />
              <main className="flex-1 overflow-auto scrollbar-thin">
                {children}
              </main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  )
}
