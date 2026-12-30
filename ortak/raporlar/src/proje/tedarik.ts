import type ExcelJS from 'exceljs'
import { etkinMaddeSekmesi, SIPARIS_DURUMLARI, tedarikKategorileri, tedarikSekmesi, type Miktar } from '../../../veri/src/index.js'
import { adAnahtari } from '../aktarim/malzeme.js'
import { ayHucresi, gorunenYazi, gri, griBag, metinHucresi, miktarHucresi, tarihHucresi, type DuzenlenenHucre, type Hucre } from './deger.js'
import { BANT_SATIRI, degerYaz, denetimEkle, formul, metinDegeri, onerilenListe, RENK, satirYuksekligi, sayfaAc, tabloBasligi, tarihDenetimi, yazi } from './gorunum.js'
import type { KartAdresleri } from './kart.js'
import type { ProjeRaporuVerisi } from './rapor.js'

// F4-06: Proje Raporu'nun Tedarik sayfası ("RaporTedarik" çizimi). Etkin Madde sekmesindeki siparişler ile Tedarik
// sekmesindekiler tek tablodadır; önce etkin maddeler, sonra programdaki sırayla ötekiler.

// F4-49: Süzme düğmesi (Excel'de yaklaşık 18 px) başlığın sağ alt köşesini kapatır. Tarih başlıkları düğmeyle birlikte tek
// satıra sığar; "Sipariş miktarı" ve "Gelen miktar" ikiye bölünür, kısa ikinci satırları düğmeye değmez. Genişlikler Arial'e
// göredir; toplamları (sayfanın genişliği) 1338 px'tir.
export const TEDARIK_SUTUNLARI: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['Kategori', 120], ['Malzeme / madde', 200], ['Sipariş miktarı', 92], ['Gelen miktar', 84], ['Sipariş tarihi', 120], ['Tahmini geliş', 124], ['Geliş tarihi', 108], ['Lot', 88], ['SKT', 72], ['Durum', 140], ['Açıklama', 190]
]

const SUTUNLAR = TEDARIK_SUTUNLARI

// F4-04: Başka sayfaların başvurduğu sütunlar. Satır, son sütundaki gizli kimliğiyle bulunur (E 21); kimlik süzgecin
// içindedir, tablo sıralanınca satırıyla birlikte gider.
const KIMLIK_SUTUNU = SUTUNLAR.length + 1
const KIMLIK_BASLIGI = 'baslik:tedarik'
const EKLENECEK_SATIR = 1000 // sayılar ve denetimler tablonun altındaki bu kadar satırı da kapsar
export const TEDARIK_KIMLIGI = 'Tedarik!$L:$L'
export const TEDARIK_SUTUNU: Readonly<Record<string, string>> = { gelen_miktar: 'Tedarik!$D:$D', tahmini_gelis: 'Tedarik!$F:$F', gelis_tarihi: 'Tedarik!$G:$G', lot: 'Tedarik!$H:$H', skt: 'Tedarik!$I:$I', durum: 'Tedarik!$J:$J' }

type Alan = 'kategori' | 'malzeme' | 'siparis_miktari' | 'gelen_miktar' | 'siparis_tarihi' | 'tahmini_gelis' | 'gelis_tarihi' | 'lot' | 'skt' | 'durum' | 'aciklama'
const tedarikYeri = (kimlik: string) => (a: Alan): string => `tedarik/satirlar/${kimlik}/${a === 'durum' ? 'durum/metin' : a}`
const lotYeri = (yol: string) => (a: Alan): string => `etkin_madde/etkinMaddeler/${yol}/${a === 'durum' ? 'durum/metin' : a === 'siparis_miktari' ? 'miktar/siparis' : a === 'gelen_miktar' ? 'miktar/gelen' : a}`

