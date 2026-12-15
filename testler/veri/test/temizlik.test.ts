import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  eskiKayitlariTemizle,
  kayitAdiCoz,
  kayitYaz,
  ortakDayanak,
  otomatikBirlestir,
  VERI_SEMA_SURUMU,
  type Kayit
} from '../../../ortak/veri/src/index'

describe('eski kayıt temizliği (F1-10; yerel geçici klasör)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown = { n }, bolum = 'genel'): Kayit => ({
    sema: VERI_SEMA_SURUMU,
    bolum,
    n,
    dayanak,
    tarih: '2026-12-15T12:00:00.000Z',
    veri,
    degisenAlanlar: []
  })
  const yaz = (n: number, dayanak: string[], veri?: unknown, bolum?: string): Promise<string> => kayitYaz(klasor, kayit(n, dayanak, veri, bolum))
  // r1–r<son> zinciri (isteğe bağlı başka bir kaydın üzerinden devam eder).
  async function zincir(son: number, bolum = 'genel'): Promise<string[]> {
    const adlar: string[] = []
    for (let i = 1; i <= son; i++) adlar.push(await yaz(i, i === 1 ? [] : [adlar[i - 2]], { i }, bolum))
    return adlar
  }
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')
  const nler = (): number[] =>
    readdirSync(klasor)
      .map((a) => kayitAdiCoz(a))
      .filter((x) => x?.bolum === 'genel')
      .map((x) => x!.n)
      .sort((a, b) => a - b)
  const aralik = (a: number, b: number): number[] => Array.from({ length: b - a + 1 }, (_, i) => a + i)

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: esas r25 iken 10 revizyondan fazla geride kalan r1–r14 silinir; r15–r25 durur', async () => {
    const adlar = await zincir(25)
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.silinenler).toEqual(adlar.slice(0, 14))
    expect(t.korunanlar).toEqual([])
    expect(t.silinemeyenler).toEqual([])
    expect(nler()).toEqual(aralik(15, 25))
    const s = await oku()
    expect(s.esas?.ad).toBe(adlar[24])
    expect(cakismalariBul(s)).toMatchObject({ cakisanlar: [], kopukDayanaklar: [adlar[13]] })
  })

  it('sınır: tam 10 revizyon geride kalan kayıt silinmez', async () => {
    await zincir(11)
    expect((await eskiKayitlariTemizle(klasor, await oku())).silinenler).toEqual([])
    expect(nler()).toEqual(aralik(1, 11))
    await yaz(12, [(await oku()).esas!.ad])
    expect((await eskiKayitlariTemizle(klasor, await oku())).silinenler).toHaveLength(1)
    expect(nler()).toEqual(aralik(2, 12))
  })

  it('Bitti: birleştirilmemiş dal ve dayanağı silinmez; esastan dayanağa kadar zincir de durur; daha eskiler silinir', async () => {
    const adlar = await zincir(25)
    const r5 = adlar[4]
    const b6 = await yaz(6, [r5], { dal: 'B' })
    const b7 = await yaz(7, [b6], { dal: 'B' })
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.silinenler).toEqual(adlar.slice(0, 4)) // r1–r4
    expect(new Set(t.korunanlar)).toEqual(new Set([b6, b7, ...adlar.slice(4, 14)])) // dal + r5–r14
    const kalan = readdirSync(klasor)
    for (const ad of [r5, b6, b7, ...adlar.slice(4)]) expect(kalan).toContain(ad)
    // Dal hâlâ birleştirilebilir: esastan dalın dayanağına (r5) ulaşılıyor, ortak dayanak bulunuyor.
    const s = await oku()
    const c = cakismalariBul(s)
    expect(c.dalUclari).toEqual([b7])
    expect(ortakDayanak(s, c.bagli[0], b7).ortak).toBe(r5)
  })

  it('dal birleştirildikten sonra eski dal kayıtları da kurala göre silinir', async () => {
    const adlar = await zincir(5)
    await yaz(6, [adlar[4]], { i: 5, dal: 'B' }) // B: yeni alan ekledi
    await yaz(6, [adlar[4]], { i: 6 }) // A: i'yi değiştirdi
    const s = await oku()
    const c = cakismalariBul(s)
    const m7 = await otomatikBirlestir(klasor, s, c.bagli[0], c.dalUclari[0])
    if (m7.durum !== 'birleştirildi') throw new Error(m7.durum)
    let son = m7.ad
    for (let n = 8; n <= 20; n++) son = await yaz(n, [son])
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.korunanlar).toEqual([])
    expect(nler()).toEqual(aralik(10, 20)) // iki r6 ve r7 dahil 9 ve altı silindi
  })

  it('Bitti: dışarıdan verilen korunacak kayıt (dönüşüm yedeği) silinmez', async () => {
    const adlar = await zincir(25)
    const t = await eskiKayitlariTemizle(klasor, await oku(), { korunacaklar: [adlar[2]] })
    expect(t.korunanlar).toEqual([adlar[2]])
    expect(nler()).toEqual([3, ...aralik(15, 25)])
  })

  it('Bitti: bozuk dosyalar ve başka bölümlerin dosyaları silinmez', async () => {
    await zincir(25)
    await zincir(3, 'gorevler')
    writeFileSync(join(klasor, 'genel_r2_bbbbbbbb.dat'), '{"yarım')
    writeFileSync(join(klasor, 'genel.json'), '{}')
    await eskiKayitlariTemizle(klasor, await oku())
    const kalan = readdirSync(klasor)
    expect(kalan).toContain('genel_r2_bbbbbbbb.dat')
    expect(kalan).toContain('genel.json')
    expect(kalan.filter((a) => a.startsWith('gorevler_'))).toHaveLength(3)
  })

  it('Bitti: ortak dayanağı bulunamayan birleştirilmemiş dal varsa hiçbir şey silinmez', async () => {
    const adlar = await zincir(25)
    const yabanci = await yaz(1, [], { ayri: 'başlangıç' }) // ikinci, ayrı bir r1
    const t = await eskiKayitlariTemizle(klasor, await oku())
    expect(t.silinenler).toEqual([])
    expect(t.atlandi).toBe(`Ortak dayanağı bulunamayan birleştirilmemiş dal var: ${yabanci}`)
    expect(readdirSync(klasor)).toHaveLength(26)
    expect(adlar).toHaveLength(25)
  })

  it('Bitti: çapraz birleştirmede iki en yakın ortak dayanağı olan dal varsa iki aday da durur; daha eskiler silinir', async () => {
    const [r1, r2, r3] = await zincir(3)
    const a4 = await yaz(4, [r3], { i: 4, a: 1 })
    const b4 = await yaz(4, [r3], { i: 3, b: 1 })
    const m5a = await yaz(5, [a4, b4], { i: 4, a: 1, b: 1 }) // ana zincir bu birleştirmeyle sürer
    const m5b = await yaz(5, [b4, a4], { i: 4, a: 1, b: 1 }) // başka bir bilgisayarın aynı iki dalı birleştirmesi
    const y6 = await yaz(6, [m5b], { i: 4, a: 1, b: 1, y: 1 }) // birleştirilmemiş dal ucu
    const ana: string[] = [] // r6–r25
    for (let n = 6; n <= 25; n++) ana.push(await yaz(n, [ana.length === 0 ? m5a : ana[ana.length - 1]], { i: 4, a: 1, b: 1, n }))

    let s = await oku()
    const once = ortakDayanak(s, s.esas!.ad, y6)
    expect(once.ortak).toBeNull()
    expect(new Set(once.adaylar)).toEqual(new Set([a4, b4]))

    const t = await eskiKayitlariTemizle(klasor, s)
    expect(t.atlandi).toBeUndefined()
    expect(t.silinenler).toEqual([r1, r2, r3]) // en alttaki adayın (r4) altındakiler
    // Yaşı yüzünden silinecekken korunanlar: iki aday, iki birleştirme, dal ucu ve ana zincirin r6–r14'ü.
    expect(new Set(t.korunanlar)).toEqual(new Set([a4, b4, m5a, m5b, y6, ...ana.slice(0, 9)]))
    const kalan = readdirSync(klasor)
    for (const ad of [a4, b4, m5a, m5b, y6]) expect(kalan).toContain(ad)

    s = await oku()
    const sonra = ortakDayanak(s, s.esas!.ad, y6)
    expect(sonra.ortak).toBeNull()
    expect(new Set(sonra.adaylar)).toEqual(new Set([a4, b4])) // aynı adaylar bulunuyor
  })

  it('silinecek dosyayı başka bir bilgisayar önce silmişse hata sayılmaz', async () => {
    const adlar = await zincir(15)
    const s = await oku()
    rmSync(join(klasor, adlar[0]))
    const t = await eskiKayitlariTemizle(klasor, s)
    expect(t.silinenler).toEqual(adlar.slice(1, 4))
    expect(t.silinemeyenler).toEqual([])
    expect(nler()).toEqual(aralik(5, 15))
  })

  it('kayıt yoksa ya da silinecek eski kayıt yoksa hiçbir şey yapılmaz', async () => {
    expect(await eskiKayitlariTemizle(klasor, await oku())).toEqual({ silinenler: [], korunanlar: [], silinemeyenler: [] })
    await zincir(5)
    expect(await eskiKayitlariTemizle(klasor, await oku())).toEqual({ silinenler: [], korunanlar: [], silinemeyenler: [] })
  })
})
