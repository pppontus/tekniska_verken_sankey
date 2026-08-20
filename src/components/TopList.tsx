import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState } from 'react'
import { formatDuration, formatInteger, formatPercent } from '../format'
import type { CanonicalPage } from '../types'

type SortKey = 'pageViews' | 'uniquePageViews' | 'entries' | 'averageTimeOnPage' | 'exitRate'

interface TopListProps {
  pages: CanonicalPage[]
  query: string
  onSelect: (page: CanonicalPage) => void
  selectedPath: string
}

const labels: Record<SortKey, string> = {
  pageViews: 'Sidvisningar',
  uniquePageViews: 'Unika',
  entries: 'Ingångar',
  averageTimeOnPage: 'Tid',
  exitRate: 'Exit',
}

export function TopList({ pages, query, onSelect, selectedPath }: TopListProps) {
  const [sortKey, setSortKey] = useState<SortKey>('pageViews')
  const [ascending, setAscending] = useState(false)

  const visible = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('sv-SE')
    return pages
      .filter((page) => !needle || `${page.label} ${page.path}`.toLocaleLowerCase('sv-SE').includes(needle))
      .sort((left, right) => {
        const leftValue = left.metrics[sortKey] ?? -1
        const rightValue = right.metrics[sortKey] ?? -1
        const difference = leftValue - rightValue
        return ascending ? difference : -difference
      })
      .slice(0, 250)
  }, [ascending, pages, query, sortKey])

  function changeSort(next: SortKey) {
    if (next === sortKey) setAscending((value) => !value)
    else {
      setSortKey(next)
      setAscending(false)
    }
  }

  function SortIcon({ column }: { column: SortKey }) {
    if (column !== sortKey) return <ChevronsUpDown size={15} aria-hidden="true" />
    return ascending ? <ArrowUp size={15} aria-hidden="true" /> : <ArrowDown size={15} aria-hidden="true" />
  }

  return (
    <div className="toplist-card">
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">Sida</th>
              {(Object.keys(labels) as SortKey[]).map((column) => (
                <th key={column} scope="col">
                  <button type="button" onClick={() => changeSort(column)}>
                    {labels[column]}
                    <SortIcon column={column} />
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((page, index) => (
              <tr key={page.id} className={page.path === selectedPath ? 'is-selected' : ''}>
                <td data-label="Sida">
                  <button className="page-cell" type="button" onClick={() => onSelect(page)}>
                    <span className="rank">{index + 1}</span>
                    <span>
                      <strong>{page.label}</strong>
                      <small>{page.path}</small>
                    </span>
                  </button>
                </td>
                <td data-label="Sidvisningar">{formatInteger(page.metrics.pageViews)}</td>
                <td data-label="Unika">{formatInteger(page.metrics.uniquePageViews)}</td>
                <td data-label="Ingångar">{formatInteger(page.metrics.entries)}</td>
                <td data-label="Tid">{formatDuration(page.metrics.averageTimeOnPage)}</td>
                <td data-label="Exit">{formatPercent(page.metrics.exitRate)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length && <p className="empty-results">Inga sidor matchar din sökning.</p>}
      {visible.length === 250 && <p className="table-note">Visar de 250 första resultaten.</p>}
    </div>
  )
}
