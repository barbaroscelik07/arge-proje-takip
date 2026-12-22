import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, klasorYapisiniKur, oranVeYuzde, projeIlerlemesi, type ProjeGorevleriVerisi } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-18: Proje ilerlemesi (DENETIM E2, E7).

// Şablondan gelen görevlere durum verir (görev no → durum).
function durumlarla(veri: ProjeGorevleriVerisi, durumlar: Record<number, string>): ProjeGorevleriVerisi {
  const v = structuredClone(veri)
  for (const g of Object.values(v.gorevler)) if (durumlar[g.no] !== undefined) g.durum = durumlar[g.no]
  return v
}

describe('proje ilerlemesi (F2-18)', () => {
  let tmp: string
  let yeni: ProjeGorevleriVerisi

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-ilerleme-'))
    const kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    const p = await projeOlustur(kok)
    yeni = (await bolumuOku(p.klasor, 'gorevler')).esas!.kayit.veri as ProjeGorevleriVerisi
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Bitti (E2): tamamlanan / uygulanabilir; "Uygulanamaz" görevler hesaba girmiyor', () => {
    // A4 örneği: 9 görev uygulanamaz, uygulanabilir 23 görevden 18'i tamamlandı → %78
    const uygulanamaz = [18, 19, 22, 15, 23, 25, 26, 27, 28]
    const tamamlanan = [1, 12, 2, 3, 4, 6, 5, 7, 10, 8, 9, 31, 16, 20, 13, 14, 32, 29]
    const durumlar: Record<number, string> = { 17: 'Devam ediyor' }
    for (const no of uygulanamaz) durumlar[no] = 'Uygulanamaz'
    for (const no of tamamlanan) durumlar[no] = 'Tamamlandı'
    const i = projeIlerlemesi(durumlarla(yeni, durumlar))
    expect([i.tamamlanan, i.uygulanabilir, i.uygulanamaz, i.yuzde]).toEqual([18, 23, 9, 78])
    expect(i.oran).toBeCloseTo(18 / 23)
    // Bir görevi uygulanamaz yapmak paydayı küçültüyor, payı değiştirmiyor
    const j = projeIlerlemesi(durumlarla(yeni, { ...durumlar, 17: 'Uygulanamaz' }))
    expect([j.tamamlanan, j.uygulanabilir, j.yuzde]).toEqual([18, 22, 82])
  })

  it('Bitti (E7): uygulanabilir görev yoksa ilerleme %100 değil "—" (null); grup başlıkları görev sayılmıyor', () => {
    const hepsiUY = durumlarla(yeni, Object.fromEntries(Object.values(yeni.gorevler).map((g) => [g.no, 'Uygulanamaz'])))
    const i = projeIlerlemesi(hepsiUY)
    expect(i).toMatchObject({ tamamlanan: 0, uygulanabilir: 0, uygulanamaz: 32, oran: null, yuzde: null })
    expect(i.gruplar.every((g) => g.oran === null && g.yuzde === null)).toBe(true)
    // Yeni projede 32 görev sayılıyor; 9 grup başlığı sayıya girmiyor
    const y = projeIlerlemesi(yeni)
    expect([y.tamamlanan, y.uygulanabilir, y.uygulanamaz, y.yuzde]).toEqual([0, 32, 0, 0])
    expect(y.gruplar).toHaveLength(9)
    // Görevi olmayan proje
    expect(projeIlerlemesi({ gorevler: {}, gruplar: {}, grupSirasi: [] })).toMatchObject({ uygulanabilir: 0, oran: null, yuzde: null, gruplar: [] })
    expect(projeIlerlemesi(null)).toMatchObject({ uygulanabilir: 0, yuzde: null })
  })

  it('Grup başına tamamlanan / uygulanabilir ve uygulanamaz sayısı (A4: "3 · Formülasyon geliştirme" 1/1, 2 uygulanamaz)', () => {
    const i = projeIlerlemesi(durumlarla(yeni, { 6: 'Tamamlandı', 18: 'Uygulanamaz', 19: 'Uygulanamaz', 16: 'Tamamlandı', 20: 'Tamamlandı', 11: 'Devam ediyor' }))
    const g = (no: number) => i.gruplar.find((x) => x.no === no)!
    expect(g(3)).toMatchObject({ kimlik: '3', ad: 'Formülasyon geliştirme', tamamlanan: 1, uygulanabilir: 1, uygulanamaz: 2, yuzde: 100 })
    expect(g(6)).toMatchObject({ tamamlanan: 2, uygulanabilir: 3, uygulanamaz: 0, yuzde: 67 })
    expect(i.gruplar.map((x) => x.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('Durumu girilmemiş ya da tanınmayan görev Başlamadı sayılıyor; yüzde bütün görevler bitmeden 100 olmuyor', () => {
    const i = projeIlerlemesi({ gorevler: { a: { no: 1, ad: 'A', grup: 1, durum: 'Bitti?' }, b: { no: 2, ad: 'B', grup: 1, durum: 'Tamamlandı' } }, gruplar: {}, grupSirasi: [] })
    expect([i.tamamlanan, i.uygulanabilir, i.yuzde]).toEqual([1, 2, 50])
    expect(oranVeYuzde(199, 200).yuzde).toBe(99)
    expect(oranVeYuzde(200, 200).yuzde).toBe(100)
    expect(oranVeYuzde(2, 3).yuzde).toBe(67)
  })
})
