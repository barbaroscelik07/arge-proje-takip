import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import { bolumuYereldenOku, kayitYaz, klasoruYereldenOku, VERI_SEMA_SURUMU } from '../../../ortak/veri/src/index'
import { webdav } from './yardimci/webdav'

// F2-52: Proje klasörünün tek listeyle okunması.
describe('klasörün bütün bölümlerinin yerel kopya üzerinden okunması (F2-52)', () => {
  let kok: string
  let ag: string
  let yerel: string
  const yaz = (bolum: string, n: number, dayanak: string[]): Promise<string> => kayitYaz(ag, { sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: '2026-12-24T09:00:00.000Z', veri: { bolum, n }, degisenAlanlar: [] })
  beforeEach(() => {
    kok = mkdtempSync(join(tmpdir(), 'arge-klasor-'))
    ag = join(kok, 'ag')
    yerel = join(kok, 'yerel')
    mkdirSync(ag)
  })
  afterEach(() => {
    webdav.kapat()
    rmSync(kok, { recursive: true, force: true })
  })
  const okunanlar = (): string[] => webdav.islemler.filter((x) => x.islem === 'readFile').map((x) => x.yol)
  const listeler = (): number => webdav.islemler.filter((x) => x.islem === 'readdir').length

  it('Sonuç bölüm bölüm okumayla aynı; klasör bir kez listeleniyor, yalnızca yeni dosyalar okunuyor', async () => {
    const g1 = await yaz('genel', 1, [])
    await yaz('genel', 2, [g1])
    await yaz('genel', 2, [g1]) // dal
    await yaz('tedarik', 1, [])
    const bozuk = 'patent_r1_0000000a.dat'
    writeFileSync(join(ag, bozuk), '{bozuk')
    webdav.kur(ag)
    const hepsi = await klasoruYereldenOku(ag, yerel)
    expect([...hepsi.keys()]).toEqual(['genel', 'patent', 'tedarik'])
    expect([listeler(), okunanlar().length]).toEqual([1, 5])
    expect(hepsi.get('patent')!.bozuklar).toEqual([bozuk])
    for (const [bolum, s] of hepsi) {
      const { esitleme: _a, ...tek } = await bolumuYereldenOku(ag, join(kok, 'yerel2'), bolum)
      const { esitleme: _b, ...buradaki } = s
      expect(buradaki).toEqual(tek)
    }
    const t2 = await yaz('tedarik', 2, [readdirSync(ag).find((a) => a.startsWith('tedarik_r1'))!])
    webdav.kur(ag)
    expect((await klasoruYereldenOku(ag, yerel)).get('tedarik')!.esas!.ad).toBe(t2)
    expect([listeler(), okunanlar()]).toEqual([1, [bozuk, t2]]) // bozuk dosya her seferinde yeniden denenir (F1-20)
  })

  it('Seçilmeyen bölümlerin dosyaları okunmuyor, yerel kopyalarına dokunulmuyor', async () => {
    await yaz('genel', 1, [])
    await yaz('gecmis_2026', 1, [])
    await klasoruYereldenOku(ag, yerel)
    await yaz('gecmis_2026', 1, [])
    webdav.kur(ag)
    expect([...(await klasoruYereldenOku(ag, yerel, (b) => b === 'genel')).keys()]).toEqual(['genel'])
    expect(okunanlar()).toEqual([])
    expect(readdirSync(yerel)).toHaveLength(2)
  })

  it('Tek dosya okunamıyorsa bozuk sayılıyor (ağ duruyor); okurken ağ koptuysa hata fırlatılıyor, yerel kopya kalıyor', async () => {
    const g1 = await yaz('genel', 1, [])
    await klasoruYereldenOku(ag, yerel)
    const g2 = await yaz('genel', 2, [g1])
    webdav.kur(ag, { hata: (i) => (i === 'readFile' ? 'EIO' : null) })
    expect((await klasoruYereldenOku(ag, yerel)).get('genel')).toMatchObject({ bozuklar: [g2], esas: { ad: g1 } })
    let koptu = false
    webdav.kur(ag, { hata: (i) => ((koptu ||= i === 'readFile'), koptu ? 'EIO' : null) })
    await expect(klasoruYereldenOku(ag, yerel)).rejects.toMatchObject({ code: 'EIO' })
    expect(readdirSync(yerel)).toEqual([g1])
  })

  it('Yerel kopya yazılamıyorsa bölümler doğrudan ağdan okunuyor', async () => {
    const g1 = await yaz('genel', 1, [])
    writeFileSync(yerel, 'klasör değil')
    const s = (await klasoruYereldenOku(ag, yerel)).get('genel')!
    expect(s).toMatchObject({ esas: { ad: g1 }, esitleme: null, bozukDosyaVar: false })
    expect(s.yerelKopyaHatasi).toBeTruthy()
  })
})
