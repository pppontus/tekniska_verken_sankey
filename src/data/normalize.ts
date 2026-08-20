import type { SourceKey } from '../types'

const TECHNICAL_PREFIXES = [
  '/_internal',
  '/secure/cms',
  '/episerver',
  '/api/',
  '/util/login',
  '/globalassets/',
  '/siteassets/',
]

const SOURCE_HOSTS: Record<SourceKey, Set<string>> = {
  main: new Set(['tekniskaverken.se', 'www.tekniskaverken.se']),
  old: new Set(['gamla.tekniskaverken.se', 'www.gamla.tekniskaverken.se']),
  my: new Set(['minasidor.tekniskaverken.se', 'www.minasidor.tekniskaverken.se']),
}

export const SOURCE_META: Record<
  SourceKey,
  { label: string; shortLabel: string; publicOrigin: string }
> = {
  main: {
    label: 'Huvudwebb',
    shortLabel: 'Huvudwebb',
    publicOrigin: 'https://www.tekniskaverken.se',
  },
  old: {
    label: 'Gamla webbplatsen',
    shortLabel: 'Gamla webbplatsen',
    publicOrigin: 'https://gamla.tekniskaverken.se',
  },
  my: {
    label: 'Mina sidor',
    shortLabel: 'Mina sidor',
    publicOrigin: 'https://minasidor.tekniskaverken.se',
  },
}

export type NormalizeFailure = 'invalid' | 'filtered' | 'technical'

export type NormalizeResult =
  | { ok: true; source: SourceKey; path: string; publicUrl: string; hadSensitivePart: boolean }
  | { ok: false; reason: NormalizeFailure; hadSensitivePart: boolean }

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    return value.replace(/%(?![\dA-Fa-f]{2})/g, '%25')
  }
}

function sourceForHost(hostname: string): SourceKey | null {
  const host = hostname.replace(/\.$/, '').toLowerCase()
  for (const source of Object.keys(SOURCE_HOSTS) as SourceKey[]) {
    if (SOURCE_HOSTS[source].has(host)) return source
  }
  return null
}

function normalizePath(pathname: string): string {
  const decoded = safeDecode(pathname)
    .normalize('NFKC')
    .replace(/\\/g, '/')
    .replace(/\s+/g, '-')
    .replace(/\/{2,}/g, '/')
    .toLocaleLowerCase('sv-SE')

  let path = decoded.startsWith('/') ? decoded : `/${decoded}`
  if (path.length > 1) path = path.replace(/\/+$/, '')

  const driftMatch = path.match(/^\/driftinformation\/([^/]+)\/typ(?:\/.*)?$/)
  if (driftMatch) path = `/driftinformation/${driftMatch[1]}/typ`
  return path || '/'
}

export function normalizeRawUrl(input: unknown): NormalizeResult {
  const value = typeof input === 'string' ? input.trim() : ''
  const sensitiveIndex = value.search(/[?#]/)
  const hadSensitivePart = sensitiveIndex >= 0
  const withoutSensitivePart = sensitiveIndex >= 0 ? value.slice(0, sensitiveIndex) : value

  if (!withoutSensitivePart || /^file:/i.test(withoutSensitivePart)) {
    return { ok: false, reason: 'invalid', hadSensitivePart }
  }

  let parsed: URL
  try {
    const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(withoutSensitivePart)
      ? withoutSensitivePart
      : `https://${withoutSensitivePart.replace(/^\/+/, '')}`
    parsed = new URL(candidate)
  } catch {
    return { ok: false, reason: 'invalid', hadSensitivePart }
  }

  if (!/^https?:$/.test(parsed.protocol)) {
    return { ok: false, reason: 'invalid', hadSensitivePart }
  }

  const source = sourceForHost(parsed.hostname)
  if (!source) return { ok: false, reason: 'filtered', hadSensitivePart }

  const path = normalizePath(parsed.pathname || '/')
  if (TECHNICAL_PREFIXES.some((prefix) => path === prefix || path.startsWith(prefix))) {
    return { ok: false, reason: 'technical', hadSensitivePart }
  }

  return {
    ok: true,
    source,
    path,
    publicUrl: `${SOURCE_META[source].publicOrigin}${path === '/' ? '/' : path}`,
    hadSensitivePart,
  }
}

export function labelFromPath(path: string): string {
  if (path === '/') return 'Startsida'
  const segment = path.split('/').filter(Boolean).at(-1) ?? path
  const displayWords: Record<string, string> = {
    foretag: 'företag',
    foretagskund: 'företagskund',
    foretagskunder: 'företagskunder',
    miljo: 'miljö',
    fjarrvarme: 'fjärrvärme',
    ater: 'åter',
    atervinning: 'återvinning',
    elnat: 'elnät',
    sok: 'sök',
    sokresultat: 'sökresultat',
    omrade: 'område',
    anlaggning: 'anläggning',
    tjanst: 'tjänst',
    tjanster: 'tjänster',
    sjalvservice: 'självservice',
  }
  const words = segment
    .replace(/[-_]+/g, ' ')
    .trim()
    .split(' ')
    .map((word) => displayWords[word] ?? word)
    .join(' ')
  return words.charAt(0).toLocaleUpperCase('sv-SE') + words.slice(1)
}
