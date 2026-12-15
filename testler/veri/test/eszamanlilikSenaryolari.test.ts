import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cakismalariBul, otomatikBirlestir } from '../../../ortak/veri/src/index'
import { Ortam, Yazar } from './yardimci/yazarOrtami'

// F1-11: Eşzamanlılık senaryo testleri (yalnızca test; ağ yok). Her yazar birer düzine kayıt yazar. Her kayıt yazara
// özgü yeni bir alan ekler (ör. A3 = 3); böylece "hiçbir değişiklik kaybolmadı" alanlara bakılarak denetlenir.
const DUZINE = 12
const degisiklik = (yazar: string, i: number): Record<string, unknown> => ({ [`${yazar}${i}`]: i })
const butunDegisiklikler = (...yazarlar: string[]): Record<string, number> =>
  Object.fromEntries(yazarlar.flatMap((y) => Array.from({ length: DUZINE }, (_, k) => [`${y}${k + 1}`, k + 1])))

// Her senaryo birçok dosya kopyası ve okuma yapar; Windows'ta yavaş olabildiği için süre sınırı 30 sn.
describe('eşzamanlılık senaryoları (F1-11; yerel geçici klasörler)', { timeout: 30_000 }, () => {
  let ortam: Ortam

  beforeEach(() => {
    ortam = new Ortam(join(tmpdir(), 'arge-esz-'))
  })

  afterEach(() => {
    ortam.sil()
  })

  // Son eşitleme: herkes her şeyi görür; iki yazar da çözümü çalıştırır.
  async function sonEsitleme(...yazarlar: Yazar[]): Promise<void> {
    for (const y of yazarlar) y.gecikme = 0
    ortam.ilerle()
    for (const y of yazarlar) await y.coz()
  }

  async function kayipYokCakismaYok(...yazarAdlari: string[]): Promise<void> {
    const s = await ortam.tamOku()
    const c = cakismalariBul(s)
    expect(c.cakisanlar).toEqual([])
    expect(s.esas?.kayit.veri).toEqual(butunDegisiklikler(...yazarAdlari))
  }

  it('Bitti: sırayla yazma (her yazar diğerini hemen görür): çakışma yok, hiçbir değişiklik kaybolmaz', async () => {
    const a = new Yazar('A', ortam)
    const b = new Yazar('B', ortam)
    for (let i = 1; i <= DUZINE; i++) {
      ortam.ilerle()
      await a.yaz(degisiklik('A', i))
      ortam.ilerle()
      await b.yaz(degisiklik('B', i))
    }
    const s = await ortam.tamOku()
    expect(s.kayitlar.size).toBe(2 * DUZINE) // birleştirme kaydı gerekmedi
    await kayipYokCakismaYok('A', 'B')
  })

  it('Bitti: iç içe yazma (iki yazar her turda aynı anda yazar, birbirini bir tur sonra görür): her şey otomatik birleşir', async () => {
    const a = new Yazar('A', ortam, 1)
    const b = new Yazar('B', ortam, 1)
    for (let i = 1; i <= DUZINE; i++) {
      ortam.ilerle()
      await a.yaz(degisiklik('A', i))
      await b.yaz(degisiklik('B', i))
    }
    const ara = cakismalariBul(await ortam.tamOku())
    expect(ara.cakisanlar.length).toBeGreaterThan(0) // gerçekten çakışma oluştu
    await sonEsitleme(a, b)
    await kayipYokCakismaYok('A', 'B')
  })

  it('Bitti: gecikmeli liste (B, A\'nın dosyalarını 5 tur boyunca görmez): her şey otomatik birleşir', async () => {
    const a = new Yazar('A', ortam, 0)
    const b = new Yazar('B', ortam, 5)
    for (let i = 1; i <= DUZINE; i++) {
      ortam.ilerle()
      await a.yaz(degisiklik('A', i))
      ortam.ilerle()
      await b.yaz(degisiklik('B', i))
    }
    expect(cakismalariBul(await ortam.tamOku()).cakisanlar.length).toBeGreaterThan(0)
    await sonEsitleme(a, b)
    await kayipYokCakismaYok('A', 'B')
  })

  it('Bitti: A r6–r7 / B r6 — B\'nin r6\'sı çakışma olarak bulunur ve birleşir', async () => {
    const a = new Yazar('A', ortam)
    const b = new Yazar('B', ortam)
    for (let i = 1; i <= 5; i++) {
      ortam.ilerle()
      await a.yaz(degisiklik('A', i)) // r1–r5, B hepsini görüyor
    }
    ortam.ilerle(5) // r1–r5 eskidi; B onları görmeye devam eder
    b.gecikme = 3 // bundan sonra A'nın yazdıkları B'ye 3 zaman birimi geç görünür
    const a6 = await a.yaz(degisiklik('A', 6))
    const a7 = await a.yaz(degisiklik('A', 7))
    const b6 = await b.yaz(degisiklik('B', 1)) // B, r5'in üzerine kendi r6'sını yazdı
    const s = await ortam.tamOku()
    expect([a6, a7, b6].map((x) => s.kayitlar.get(x)!.kayit.n)).toEqual([6, 7, 6])
    const c = cakismalariBul(s)
    expect(c.bagli[0]).toBe(a7) // en yüksek n A'nın r7'si
    expect(c.cakisanlar).toEqual([b6])
    await sonEsitleme(a, b)
    const son = await ortam.tamOku()
    expect(cakismalariBul(son).cakisanlar).toEqual([])
    expect(son.esas?.kayit.veri).toEqual({ A1: 1, A2: 2, A3: 3, A4: 4, A5: 5, A6: 6, A7: 7, B1: 1 })
  })

  it('Bitti: aynı alan çakışması "soru gerekiyor" olarak kalır; diğer her şey birleşir, hiçbir değişiklik kaybolmaz', async () => {
    const a = new Yazar('A', ortam, 1)
    const b = new Yazar('B', ortam, 1)
    for (let i = 1; i <= DUZINE; i++) {
      ortam.ilerle()
      // 6. turda iki yazar aynı alana (durum) farklı değer yazar.
      await a.yaz({ ...degisiklik('A', i), ...(i === 6 ? { durum: 'A\'nın değeri' } : {}) })
      await b.yaz({ ...degisiklik('B', i), ...(i === 6 ? { durum: 'B\'nin değeri' } : {}) })
    }
    await sonEsitleme(a, b)
    const sonCozum = await a.coz()
    expect(sonCozum.sorular.length).toBeGreaterThan(0)
    for (const soru of sonCozum.sorular) {
      // Kalan her soru yalnızca "durum" alanı için ve iki değeri taşıyor.
      expect(soru.cakismalar.map((x) => x.alan)).toEqual(['durum'])
      expect(new Set([soru.cakismalar[0].esasDeger, soru.cakismalar[0].dalDeger])).toEqual(new Set(['A\'nın değeri', 'B\'nin değeri']))
    }

    // Hiçbir değişiklik kaybolmadı: her alan ya esasta ya da soru bekleyen dal uçlarından birinde var; "durum"un iki değeri
    // de duruyor.
    const s = await ortam.tamOku()
    const c = cakismalariBul(s)
    const veriler = [c.bagli[0], ...c.dalUclari].map((ad) => s.kayitlar.get(ad)!.kayit.veri as Record<string, unknown>)
    for (const [alan, deger] of Object.entries(butunDegisiklikler('A', 'B'))) {
      expect(veriler.some((v) => v[alan] === deger), alan).toBe(true)
    }
    expect(new Set(veriler.map((v) => v.durum))).toEqual(new Set(['A\'nın değeri', 'B\'nin değeri']))
    // Otomatik birleştirilebilen her şey birleşti: esasla birleştirilebilecek dal ucu kalmadı.
    for (const uc of c.dalUclari) {
      expect((await otomatikBirlestir(ortam.ortak, s, c.bagli[0], uc)).durum).toBe('soru gerekiyor')
    }
  })
})
