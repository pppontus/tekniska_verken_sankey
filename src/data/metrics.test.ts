import { describe, expect, it } from 'vitest'
import { mergeMetrics } from './metrics'

describe('mergeMetrics', () => {
  it('summerar volymer och viktar frekvenser med relevant volym', () => {
    const result = mergeMetrics(
      { pageViews: 100, uniquePageViews: 70, entries: 20, bounceRate: 0.5, averageTimeOnPage: 10, exitRate: 0.2 },
      { pageViews: 300, uniquePageViews: 210, entries: 80, bounceRate: 0.25, averageTimeOnPage: 30, exitRate: 0.4 },
    )
    expect(result.pageViews).toBe(400)
    expect(result.uniquePageViews).toBe(280)
    expect(result.entries).toBe(100)
    expect(result.bounceRate).toBeCloseTo(0.3)
    expect(result.averageTimeOnPage).toBeCloseTo(25)
    expect(result.exitRate).toBeCloseTo(0.35)
  })
})
