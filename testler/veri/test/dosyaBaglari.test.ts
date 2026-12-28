import { describe, expect, it } from 'vitest'
import {
  bagliDosya,
  farkliAlanlar,
  gecmisGirisleriUret,
  gecmisSatirlari,
  gorunenAlan,
  kartBilgiBolumleri,
  kartGorunumu,
  kartIslemiUygula,
  ucYonluBirlestir,
  VARSAYILAN_BILGI_BOLUMLERI,
  VERI_SEMA_SURUMU,
  yeniProjeBilgiVerileri,
  type DosyaBagi,
  type KartIslemi,
  type Kayit
} from '../../../ortak/veri/src/index'

// F3-29: Dosya / bağlantı alanı ve sütunu, Dokümanlar listesiyle bağı (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya /
// bağlantı alanı" 11–15, 19). Veriler uydurmadır.
type D = Record<string, unknown>
const TARIH = new Date('2026-12-28T09:00:00.000Z')
const hata = (d: D, i: KartIslemi): unknown => kartIslemiUygula(d, i, TARIH)
function yap(d: D, ...islemler: KartIslemi[]): { d: D; eklenen: string; degisen: string[] } {
  let [eklenen, degisen] = ['', [] as string[]]
  for (const i of islemler) {
    const once = structuredClone(d)
    const s = kartIslemiUygula(d, i, TARIH)
    if ('hata' in s) throw new Error(`${i.tur}: ${s.hata}`)
    expect(d).toEqual(once)
    d = { ...d, ...s.degisen }
    eklenen = s.eklenen ?? ''
    degisen = Object.keys(s.degisen).sort()
  }
  return { d, eklenen, degisen }
}
const dokuman = (ad: string) => ({ ad, saklama: 'kopya', yol: ad, gorev: null, aciklama: null }) as const
const S1 = 'aaaaaaa1'
const S2 = 'aaaaaaa2'

// Formülasyon'da "Talimat" alanı, Patent tablosunda "Belge" sütunu; listede bir doküman.
function kur() {
  const bos: D = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI), etkin_madde: {}, tedarik: {}, gorevler: {}, dokumanlar: { dokumanlar: {} } }
  const a = yap(bos, { tur: 'alanEkle', bolum: 'formulasyon', ad: 'Talimat', alanTuru: 'dosya' })
  const s = yap(a.d, { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'Belge', tur: 'dosya' } })
  const e = yap(s.d, { tur: 'dokumanEkle', dokuman: dokuman('Rapor.docx') })
  const yer = { tur: 'bilgi', bolum: 'patent', tablo: 'patentler' } as const
  return {
    d: e.d,
    dok: e.eklenen,
    yer,
    sutun: s.eklenen,
    alanaYaz: (deger: DosyaBagi | null): KartIslemi => ({ tur: 'deger', bolum: 'formulasyon', alan: a.eklenen, deger }),
    satiraYaz: (satir: string, deger: DosyaBagi | null, tur: 'satirEkle' | 'satirDeger' = 'satirEkle'): KartIslemi => ({ tur, yer, satir, sutun: s.eklenen, deger }),
    alanYeri: { tur: 'deger', bolum: 'formulasyon', alan: a.eklenen } as const,
    satirYeri: { tur: 'satirEkle', yer, satir: S1, sutun: s.eklenen } as const,
    alan: (d: D) => kartBilgiBolumleri(d).find((b) => b.kimlik === 'formulasyon')!.alanlar.find((x) => x.kimlik === a.eklenen)!.deger,
    satirlar: (d: D) => kartBilgiBolumleri(d).find((b) => b.kimlik === 'patent')!.tablolar[0].satirlar.map((r) => r[s.eklenen] ?? null)
  }
}
const liste = (d: D) => kartGorunumu(d, null, '2026-12-28').dokumanlar.map((x) => [x.ad, x.yerler])

