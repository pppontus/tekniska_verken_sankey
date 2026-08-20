import type { CanonicalPage, FlowNode, PageMetrics, SourceKey, VisibleFlowItem } from '../types'
import { cloneMetrics, EMPTY_METRICS, mergeMetrics } from './metrics'
import { labelFromPath, SOURCE_META } from './normalize'

function createNode(source: SourceKey, path: string, depth: number): FlowNode {
  return {
    id: `${source}:${path}`,
    source,
    path,
    label: path === '/' ? SOURCE_META[source].label : labelFromPath(path),
    depth,
    own: cloneMetrics(),
    subtree: cloneMetrics(),
    children: [],
    page: null,
  }
}

export function buildTree(source: SourceKey, pages: CanonicalPage[]): FlowNode | null {
  if (!pages.length) return null

  const root = createNode(source, '/', 0)
  const nodes = new Map<string, FlowNode>([['/', root]])

  for (const page of pages) {
    if (page.path === '/') {
      root.own = cloneMetrics(page.metrics)
      root.page = page
      continue
    }

    const segments = page.path.split('/').filter(Boolean)
    let parent = root
    let path = ''
    segments.forEach((segment, index) => {
      path += `/${segment}`
      let node = nodes.get(path)
      if (!node) {
        node = createNode(source, path, index + 1)
        nodes.set(path, node)
        parent.children.push(node)
      }
      parent = node
    })
    parent.own = cloneMetrics(page.metrics)
    parent.page = page
  }

  function total(node: FlowNode): PageMetrics {
    node.children.sort((a, b) => a.label.localeCompare(b.label, 'sv'))
    node.subtree = node.children.reduce(
      (sum, child) => mergeMetrics(sum, total(child)),
      cloneMetrics(node.own),
    )
    return node.subtree
  }

  total(root)
  return root
}

export function findNode(root: FlowNode, path: string): FlowNode | null {
  if (root.path === path) return root
  for (const child of root.children) {
    const match = findNode(child, path)
    if (match) return match
  }
  return null
}

export function pathToNode(root: FlowNode, path: string): FlowNode[] {
  const result: FlowNode[] = []
  function visit(node: FlowNode): boolean {
    result.push(node)
    if (node.path === path) return true
    for (const child of node.children) {
      if (path === child.path || path.startsWith(`${child.path}/`)) {
        if (visit(child)) return true
      }
    }
    result.pop()
    return false
  }
  return visit(root) ? result : [root]
}

export function groupChildren(children: FlowNode[], limit = 7): VisibleFlowItem[] {
  const sorted = [...children].sort((a, b) => b.subtree.pageViews - a.subtree.pageViews)
  if (sorted.length <= limit) {
    return sorted.map((node) => ({
      id: node.id,
      label: node.label,
      path: node.path,
      subtreeViews: node.subtree.pageViews,
      ownViews: node.own.pageViews,
      node,
      groupedNodes: [],
      isOther: false,
    }))
  }

  const visible = sorted.slice(0, limit)
  const rest = sorted.slice(limit)
  return [
    ...visible.map((node) => ({
      id: node.id,
      label: node.label,
      path: node.path,
      subtreeViews: node.subtree.pageViews,
      ownViews: node.own.pageViews,
      node,
      groupedNodes: [],
      isOther: false,
    })),
    {
      id: `other:${rest[0]?.source ?? 'main'}:${rest[0]?.depth ?? 0}`,
      label: `Övrigt (${rest.length})`,
      path: '',
      subtreeViews: rest.reduce((sum, node) => sum + node.subtree.pageViews, 0),
      ownViews: rest.reduce((sum, node) => sum + node.own.pageViews, 0),
      node: null,
      groupedNodes: rest,
      isOther: true,
    },
  ]
}

export function topChild(node: FlowNode): FlowNode | null {
  return [...node.children].sort((a, b) => b.subtree.pageViews - a.subtree.pageViews)[0] ?? null
}

export function sumPageViews(pages: CanonicalPage[]): number {
  return pages.reduce((sum, page) => sum + page.metrics.pageViews, 0)
}

export { EMPTY_METRICS }