// F4-50: Açılır listeler (E 5): programın seçenekleri ve projede kullanılan ötekiler. "Etkin madde", yeni etkin madde siparişi
// içindir. Yalnızca harf ya da boşluk farkı olan ikinci yazılış listeye girmez.
const ETKIN_MADDE_KATEGORISI = 'Etkin madde'
export const etkinMaddeKategorisi = (ad: unknown): boolean => typeof ad === 'string' && adAnahtari(ad) === adAnahtari(ETKIN_MADDE_KATEGORISI)
export function siparisListeleri(veriler: Record<string, unknown>): { kategoriler: string[]; durumlar: string[] } {
  const tekil = (l: string[]): string[] => l.filter((x, i) => x.trim() !== '' && l.findIndex((y) => adAnahtari(y) === adAnahtari(x)) === i)
  const kullanilan = [...etkinMaddeSekmesi(veriler).etkinMaddeler.flatMap((em) => em.menseiler.flatMap((m) => m.satirlar)), ...tedarikSekmesi(veriler).satirlar].map((s) => s.durum.metin)
  return { kategoriler: tekil([...tedarikKategorileri(veriler['tedarik']).map((k) => k.ad), ETKIN_MADDE_KATEGORISI]), durumlar: tekil([...SIPARIS_DURUMLARI, ...kullanilan]) }
}
// Seçenekler gizli "Hesap" sayfasının bu sütunlarında, 2. satırdan başlar (hesap.ts yazar).
export const LISTE_SUTUNLARI = { kategori: { harf: 'W', no: 23 }, durum: { harf: 'X', no: 24 } } as const
const listeAraligi = (liste: keyof typeof LISTE_SUTUNLARI, sayi: number): string => { const { harf } = LISTE_SUTUNLARI[liste]; return `Hesap!$${harf}$2:$${harf}$${sayi + 1}` }
const HATA_METNI = {
  kategori: 'Bu kategori listede yok, yeni kategori olarak yazılır.',
  durum: 'Bu durum listede yok, sipariş bekleyen sayılır. Malzeme geldiyse "Temin edildi" seçin.'
} as const
const IPUCU = 'Durum ve Kategori listeden seçilir: hücreye tıklayın, sağındaki oka basın.'

// Durum sayılırken büyük / küçük harf ve baştaki, sondaki boşluk fark etmez. "i" harfi dile göre değiştiği için ("İptal",
// "iptal", "IPTAL") formülde de burada da "I" olur; Excel öteki harflerde büyük / küçük farkına bakmaz.
const durumAnahtari = (m: string): string => m.trim().replace(/ +/g, ' ').replace(/[iıİ]/g, 'I').toUpperCase()
const durumFormulu = (x: string): string => `SUBSTITUTE(SUBSTITUTE(SUBSTITUTE(TRIM(${x}),"i","I"),"ı","I"),"İ","I")`
const [TEMIN, IPTAL] = [durumAnahtari('Temin edildi'), durumAnahtari('İptal')]

interface Siparis {
  kimlik: string
  yer: (alan: Alan) => string // programdaki yeri
  kategori: string | null
  malzeme: string | null
  siparisMiktari: Miktar | null
  gelenMiktar: Miktar | null
  siparisTarihi: string | null
  tahminiGelis: string | null
  gelisTarihi: string | null
  lot: string | null
  skt: string | null
  durum: string
  aciklama: string | null // etkin maddede üretici
  baglar: { malzeme?: string | undefined; aciklama?: string | undefined } // adın düzenlendiği hücre (Proje Kartı)
}

