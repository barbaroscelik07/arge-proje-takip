import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  birlestirmeyiHazirla,
  bolumuOku,
  cakismalariBul,
  kayitAdiCoz,
  kayitAdiUret,
  kayitYaz,
  ortakDayanak,
  otomatikBirlestir,
  PROJE_BOLUMLERI,
  silinecekKayitlar,
  temizlikKurali,
  VERI_SEMA_SURUMU,
  type BolumOkumaSonucu,
  type Kayit
} from '../../../ortak/veri/src/index'
import { temizle } from './yardimci/temizle'

// F1-10, F5-34: Hangi eski kayıtlar silinir (TASARIM.md "Otomatik temizlik" 2–4; YOL_HARITASI.md F5-P3 tablosu). Kural dosya silmez;
// silme otomatikTemizlik.test.ts'te denenir.
const SIMDI = new Date('2026-12-30T09:00:00.000Z')
const GUN = 86_400_000
const once = (gun: number): string => new Date(SIMDI.getTime() - gun * GUN).toISOString()
const KURAL = { revizyon: 10, gun: 30 }
const aralik = (a: number, b: number): number[] => Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => a + i)

describe('silinecek kayıtların seçilmesi (F5-34)', () => {
  let klasor: string
  const kayit = (n: number, dayanak: string[], veri: unknown = { n }, tarih = once(100), sema = VERI_SEMA_SURUMU, bolum = 'genel'): Kayit => ({ sema, bolum, n, dayanak, tarih, veri, degisenAlanlar: [] })
  const yaz = (...k: Parameters<typeof kayit>): Promise<string> => kayitYaz(klasor, kayit(...k))
  // r<bas>–r<son> zinciri; yas: kaydın kaç gün önce yazıldığı.
  async function zincir(son: number, yas: (n: number) => number = () => 100, dayanak: string | null = null, bas = 1): Promise<string[]> {
    const adlar: string[] = []
    for (let n = bas; n <= son; n++) adlar.push(await yaz(n, n === bas ? (dayanak === null ? [] : [dayanak]) : [adlar.at(-1)!], { n }, once(yas(n))))
    return adlar
  }
  const oku = (): ReturnType<typeof bolumuOku> => bolumuOku(klasor, 'genel')
  const sec = async (kural = KURAL) => silinecekKayitlar(await oku(), kural, SIMDI)
  const nleri = (adlar: readonly string[]): number[] => adlar.map((ad) => kayitAdiCoz(ad)!.n)

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })
  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Kurallar: özet ve geçmişte 5 revizyon ve 2 gün, projenin öteki bölümlerinde 10 revizyon ve 30 gün; tanınmayan bölümde yok', () => {
    expect(temizlikKurali('ozetler', 'P-0012')).toEqual({ revizyon: 5, gun: 2 })
    expect(temizlikKurali('projeler', 'gecmis_2026')).toEqual({ revizyon: 5, gun: 2 })
    for (const b of [...PROJE_BOLUMLERI, 'cop_kutusu']) expect([b, temizlikKurali('projeler', b)]).toEqual([b, KURAL])
    for (const b of ['yeni_bolum', 'gecmis_', 'gecmis_2026_1', 'P-0012', 'bakim', 'constructor']) expect([b, temizlikKurali('projeler', b)]).toEqual([b, null])
    expect(['genel', 'gecmis_2026', 'P-12x'].map((b) => temizlikKurali('ozetler', b))).toEqual([null, null, null])
  })

  it('Bitti: iki koşul da doldu: r25 iken r1–r15 silinir, son 10 revizyon (r16–r25) kalır; en eskiden başlanır', async () => {
    const adlar = await zincir(25)
    expect(await sec()).toEqual({ silinecekler: adlar.slice(0, 15) })
    expect(nleri((await sec({ revizyon: 5, gun: 2 })).silinecekler)).toEqual(aralik(1, 20))
  })

  it('Bitti: yalnızca revizyon koşulu doldu: silinmez; yalnızca gün koşulu doldu: silinmez', async () => {
    await zincir(25, () => 29.9)
    expect(await sec()).toEqual({ silinecekler: [] })
    rmSync(klasor, { recursive: true })
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
    await zincir(10, () => 400)
    expect(await sec()).toEqual({ silinecekler: [] })
  })

  it('Yaş, kaydın içindeki tarihe göredir: 30 günlük kayıt kalır, 30 günden eski olan silinir', async () => {
    await zincir(40, (n) => 50 - n) // r20: tam 30 gün
    expect(nleri((await sec()).silinecekler)).toEqual(aralik(1, 19))
  })

  it('Yeni bir kaydın altında kalan eski kayıtlar silinir; eski bir kaydın altında yeni kayıt varsa ikisi de kalır (zincirde boşluk olmaz)', async () => {
    await zincir(25, (n) => (n === 5 ? 3 : 100)) // r5: saati ileri bir bilgisayarın kaydı
    expect(nleri((await sec()).silinecekler)).toEqual(aralik(1, 4))
  })

  it('Bitti: geçerli son kayıt silinmez (tarihi çok eski, kural en sıkı olsa da); kayıt yoksa bir şey seçilmez', async () => {
    expect(await sec()).toEqual({ silinecekler: [] })
    const adlar = await zincir(3, () => 5000)
    expect((await sec({ revizyon: 1, gun: 0 })).silinecekler).toEqual(adlar.slice(0, 2))
  })

  it('Bitti: birleştirilmemiş dal, dayanağı ve dayanaktan son kayda kadar her kayıt kalır', async () => {
    const adlar = await zincir(25)
    const b6 = await yaz(6, [adlar[4]], { dal: 'B' })
    const b7 = await yaz(7, [b6], { dal: 'B' })
    expect(temizle(klasor, await oku()).silinecekler).toEqual(adlar.slice(0, 4))
    const s = await oku()
    expect([cakismalariBul(s).dalUclari, ortakDayanak(s, s.esas!.ad, b7).ortak]).toEqual([[b7], adlar[4]])
  })

  it('Dal birleştirildikten sonra dalın kayıtları da kurala göre silinir', async () => {
    const [r1] = await zincir(1)
    await yaz(2, [r1], { n: 1, dal: 'B' })
    await yaz(2, [r1], { n: 2 })
    const s = await oku()
    const m = await otomatikBirlestir(klasor, s, s.esas!.ad, cakismalariBul(s).dalUclari[0], { tarih: new Date(once(90)) })
    if (m.durum !== 'birleştirildi') throw new Error(m.durum)
    await zincir(20, () => 80, m.ad, 4)
    expect(nleri(temizle(klasor, await oku(), { simdi: SIMDI }).silinecekler)).toEqual([1, 2, 2, ...aralik(3, 10)])
    expect(cakismalariBul(await oku()).cakisanlar).toEqual([])
  })

  it('Bitti: dayanak zinciri çözülemiyor (dalın ortak dayanağı yok): bölüm atlanır', async () => {
    await zincir(25)
    const yabanci = await yaz(6, ['genel_r5_deadbeef.dat'], { n: 'uzun süre kapalı bilgisayar' })
    expect(await sec()).toEqual({ silinecekler: [], atlandi: 'KOPUK_DAL' })
    // Dal birleştirilince temizlik sürer.
    const s = await oku()
    await yaz(26, [s.esas!.ad, yabanci])
    await zincir(40, () => 100, (await oku()).esas!.ad, 27)
    expect(nleri((await sec()).silinecekler)).toEqual([...aralik(1, 6), ...aralik(6, 30)])
  })

  it('Bitti: dönüşümden önceki yedek kayıt kalır, altındakiler ve üstündekiler silinir; kopuk kalan yedek çakışma sayılmaz', async () => {
    const adlar = await zincir(4)
    let son = adlar[3]
    for (let n = 5; n <= 25; n++) son = await yaz(n, [son], { n }, once(100), VERI_SEMA_SURUMU + 1)
    const s = await oku()
    expect(silinecekKayitlar(s, KURAL, SIMDI)).toEqual({ silinecekler: [], atlandi: 'YENI_SEMA' }) // eski program dokunmaz
    expect(nleri(temizle(klasor, s, { programSemasi: VERI_SEMA_SURUMU + 1 }).silinecekler)).toEqual([1, 2, 3, ...aralik(5, 15)])
    expect(readdirSync(klasor)).toContain(adlar[3])
    expect(cakismalariBul(await oku())).toMatchObject({ cakisanlar: [], yedekler: [adlar[3]] })
  })

  it('Bitti: bozuk kayıt ve başka bölümün ya da tanınmayan adın dosyası seçilmez', async () => {
    const adlar = await zincir(25)
    for (const ad of ['genel_r2_bbbbbbbb.dat', 'genel.json', 'genel_r2_bbbb.dat', 'genel_r2_bbbbbbbb.dat.bak']) writeFileSync(join(klasor, ad), '{"yarım')
    await yaz(1, [], {}, once(500), VERI_SEMA_SURUMU, 'genel_2')
    expect((await sec()).silinecekler).toEqual(adlar.slice(0, 15))
  })

  it('Ortasında bozuk kayıt olan zincir: altı kopuk göründüğü için bölüm atlanır', async () => {
    const adlar = await zincir(25)
    writeFileSync(join(klasor, adlar[11]), '{"yarım')
    expect(await sec()).toEqual({ silinecekler: [], atlandi: 'KOPUK_DAL' })
  })

  it('Çapraz birleştirme: en yakın iki ortak dayanak da kalır', async () => {
    const [, , r3] = await zincir(3)
    const a4 = await yaz(4, [r3], { a: 1 })
    const b4 = await yaz(4, [r3], { b: 1 })
    const m5a = await yaz(5, [a4, b4], { a: 1, b: 1 })
    const m5b = await yaz(5, [b4, a4], { a: 1, b: 1 })
    const y6 = await yaz(6, [m5b], { y: 1 }) // birleştirilmemiş dal ucu
    await zincir(25, () => 100, m5a, 6)
    expect(nleri(temizle(klasor, await oku()).silinecekler)).toEqual([1, 2, 3])
    const s = await oku()
    expect(new Set(ortakDayanak(s, s.esas!.ad, y6).adaylar)).toEqual(new Set([a4, b4]))
  })
})

