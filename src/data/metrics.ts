import type { PageMetrics } from '../types'

export const EMPTY_METRICS: PageMetrics = {
  pageViews: 0,
  uniquePageViews: 0,
  entries: 0,
  bounceRate: null,
  averageTimeOnPage: null,
  exitRate: null,
}

function weighted(
  left: number | null,
  leftWeight: number,
  right: number | null,
  rightWeight: number,
): number | null {
  const safeLeftWeight = left === null ? 0 : Math.max(0, leftWeight)
  const safeRightWeight = right === null ? 0 : Math.max(0, rightWeight)
  const total = safeLeftWeight + safeRightWeight
  if (!total) return left ?? right
  return ((left ?? 0) * safeLeftWeight + (right ?? 0) * safeRightWeight) / total
}

export function mergeMetrics(left: PageMetrics, right: PageMetrics): PageMetrics {
  const leftBounceWeight = left.entries || left.pageViews
  const rightBounceWeight = right.entries || right.pageViews

  return {
    pageViews: left.pageViews + right.pageViews,
    uniquePageViews: left.uniquePageViews + right.uniquePageViews,
    entries: left.entries + right.entries,
    bounceRate: weighted(left.bounceRate, leftBounceWeight, right.bounceRate, rightBounceWeight),
    averageTimeOnPage: weighted(
      left.averageTimeOnPage,
      left.pageViews,
      right.averageTimeOnPage,
      right.pageViews,
    ),
    exitRate: weighted(left.exitRate, left.pageViews, right.exitRate, right.pageViews),
  }
}

export function cloneMetrics(metrics: PageMetrics = EMPTY_METRICS): PageMetrics {
  return { ...metrics }
}
