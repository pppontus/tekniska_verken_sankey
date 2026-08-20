import { describe, expect, it } from 'vitest'
import { importTrafficCsv } from './importCsv'

describe('importTrafficCsv', () => {
  it('läser citerade kommatecken och slår ihop normaliserade URL-varianter', () => {
    const csv = `Page URL,Page views,Unique page views,Entries,Page bounce rate,Average time on page,Exit rate
"https://www.tekniskaverken.se/el/avtal?val=a,b",100,70,20,0.5,10,0.2
https://tekniskaverken.se/EL/avtal/,300,210,80,0.25,30,0.4`
    const dataset = importTrafficCsv(csv)
    expect(dataset.pages.main).toHaveLength(1)
    expect(dataset.pages.main[0]?.path).toBe('/el/avtal')
    expect(dataset.pages.main[0]?.metrics.pageViews).toBe(400)
    expect(dataset.pages.main[0]?.metrics.averageTimeOnPage).toBeCloseTo(25)
    expect(dataset.quality.sensitiveUrlRows).toBe(1)
    expect(dataset.quality.mergedRows).toBe(1)
  })

  it('läser BOM och semikolon i den äldre tvåkolumnsvarianten', () => {
    const csv = '\uFEFFNormalized URL;Page views (sum)\nhttps://tekniskaverken.se/foretag;42\nhttps://gamla.tekniskaverken.se/arkiv;9'
    const dataset = importTrafficCsv(csv)
    expect(dataset.pages.main[0]?.metrics.pageViews).toBe(42)
    expect(dataset.pages.old[0]?.metrics.pageViews).toBe(9)
    expect(dataset.roots.my).toBeNull()
  })

  it('redovisar filtrerade och tekniska rader utan råa exempel', () => {
    const csv = `Page URL,Page views
https://beta.tekniskaverken.se/test,10
https://www.tekniskaverken.se/_internal/hemligt,11
https://www.tekniskaverken.se/kundservice,12`
    const dataset = importTrafficCsv(csv)
    expect(dataset.quality.filteredRows).toBe(1)
    expect(dataset.quality.technicalRows).toBe(1)
    expect(dataset.pages.main).toHaveLength(1)
  })
})
