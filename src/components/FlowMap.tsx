import { ChevronLeft, ChevronRight, Layers3 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatInteger } from '../format'
import type { FlowNode, VisibleFlowItem } from '../types'
import { groupChildren, pathToNode } from '../data/tree'
import {
  calculateFlowContentHeight,
  FLOW_CARD_GAP,
  FLOW_CARD_HEIGHT,
  FLOW_COLUMN_GAP,
  FLOW_COLUMN_WIDTH,
} from './flowLayout'

const COLUMN_LABEL_HEIGHT = 44

interface Column {
  parent: FlowNode | null
  items: VisibleFlowItem[]
  label: string
}

interface PositionedItem extends VisibleFlowItem {
  x: number
  y: number
}

interface FlowMapProps {
  root: FlowNode
  selected: FlowNode
  onSelect: (node: FlowNode) => void
}

function visibleColumns(root: FlowNode, selected: FlowNode): Column[] {
  const activePath = pathToNode(root, selected.path)
  const columns: Column[] = [
    {
      parent: null,
      label: 'Webbplats',
      items: [
        {
          id: root.id,
          label: root.label,
          path: root.path,
          subtreeViews: root.subtree.pageViews,
          ownViews: root.own.pageViews,
          node: root,
          groupedNodes: [],
          isOther: false,
        },
      ],
    },
  ]

  activePath.forEach((parent, index) => {
    if (!parent.children.length) return
    columns.push({
      parent,
      label: index === 0 ? 'Huvudinnehåll' : `Nivå ${index + 1}`,
      items: groupChildren(parent.children),
    })
  })
  return columns
}

function positionColumns(columns: Column[], contentHeight: number): PositionedItem[][] {
  return columns.map((column, columnIndex) => {
    const height = column.items.length * FLOW_CARD_HEIGHT + Math.max(0, column.items.length - 1) * FLOW_CARD_GAP
    const startY = Math.max(0, (contentHeight - height) / 2)
    return column.items.map((item, index) => ({
      ...item,
      x: columnIndex * (FLOW_COLUMN_WIDTH + FLOW_COLUMN_GAP),
      y: startY + index * (FLOW_CARD_HEIGHT + FLOW_CARD_GAP),
    }))
  })
}

