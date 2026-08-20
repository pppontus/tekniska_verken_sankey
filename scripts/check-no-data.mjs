import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { extname, join, relative, resolve } from 'node:path'

const root = process.cwd()
const requested = process.argv[2]
const targets = requested ? [resolve(root, requested)] : [root]
const blockedExtensions = new Set(['.csv', '.tsv'])
const blockedNameParts = [['pages', '_-_', 'tekniska', 'verken', '.se'].join('')]
const ignoredDirectories = new Set(['.git', 'node_modules', '.vite', 'coverage'])
const violations = []

function scan(path) {
  if (!existsSync(path)) return
  const info = statSync(path)
  if (info.isDirectory()) {
    for (const entry of readdirSync(path)) {
      if (ignoredDirectories.has(entry)) continue
      scan(join(path, entry))
    }
    return
  }

  const rel = relative(root, path)
  if (blockedExtensions.has(extname(path).toLowerCase())) {
    violations.push(`${rel}: datafil får inte ingå`)
    return
  }

  if (blockedNameParts.some((part) => rel.toLowerCase().includes(part))) {
    violations.push(`${rel}: konfidentiellt filnamn får inte ingå`)
    return
  }

  if (info.size <= 2_000_000 && /\.(?:html|js|mjs|css|json|md|tsx?|ya?ml)$/i.test(path)) {
    const content = readFileSync(path, 'utf8').toLowerCase()
    if (blockedNameParts.some((part) => content.includes(part))) {
      violations.push(`${rel}: innehåller konfidentiellt filnamn`)
    }
  }
}

for (const target of targets) scan(target)

if (violations.length) {
  process.stderr.write(`Säkerhetskontrollen stoppade bygget:\n${violations.join('\n')}\n`)
  process.exit(1)
}

process.stdout.write('Säkerhetskontroll: inga CSV/TSV-filer eller blockerade namn hittades.\n')
