export type SourceKey = 'main' | 'old' | 'my'

export interface PageMetrics {
  pageViews: number
  uniquePageViews: number
  entries: number
  bounceRate: number | null
  averageTimeOnPage: number | null
  exitRate: number | null
}

export interface CanonicalPage {
  id: string
  source: SourceKey
  path: string
  label: string
  metrics: PageMetrics
  publicUrl: string
}

export interface FlowNode {
  id: string
  source: SourceKey
  path: string
  label: string
  depth: number
  own: PageMetrics
  subtree: PageMetrics
  children: FlowNode[]
  page: CanonicalPage | null
}

export interface DataQualitySummary {
  totalRows: number
  importedRows: number
  mergedRows: number
  filteredRows: number
  invalidRows: number
  sensitiveUrlRows: number
  technicalRows: number
}

export interface TrafficDataset {
  roots: Record<SourceKey, FlowNode | null>
  pages: Record<SourceKey, CanonicalPage[]>
  quality: DataQualitySummary
}

export interface VisibleFlowItem {
  id: string
  label: string
  path: string
  subtreeViews: number
  ownViews: number
  node: FlowNode | null
  groupedNodes: FlowNode[]
  isOther: boolean
}
