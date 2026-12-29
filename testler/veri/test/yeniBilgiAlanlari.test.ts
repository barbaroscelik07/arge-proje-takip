import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  bilgiBolumleriniOku, bosDurumKutulari, DURUM_KUTULARI, durumAciklamasiOku, farkliAlanlar, gecmisGirisleriUret, gecmisSatirlari, gorunenAd, gorunenAlan, kartBolumleri, kartIslemiUygula, etkinMaddeSekmesi,
  ucYonluBirlestir, ustuneBirlestir, VARSAYILAN_BILGI_BOLUMLERI, VERI_SEMA_SURUMU, yeniProjeBilgiVerileri, type DurumKutusu, type KartIslemi
} from '../../../ortak/veri/src/index'

// F4-29, F4-30: "Etkin madde siparişi" ve "Patent" açıklama kutuları, etkin madde kartının iki uzun metni (YOL_HARITASI.md F4-P9
// tablosu). Bu alanlar var olan projelerin kaydında yoktur. Veriler uydurmadır.
type Dosyalar = Record<string, unknown>
const gun = (g: number): Date => new Date(`2026-12-${String(g).padStart(2, '0')}T09:00:00.000Z`)
const h = (metin: string, g: number) => ({ metin, tarih: gun(g).toISOString() })
const EM = 'e0000001'
const uygula = (d: Dosyalar, islem: KartIslemi, g = 1): Dosyalar => {
  const s = kartIslemiUygula(d, islem, gun(g))
  if ('hata' in s) throw new Error(s.hata)
  return { ...d, ...s.degisen }
}
const kutuya = (d: Dosyalar, kutu: DurumKutusu, metin: string, g = 1): Dosyalar => uygula(d, { tur: 'aciklama', alan: DURUM_KUTULARI[kutu], metin }, g)
const karta = (d: Dosyalar, alan: string, deger: string | null): Dosyalar => uygula(d, { tur: 'etkinMaddeAlani', etkinMadde: EM, alan, deger })
function proje(): Dosyalar {
  const d = uygula({ ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {} }, { tur: 'etkinMaddeEkle', ad: 'Etken X' })
  return JSON.parse(JSON.stringify(d).replaceAll((d.etkin_madde as { etkinMaddeSirasi: string[] }).etkinMaddeSirasi[0], EM)) as Dosyalar
}
const TEMEL = proje()
const adlari = (d: Dosyalar): string[] => bilgiBolumleriniOku(d).find((b) => b.kimlik === 'durum')!.alanlar.map((a) => a.ad)
const bos = (d: Dosyalar): string[] => kartBolumleri(d).find((b) => b.kimlik === 'durum')!.bosKutular!.map((k) => k.ad)
const metinleri = (d: Dosyalar): string[] => etkinMaddeSekmesi(d).etkinMaddeler[0].metinler.map((m) => m.deger)
const kutu = (d: unknown, k: DurumKutusu): unknown => durumAciklamasiOku(d, k)

describe('var olan projede kaydı olmayan alanlar', () => {
  it('Boş görünüyor; okumak veriyi değiştirmiyor, boş yazı kayıt oluşturmuyor', () => {
    const once = structuredClone(TEMEL)
    expect([bos(TEMEL), metinleri(TEMEL)]).toEqual([['Formülasyon', 'Analitik', 'Etkin madde siparişi', 'Patent'], ['', '']])
    for (const k of ['etkinMaddeSiparisi', 'patent', 'formulasyon'] as const) expect(kutuya(TEMEL, k, '  ')).toEqual(TEMEL)
    for (const alan of ['aciklama', 'farmakope_analitik_metot']) expect(karta(TEMEL, alan, null)).toEqual(TEMEL)
    expect(TEMEL).toEqual(once)
  })

  it('İlk yazıda oluşuyor; hangi sırayla doldurulursa doldurulsun yeri aynı, silinemiyor ve adı değişmiyor', () => {
    for (const sira of [['patent', 'etkinMaddeSiparisi'], ['etkinMaddeSiparisi', 'patent']] as const) {
      const d = sira.reduce((x, k) => kutuya(x, k, 'Yazı'), TEMEL)
      expect([adlari(d), bos(d)]).toEqual([['Formülasyon', 'Analitik', 'Etkin madde siparişi', 'Patent'], ['Formülasyon', 'Analitik']])
      for (const tur of ['alanSil', 'alanAdi'] as const) expect(kartIslemiUygula(d, { tur, bolum: 'durum', alan: DURUM_KUTULARI.patent, ad: 'X' } as KartIslemi, gun(1))).toEqual({ hata: 'KORUNAN' })
    }
  })

  it('Kutu boşaltılınca eski yazı "Önceki açıklamalar"da duruyor ve kutu boş kutular arasına dönmüyor', () => {
    const d = kutuya(kutuya(kutuya(TEMEL, 'patent', 'P1', 1), 'patent', 'P2', 2), 'patent', '', 3)
    expect(kutu(d.genel, 'patent')).toEqual({ guncel: h('', 3), gecmis: [h('P1', 1), h('P2', 2)] })
    expect(bos(d)).not.toContain('Patent')
  })

  it('Etkin madde metinleri: satır sonları korunuyor, boşaltılınca null; geçersiz değer alınmıyor', () => {
    const d = karta(karta(TEMEL, 'aciklama', 'İlk satır\n\n  ikinci  \n'), 'farmakope_analitik_metot', 'EP')
    expect(metinleri(d)).toEqual(['İlk satır\n\n  ikinci', 'EP'])
    expect(metinleri(karta(d, 'aciklama', ''))).toEqual(['', 'EP'])
    expect(kartIslemiUygula(d, { tur: 'etkinMaddeAlani', etkinMadde: EM, alan: 'aciklama', deger: 5 }, gun(1))).toEqual({ hata: 'GECERSIZ_DEGER' })
  })
})

