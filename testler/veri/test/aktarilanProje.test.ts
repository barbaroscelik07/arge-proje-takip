import { mkdtempSync, readdirSync, readFileSync, rmSync, truncateSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  AKTARIM_NOTLARI_ALANI,
  aktarilanProjeVerileri,
  aktarilanProjeyiOlustur,
  bilgiAlaniDegeri,
  bilgiBolumleriniOku,
  bolumuOku,
  gorevlerSekmesi,
  kartGorunumu,
  kayitYaz,
  klasorYapisiniKur,
  ozetiGuncelle,
  PROJE_BOLUMLERI,
  projeleriOku,
  VARSAYILAN_SABLON_V1,
  VERI_SEMA_SURUMU,
  type ProjeOlusturmaDenemesi
} from '../../../ortak/veri/src/index'
import { aktarim, doluAktarim, gorev, kart, siparis } from './yardimci/aktarim'
import { projeOlustur } from './yardimci/proje'
import { webdav } from './yardimci/webdav'

// F3-17: Excel aktarım modelinden yeni proje. Kural tablosu: docs/YOL_HARITASI.md, F3-18'in altında. Alanların yeri:
// TASARIM.md "Excel alanlarının yeri". Veriler uydurmadır.
const SIMDI = new Date('2026-12-24T09:00:00.000Z')
const veriler = (p = doluAktarim()) => aktarilanProjeVerileri(p, VARSAYILAN_SABLON_V1, SIMDI) as Record<string, any>
const gorunum = (v: Record<string, unknown>) => kartGorunumu(v, null, '2026-12-24')
const satirlar = (v: Record<string, unknown>, bolum: string) => bilgiBolumleriniOku(v).find((b) => b.kimlik === bolum)!.tablolar[0].satirlar.map(({ kimlik: _, ...s }) => s)

