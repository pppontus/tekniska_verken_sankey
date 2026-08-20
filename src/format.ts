const integerFormatter = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 })
const percentFormatter = new Intl.NumberFormat('sv-SE', {
  style: 'percent',
  maximumFractionDigits: 0,
})

export function formatInteger(value: number): string {
  return integerFormatter.format(Math.round(value))
}

export function formatPercent(value: number | null): string {
  return value === null ? 'Saknas' : percentFormatter.format(value)
}

export function formatDuration(seconds: number | null): string {
  if (seconds === null) return 'Saknas'
  const rounded = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(rounded / 60)
  const rest = rounded % 60
  return minutes ? `${minutes} min ${rest} sek` : `${rest} sek`
}