describe('iki kişi aynı anda yazıyor (alanın kaydı daha önce yok)', () => {
  it.each([['esas', 'dal'], ['dal', 'esas']])('İki ayrı kutu: ikisi de kalıyor, soru yok (%s, %s)', (ilk) => {
    const [a, b] = [kutuya(TEMEL, 'etkinMaddeSiparisi', 'S', 5), kutuya(TEMEL, 'patent', 'P', 6)]
    const s = ucYonluBirlestir(TEMEL.genel, ...((ilk === 'esas' ? [a.genel, b.genel] : [b.genel, a.genel]) as [unknown, unknown]))
    expect(s.cakismalar).toEqual([])
    expect([kutu(s.birlesik, 'etkinMaddeSiparisi'), kutu(s.birlesik, 'patent')]).toEqual([{ guncel: h('S', 5), gecmis: [] }, { guncel: h('P', 6), gecmis: [] }])
    const m = ucYonluBirlestir(TEMEL.etkin_madde, karta(TEMEL, 'aciklama', 'A').etkin_madde, karta(TEMEL, 'farmakope_analitik_metot', 'F').etkin_madde)
    expect([m.cakismalar, metinleri({ etkin_madde: m.birlesik })]).toEqual([[], ['A', 'F']])
  })

  it('Aynı kutu: tek soru, yalnızca iki yazı; seçilmeyen "Önceki açıklamalar"a giriyor', async () => {
    const [a, b] = [kutuya(TEMEL, 'patent', 'A yazdı', 5).genel, kutuya(TEMEL, 'patent', 'B yazdı', 6).genel]
    const yol = `bilgiBolumleri.durum.alanlar.${DURUM_KUTULARI.patent}.deger`
    const s = ucYonluBirlestir(TEMEL.genel, a, b)
    expect(s.cakismalar).toEqual([{ alan: yol, yol: yol.split('.'), ortakDeger: null, esasDeger: h('A yazdı', 5), dalDeger: h('B yazdı', 6) }])
    const g = gorunenAlan('genel', yol.split('.'), { genel: a }, b)
    expect([gorunenAd(g), g.yazi(h('A yazdı', 5))]).toEqual(['Proje Durumu ve Açıklamalar · Patent', expect.stringMatching(/^A yazdı\nSon güncelleme: /)])
    expect(kutu(ustuneBirlestir(TEMEL.genel, a, b), 'patent')).toEqual({ guncel: h('B yazdı', 6), gecmis: [h('A yazdı', 5)] })
  })

  it('Aynı kutuya aynı yazı: soru yok', () => {
    const s = ucYonluBirlestir(TEMEL.genel, kutuya(TEMEL, 'patent', 'Aynı', 5).genel, kutuya(TEMEL, 'patent', 'Aynı', 6).genel)
    expect([s.cakismalar, kutu(s.birlesik, 'patent')]).toEqual([[], { guncel: h('Aynı', 6), gecmis: [] }])
  })

  it('Etkin madde kartının aynı metni: tek soru, adı görünüyor', () => {
    const [a, b] = [karta(TEMEL, 'farmakope_analitik_metot', 'EP').etkin_madde, karta(TEMEL, 'farmakope_analitik_metot', 'USP').etkin_madde]
    const [c, ...kalan] = ucYonluBirlestir(TEMEL.etkin_madde, a, b).cakismalar
    expect([kalan, c.esasDeger, c.dalDeger]).toEqual([[], 'EP', 'USP'])
    expect(gorunenAd(gorunenAlan('etkin_madde', c.yol, { etkin_madde: a }, b))).toBe('Etkin Madde · Etken X · Farmakope ve analitik metot')
  })
})

