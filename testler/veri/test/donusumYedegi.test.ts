import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  donusumYedekleri,
  eskiKayitlariTemizle,
  kayitYaz,
  semaDonustur,
  type Donusturucu,
  type Kayit
} from '../../../ortak/veri/src/index'

const d1: Donusturucu = { kaynak: 1, donustur: (v) => ({ ...(v as object), s2: true }) }
const d2: Donusturucu = { kaynak: 2, donustur: (v) => ({ ...(v as object), s3: true }) }

describe('dönüşüm yedeği (F1-15; yerel geçici klasör)', () => {
  let klasor: string
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')
  const kayit = (n: number, dayanak: string[], veri: unknown, sema: number): Kayit => ({
    sema,
    bolum: 'genel',
    n,
    dayanak,
    tarih: '2026-06-15T12:00:00.000Z',
    veri,
    degisenAlanlar: []
  })
  // Esasın üzerine verilen şemayla sayı kadar kayıt ekler; son kaydın adını döndürür.
  async function ekle(adet: number, sema: number): Promise<string> {
    let s = await oku()
    let son = s.esas!.ad
    let n = s.esas!.kayit.n
    for (let i = 0; i < adet; i++) {
      n++
      son = await kayitYaz(klasor, kayit(n, [son], { ...(s.esas!.kayit.veri as object), n }, sema))
    }
    s = await oku()
    return son
  }
  async function donustur(programSemasi: number): Promise<string> {
    const sonuc = await semaDonustur(klasor, await oku(), [d1, d2], { programSemasi })
    if (sonuc.durum !== 'dönüştürüldü') throw new Error(sonuc.durum)
    return sonuc.oncekiKayit
  }

  beforeEach(async () => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
    const r1 = await kayitYaz(klasor, kayit(1, [], { ad: 'Proje A' }, 1))
    await kayitYaz(klasor, kayit(2, [r1], { ad: 'Proje A', n: 2 }, 1))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: dönüşüm öncesi kayıt, 10\'dan fazla yeni kayıt ve temizlikten sonra da duruyor; ayrı yedek dosyası yok', async () => {
    const r3 = await ekle(1, 1) // dönüşümden önceki son kayıt
    const icerik = readFileSync(join(klasor, r3), 'utf8')
    const oncekiSayi = readdirSync(klasor).length
    expect(await donustur(2)).toBe(r3)
    expect(readdirSync(klasor).length).toBe(oncekiSayi + 1) // yalnızca dönüştürülmüş kayıt; ayrı yedek dosyası yok
    expect(donusumYedekleri(await oku())).toEqual([r3])

    await ekle(15, 2) // r5–r19: dönüşüm kaydından (r4) sonra 15 yeni kayıt
    const t = await eskiKayitlariTemizle(klasor, await oku(), { programSemasi: 2 }) // uydurma program şeması 2
    expect(t.atlandi).toBeUndefined()
    expect(t.silinenler.length).toBeGreaterThan(0)
    expect(t.korunanlar).toContain(r3)
    expect(readdirSync(klasor)).toContain(r3)
    expect(readFileSync(join(klasor, r3), 'utf8')).toBe(icerik)

    // Temizlikten sonra yedek zincirden kopuk kalır; çakışma sayılmaz, yedekler listesinde görünür.
    const s = await oku()
    const c = cakismalariBul(s)
    expect(c.cakisanlar).toEqual([])
    expect(c.yedekler).toEqual([r3])
    expect(donusumYedekleri(s)).toEqual([r3]) // dönüşüm kaydı silinmiş olsa da kural yedeği buluyor

    // Daha sonraki temizliklerde de durur.
    await ekle(12, 2)
    expect((await eskiKayitlariTemizle(klasor, await oku(), { programSemasi: 2 })).silinenler.length).toBeGreaterThan(0)
    expect(readdirSync(klasor)).toContain(r3)
    expect(cakismalariBul(await oku())).toMatchObject({ cakisanlar: [], yedekler: [r3] })
  })

  it('iki ayrı dönüşümün (1→2, 2→3) yedekleri de durur', async () => {
    const y1 = await ekle(1, 1)
    await donustur(2)
    const y2 = await ekle(3, 2)
    await donustur(3)
    await ekle(14, 3)
    const t = await eskiKayitlariTemizle(klasor, await oku(), { programSemasi: 3 })
    expect(t.silinenler.length).toBeGreaterThan(0)
    const kalan = readdirSync(klasor)
    expect(kalan).toContain(y1)
    expect(kalan).toContain(y2)
    const s = await oku()
    expect(donusumYedekleri(s).sort()).toEqual([y1, y2].sort())
    expect(cakismalariBul(s)).toMatchObject({ cakisanlar: [], yedekler: expect.arrayContaining([y1, y2]) })
  })

  it('dönüşüm yoksa yedek yoktur; temizlik eskisi gibi çalışır', async () => {
    await ekle(20, 1)
    expect(donusumYedekleri(await oku())).toEqual([])
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.korunanlar).toEqual([])
    expect(readdirSync(klasor)).toHaveLength(11)
  })

  it('zincire bağlı eski şemalı gerçek bir dal (dönüşüm sırasında eski programın yazdığı kayıt) çakışma sayılır', async () => {
    const r3 = await ekle(1, 1)
    await donustur(2) // r4 (şema 2), dayanak r3
    const y4 = (await oku()).esas!.ad
    // Eski program r4'ü görmeden r3'ün üzerine eski şemayla kendi r4'ünü yazdı.
    const z4 = await kayitYaz(klasor, kayit(4, [r3], { ad: 'Proje A', n: 3, eski: 'değişiklik' }, 1))
    const s = await oku()
    const c = cakismalariBul(s)
    // İki r4'ten hangisinin esas olacağı ada bağlı; hangisi olursa olsun diğeri çakışmadır, hiçbiri yedek sayılmaz.
    expect(new Set([c.bagli[0], ...c.cakisanlar])).toEqual(new Set([y4, z4]))
    expect(c.cakisanlar).toHaveLength(1)
    expect(c.dalUclari).toEqual(c.cakisanlar)
    expect(c.yedekler).toEqual([])
  })
})
