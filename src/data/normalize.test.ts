import { describe, expect, it } from 'vitest'
import { labelFromPath, normalizeRawUrl } from './normalize'

describe('normalizeRawUrl', () => {
  it('separerar huvudwebb, gamla webbplatsen och Mina sidor', () => {
    expect(normalizeRawUrl('https://tekniskaverken.se/a')).toMatchObject({ ok: true, source: 'main' })
    expect(normalizeRawUrl('https://www.tekniskaverken.se/a')).toMatchObject({ ok: true, source: 'main' })
    expect(normalizeRawUrl('https://gamla.tekniskaverken.se/a')).toMatchObject({ ok: true, source: 'old' })
    expect(normalizeRawUrl('https://minasidor.tekniskaverken.se/a')).toMatchObject({ ok: true, source: 'my' })
  })

  it('tar bort känsliga parametrar och normaliserar sökvägen', () => {
    const result = normalizeRawUrl('https://www.tekniskaverken.se/El//Avtal%20och%20Pris/?address=Testgatan#del')
    expect(result).toEqual({
      ok: true,
      source: 'main',
      path: '/el/avtal-och-pris',
      publicUrl: 'https://www.tekniskaverken.se/el/avtal-och-pris',
      hadSensitivePart: true,
    })
    expect(JSON.stringify(result)).not.toContain('Testgatan')
  })

  it('filtrerar tekniska, lokala och okända adresser', () => {
    expect(normalizeRawUrl('https://www.tekniskaverken.se/secure/CMS/start')).toMatchObject({ ok: false, reason: 'technical' })
    expect(normalizeRawUrl('file:///lokal/export')).toMatchObject({ ok: false, reason: 'invalid' })
    expect(normalizeRawUrl('https://beta.tekniskaverken.se/test')).toMatchObject({ ok: false, reason: 'filtered' })
  })

  it('sammanfogar driftinformationsvarianter', () => {
    expect(normalizeRawUrl('https://tekniskaverken.se/driftinformation/linkoping/typ/el/123')).toMatchObject({
      ok: true,
      path: '/driftinformation/linkoping/typ',
    })
  })

  it('gör vanliga ASCII-sluggar lättare att läsa utan att ändra sökvägen', () => {
    expect(labelFromPath('/foretag/fjarrvarme-och-atervinning')).toBe('Fjärrvärme och återvinning')
  })
})
