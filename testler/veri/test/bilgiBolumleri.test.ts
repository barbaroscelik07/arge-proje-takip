import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BILGI_DOSYALARI, bilgiAlaniDegeri, bilgiBolumleriniOku, bolumuOku, kayitYaz, klasorYapisiniKur, PROJE_TURLERI, projeTurunuDegistir, sonSablonuOku, VARSAYILAN_SABLON_V1, varsayilanSablonuKur, VERI_SEMA_SURUMU, type BilgiDosyasiVerisi } from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// Tasarım sayfasındaki "Proje kartı · Bilgiler" ekranı (bölüm adları, alanlar, tablo sütunları) ve TASARIM.md
// "Proje kartı sekmeleri"; testte ayrıca yazıldı, kodla karşılaştırılır.
const BEKLENEN: { ad: string; dosya: string; alanlar: string[]; tablolar: string[][] }[] = [
  { ad: 'Genel Proje Bilgileri', dosya: 'genel', alanlar: ['Ürün adı', 'Proje kodu', 'Doz', 'Farmasötik form', 'Proje başlangıç tarihi', 'Hedef bitiş tarihi', 'Durum', 'Öncelik', 'Proje türü', 'Ana proje'], tablolar: [] },
  { ad: 'Proje Sorumluları', dosya: 'genel', alanlar: ['Formülasyon sorumlusu', 'Analitik sorumlusu', 'Analist'], tablolar: [] },
  { ad: 'Referans Ürün Bilgileri', dosya: 'referans', alanlar: [], tablolar: [['Referans ürün', 'Doz / form', 'Sipariş durumu', 'Açıklama']] },
  { ad: 'Patent Bilgileri', dosya: 'patent', alanlar: [], tablolar: [['Patent türü', 'Patent no', 'Talep tarihi', 'Cevaplanma tarihi', 'İnceleme durumu']] },
  { ad: 'DMF / CEP Bilgileri', dosya: 'dmf_cep', alanlar: [], tablolar: [['Üretici', 'DMF', 'CEP', 'Geliş tarihi', 'Değerlendirme']] },
  { ad: 'GRLS ve Alternatif Kaynaklar', dosya: 'grls', alanlar: [], tablolar: [['API üreticisi', 'Menşei', 'İlgili ürün', 'Kaynak', 'Durum / açıklama']] },
  { ad: 'Formülasyon ve Üretim', dosya: 'formulasyon', alanlar: ['Üretim yöntemi', 'Üretim formatı'], tablolar: [['Madde', 'Miktar / tablet', 'İşlev']] },
  { ad: 'Proje Durumu ve Açıklamalar', dosya: 'genel', alanlar: ['Formülasyon', 'Analitik'], tablolar: [] }
]

