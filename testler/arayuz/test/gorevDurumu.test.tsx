import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { GOREV_DURUMU_GORUNUSLERI, GorevDurumuEtiketi, OncelikIsareti, ProjeDurumuEtiketi, type GorevDurumuAdi } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

const DURUMLAR = Object.keys(GOREV_DURUMU_GORUNUSLERI) as GorevDurumuAdi[]
const ciz = (durum: GorevDurumuAdi, ek = {}) => renderToStaticMarkup(<GorevDurumuEtiketi durum={durum} {...ek} />)

// WCAG 2 kontrast oranı.
function parlaklik(renk: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(renk.slice(i, i + 2), 16) / 255)
    .map((k) => (k <= 0.04045 ? k / 12.92 : ((k + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
function kontrast(html: string): number {
  const renk = (ozellik: string) => new RegExp(`[;"]${ozellik}:(#[0-9A-F]{6})`).exec(html)![1]
  const [acik, koyu] = [parlaklik(renk('background')), parlaklik(renk('color'))].sort((a, b) => b - a)
  return (acik + 0.05) / (koyu + 0.05)
}

describe('görev durumu etiketleri (F2-11j)', () => {
  it('beş durum, TASARIM.md sırasıyla', () => {
    expect(DURUMLAR).toEqual(['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı', 'Uygulanamaz'])
    for (const durum of DURUMLAR) expect(ciz(durum)).toContain(`>${durum}</span>`)
  })

  it('ilk dördü proje durumundaki karşılığıyla birebir aynı', () => {
    for (const durum of ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Tamamlandı'] as const)
      for (const ek of [{}, { alcak: true }, { seciliSatirda: true }])
        expect(ciz(durum, ek), durum).toBe(renderToStaticMarkup(<ProjeDurumuEtiketi durum={durum} {...ek} />))
  })

  it('Uygulanamaz: açık gri zemin, gri yazı, çerçevesiz', () => {
    const html = ciz('Uygulanamaz')
    expect(html).toContain('background:#EEF1F5;color:#4A5565')
    expect(html).not.toMatch(/border:|box-shadow/)
    expect(html).toContain('padding:4px 10px')
  })

  it('bütün etiketlerde yazı okunuyor: kontrast en az 4,5:1', () => {
    for (const durum of DURUMLAR) expect(kontrast(ciz(durum)), durum).toBeGreaterThanOrEqual(4.5)
  })

  it('beş etiket ve öncelik rozeti yan yana gelince sarı var, kırmızı yok (G2); sarının yanında lacivert var (G3)', () => {
    const siniflar = renkSiniflari(
      renderToStaticMarkup(
        <div>
          {DURUMLAR.map((d) => (
            <GorevDurumuEtiketi key={d} durum={d} />
          ))}
          <OncelikIsareti oncelik={1} />
        </div>
      )
    )
    expect([siniflar.has('sarı'), siniflar.has('lacivert'), siniflar.has('kırmızı')]).toEqual([true, true, false])
  })
})
