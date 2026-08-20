import { ExternalLink, FileText, FolderTree } from 'lucide-react'
import type { FlowNode } from '../types'
import { formatDuration, formatInteger, formatPercent } from '../format'

interface DetailPanelProps {
  node: FlowNode
  sourceTotal: number
}

export function DetailPanel({ node, sourceTotal }: DetailPanelProps) {
  const share = sourceTotal ? node.subtree.pageViews / sourceTotal : 0
  const isPage = node.page !== null

  return (
    <aside className="detail-panel" aria-labelledby="detail-heading">
      <div className="detail-heading-row">
        <span className="eyebrow">Valt innehåll</span>
        {isPage ? <FileText size={19} aria-hidden="true" /> : <FolderTree size={19} aria-hidden="true" />}
      </div>
      <h2 id="detail-heading">{node.label}</h2>
      <p className="detail-path">{node.path}</p>

      <div className="detail-highlight">
        <span>Grenens sidvisningar</span>
        <strong>{formatInteger(node.subtree.pageViews)}</strong>
        <span>{formatPercent(share)} av vald webbplats</span>
      </div>

      <dl className="metric-list">
        <div>
          <dt>Sidans egna visningar</dt>
          <dd>{formatInteger(node.own.pageViews)}</dd>
        </div>
        <div>
          <dt>Unika sidvisningar</dt>
          <dd>{isPage ? formatInteger(node.own.uniquePageViews) : '–'}</dd>
        </div>
        <div>
          <dt>Ingångar</dt>
          <dd>{isPage ? formatInteger(node.own.entries) : '–'}</dd>
        </div>
        <div>
          <dt>Genomsnittlig tid</dt>
          <dd>{isPage ? formatDuration(node.own.averageTimeOnPage) : '–'}</dd>
        </div>
        <div>
          <dt>Avvisningsfrekvens</dt>
          <dd>{isPage ? formatPercent(node.own.bounceRate) : '–'}</dd>
        </div>
        <div>
          <dt>Exitfrekvens</dt>
          <dd>{isPage ? formatPercent(node.own.exitRate) : '–'}</dd>
        </div>
        <div>
          <dt>Direkta undersidor</dt>
          <dd>{formatInteger(node.children.length)}</dd>
        </div>
      </dl>

      {node.page && (
        <a className="public-link" href={node.page.publicUrl} target="_blank" rel="noreferrer">
          Öppna publik sida
          <ExternalLink size={17} aria-hidden="true" />
        </a>
      )}
    </aside>
  )
}