export function tedarikSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi, kart: KartAdresleri): void {
  const etkin = etkinMaddeSekmesi(p.veriler)
  const tedarik = tedarikSekmesi(p.veriler)
  const siparisler: Siparis[] = [
    ...etkin.etkinMaddeler.flatMap((em) => em.menseiler.flatMap((m) => m.satirlar.map((s): Siparis => ({
      kimlik: `lot:${em.kimlik}/${m.kimlik}/${s.kimlik}`, yer: lotYeri(`${em.kimlik}/menseiler/${m.kimlik}/satirlar/${s.kimlik}`), kategori: ETKIN_MADDE_KATEGORISI, malzeme: em.ad, siparisMiktari: s.miktar.siparis, gelenMiktar: s.miktar.gelen, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: m.uretici,
      baglar: { malzeme: kart.apiAdi.get(em.kimlik), aciklama: m.bag === null ? undefined : kart.ureticiler.get(m.bag) }
    })))),
    ...tedarik.satirlar.map((s): Siparis => ({
      kimlik: `ted:${s.kimlik}`, yer: tedarikYeri(s.kimlik), kategori: s.kategoriAdi, malzeme: s.malzeme, siparisMiktari: s.siparis_miktari, gelenMiktar: s.gelen_miktar, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: s.aciklama,
      baglar: { malzeme: s.referans_urun == null ? undefined : kart.referanslar.get(s.referans_urun) }
    }))
  ]
  const temin = siparisler.filter((s) => durumAnahtari(s.durum) === TEMIN).length
  const bekleyen = siparisler.filter((s) => !['', TEMIN, IPTAL].includes(durumAnahtari(s.durum)) && !s.gelisTarihi).length // siparisBekliyor (F3-20b)

  const [ozetSatiri, baslikSatiri] = [BANT_SATIRI + 1, BANT_SATIRI + 2]
  const { ws } = sayfaAc(kitap, { ad: 'Tedarik', yon: 'landscape', sutunlar: SUTUNLAR.map(([, px]) => px), basliklar: [baslikSatiri, baslikSatiri], kimlikSutunu: KIMLIK_SUTUNU }, { ...p, ad: griBag(kart.urunAdi, { value: p.ad }).deger })
  ws.mergeCells(ozetSatiri, 1, ozetSatiri, 4)
  ws.mergeCells(ozetSatiri, 5, ozetSatiri, SUTUNLAR.length)
  Object.assign(ws.getCell(ozetSatiri, 5), { value: IPUCU, font: yazi({ renk: RENK.soluk }), alignment: { vertical: 'middle', horizontal: 'left', indent: 1 } })
  ws.getRow(ozetSatiri).height = 22
  // F4-35: Sayılar formüldür; aralık tablonun altına eklenecek siparişleri de kapsar.
  const ilk = baslikSatiri + 1
  const son = ilk + Math.max(1, siparisler.length) - 1 + EKLENECEK_SATIR
  const aralik = (harf: string) => `$${harf}$${ilk}:$${harf}$${son}`
  const kayit = `SUMPRODUCT(--(${['A', 'B', 'J', 'L'].map(aralik).join('&')}<>""))`
  const durum = durumFormulu(aralik('J'))
  const bekliyor = `SUMPRODUCT((${durum}<>"")*(${durum}<>"${TEMIN}")*(${durum}<>"${IPTAL}")*(${aralik('G')}=""))`
  degerYaz(ws.getCell(ozetSatiri, 1), formul(`${kayit}&" kayıt · "&SUMPRODUCT(--(${durum}="${TEMIN}"))&" temin edildi · "&${bekliyor}&" bekliyor"`, { value: `${siparisler.length} kayıt · ${temin} temin edildi · ${bekleyen} bekliyor` }), { gri: true, kalin: true })

  // F4-37: Excel tablosu: altına yazılan sipariş tabloya kendiliğinden girer (E 6). Kimlik sütunu tablonun içindedir.
  // Tabloda en az bir satır olmalıdır; sipariş yoksa o satır boştur.
  ws.addTable({
    name: 'Siparisler', ref: `A${baslikSatiri}`, headerRow: true, style: { theme: null as never, showRowStripes: false },
    columns: [...SUTUNLAR.map(([name]) => ({ name, filterButton: true })), { name: KIMLIK_BASLIGI, filterButton: false }],
    rows: Array.from({ length: Math.max(1, siparisler.length) }, () => Array<null>(KIMLIK_SUTUNU).fill(null))
  })
  SUTUNLAR.forEach(([ad], i) => tabloBasligi(ws.getCell(baslikSatiri, i + 1), ad))
  const bosSatir = hucreleri({ kategori: null, malzeme: null, siparisMiktari: null, gelenMiktar: null, siparisTarihi: null, tahminiGelis: null, gelisTarihi: null, lot: null, skt: null, durum: '', aciklama: null }, tedarikYeri('*'))
  bosSatir.forEach((h, i) => p.program.ekle('Tedarik', KIMLIK_BASLIGI, i + 1, SUTUNLAR[i]![0], h))
  ws.getRow(baslikSatiri).height = 32
  if (siparisler.length === 0) bosSatir.forEach((h, i) => degerYaz(ws.getCell(ilk, i + 1), h.deger))
  siparisler.forEach((s, n) => {
    const r = ilk + n
    // Adlar tek yerde düzenlenir (E 21): etkin maddenin adı ve üreticisi ile bağlı referans ürün Proje Kartı'nda; burada gridir.
    const etkin = s.kimlik.startsWith('lot:')
    const degerler: Hucre[] = hucreleri(s, s.yer)
    if (etkin) degerler[0] = gri(metinDegeri(s.kategori))
    for (const [i, ad, adres] of [[1, s.malzeme, s.baglar.malzeme], [10, s.aciklama, s.baglar.aciklama]] as const) {
      if (adres !== undefined) degerler[i] = griBag(adres, metinDegeri(ad))
      else if (etkin) degerler[i] = gri(metinDegeri(ad))
    }
    degerler.forEach((h, i) => {
      degerYaz(ws.getCell(r, i + 1), h.deger, { gri: 'gri' in h })
      if ('gri' in h) p.program.gri('Tedarik', s.kimlik, i + 1, SUTUNLAR[i]![0], h.deger)
      else p.program.ekle('Tedarik', s.kimlik, i + 1, SUTUNLAR[i]![0], h)
    })
    ws.getCell(r, KIMLIK_SUTUNU).value = s.kimlik
    ws.getRow(r).height = satirYuksekligi([0, 1, 7, 9, 10].map((i) => [gorunenYazi(degerler[i]!.deger), SUTUNLAR[i]![1]] as const))
  })
  const listeler = siparisListeleri(p.veriler)
  denetimEkle(ws, `A${ilk}:A${son}`, onerilenListe('Kategori', listeAraligi('kategori', listeler.kategoriler.length), HATA_METNI.kategori))
  denetimEkle(ws, `J${ilk}:J${son}`, onerilenListe('Durum', listeAraligi('durum', listeler.durumlar.length), HATA_METNI.durum))
  for (const c of ['E', 'F', 'G', 'I']) denetimEkle(ws, `${c}${ilk}:${c}${son}`, tarihDenetimi())
}

// Satırın düzenlenebilen hücreleri, sütun sırasıyla. Kategori adıyla yazılır.
function hucreleri(s: Omit<Siparis, 'kimlik' | 'yer' | 'baglar'>, yer: (alan: Alan) => string): DuzenlenenHucre[] {
  return [
    metinHucresi(s.kategori, yer('kategori')), metinHucresi(s.malzeme, yer('malzeme')), miktarHucresi(s.siparisMiktari, yer('siparis_miktari')), miktarHucresi(s.gelenMiktar, yer('gelen_miktar')),
    tarihHucresi(s.siparisTarihi, yer('siparis_tarihi')), tarihHucresi(s.tahminiGelis, yer('tahmini_gelis')), tarihHucresi(s.gelisTarihi, yer('gelis_tarihi')),
    metinHucresi(s.lot, yer('lot')), ayHucresi(s.skt, yer('skt')), metinHucresi(s.durum, yer('durum')), metinHucresi(s.aciklama, yer('aciklama'))
  ]
}
