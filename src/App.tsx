import {
  BarChart3,
  CheckCircle2,
  FileLock2,
  FileUp,
  GitBranch,
  Info,
  LayoutList,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { ChangeEvent, DragEvent, useMemo, useRef, useState } from 'react'
import { DetailPanel } from './components/DetailPanel'
import { FlowMap } from './components/FlowMap'
import { TopList } from './components/TopList'
import { importTrafficCsv } from './data/importCsv'
import { SOURCE_META } from './data/normalize'
import { findNode, sumPageViews, topChild } from './data/tree'
import { formatDuration, formatInteger } from './format'
import type { CanonicalPage, FlowNode, SourceKey, TrafficDataset } from './types'

type ViewKey = 'flow' | 'list'

const SOURCE_ORDER: SourceKey[] = ['main', 'old', 'my']

function initialNode(root: FlowNode): FlowNode {
  return topChild(root) ?? root
}

function Header({ hasData, onChooseFile }: { hasData: boolean; onChooseFile: () => void }) {
  return (
    <header className="site-header">
      <div className="header-inner">
        <div className="brand-lockup">
          <img src={`${import.meta.env.BASE_URL}tekniska-verken-logo.svg`} alt="Tekniska verken" />
          <span aria-hidden="true" />
          <div>
            <small>Analysverktyg</small>
            <strong>Trafikflöde</strong>
          </div>
        </div>
        {hasData && (
          <button type="button" className="header-file-button" onClick={onChooseFile}>
            <FileUp size={18} aria-hidden="true" />
            <span>Byt CSV-fil</span>
          </button>
        )}
      </div>
    </header>
  )
}

function EmptyState({ onChooseFile, onDrop }: { onChooseFile: () => void; onDrop: (file: File) => void }) {
  const [dragging, setDragging] = useState(false)

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) onDrop(file)
  }

  return (
    <main className="empty-page">
      <section className="empty-intro">
        <div className="empty-copy">
          <span className="eyebrow light">Webbanalys, förenklad</span>
          <h1>Utforska webbens innehåll</h1>
          <p>
            Se vilka innehållsgrenar och sidor som används mest. Verktyget skapar en tydlig hierarki från
            webbens URL:er och hjälper dig hitta både toppar och oväntade mönster.
          </p>
          <ul className="benefit-list">
            <li><GitBranch size={19} aria-hidden="true" />Följ de största innehållsgrenarna nivå för nivå</li>
            <li><LayoutList size={19} aria-hidden="true" />Jämför sidor i en sök- och sorterbar topplista</li>
            <li><Sparkles size={19} aria-hidden="true" />Få ett tydligt svar direkt efter inläsning</li>
          </ul>
        </div>

        <div
          className={`upload-card${dragging ? ' is-dragging' : ''}`}
          onDragEnter={(event) => { event.preventDefault(); setDragging(true) }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
        >
          <div className="upload-icon"><FileLock2 size={30} aria-hidden="true" /></div>
          <h2>Läs in trafikdata</h2>
          <p>Välj eller släpp en CSV-fil från Piwik PRO.</p>
          <button type="button" className="primary-button" onClick={onChooseFile}>
            <FileUp size={19} aria-hidden="true" />
            Välj CSV-fil
          </button>
          <div className="privacy-statement">
            <ShieldCheck size={20} aria-hidden="true" />
            <span><strong>Filen stannar på din enhet</strong>Ingen data laddas upp eller sparas.</span>
          </div>
        </div>
      </section>

      <section className="privacy-grid" aria-label="Så skyddas din data">
        <article>
          <LockKeyhole size={22} aria-hidden="true" />
          <div><h2>Endast i minnet</h2><p>Omladdning av sidan rensar all inläst data.</p></div>
        </article>
        <article>
          <ShieldCheck size={22} aria-hidden="true" />
          <div><h2>Inga nätverksanrop</h2><p>Appen är tekniskt spärrad från att skicka data.</p></div>
        </article>
        <article>
          <CheckCircle2 size={22} aria-hidden="true" />
          <div><h2>Automatisk städning</h2><p>Känsliga query-parametrar tas bort direkt.</p></div>
        </article>
      </section>
    </main>
  )
}

interface DashboardProps {
  dataset: TrafficDataset
  source: SourceKey
  setSource: (source: SourceKey) => void
  selected: FlowNode
  setSelected: (node: FlowNode) => void
  period: string
  setPeriod: (period: string) => void
}

