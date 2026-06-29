'use client'

import { useMemo, useCallback } from 'react'
import {
  ReactFlow,
  Node,
  Edge,
  Background,
  Controls,
  useNodesState,
  useEdgesState,
  MarkerType,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'

const stageIcons: Record<string, string> = {
  event: '📤',
  kafka: '📨',
  consumer: '📥',
  database: '🗄️',
  assertions: '✅',
  'rest-api': '🌐',
  'response-assertions': '🔍',
  report: '📊',
}

const stageColors: Record<string, string> = {
  event: '#6366f1',
  kafka: '#f59e0b',
  consumer: '#10b981',
  database: '#3b82f6',
  assertions: '#8b5cf6',
  'rest-api': '#ec4899',
  'response-assertions': '#14b8a6',
  report: '#f59e0b',
}

interface WorkflowGraphProps {
  flow: {
    id: string
    name: string
    stages: string[]
    color: string
  }
  state: {
    flowId: string | null
  }
}

export function WorkflowGraph({ flow, state }: WorkflowGraphProps) {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const stageSpacing = 180
    const nodes: Node[] = flow.stages.map((stage, i) => ({
      id: stage,
      position: { x: i * stageSpacing, y: 50 },
      data: {
        label: (
          <div className="flex flex-col items-center gap-1 min-w-[100px]">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
              style={{ backgroundColor: `${stageColors[stage] || '#6b7280'}20` }}
            >
              {stageIcons[stage] || '⚙️'}
            </div>
            <span className="text-[11px] font-medium capitalize whitespace-nowrap">
              {stage.replace(/-/g, ' ')}
            </span>
            <span className="text-[10px] text-gray-400">Waiting</span>
          </div>
        ),
      },
      style: {
        background: 'transparent',
        border: 'none',
        padding: 0,
      },
    }))

    const edges: Edge[] = flow.stages.slice(0, -1).map((stage, i) => ({
      id: `e-${stage}-${flow.stages[i + 1]}`,
      source: stage,
      target: flow.stages[i + 1],
      animated: false,
      style: { stroke: '#94a3b8', strokeWidth: 2 },
      markerEnd: { type: MarkerType.ArrowClosed, color: '#94a3b8' },
    }))

    return { nodes, edges }
  }, [flow])

  const [nodes, , onNodesChange] = useNodesState(initialNodes)
  const [edges, , onEdgesChange] = useEdgesState(initialEdges)

  return (
    <div className="card overflow-hidden">
      <h3 className="text-sm font-medium text-[var(--text-secondary)] mb-3">
        Workflow: {flow.name}
      </h3>
      <div className="h-[180px] bg-[var(--surface-0)] rounded-lg">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          fitView
          fitViewOptions={{ padding: 0.3 }}
          proOptions={{ hideAttribution: true }}
          nodesDraggable={false}
          nodesConnectable={false}
          elementsSelectable={false}
        >
          <Background color="#334155" gap={20} size={1} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>
    </div>
  )
}
