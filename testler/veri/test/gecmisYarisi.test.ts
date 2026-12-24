import { mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import { bolumuOku, cakismalariBul, gecmisBolumunuBirlestir, kayitYaz, VERI_SEMA_SURUMU, type GecmisGirisi, type GecmisVerisi } from '../../../ortak/veri/src/index'
import { webdav } from './yardimci/webdav'

// F2-66a: Geçmişi aynı anda birleştiren iki iş (aynı projenin iki bölümü ya da iki bilgisayar). Düzeltmeden önce ikisi
// birbirinin birleşik kaydını dal olarak görüp durmadan yeni kayıt yazabiliyordu: kayıt bitmiyor, klasör doluyordu.
const TARIH = '2026-12-24T10:00:00.000Z'
const BOLUM = 'gecmis_2026'
const giris = (kimlik: string): GecmisGirisi => ({ kimlik, tarih: TARIH, bolum: 'genel', kayit: kimlik, alan: 'a', eski: null, yeni: 1 }) as unknown as GecmisGirisi
let klasor: string
const yaz = (n: number, dayanak: string[], kimlikler: string[]): Promise<string> =>
  kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: BOLUM, n, dayanak, tarih: TARIH, veri: { girisler: kimlikler.map(giris) } satisfies GecmisVerisi, degisenAlanlar: ['girisler'] })
// Aynı kayda dayanan iki dal
async function dallar(): Promise<void> {
  const ilk = await yaz(1, [], ['x'])
  await yaz(2, [ilk], ['x', 'y'])
  await yaz(2, [ilk], ['x', 'z'])
}
const birlestir = (): Promise<unknown> => gecmisBolumunuBirlestir(klasor, BOLUM)
// Sonraki yazma ya da açılış: kalan dal birleşir.
const sonHal = async (): Promise<unknown> => {
  webdav.kapat()
  await birlestir()
  const s = await bolumuOku(klasor, BOLUM)
  return [cakismalariBul(s).dalUclari, (s.esas!.kayit.veri as GecmisVerisi).girisler.map((g) => g.kimlik)]
}

beforeEach(() => void (klasor = mkdtempSync(join(tmpdir(), 'arge-yaris-'))))
afterEach(() => {
  webdav.kapat()
  rmSync(klasor, { recursive: true, force: true })
})

describe('geçmişi aynı anda birleştirme (F2-66a)', { timeout: 20_000 }, () => {
  it('Bitti: iki iş aynı hızda birleştiriyor (40 deneme): ikisi de bitiyor, girişler tam, klasör dolmuyor', async () => {
    for (let i = 0; i < 40; i++) {
      if (i > 0) klasor = mkdtempSync(join(tmpdir(), 'arge-yaris-'))
      await dallar()
      await Promise.all([birlestir(), birlestir()])
      expect(await sonHal()).toEqual([[], ['x', 'y', 'z']])
      expect(readdirSync(klasor).length).toBeLessThanOrEqual(6) // 3 ilk + iki birleşim + kalan dalın birleşmesi; düzeltmeden önce yüzlerce olabiliyordu
      rmSync(klasor, { recursive: true, force: true })
    }
  })

  it('Tek iş, birden çok dal: hepsi tek seferde birleşiyor', async () => {
    const ilk = await yaz(1, [], ['x'])
    for (const k of ['a', 'b', 'c', 'd']) await yaz(2, [ilk], ['x', k])
    await birlestir()
    const s = await bolumuOku(klasor, BOLUM)
    expect([cakismalariBul(s).dalUclari, (s.esas!.kayit.veri as GecmisVerisi).girisler.length, s.kayitlar.size]).toEqual([[], 5, 8])
  })

  it('Yavaş ağ, yeni dosya listede 1 sn sonra görünüyor: ikisi de beklemeden bitiyor, aynı birleşim yeniden yazılmıyor', async () => {
    await dallar()
    webdav.kur(klasor, { yazmaMs: 30, okumaMs: 10, gecListe: 1000 })
    await Promise.all([birlestir(), birlestir()])
    expect(await sonHal()).toEqual([[], ['x', 'y', 'z']])
    expect(readdirSync(klasor).length).toBeLessThanOrEqual(6)
  })
})