function Dashboard({
  dataset,
  source,
  setSource,
  selected,
  setSelected,
  period,
  setPeriod,
}: DashboardProps) {
  const [view, setView] = useState<ViewKey>('flow')
  const [query, setQuery] = useState('')
  const root = dataset.roots[source]
  const pages = dataset.pages[source]

  const searchResults = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase('sv-SE')
    if (!needle) return []
    return pages
      .filter((page) => `${page.label} ${page.path}`.toLocaleLowerCase('sv-SE').includes(needle))
      .slice(0, 8)
  }, [pages, query])

  if (!root) return null

  function chooseSource(next: SourceKey) {
    const nextRoot = dataset.roots[next]
    if (!nextRoot) return
    setSource(next)
    setSelected(initialNode(nextRoot))
    setQuery('')
  }

  function selectPage(page: CanonicalPage) {
    const match = findNode(root as FlowNode, page.path)
    if (match) setSelected(match)
    setView('flow')
  }

  const totalViews = sumPageViews(pages)
  const availableSources = SOURCE_ORDER.filter((key) => dataset.roots[key])

  return (
    <main className="dashboard-page">
      <section className="dashboard-intro">
        <div>
          <span className="eyebrow">Innehållsanalys</span>
          <h1>Så används webbens innehåll</h1>
          <p>Utforska popularitet per webbplats, gren och sida.</p>
        </div>
        <div className="local-status"><ShieldCheck size={19} aria-hidden="true" /><span>Lokalt läge<strong>Ingen data lämnar enheten</strong></span></div>
      </section>

      <section className="control-bar" aria-label="Analysinställningar">
        <div className="source-control">
          <span>Webbplats</span>
          <div className="segmented-control">
            {availableSources.map((key) => (
              <button
                key={key}
                type="button"
                className={source === key ? 'is-active' : ''}
                onClick={() => chooseSource(key)}
                aria-pressed={source === key}
              >
                {SOURCE_META[key].shortLabel}
              </button>
            ))}
          </div>
        </div>

        <label className="period-field">
          <span>Period</span>
          <input
            value={period}
            onChange={(event) => setPeriod(event.target.value)}
            placeholder="Period ej angiven"
            maxLength={60}
          />
        </label>

        <div className="search-field">
          <label htmlFor="site-search">Sök sida eller sökväg</label>
          <div><Search size={19} aria-hidden="true" /><input id="site-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Sök i innehållet" />{query && <button type="button" onClick={() => setQuery('')} aria-label="Rensa sökning"><X size={17} /></button>}</div>
          {query && view === 'flow' && (
            <div className="search-results">
              {searchResults.length ? searchResults.map((page) => (
                <button key={page.id} type="button" onClick={() => selectPage(page)}>
                  <span><strong>{page.label}</strong><small>{page.path}</small></span>
                  <b>{formatInteger(page.metrics.pageViews)}</b>
                </button>
              )) : <p>Inga träffar</p>}
            </div>
          )}
        </div>
      </section>

      <section className="kpi-grid" aria-label="Översikt">
        <article><span>Sidvisningar</span><strong>{formatInteger(totalViews)}</strong><small>På vald webbplats</small></article>
        <article><span>Sidor</span><strong>{formatInteger(pages.length)}</strong><small>Efter sammanslagning</small></article>
        <article><span>Ingångar</span><strong>{formatInteger(root.subtree.entries)}</strong><small>Startade på en sida</small></article>
        <article><span>Genomsnittlig tid</span><strong>{formatDuration(root.subtree.averageTimeOnPage)}</strong><small>Viktat per sidvisning</small></article>
      </section>

      <section className="analysis-card">
        <div className="analysis-header">
          <div className="view-tabs" role="tablist" aria-label="Välj vy">
            <button type="button" role="tab" aria-selected={view === 'flow'} className={view === 'flow' ? 'is-active' : ''} onClick={() => setView('flow')}><GitBranch size={18} aria-hidden="true" />Flödeskarta</button>
            <button type="button" role="tab" aria-selected={view === 'list'} className={view === 'list' ? 'is-active' : ''} onClick={() => setView('list')}><LayoutList size={18} aria-hidden="true" />Topplista</button>
          </div>
          <div className="period-label">{period.trim() || 'Period ej angiven'}</div>
        </div>

        <div className="method-note"><Info size={18} aria-hidden="true" /><p>{view === 'flow' ? <><strong>Så läser du kartan:</strong> Band och staplar visar summerade sidvisningar inom URL-baserade innehållsgrenar. De visar inte faktiska klick eller användarsessioner mellan sidor.</> : <><strong>Så läser du listan:</strong> Varje rad visar sidans egna mått. Listan beskriver popularitet, inte klickordning eller användarsessioner.</>}</p></div>

        {view === 'flow' ? (
          <div className="analysis-layout">
            <FlowMap root={root} selected={selected} onSelect={setSelected} />
            <DetailPanel node={selected} sourceTotal={root.subtree.pageViews} />
          </div>
        ) : (
          <TopList pages={pages} query={query} onSelect={selectPage} selectedPath={selected.path} />
        )}
      </section>

      <details className="quality-panel">
        <summary><BarChart3 size={19} aria-hidden="true" /><span>Datakvalitet</span><small>Visa importsammanfattning</small></summary>
        <div className="quality-grid">
          <div><span>Rader i filen</span><strong>{formatInteger(dataset.quality.totalRows)}</strong></div>
          <div><span>Importerade</span><strong>{formatInteger(dataset.quality.importedRows)}</strong></div>
          <div><span>Sammanslagna</span><strong>{formatInteger(dataset.quality.mergedRows)}</strong></div>
          <div><span>Bortfiltrerade</span><strong>{formatInteger(dataset.quality.filteredRows + dataset.quality.technicalRows)}</strong></div>
          <div><span>Ogiltiga</span><strong>{formatInteger(dataset.quality.invalidRows)}</strong></div>
          <div><span>Rensade URL-varianter</span><strong>{formatInteger(dataset.quality.sensitiveUrlRows)}</strong></div>
        </div>
        <p>Sammanfattningen visar endast antal. Inga råa URL:er, parametrar eller exempel sparas.</p>
      </details>
    </main>
  )
}