describe('aktarım modelinden yeni projenin verileri (F3-17)', () => {
  it('Bilgiler: genel alanlar, sorumlular (aynı roldekiler virgülle), patent, kaynaklar, formülasyon ve durum açıklaması', () => {
    const v = veriler()
    const alan = (bolum: string, a: string, dosya = 'genel') => bilgiAlaniDegeri(v[dosya], bolum, a)
    expect(['urun_adi', 'proje_kodu', 'doz', 'farmasotik_form', 'baslangic_tarihi', 'hedef_bitis_tarihi', 'durum', 'oncelik', 'proje_turu'].map((a) => alan('genel', a))).toEqual(['Uydurma Ürün', 'KOD-1', '10 mg', 'film kaplı tablet', '2026-01-05', '2027-06-30', null, null, null])
    expect(['formulasyon_sorumlusu', 'analitik_sorumlusu', 'analist'].map((a) => alan('sorumlular', a))).toEqual(['Kişi F', 'Kişi A', 'Kişi B, Kişi C'])
    expect(['uretim_yontemi', 'uretim_formati'].map((a) => alan('formulasyon', a, 'formulasyon'))).toEqual(['Yaş granülasyon', '30 tablet'])
    expect(alan('durum', 'formulasyon_aciklamasi')).toEqual({ metin: 'Deneme üretimi sürüyor.', tarih: SIMDI.toISOString() })
    expect(satirlar(v, 'patent')).toEqual([
      { patent_turu: 'Hammadde', patent_no: 'EP-1', talep_tarihi: '2026-01-10', cevaplanma_tarihi: '2026-01-20', inceleme_durumu: 'İncelendi' },
      { patent_turu: 'Bitmiş ürün', talep_tarihi: '2026-02-10', inceleme_durumu: 'başka bir yazı' }
    ])
    expect(satirlar(v, 'grls')).toEqual([{ api_ureticisi: 'Üretici K', mensei: 'Ülke 1', ilgili_urun: 'İlgili ürün 1', durum_aciklama: 'yanıt bekleniyor' }, { mensei: 'Ülke 2, Ülke 3', kaynak: 'GRLS' }])
  })

  it('Etkin Madde: tek kart; her üretici için menşei kartı ve ona bağlı DMF / CEP kaydı; lotlar üreticisinin kartında', () => {
    const { etkinMadde } = gorunum(veriler())
    expect(etkinMadde.etkinMaddeler).toHaveLength(1)
    const em = etkinMadde.etkinMaddeler[0]
    expect(em.alanlar.map((a) => a.deger)).toEqual(['Etken X', 'hidroklorür', 'Sınıf II', { d10: '≤ 5', d50: null, d90: '≤ 50' }])
    expect(em.menseiler.map((m) => [m.uretici, m.bag !== null, m.belgeler?.dmf.durum, m.belgeler?.dmf.belge_no, m.belgeler?.cep.belge_no])).toEqual([
      ['Üretici A', true, 'Var', 'DMF v3', 'CEP 2020-1'],
      ['Üretici B', true, 'Yok', '', ''],
      ['Üretici C', true, null, '', '']
    ])
    expect(etkinMadde.ureticiler.map((u) => [u.ad, u.gelis_tarihi, u.bagli])).toEqual([['Üretici A', '2026-03-01', 1], ['Üretici B', null, 1], ['Üretici C', null, 1]])
    expect(em.menseiler[0].satirlar.map(({ kimlik: _, ...s }) => s)).toEqual([
      { lot: 'L-1', durum: { metin: 'Temin edildi', elle: false }, miktar: { siparis: null, gelen: { sayi: 2.5, birim: 'kg' } }, siparis_tarihi: null, tahmini_gelis: null, gelis_tarihi: '2026-03-05', skt: '2028-03', d10: 1.1, d50: 5.2, d90: 20.3, kalite_degerlendirmesi: 'uygun' },
      { lot: 'L-2', durum: { metin: '', elle: false }, miktar: { siparis: null, gelen: { sayi: 3, birim: '' } }, siparis_tarihi: null, tahmini_gelis: null, gelis_tarihi: null, skt: '2029-01', d10: null, d50: null, d90: null, kalite_degerlendirmesi: null }
    ])
  })

  it('Tedarik: kategori, miktar ve tarihler; durum tarihlerden, tarih yoksa boş; yinelenen ad iki satır; referans ürün bağlı', () => {
    const v = veriler()
    const { tedarik } = gorunum(v)
    expect(tedarik.satirlar.map((s) => [s.malzeme, s.kategoriAdi, s.siparis_miktari, s.siparis_tarihi, s.gelis_tarihi, s.skt, s.durum.metin, s.aciklama])).toEqual([
      ['C18 kolon', 'Kolon', { sayi: 1, birim: 'adet' }, '2026-02-01', '2026-02-20', null, 'Temin edildi', 'kolon açıklaması'],
      ['Madde M', null, { sayi: 500, birim: 'g' }, '2026-02-02', null, null, 'Sipariş edildi', null],
      ['Madde N', null, null, null, null, null, '', null],
      ['Madde N', null, null, null, null, null, '', null],
      ['Referans R', 'Referans ürün', null, '2026-01-15', '2026-01-25', '2027-12', 'Temin edildi', null],
      ['Referans S', 'Referans ürün', null, null, null, null, '', null]
    ])
    expect(tedarik.urunler.map((u) => [u.ad, u.aciklama, u.bagli])).toEqual([['Referans R', 'iki kutu', 1], ['Referans S', 'aranıyor', 1]])
  })

  it('Önizlemede "Referans ürün" seçilen malzeme ürüne bağlanıyor; aynı ürünün iki siparişi tek ürün; projede olmayan kategori ekleniyor', () => {
    const { tedarik } = gorunum(
      veriler(aktarim((p) => (p.siparisler = [siparis({ kategori: 'Referans ürün', ad: 'Ürün R', aciklama: 'bir' }), siparis({ kategori: 'Referans ürün', ad: 'ÜRÜN R', aciklama: 'iki' }), siparis({ kategori: 'Sarf', ad: 'Filtre' })])))
    )
    expect(tedarik.urunler.map((u) => [u.ad, u.aciklama, u.bagli])).toEqual([['Ürün R', 'bir · iki', 2]])
    expect(tedarik.satirlar.map((s) => s.kategoriAdi)).toEqual(['Referans ürün', 'Referans ürün', 'Sarf'])
  })

  it('Görevler: numarasıyla şablon görevine yazılıyor; hesapla aynı bitiş elle girilmiş sayılmıyor; olmayan görev grubunun sonunda; ötekiler Başlamadı', () => {
    const v = veriler()
    const g = v.gorevler.gorevler
    expect(g['1']).toEqual({ no: 1, ad: 'Etkin madde patent incelemesi', grup: 1, sorumlu: 'Kişi F, Kişi B', planlanan_baslangic: '2026-01-05', sure: 10, gerceklesen_baslangic: '2026-01-06', gerceklesen_bitis: '2026-01-16', durum: 'Tamamlandı', aciklama: 'görev açıklaması' })
    expect(g['2']).toMatchObject({ planlanan_baslangic: '2026-01-15', sure: 5, planlanan_bitis: '2026-01-25', durum: 'Devam ediyor', aciklama: 'Yüzde: %40' })
    expect(g['3']).toEqual({ no: 3, ad: 'Kolon-reaktif-standart-impürite siparişi', grup: 2 })
    const s = gorevlerSekmesi(v.gorevler, null, '2026-12-24')
    expect(s.gruplar[1].gorevler.at(-1)).toMatchObject({ no: 33, ad: 'Şablonda olmayan iş', durum: 'Devam ediyor', gerceklesenBaslangic: '2026-04-01' })
    expect(s.gruplar.flatMap((x) => x.gorevler)).toHaveLength(33)
    expect([31, 32].map((no) => g[String(no)].durum)).toEqual([undefined, undefined])
  })

  it('%100 olup bitişi boş görev Tamamlandı, bitişi boş; grubu bilinmeyen yeni görev ilk gruba', () => {
    const v = veriler(aktarim((p) => (p.gorevler = [gorev({ no: 5, ad: 'Hammadde analizleri', grup: 4, durum: 'Tamamlandı', yuzde: 100 }), gorev({ ad: 'Grupsuz' })])))
    expect(v.gorevler.gorevler['5']).toEqual({ no: 5, ad: 'Hammadde analizleri', grup: 4, durum: 'Tamamlandı' })
    expect(Object.values(v.gorevler.gorevler as Record<string, { ad: string; grup: number }>).find((g) => g.ad === 'Grupsuz')!.grup).toBe(1)
  })

  it('Notlar "Bu projeye özel" uzun metin alanında başlığıyla; kaydedilemeyen süre notta; not yoksa alan yok', () => {
    const genel = (v: Record<string, unknown>) => bilgiBolumleriniOku(v).find((b) => b.kimlik === 'genel')!.alanlar
    const alan = genel(veriler()).at(-1)!
    expect(alan).toMatchObject({ ad: AKTARIM_NOTLARI_ALANI, tur: 'uzun_metin', sablondan: false })
    expect(alan.deger).toBe('Raf Ömrü: 24 ay\nEtken Sipariş Durumu: iki satırlı\nbir metin\nGörev 3 · Kolon-reaktif-standart-impürite siparişi · Planlanan süre (gün): 2,5')
    expect(genel(veriler(aktarim())).some((a) => a.ad === AKTARIM_NOTLARI_ALANI)).toBe(false)
  })

  it('Modeldeki her dolu bilgi verilerde bulunuyor', () => {
    const p = doluAktarim()
    const metin = JSON.stringify(veriler(p))
    const degerler: string[] = []
    const gez = (v: unknown, yol: string): void => {
      if (typeof v === 'object' && v !== null) for (const [k, x] of Object.entries(v)) gez(x, `${yol}.${k}`)
      else if ((typeof v === 'string' || typeof v === 'number') && !/^\.(kaynakSayfa|notlar.*kaynak|notlar\.[234]\.baslik)$|\.(rol|yuzde|no|grup)$|^\.(siparisler|referansUrunler)\.\d+\.kategori$/.test(yol)) degerler.push(typeof v === 'string' ? JSON.stringify(v).slice(1, -1) : String(v))
    }
    gez(p, '')
    expect(degerler.length).toBeGreaterThan(100) // yeri olan notun (2–4) başlığı yazılmaz (F4-43)
    // 14.01 hesaplanan bitiştir (05.01 + 10 gün); başlamamış görevin durumu kayda yazılmaz
    expect(degerler.filter((d) => !metin.includes(d))).toEqual(['2026-01-14', 'Başlamadı'])
  })

  it('Yalnızca adı olan aktarım: şablondan boş projeyle aynı; boş etkin madde kartı açılmıyor', () => {
    const v = veriler(aktarim())
    expect(Object.keys(v)).toEqual(['genel'])
    expect(veriler(aktarim((p) => (p.menseiKartlari = [kart({ uretici: null })])))).toMatchObject({ etkin_madde: { etkinMaddeSirasi: [expect.any(String)] } })
  })
})

