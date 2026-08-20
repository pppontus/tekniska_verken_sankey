import { describe, expect, it } from 'vitest'
import type { CanonicalPage } from '../types'
import { buildTree, groupChildren } from './tree'

function page(path: string, views: number): CanonicalPage {
  return {
    id: `main:${path}`,
    source: 'main',
    path,
    label: path.split('/').at(-1) || 'Startsida',
    publicUrl: `https://www.tekniskaverken.se${path}`,
    metrics: {
      pageViews: views,
      uniquePageViews: views / 2,
      entries: views / 4,
      bounceRate: 0.2,
      averageTimeOnPage: 20,
      exitRate: 0.3,
    },
  }
}

describe('buildTree', () => {
  it('summerar sidans egna visningar och grenens total separat', () => {
    const root = buildTree('main', [page('/el', 100), page('/el/avtal', 40), page('/vatten', 20)])
    expect(root?.subtree.pageViews).toBe(160)
    const el = root?.children.find((node) => node.path === '/el')
    expect(el?.own.pageViews).toBe(100)
    expect(el?.subtree.pageViews).toBe(140)
  })

  it('visar högst sju barn plus en summerad Övrigt-grupp', () => {
    const pages = Array.from({ length: 10 }, (_, index) => page(`/gren-${index + 1}`, 100 - index))
    const root = buildTree('main', pages)
    const grouped = groupChildren(root?.children ?? [])
    expect(grouped).toHaveLength(8)
    expect(grouped.at(-1)).toMatchObject({ isOther: true, label: 'Övrigt (3)' })
    expect(grouped.at(-1)?.subtreeViews).toBe(93 + 92 + 91)
  })
})