describe('Geçmiş sekmesi', () => {
  const satirlar = (dosya: string, once: unknown, veri: unknown) =>
    gecmisSatirlari(gecmisGirisleriUret(`${dosya}_r2_00000000.dat`, { sema: VERI_SEMA_SURUMU, bolum: dosya, n: 2, dayanak: [], tarih: gun(5).toISOString(), veri, degisenAlanlar: farkliAlanlar(once, veri) }, once)).map((s) => [s.tur, s.sekme, s.bolum, s.alan, s.onceki, s.yeni])

  it('İlk yazı ve geri alınması tek satır: kutunun adı, önceki ve yeni yazısı', () => {
    const d = kutuya(TEMEL, 'patent', 'P1').genel
    expect(satirlar('genel', TEMEL.genel, d)).toEqual([['değişti', 'Bilgiler', 'Proje Durumu ve Açıklamalar', 'Patent', '', 'P1']])
    expect(satirlar('genel', d, TEMEL.genel)).toEqual([['değişti', 'Bilgiler', 'Proje Durumu ve Açıklamalar', 'Patent', 'P1', '']])
  })

  it('Etkin madde metni; silinen kartın özetinde de yazıyor', () => {
    const d = karta(TEMEL, 'aciklama', 'Kaynak notu').etkin_madde
    expect(satirlar('etkin_madde', TEMEL.etkin_madde, d)).toEqual([['değişti', 'Etkin Madde', 'Etken X', 'Açıklama', '', 'Kaynak notu']])
    const silinen = uygula({ ...TEMEL, etkin_madde: d }, { tur: 'etkinMaddeSil', etkinMadde: EM }).etkin_madde
    expect(satirlar('etkin_madde', d, silinen)[0][4]).toContain('Açıklama: Kaynak notu')
  })
})

// 0.2.1 sürümünün gerçek koduyla üretilmiş kayıtlar (v0.2.1 etiketi, ortak/veri): once, bu sürümün yazdığı veri; ötekiler, 0.2.1'in onun
// üstüne yazdıkları ve yaptığı birleştirme. Biçim değişirse "once" bugünkü çıktıyla eşleşmez ve test kalır.
describe('0.2.x sürümü aynı bölüme yazıyor', () => {
  const v = JSON.parse(readFileSync(join(__dirname, 'veri', 'surum_0_2_1.json'), 'utf8')) as Record<'once' | 'yazdi' | 'birlestirdi', Dosyalar> & { reddetti: unknown }
  const dolu = (): Dosyalar => karta(karta(kutuya(kutuya(TEMEL, 'etkinMaddeSiparisi', 'Sipariş notu\nikinci satır', 2), 'patent', 'Patent notu', 3), 'aciklama', 'Uzun\nmetin'), 'farmakope_analitik_metot', 'EP\nUSP')
  const yeniler = (d: Dosyalar): unknown => [kutu(d.genel, 'etkinMaddeSiparisi'), kutu(d.genel, 'patent'), metinleri(d)]

  it('Yeni alanlardaki bilgi kaybolmuyor; 0.2.x bu kutulara yazamıyor', () => {
    expect(v.once).toEqual(JSON.parse(JSON.stringify(dolu())))
    for (const d of [v.yazdi, v.birlestirdi]) expect(yeniler(d)).toEqual(yeniler(v.once))
    const doz = (d: Dosyalar): unknown => (d.genel as { bilgiBolumleri: { genel: { alanlar: { doz: { deger: unknown } } } } }).bilgiBolumleri.genel.alanlar.doz.deger
    expect([doz(v.yazdi), doz(v.birlestirdi), kutu(v.yazdi.genel, 'formulasyon')]).toEqual(['5 mg', '5 mg', { guncel: h('Eski sürümden', 7), gecmis: [] }])
    expect(v.reddetti).toEqual({ hata: 'GECERSIZ_DEGER' }) // ekranında "Son değişiklik yazılamadı" çıkar
  })
})