export function FlowMap({ root, selected, onSelect }: FlowMapProps) {
  const [otherItems, setOtherItems] = useState<FlowNode[]>([])
  const columns = useMemo(() => visibleColumns(root, selected), [root, selected])
  const contentHeight = useMemo(() => calculateFlowContentHeight(columns.map((column) => column.items.length)), [columns])
  const positioned = useMemo(() => positionColumns(columns, contentHeight), [columns, contentHeight])
  const width = Math.max(760, columns.length * FLOW_COLUMN_WIDTH + (columns.length - 1) * FLOW_COLUMN_GAP)
  const diagramHeight = contentHeight + COLUMN_LABEL_HEIGHT
  const activePath = pathToNode(root, selected.path)
  const mobileChildren = groupChildren(selected.children)

  return (
    <div className="flow-shell">
      <div className="desktop-flow" aria-label="Förenklad innehållshierarki">
        <div className="flow-scroll">
          <div className="flow-diagram" style={{ width, height: diagramHeight }}>
            <div className="flow-column-labels" aria-hidden="true">
              {columns.map((column, index) => (
                <span key={`${column.label}-${index}`} style={{ left: index * (FLOW_COLUMN_WIDTH + FLOW_COLUMN_GAP) }}>
                  {column.label}
                </span>
              ))}
            </div>

            <svg className="flow-links" width={width} height={diagramHeight} aria-hidden="true">
              {columns.slice(1).flatMap((column, columnIndex) => {
                const currentIndex = columnIndex + 1
                const previous = positioned[currentIndex - 1]
                const current = positioned[currentIndex]
                const source = previous.find((item) => item.node?.id === column.parent?.id)
                if (!source || !column.parent) return []

                return current.map((target) => {
                  const ratio = column.parent?.subtree.pageViews
                    ? target.subtreeViews / column.parent.subtree.pageViews
                    : 0
                  const strokeWidth = Math.max(3, Math.min(36, Math.sqrt(ratio) * 38))
                  const startX = source.x + FLOW_COLUMN_WIDTH
                  const startY = source.y + FLOW_CARD_HEIGHT / 2 + COLUMN_LABEL_HEIGHT
                  const endX = target.x
                  const endY = target.y + FLOW_CARD_HEIGHT / 2 + COLUMN_LABEL_HEIGHT
                  const bend = (endX - startX) * 0.48
                  return (
                    <path
                      key={`${source.id}-${target.id}`}
                      className={target.node?.id === selected.id ? 'flow-link is-active' : 'flow-link'}
                      d={`M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`}
                      strokeWidth={strokeWidth}
                    />
                  )
                })
              })}
            </svg>

            {positioned.flatMap((items, columnIndex) =>
              items.map((item) => {
                const selectedItem = item.node?.id === selected.id
                const onClick = () => {
                  if (item.isOther) setOtherItems(item.groupedNodes)
                  else if (item.node) onSelect(item.node)
                }
                return (
                  <button
                    key={`${columnIndex}-${item.id}`}
                    type="button"
                    className={`flow-node${selectedItem ? ' is-selected' : ''}${item.isOther ? ' is-other' : ''}`}
                    style={{ left: item.x, top: item.y + COLUMN_LABEL_HEIGHT }}
                    onClick={onClick}
                    aria-pressed={selectedItem}
                    aria-label={`${item.label}: ${formatInteger(item.subtreeViews)} sidvisningar i grenen, ${formatInteger(item.ownViews)} på sidan`}
                  >
                    <span className="flow-node-title">{item.label}</span>
                    <span className="flow-node-value">{formatInteger(item.subtreeViews)}</span>
                    <span className="flow-node-meta">{item.isOther ? 'Samlad grupp' : `${formatInteger(item.ownViews)} på sidan`}</span>
                    <ChevronRight size={17} aria-hidden="true" />
                  </button>
                )
              }),
            )}
          </div>
        </div>

        {otherItems.length > 0 && (
          <div className="other-drawer" role="region" aria-label="Sidor i Övrigt">
            <div>
              <span className="eyebrow">Övrigt</span>
              <h3>Fler innehållsgrenar</h3>
            </div>
            <button type="button" className="text-button" onClick={() => setOtherItems([])}>
              Stäng
            </button>
            <div className="other-list">
              {otherItems.map((node) => (
                <button key={node.id} type="button" onClick={() => { onSelect(node); setOtherItems([]) }}>
                  <span>{node.label}</span>
                  <strong>{formatInteger(node.subtree.pageViews)}</strong>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mobile-flow">
        <div className="mobile-path" aria-label="Aktiv sökväg">
          {activePath.slice(0, -1).map((node) => (
            <button key={node.id} type="button" onClick={() => onSelect(node)}>
              <ChevronLeft size={17} aria-hidden="true" />
              {node.label}
            </button>
          ))}
        </div>
        <div className="mobile-current">
          <Layers3 size={21} aria-hidden="true" />
          <div>
            <span>Aktiv gren</span>
            <strong>{selected.label}</strong>
          </div>
          <b>{formatInteger(selected.subtree.pageViews)}</b>
        </div>
        <div className="mobile-children">
          {mobileChildren.length ? (
            mobileChildren.map((item) => {
              const ratio = selected.subtree.pageViews ? item.subtreeViews / selected.subtree.pageViews : 0
              return (
                <button
                  type="button"
                  key={item.id}
                  onClick={() => {
                    if (item.isOther) setOtherItems(item.groupedNodes)
                    else if (item.node) onSelect(item.node)
                  }}
                >
                  <span className="mobile-bar" style={{ width: `${Math.max(4, ratio * 100)}%` }} aria-hidden="true" />
                  <span className="mobile-child-copy">
                    <span>{item.label}</span>
                    <strong>{formatInteger(item.subtreeViews)}</strong>
                  </span>
                  <ChevronRight size={19} aria-hidden="true" />
                </button>
              )
            })
          ) : (
            <p className="mobile-end">Den här sidan har inga underliggande nivåer i filen.</p>
          )}
        </div>
        {otherItems.length > 0 && (
          <div className="mobile-other">
            <div><strong>Fler innehållsgrenar</strong><button type="button" onClick={() => setOtherItems([])}>Stäng</button></div>
            {otherItems.map((node) => (
              <button key={node.id} type="button" onClick={() => { onSelect(node); setOtherItems([]) }}>
                <span>{node.label}</span><b>{formatInteger(node.subtree.pageViews)}</b>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