describe('şablon v1: Bilgiler sekmesinin bölümleri (F2-12)', () => {
  let tmp: string
  let kok: string

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-bilgiler-'))
    kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  async function yeniProjeninBolumleri(): Promise<ReturnType<typeof bilgiBolumleriniOku>> {
    const p = await projeOlustur(kok)
    const veriler: Record<string, unknown> = {}
    for (const d of BILGI_DOSYALARI) veriler[d] = (await bolumuOku(p.klasor, d)).esas?.kayit.veri
    return bilgiBolumleriniOku(veriler)
  }

  it('Bitti: yeni projede 8 bölüm ve alanlar tasarımdakiyle aynı; "Proje sorumlusu" alanı yok; üç sorumlu alanı var', async () => {
    await varsayilanSablonuKur(kok) // şablon sistem\sablonlar\ altından okunuyor
    expect((await sonSablonuOku(kok))!.bilgiler).toHaveLength(8)
    const bolumler = await yeniProjeninBolumleri()
    expect(bolumler.map((b) => ({ ad: b.ad, dosya: b.dosya, alanlar: b.alanlar.map((a) => a.ad), tablolar: b.tablolar.map((t) => t.sutunlar.map((s) => s.ad)) }))).toEqual(BEKLENEN)
    const tumAlanlar = bolumler.flatMap((b) => b.alanlar.map((a) => a.ad))
    expect(tumAlanlar).not.toContain('Proje sorumlusu')
    expect(bolumler.find((b) => b.ad === 'Proje Sorumluları')!.alanlar.map((a) => a.ad)).toEqual(['Formülasyon sorumlusu', 'Analitik sorumlusu', 'Analist'])
  })

  it('Yalnızca ürün adı zorunlu; değerler boş, tablolar satırsız; hepsi şablondan', async () => {
    const bolumler = await yeniProjeninBolumleri()
    const zorunlular = bolumler.flatMap((b) => b.alanlar.filter((a) => a.zorunlu).map((a) => a.ad))
    expect(zorunlular).toEqual(['Ürün adı'])
    for (const b of bolumler) {
      expect(b.sablondan).toBe(true)
      for (const a of b.alanlar) {
        expect(a.deger).toBeNull()
        expect(a.sablondan).toBe(true)
      }
      for (const t of b.tablolar) expect(t.satirlar).toEqual([])
    }
    expect(bolumler.map((b) => b.sira)).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
  })

  it('Değer listesi yalnızca tasarımda yazılı alanlarda: Durum ve Öncelik; sorumlular kişi alanı; durum kutuları açıklama alanı', async () => {
    const bolumler = await yeniProjeninBolumleri()
    const tur = (ad: string): string => bolumler.flatMap((b) => b.alanlar).find((a) => a.ad === ad)!.tur
    expect(tur('Durum')).toBe('proje_durumu')
    expect(tur('Öncelik')).toBe('oncelik')
    expect(tur('Proje başlangıç tarihi')).toBe('tarih')
    expect(tur('Analist')).toBe('kisi')
    expect(tur('Formülasyon')).toBe('aciklama')
    const durumBolumu = bolumler.find((b) => b.kimlik === 'durum')!
    expect(durumBolumu.alanlar.map((a) => a.gecmis)).toEqual([[], []])
    const referans = bolumler.find((b) => b.kimlik === 'referans')!.tablolar[0]
    expect(referans.sutunlar.find((s) => s.kimlik === 'siparis_durumu')!.tur).toBe('tedarikten')
  })

  it('Şablon kurulmamışken de yeni projeye v1 bölümleri kopyalanıyor; bölüm–dosya eşleşmesi doğru', async () => {
    const bolumler = await yeniProjeninBolumleri()
    expect(bolumler.map((b) => [b.kimlik, b.dosya])).toEqual([
      ['genel', 'genel'],
      ['sorumlular', 'genel'],
      ['referans', 'referans'],
      ['patent', 'patent'],
      ['dmf_cep', 'dmf_cep'],
      ['grls', 'grls'],
      ['formulasyon', 'formulasyon'],
      ['durum', 'genel']
    ])
    expect(VARSAYILAN_SABLON_V1.surum).toBe(1) // şablon v1 yerinde değişti
  })

  it('Okuma: sıra listesinde olmayan alan sona ekleniyor; biçime uymayan bölüm atlanıyor', () => {
    const okunan = bilgiBolumleriniOku({
      genel: { bilgiBolumleri: { x: { ad: 'X', sablondan: false, alanSirasi: ['b'], alanlar: { a: { ad: 'A', tur: 'metin', sablondan: false, deger: 1 }, b: { ad: 'B', tur: 'metin', sablondan: false, deger: 2 } }, tabloSirasi: [], tablolar: {} }, bozuk: 5 } },
      referans: null
    })
    expect(okunan).toHaveLength(1)
    expect(okunan[0].alanlar.map((a) => a.kimlik)).toEqual(['b', 'a'])
  })

  // F2-12a (BT-031)
  describe('Proje türü', () => {
    const projeTuru = (veri: unknown) => bilgiBolumleriniOku({ genel: veri }).find((b) => b.kimlik === 'genel')!.alanlar.find((a) => a.kimlik === 'proje_turu')

    async function kaydet(klasor: string, veri: BilgiDosyasiVerisi): Promise<unknown> {
      const { ad, kayit } = (await bolumuOku(klasor, 'genel')).esas!
      await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'genel', n: kayit.n + 1, dayanak: [ad], tarih: '2026-12-22T15:00:00.000Z', veri, degisenAlanlar: [] })
      return (await bolumuOku(klasor, 'genel')).esas!.kayit.veri
    }

    it("Bitti: yeni projede alan Öncelik'ten sonra, boş; dört seçenek; serbest yazılan tür kaydediliyor", async () => {
      const p = await projeOlustur(kok)
      const ilk = (await bolumuOku(p.klasor, 'genel')).esas!.kayit.veri as BilgiDosyasiVerisi
      expect(projeTuru(ilk)).toMatchObject({ ad: 'Proje türü', tur: 'proje_turu', sablondan: true, deger: null })
      expect(PROJE_TURLERI).toEqual(['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif'])
      const son = await kaydet(p.klasor, projeTurunuDegistir(ilk, ' Ortak geliştirme '))
      expect(projeTuru(son)!.deger).toBe('Ortak geliştirme')
      expect(ilk.bilgiBolumleri.genel.alanlar.proje_turu.deger).toBeNull() // girdi değişmedi
      expect(projeTuru(projeTurunuDegistir(son as BilgiDosyasiVerisi, ''))!.deger).toBeNull()
    })

    it('Bitti: alanı olmayan eski projede alan boş görünüyor, hata yok; tür yazılınca alan aynı yerde oluşuyor', async () => {
      const p = await projeOlustur(kok)
      const eski = structuredClone((await bolumuOku(p.klasor, 'genel')).esas!.kayit.veri) as BilgiDosyasiVerisi
      const g = eski.bilgiBolumleri.genel
      delete g.alanlar.proje_turu
      g.alanSirasi = g.alanSirasi.filter((k) => k !== 'proje_turu')
      const okunan = await kaydet(p.klasor, eski)
      expect(okunan).toEqual(eski) // okuma dosyaya alan eklemiyor
      expect(bilgiAlaniDegeri(okunan, 'genel', 'proje_turu')).toBeNull()
      const sira = (v: unknown): string[] => bilgiBolumleriniOku({ genel: v }).find((b) => b.kimlik === 'genel')!.alanlar.map((a) => a.kimlik)
      expect(projeTuru(okunan)).toMatchObject({ ad: 'Proje türü', deger: null })
      expect(sira(okunan).slice(-3)).toEqual(['oncelik', 'proje_turu', 'ana_proje'])
      const son = await kaydet(p.klasor, projeTurunuDegistir(okunan as BilgiDosyasiVerisi, 'Jenerik'))
      expect(bilgiAlaniDegeri(son, 'genel', 'proje_turu')).toBe('Jenerik')
      expect(sira(son)).toEqual(sira(okunan))
    })
  })
})