describe('dosya / bağlantı alanı (F3-29)', () => {
  const { d, dok, yer, sutun, alanaYaz, satiraYaz, alanYeri, satirYeri, alan, satirlar } = kur()

  it('Projedeki doküman, internet adresi ve boş değer yazılıyor; adres ve ad kırpılıyor; listede olmayan doküman bağlanamıyor', () => {
    expect(alan(yap(d, alanaYaz({ dokuman: dok })).d)).toEqual({ dokuman: dok })
    expect(satirlar(yap(d, satiraYaz(S1, { dokuman: dok })).d)).toEqual([{ dokuman: dok }])
    const i = yap(d, alanaYaz({ adres: ' https://ornek.test/x ', ad: ' Sayfa ' }))
    expect(alan(i.d)).toEqual({ adres: 'https://ornek.test/x', ad: 'Sayfa' })
    expect(i.degisen).toEqual(['formulasyon']) // internet adresi Dokümanlar'a eklenmez
    expect(alan(yap(i.d, alanaYaz(null)).d)).toBeNull()
    for (const x of [alanaYaz({ dokuman: 'olmayan1' }), satiraYaz(S1, { dokuman: 'olmayan1' })]) expect(hata(d, x)).toEqual({ hata: 'DOKUMAN_YOK' })
    for (const x of [alanaYaz({ adres: 'ftp://ornek.test', ad: '' }), satiraYaz(S1, { adres: 'ornek.test', ad: '' })]) expect(hata(d, x)).toEqual({ hata: 'GECERSIZ_DEGER' })
    // Dosya bağı başka türden alana, hücreye ya da sekmeye yazılamaz
    for (const x of [{ tur: 'deger', bolum: 'genel', alan: 'doz', deger: { dokuman: dok } }, { tur: 'satirEkle', yer, satir: S1, sutun: 'patent_no', deger: { dokuman: dok } }, { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir: S1, sutun: 'malzeme', deger: { dokuman: dok } }]) expect(hata(d, x as KartIslemi)).toEqual({ hata: 'GECERSIZ_DEGER' })
  })

  it('"Yeni dosya": doküman kaydı ve bağ tek işlem; alana, var olan hücreye ve yeni satıra; bağlanamıyorsa doküman da eklenmiyor', () => {
    const a = yap(d, { tur: 'dokumanEkle', dokuman: dokuman('Talimat.pdf'), bag: alanYeri })
    expect(a.degisen).toEqual(['dokumanlar', 'formulasyon'])
    expect(alan(a.d)).toEqual({ dokuman: a.eklenen })
    expect(liste(a.d)).toEqual(expect.arrayContaining([['Talimat.pdf', ['Talimat']], ['Rapor.docx', []]]))
    const s = yap(a.d, { tur: 'dokumanEkle', dokuman: dokuman('Belge.pdf'), bag: satirYeri })
    const h = yap(s.d, { tur: 'dokumanEkle', dokuman: dokuman('Belge 2.pdf'), bag: { ...satirYeri, tur: 'satirDeger' } })
    expect([satirlar(s.d), satirlar(h.d)]).toEqual([[{ dokuman: s.eklenen }], [{ dokuman: h.eklenen }]])
    expect(liste(h.d)).toEqual(expect.arrayContaining([['Belge.pdf', []], ['Belge 2.pdf', ['Patentler']]])) // değiştirilen doküman listede kalır
    expect(hata(d, { tur: 'dokumanEkle', dokuman: dokuman('x.pdf'), bag: { ...alanYeri, alan: 'olmayan' } })).toEqual({ hata: 'ALAN_YOK' })
    expect(hata(d, { tur: 'dokumanEkle', dokuman: dokuman('x.pdf'), bag: { tur: 'deger', bolum: 'genel', alan: 'doz' } })).toEqual({ hata: 'GECERSIZ_DEGER' })
    expect(hata(d, { tur: 'dokumanEkle', dokuman: dokuman('x.exe'), bag: alanYeri })).toEqual({ hata: 'GECERSIZ_DOSYA' })
    expect(hata(d, { tur: 'dokumanEkle', dokuman: dokuman('x.pdf'), bag: { tur: 'dokumanEkle' } as never })).toEqual({ hata: 'BILINMEYEN_ISLEM' })
  })

  it('Dokümanlar listesinde bağlı yerler: her alan ve hücre bir kez; satır çoğaltılınca bağ da kopyalanıyor; alan, satır, sütun ve tablo silinince doküman kalıyor', () => {
    const b = yap(d, alanaYaz({ dokuman: dok }), satiraYaz(S1, { dokuman: dok })).d
    expect(liste(b)).toEqual([['Rapor.docx', ['Patentler', 'Talimat']]])
    const c = yap(b, { tur: 'satirCogalt', yer, satir: S1 }).d
    expect(liste(c)).toEqual([['Rapor.docx', ['Patentler', 'Patentler', 'Talimat']]])
    expect(liste(yap(c, { tur: 'satirSil', yer, satir: S1 }).d)).toEqual([['Rapor.docx', ['Patentler', 'Talimat']]])
    expect(liste(yap(c, { tur: 'sutunSil', bolum: 'patent', tablo: 'patentler', sutun }).d)).toEqual([['Rapor.docx', ['Talimat']]])
    expect(liste(yap(c, { tur: 'bolumSil', bolum: 'patent' }, { tur: 'alanSil', bolum: 'formulasyon', alan: alanYeri.alan }).d)).toEqual([['Rapor.docx', []]])
  })

  it('Bitti: "Kaldır" yalnızca alanı boşaltıyor; doküman listeden kaldırılınca bağlı bütün alanlar boşalıyor, öteki bağlara dokunulmuyor', () => {
    const i = yap(d, { tur: 'dokumanEkle', dokuman: dokuman('İkinci.pdf') })
    const b = yap(i.d, alanaYaz({ dokuman: dok }), satiraYaz(S1, { dokuman: dok }), satiraYaz(S2, { dokuman: i.eklenen })).d
    const k = yap(b, alanaYaz(null))
    expect([k.degisen, alan(k.d), k.d.dokumanlar]).toEqual([['formulasyon'], null, b.dokumanlar])
    const s = yap(b, { tur: 'dokumanKaldir', dokuman: dok })
    expect(s.degisen).toEqual(['dokumanlar', 'formulasyon', 'patent'])
    expect([alan(s.d), satirlar(s.d), liste(s.d)]).toEqual([null, [null, { dokuman: i.eklenen }], [['İkinci.pdf', ['Patentler']]]])
    expect(yap(d, { tur: 'dokumanKaldir', dokuman: dok }).degisen).toEqual(['dokumanlar']) // bağlı değilse
    // Ctrl+Z: farkın tersi iki dosyada da uygulanır
    for (const x of s.degisen) expect(ucYonluBirlestir(s.d[x], s.d[x], b[x])).toEqual({ birlesik: b[x], cakismalar: [] })
  })

  it('Bitti: biri dokümanı kaldırırken öteki bir alana bağladı: soru yok, alan boş değil "Doküman listeden kaldırılmış"; doküman geri gelince bağ da görünüyor', () => {
    const silen = yap(d, { tur: 'dokumanKaldir', dokuman: dok }).d
    const baglayan = yap(d, alanaYaz({ dokuman: dok })).d
    const son: D = { ...d }
    for (const x of ['dokumanlar', 'formulasyon']) {
      const s = ucYonluBirlestir(d[x], silen[x], baglayan[x])
      expect(s.cakismalar).toEqual([])
      son[x] = s.birlesik
    }
    expect(alan(son)).toEqual({ dokuman: dok })
    expect(bagliDosya(alan(son), son.dokumanlar)).toEqual({ tur: 'kaldirilmis' })
    expect(liste(son)).toEqual([])
    expect(bagliDosya(alan(son), d.dokumanlar)).toEqual({ tur: 'dosya', kimlik: dok, ad: 'Rapor.docx' })
    // Menüsündeki "Kaldır" ve "Değiştir"
    expect(alan(yap(son, alanaYaz(null)).d)).toBeNull()
    expect(bagliDosya(alan(yap(son, alanaYaz({ adres: 'https://ornek.test', ad: '' })).d), son.dokumanlar)).toEqual({ tur: 'internet', adres: 'https://ornek.test', ad: '' })
    expect([bagliDosya(null, d.dokumanlar), bagliDosya('x', d.dokumanlar)]).toEqual([null, null])
  })

  it('İki kişi aynı alana farklı bağ yazdı: tek alan için tek soru (değer bölünmüyor); biri adresi, öteki adı değiştirse de', () => {
    const i = yap(d, alanaYaz({ adres: 'https://ornek.test', ad: 'Ad' })).d
    for (const [a, b] of [
      [alanaYaz({ dokuman: dok }), alanaYaz({ adres: 'https://b.test', ad: '' })],
      [alanaYaz({ adres: 'https://a.test', ad: 'Ad' }), alanaYaz({ adres: 'https://ornek.test', ad: 'Yeni ad' })]
    ]) {
      const s = ucYonluBirlestir(i.formulasyon, yap(i, a).d.formulasyon, yap(i, b).d.formulasyon)
      expect(s.cakismalar.map((c) => c.alan)).toEqual([`bilgiBolumleri.formulasyon.alanlar.${alanYeri.alan}.deger`])
    }
  })

  it('Görünen değer ve geçmiş: doküman adıyla, internet adresi adı ve adresiyle, kaldırılmış doküman genel sözle; iç kimlik yazılmıyor', () => {
    const yaz = (deger: unknown, dokumanlar: unknown = d.dokumanlar) => gorunenAlan('formulasyon', ['bilgiBolumleri', 'formulasyon', 'alanlar', alanYeri.alan, 'deger'], { formulasyon: d.formulasyon, dokumanlar }).yazi(deger)
    expect([yaz({ dokuman: dok }), yaz({ dokuman: dok }, {}), yaz({ adres: 'https://ornek.test', ad: '' }), yaz({ adres: 'https://ornek.test', ad: 'Sayfa' }), yaz(null)]).toEqual(['Rapor.docx', 'Doküman listeden kaldırılmış', 'https://ornek.test', 'Sayfa (https://ornek.test)', ''])
    const b = yap(d, satiraYaz(S1, { dokuman: dok })).d
    const satir = (once: D, sonra: D) => {
      const kayit: Kayit = { sema: VERI_SEMA_SURUMU, bolum: 'patent', n: 2, dayanak: [], tarih: TARIH.toISOString(), veri: sonra.patent, degisenAlanlar: farkliAlanlar(once.patent, sonra.patent) }
      return gecmisSatirlari(gecmisGirisleriUret('x', kayit, once.patent, [], { bagli: { dokumanlar: sonra.dokumanlar } })).map((g) => [g.tur, g.alan, g.onceki, g.yeni])
    }
    expect(satir(d, b)).toEqual([['eklendi', 'Satır', '', 'Rapor.docx']])
    expect(satir(b, yap(b, satiraYaz(S1, { adres: 'https://ornek.test', ad: '' }, 'satirDeger')).d)).toEqual([['değişti', 'Belge', 'Rapor.docx', 'https://ornek.test']])
  })
})