// Rastgele zincirler (dallar, birleştirmeler, karışık tarihler, dönüşüm): silme hangi dosyada kesilirse kesilsin (ya da başka bilgisayar
// yarıda görürse) son kayıt, çakışmalar, ortak dayanaklar ve birleştirme sonucu değişmez.
describe('temizlik hiçbir okumayı değiştirmez (F5-34; rastgele zincirler)', () => {
  const bolum = async (kayitlar: Map<string, Kayit>): Promise<BolumOkumaSonucu> => bolumuOku('', 'genel', [], kayitlar)
  const gorunen = (s: BolumOkumaSonucu) => {
    const c = cakismalariBul(s)
    return { esas: s.esas!.ad, cakisanlar: c.cakisanlar, uclar: c.dalUclari.map((uc) => ({ uc, adaylar: ortakDayanak(s, s.esas!.ad, uc).adaylar, sonuc: birlestirmeyiHazirla(s, s.esas!.ad, uc, null, { tarih: SIMDI }) })) }
  }

  it('Bitti: 400 zincir, her kesilme anında', async () => {
    let tohum = 34
    const r = (n: number): number => ((tohum = (tohum * 1103515245 + 12345) % 2147483648) >> 8) % n
    let silinen = 0
    let dalli = 0
    for (let i = 0; i < 400; i++) {
      const kayitlar = new Map<string, Kayit>()
      let sayac = 0
      let sema = 1
      const ekle = (dayanak: string[], veri: unknown): string => {
        const n = Math.max(0, ...dayanak.map((d) => kayitlar.get(d)!.n)) + 1
        const ad = kayitAdiUret('genel', n, (++sayac).toString(16).padStart(8, '0'))
        kayitlar.set(ad, { sema, bolum: 'genel', n, dayanak, tarih: once(r(4) === 0 ? r(60) : 60 - n), veri, degisenAlanlar: [] })
        return ad
      }
      let uclar = [ekle([], { a: 0, b: 0, c: 0 })]
      const semasiz = r(4) !== 0
      for (let adim = 0; adim < 15 + r(25); adim++) {
        const uc = uclar[r(uclar.length)]
        const veri = { ...(kayitlar.get(uc)!.veri as object), [['a', 'b', 'c'][r(3)]]: r(5) }
        const ne = r(10)
        if (ne === 0 && uclar.length < 4) uclar.push(ekle([uc], veri)) // dal
        else if (ne <= 2 && uclar.length > 1) {
          const oteki = uclar.find((x) => x !== uc)!
          uclar = [...uclar.filter((x) => x !== uc && x !== oteki), ekle([uc, oteki], veri)] // birleştirme
        } else uclar[uclar.indexOf(uc)] = ekle([uc], veri)
        if (!semasiz && adim === 6 && uclar.length === 1) sema = 2
      }
      const s = await bolum(kayitlar)
      const { silinecekler } = silinecekKayitlar(s, { revizyon: 1 + r(10), gun: r(40) }, SIMDI, 2)
      const beklenen = gorunen(s)
      silinen += silinecekler.length
      if (beklenen.uclar.length > 0 && silinecekler.length > 0) dalli++
      const kalan = new Map(kayitlar)
      for (const ad of silinecekler) {
        kalan.delete(ad)
        expect(gorunen(await bolum(kalan))).toEqual(beklenen)
      }
    }
    expect([silinen > 2000, dalli > 40]).toEqual([true, true]) // deneme boş geçmesin
  })
})