describe('aktarılan projenin yazılması: WebDAV taklidi (F3-17 tablosu)', () => {
  let kok: string
  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-aktarim-'))
    await klasorYapisiniKur(kok)
  })
  afterEach(() => {
    webdav.kapat()
    rmSync(kok, { recursive: true, force: true })
  })
  const olustur = (d: ProjeOlusturmaDenemesi, p = doluAktarim()) => aktarilanProjeyiOlustur(kok, p, d, { tarih: SIMDI, bakimKoku: kok })
  const klasor = (kimlik = 'P-0001'): string => join(kok, 'projeler', kimlik)
  const projeler = (): string[] => readdirSync(join(kok, 'projeler')).sort()
  // Programın listesine girebilecek projeler: genel kaydı olanlar (özet yalnızca bunlara yazılır).
  const tamProjeler = async (): Promise<string[]> => (await projeleriOku(join(kok, 'projeler'))).filter((p) => p.bolumler.has('genel')).map((p) => p.kimlik)
  async function tamVeDogru(kimlik = 'P-0001', beklenenKayit = 1): Promise<void> {
    webdav.kapat()
    const beklenen = veriler()
    for (const b of PROJE_BOLUMLERI) {
      const s = await bolumuOku(klasor(kimlik), b)
      expect([b, s.kayitlar.size]).toEqual([b, beklenenKayit])
      if (b === 'patent') expect(satirlar({ patent: s.esas!.kayit.veri }, 'patent')).toEqual(satirlar(beklenen, 'patent'))
      if (b === 'genel') expect(bilgiAlaniDegeri(s.esas!.kayit.veri, 'genel', 'urun_adi')).toBe('Uydurma Ürün')
    }
  }

  it('Tek denemede: bütün bölümler ilk kayıt olarak yazılıyor', async () => {
    webdav.kur(kok)
    expect(await olustur({})).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    await tamVeDogru()
  })

  it.each(PROJE_BOLUMLERI)('Yazma yarıda kaldı (%s): proje listeye girmiyor, özeti yazılmıyor, numarası başka projeye verilmiyor', async (bolum) => {
    webdav.kur(kok, { hata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
    await expect(olustur({})).rejects.toMatchObject({ code: 'EIO' })
    webdav.kapat()
    expect(await tamProjeler()).toEqual([])
    expect(await ozetiGuncelle(join(kok, 'ozetler'), klasor(), 'P-0001', () => ({}), { zorunluBolum: 'genel' })).toEqual({ durum: 'proje tamamlanmamış' })
    expect((await projeOlustur(kok, { urunAdi: 'Başka' })).kimlik).toBe('P-0002')
  })

  it.each(PROJE_BOLUMLERI)('Yarıda kalan proje (%s) yeniden denendi: tek tam proje; yalnızca eksik olanlar yazılıyor', async (bolum) => {
    const d: ProjeOlusturmaDenemesi = {}
    webdav.kur(kok, { hata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
    await expect(olustur(d)).rejects.toMatchObject({ code: 'EIO' })
    const once = Object.fromEntries(readdirSync(klasor()).filter((a) => a.endsWith('.dat')).map((a) => [a, readFileSync(join(klasor(), a), 'utf8')]))
    webdav.kur(kok)
    expect(await olustur(d)).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect(webdav.islemler.filter((x) => x.islem === 'writeFile').map((x) => /\/([a-z_]+)_r1_/.exec(x.yol)![1])).toEqual([...new Set([bolum, 'genel'])])
    for (const [a, metin] of Object.entries(once)) expect(readFileSync(join(klasor(), a), 'utf8')).toBe(metin)
    expect(projeler()).toEqual(['P-0001'])
    await tamVeDogru()
  })

  it('Yeniden deneme de yarıda kalabilir; sonraki deneme aynı projeyi tamamlıyor', async () => {
    const d: ProjeOlusturmaDenemesi = {}
    for (const bolum of ['tedarik', 'tedarik', 'genel']) {
      webdav.kur(kok, { hata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
      await expect(olustur(d)).rejects.toMatchObject({ code: 'EIO' })
    }
    webdav.kur(kok)
    expect(await olustur(d)).toMatchObject({ kimlik: 'P-0001' })
    await tamVeDogru()
  })

  it('Numara alınamadan kalan deneme (ağ yok) baştan başlıyor', async () => {
    const d: ProjeOlusturmaDenemesi = {}
    webdav.kur(kok, { hata: () => 'ETIMEDOUT' })
    await expect(olustur(d)).rejects.toMatchObject({ code: 'ETIMEDOUT' })
    webdav.kur(kok)
    expect(await olustur(d)).toMatchObject({ kimlik: 'P-0001' })
    await tamVeDogru()
  })

  it('Aktarılmış proje yeniden denendi: ağa hiç gidilmiyor, ikinci proje oluşmuyor', async () => {
    const d: ProjeOlusturmaDenemesi = {}
    const ilk = await olustur(d)
    webdav.kur(kok)
    expect(await olustur(d)).toEqual(ilk)
    expect(webdav.islemler).toEqual([])
    expect(projeler()).toEqual(['P-0001'])
  })

  it.each(PROJE_BOLUMLERI)('Ağ hata verdi ama dosya yazılmış (%s): okunarak anlaşılıyor, yeniden denemeye gerek kalmıyor', async (bolum) => {
    webdav.kur(kok, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r1_`) ? 'EIO' : null) })
    expect(await olustur({})).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    await tamVeDogru()
  })

  it.each(PROJE_BOLUMLERI)('Ağ hata verdi, dosya yazılmış ama o sırada okunamadı (%s): yeniden denemede bulunuyor, ikinci kez yazılmıyor', async (bolum) => {
    const d: ProjeOlusturmaDenemesi = {}
    const bu = (yol: string): boolean => yol.includes(`/${bolum}_r1_`)
    webdav.kur(kok, { sonHata: (i, yol) => (i === 'writeFile' && bu(yol) ? 'EIO' : null), hata: (i, yol) => (i === 'readFile' && bu(yol) ? 'EIO' : null) })
    await expect(olustur(d)).rejects.toMatchObject({ code: 'EIO' })
    webdav.kur(kok, { gecListe: true })
    expect(await olustur(d)).toMatchObject({ kimlik: 'P-0001' })
    expect(webdav.islemler.filter((x) => x.islem === 'writeFile' && bu(x.yol))).toEqual([])
    expect(projeler()).toEqual(['P-0001'])
    await tamVeDogru()
  })

  it('Dosya yarım yazılmış: yarım dosyanın üzerine yazılmıyor, bölüm yeni adla yazılıyor ve geçerli kayıt okunuyor', async () => {
    const d: ProjeOlusturmaDenemesi = {}
    webdav.kur(kok, {
      sonHata: (i, yol) => {
        if (i !== 'writeFile' || !yol.includes('/patent_r1_')) return null
        truncateSync(join(kok, yol), 20)
        return 'EIO'
      }
    })
    await expect(olustur(d)).rejects.toMatchObject({ code: 'EIO' })
    webdav.kur(kok)
    const s = await olustur(d)
    webdav.kapat()
    const patent = await bolumuOku(klasor(), 'patent')
    expect(patent.bozuklar).toHaveLength(1)
    expect([...patent.kayitlar.keys()]).toEqual([(s as { kayitlar: Record<string, string> }).kayitlar.patent])
    expect(readFileSync(join(klasor(), patent.bozuklar[0]), 'utf8')).toHaveLength(20)
    await tamVeDogru()
  })

  it('Aynı anda iki bilgisayar aktarıyor (dosyaları birbirine geç görünüyor): iki ayrı tam proje', async () => {
    webdav.kur(kok, { yazmaMs: 3, okumaMs: 1, gecListe: true })
    const s = await Promise.all([olustur({}), olustur({})])
    expect(s.map((x) => (x as { kimlik: string }).kimlik).sort()).toEqual(['P-0001', 'P-0002'])
    await tamVeDogru('P-0001')
    await tamVeDogru('P-0002')
  })

  it('Bakım açıkken yazılmıyor: başta hiçbir şey oluşmuyor; yarıda kalan proje bakım bitince tamamlanıyor', async () => {
    const bakim = (acik: boolean, n: number, dayanak: string[]) => kayitYaz(join(kok, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: 'bakim', n, dayanak, tarih: SIMDI.toISOString(), veri: { acik }, degisenAlanlar: [] })
    const b1 = await bakim(true, 1, [])
    const d: ProjeOlusturmaDenemesi = {}
    expect(await olustur(d)).toEqual({ durum: 'bakım modu' })
    expect(projeler()).toEqual([])
    const b2 = await bakim(false, 2, [b1])
    webdav.kur(kok, { hata: (i, yol) => (i === 'writeFile' && yol.includes('/genel_r1_') ? 'EIO' : null) })
    await expect(olustur(d)).rejects.toMatchObject({ code: 'EIO' })
    webdav.kapat()
    const b3 = await bakim(true, 3, [b2])
    expect(await olustur(d)).toEqual({ durum: 'bakım modu' })
    expect(await tamProjeler()).toEqual([])
    await bakim(false, 4, [b3])
    expect(await olustur(d)).toMatchObject({ kimlik: 'P-0001' })
    await tamVeDogru()
  })

  it('Ürün adı yoksa hiçbir şey yazılmıyor', async () => {
    expect(await olustur({}, aktarim((p) => (p.genel.urunAdi = ' ')))).toEqual({ durum: 'geçersiz istek', hata: 'URUN_ADI_BOS' })
    expect(projeler()).toEqual([])
  })
})