export default function App() {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dataset, setDataset] = useState<TrafficDataset | null>(null)
  const [source, setSource] = useState<SourceKey>('main')
  const [selected, setSelected] = useState<FlowNode | null>(null)
  const [period, setPeriod] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function openChooser() {
    inputRef.current?.click()
  }

  async function loadFile(file: File) {
    setError('')
    setLoading(true)
    setDataset(null)
    setSelected(null)
    setPeriod('')
    let contents = ''
    try {
      if (!/\.(csv|tsv)$/i.test(file.name)) throw new Error('Välj en fil i CSV- eller TSV-format.')
      contents = await file.text()
      const nextDataset = importTrafficCsv(contents)
      contents = ''
      const firstSource = SOURCE_ORDER.find((key) => nextDataset.roots[key])
      if (!firstSource) throw new Error('Ingen av de valda webbplatserna hittades i filen.')
      const root = nextDataset.roots[firstSource]
      if (!root) throw new Error('Ingen användbar data hittades.')
      setSource(firstSource)
      setSelected(initialNode(root))
      setDataset(nextDataset)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Filen kunde inte läsas. Kontrollera formatet och försök igen.')
    } finally {
      contents = ''
      setLoading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (file) void loadFile(file)
  }

  return (
    <div className="app-shell">
      <Header hasData={Boolean(dataset)} onChooseFile={openChooser} />
      <input ref={inputRef} className="visually-hidden" type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" onChange={onFileChange} tabIndex={-1} aria-hidden="true" />
      {loading ? (
        <main className="loading-state" aria-live="polite"><span className="loading-mark" /><h1>Bearbetar filen lokalt</h1><p>Inga uppgifter lämnar webbläsaren.</p></main>
      ) : dataset && selected ? (
        <Dashboard dataset={dataset} source={source} setSource={setSource} selected={selected} setSelected={setSelected} period={period} setPeriod={setPeriod} />
      ) : (
        <EmptyState onChooseFile={openChooser} onDrop={(file) => void loadFile(file)} />
      )}
      {error && <div className="error-toast" role="alert"><span>{error}</span><button type="button" aria-label="Stäng felmeddelande" onClick={() => setError('')}><X size={18} /></button></div>}
      <footer><span>Tekniska verken · Trafikflöde</span><span>Data behandlas endast lokalt</span></footer>
    </div>
  )
}
