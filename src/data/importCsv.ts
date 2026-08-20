import Papa from 'papaparse'
import type { CanonicalPage, DataQualitySummary, PageMetrics, SourceKey, TrafficDataset } from '../types'
import { mergeMetrics } from './metrics'
import { labelFromPath, normalizeRawUrl } from './normalize'
import { buildTree } from './tree'

const HEADER_ALIASES = {
  url: ['page url', 'pageurl', 'normalized url', 'url'],
  pageViews: ['page views', 'pageviews', 'page views (sum)', 'views'],
  uniquePageViews: ['unique page views', 'unique pageviews'],
  entries: ['entries'],
  bounceRate: ['page bounce rate', 'bounce rate'],
  averageTimeOnPage: ['average time on page', 'avg. time on page'],
  exitRate: ['exit rate'],
} as const

type ParsedRow = Record<string, string | undefined>

function cleanHeader(header: string): string {
  return header.replace(/^\uFEFF/, '').trim().toLocaleLowerCase('en-US')
}

function findHeader(headers: string[], aliases: readonly string[]): string | null {
  return headers.find((header) => aliases.includes(header)) ?? null
}

function numberValue(value: string | undefined): number {
  if (!value) return 0
  const cleaned = value.trim().replace(/[\s\u00A0]/g, '').replace(/%$/, '').replace(',', '.')
  const parsed = Number(cleaned)
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

function optionalNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return null
  const parsed = numberValue(value)
  return Number.isFinite(parsed) ? parsed : null
}

function rateValue(value: string | undefined): number | null {
  const parsed = optionalNumber(value)
  if (parsed === null) return null
  return parsed > 1 ? parsed / 100 : parsed
}

function metricsFromRow(row: ParsedRow, columns: Record<string, string | null>): PageMetrics {
  return {
    pageViews: numberValue(columns.pageViews ? row[columns.pageViews] : undefined),
    uniquePageViews: numberValue(
      columns.uniquePageViews ? row[columns.uniquePageViews] : undefined,
    ),
    entries: numberValue(columns.entries ? row[columns.entries] : undefined),
    bounceRate: rateValue(columns.bounceRate ? row[columns.bounceRate] : undefined),
    averageTimeOnPage: optionalNumber(
      columns.averageTimeOnPage ? row[columns.averageTimeOnPage] : undefined,
    ),
    exitRate: rateValue(columns.exitRate ? row[columns.exitRate] : undefined),
  }
}

export function importTrafficCsv(text: string): TrafficDataset {
  const quality: DataQualitySummary = {
    totalRows: 0,
    importedRows: 0,
    mergedRows: 0,
    filteredRows: 0,
    invalidRows: 0,
    sensitiveUrlRows: 0,
    technicalRows: 0,
  }

  const canonical = new Map<string, CanonicalPage>()
  let columns: Record<string, string | null> | null = null
  let columnError = ''

  Papa.parse<ParsedRow>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: cleanHeader,
    step(result) {
      quality.totalRows += 1
      quality.invalidRows += result.errors.length

      if (!columns) {
        const headers = (result.meta.fields ?? []).map(cleanHeader)
        columns = {
          url: findHeader(headers, HEADER_ALIASES.url),
          pageViews: findHeader(headers, HEADER_ALIASES.pageViews),
          uniquePageViews: findHeader(headers, HEADER_ALIASES.uniquePageViews),
          entries: findHeader(headers, HEADER_ALIASES.entries),
          bounceRate: findHeader(headers, HEADER_ALIASES.bounceRate),
          averageTimeOnPage: findHeader(headers, HEADER_ALIASES.averageTimeOnPage),
          exitRate: findHeader(headers, HEADER_ALIASES.exitRate),
        }
        if (!columns.url || !columns.pageViews) {
          columnError = 'Filen behöver innehålla kolumner för sidans URL och sidvisningar.'
          return
        }
      }

      if (columnError || !columns.url || !columns.pageViews) return
      const row = result.data
      const normalized = normalizeRawUrl(row[columns.url])
      if (normalized.hadSensitivePart) quality.sensitiveUrlRows += 1

      if (!normalized.ok) {
        if (normalized.reason === 'technical') quality.technicalRows += 1
        else if (normalized.reason === 'invalid') quality.invalidRows += 1
        else quality.filteredRows += 1
        return
      }

      const metrics = metricsFromRow(row, columns)
      if (metrics.pageViews <= 0) {
        quality.invalidRows += 1
        return
      }

      quality.importedRows += 1
      const id = `${normalized.source}:${normalized.path}`
      const existing = canonical.get(id)
      if (existing) {
        existing.metrics = mergeMetrics(existing.metrics, metrics)
        quality.mergedRows += 1
      } else {
        canonical.set(id, {
          id,
          source: normalized.source,
          path: normalized.path,
          label: labelFromPath(normalized.path),
          metrics,
          publicUrl: normalized.publicUrl,
        })
      }
    },
  })

  if (columnError) throw new Error(columnError)

  const pages: Record<SourceKey, CanonicalPage[]> = { main: [], old: [], my: [] }
  canonical.forEach((page) => pages[page.source].push(page))
  for (const source of Object.keys(pages) as SourceKey[]) {
    pages[source].sort((a, b) => b.metrics.pageViews - a.metrics.pageViews)
  }

  if (!canonical.size) {
    throw new Error('Ingen användbar webbtrafik hittades i filen.')
  }

  return {
    pages,
    roots: {
      main: buildTree('main', pages.main),
      old: buildTree('old', pages.old),
      my: buildTree('my', pages.my),
    },
    quality,
  }
}
