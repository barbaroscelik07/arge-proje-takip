import type ExcelJS from 'exceljs'
import { etkinMaddeSekmesi, tedarikSekmesi, type Miktar } from '../../../veri/src/index.js'
import { ayHucresi, gorunenYazi, gri, griBag, metinHucresi, miktarHucresi, tarihHucresi, type DuzenlenenHucre, type Hucre } from './deger.js'
import { BANT_SATIRI, degerYaz, metinDegeri, satirYuksekligi, sayfaAc, tabloBasligi, yazi } from './gorunum.js'
import type { KartAdresleri } from './kart.js'
import type { ProjeRaporuVerisi } from './rapor.js'

// F4-06: Proje Raporu'nun Tedarik sayfası ("RaporTedarik" çizimi). Etkin Madde sekmesindeki siparişler ile Tedarik
// sekmesindekiler tek tablodadır; önce etkin maddeler, sonra programdaki sırayla ötekiler.

const SUTUNLAR: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['Kategori', 120], ['Malzeme / madde', 220], ['Sipariş miktarı', 92], ['Gelen miktar', 92], ['Sipariş tarihi', 100], ['Tahmini geliş', 100], ['Geliş tarihi', 96], ['Lot', 96], ['SKT', 72], ['Durum', 140], ['Açıklama', 210]
]

// F4-04: Başka sayfaların başvurduğu sütunlar. Satır, son sütundaki gizli kimliğiyle bulunur (E 21); kimlik süzgecin
// içindedir, tablo sıralanınca satırıyla birlikte gider.
const KIMLIK_SUTUNU = SUTUNLAR.length + 1
export const TEDARIK_KIMLIGI = 'Tedarik!$L:$L'
export const TEDARIK_SUTUNU: Readonly<Record<string, string>> = { gelen_miktar: 'Tedarik!$D:$D', tahmini_gelis: 'Tedarik!$F:$F', gelis_tarihi: 'Tedarik!$G:$G', lot: 'Tedarik!$H:$H', skt: 'Tedarik!$I:$I', durum: 'Tedarik!$J:$J' }

type Alan = 'kategori' | 'malzeme' | 'siparis_miktari' | 'gelen_miktar' | 'siparis_tarihi' | 'tahmini_gelis' | 'gelis_tarihi' | 'lot' | 'skt' | 'durum' | 'aciklama'
const tedarikYeri = (kimlik: string) => (a: Alan): string => `tedarik/satirlar/${kimlik}/${a === 'durum' ? 'durum/metin' : a}`
const lotYeri = (yol: string) => (a: Alan): string => `etkin_madde/etkinMaddeler/${yol}/${a === 'durum' ? 'durum/metin' : a === 'siparis_miktari' ? 'miktar/siparis' : a === 'gelen_miktar' ? 'miktar/gelen' : a}`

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
      kimlik: `lot:${em.kimlik}/${m.kimlik}/${s.kimlik}`, yer: lotYeri(`${em.kimlik}/menseiler/${m.kimlik}/satirlar/${s.kimlik}`), kategori: 'Etkin madde', malzeme: em.ad, siparisMiktari: s.miktar.siparis, gelenMiktar: s.miktar.gelen, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: m.uretici,
      baglar: { malzeme: kart.apiAdi.get(em.kimlik), aciklama: m.bag === null ? undefined : kart.ureticiler.get(m.bag) }
    })))),
    ...tedarik.satirlar.map((s): Siparis => ({
      kimlik: `ted:${s.kimlik}`, yer: tedarikYeri(s.kimlik), kategori: s.kategoriAdi, malzeme: s.malzeme, siparisMiktari: s.siparis_miktari, gelenMiktar: s.gelen_miktar, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: s.aciklama,
      baglar: { malzeme: s.referans_urun == null ? undefined : kart.referanslar.get(s.referans_urun) }
    }))
  ]
  const temin = siparisler.filter((s) => s.durum === 'Temin edildi').length
  const bekleyen = etkin.ozet.bekleyen + tedarik.ozet.bekleyen // programdaki "Bekleyen" sayısı

  const [ozetSatiri, baslikSatiri] = [BANT_SATIRI + 1, BANT_SATIRI + 2]
  const { ws } = sayfaAc(kitap, { ad: 'Tedarik', yon: 'landscape', sutunlar: SUTUNLAR.map(([, px]) => px), basliklar: [baslikSatiri, baslikSatiri], kimlikSutunu: KIMLIK_SUTUNU }, { ...p, ad: griBag(kart.urunAdi, { value: p.ad }).deger })
  ws.mergeCells(ozetSatiri, 1, ozetSatiri, SUTUNLAR.length)
  ws.getRow(ozetSatiri).height = 22
  Object.assign(ws.getCell(ozetSatiri, 1), {
    value: { richText: [{ text: `${siparisler.length} kayıt`, font: yazi({ kalin: true }) }, { text: ` · ${temin} temin edildi · ${bekleyen} bekliyor`, font: yazi() }] },
    alignment: { vertical: 'middle', horizontal: 'left', indent: 1 }
  })
  SUTUNLAR.forEach(([ad], i) => tabloBasligi(ws.getCell(baslikSatiri, i + 1), ad))
  ws.getCell(baslikSatiri, KIMLIK_SUTUNU).value = 'baslik:tedarik'
  const bosSatir = hucreleri({ kategori: null, malzeme: null, siparisMiktari: null, gelenMiktar: null, siparisTarihi: null, tahminiGelis: null, gelisTarihi: null, lot: null, skt: null, durum: '', aciklama: null }, tedarikYeri('*'))
  bosSatir.forEach((h, i) => p.program.ekle('Tedarik', 'baslik:tedarik', i + 1, SUTUNLAR[i]![0], h))
  ws.getRow(baslikSatiri).height = 32
  siparisler.forEach((s, n) => {
    const r = baslikSatiri + 1 + n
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
      if (!('gri' in h)) p.program.ekle('Tedarik', s.kimlik, i + 1, SUTUNLAR[i]![0], h)
    })
    ws.getCell(r, KIMLIK_SUTUNU).value = s.kimlik
    ws.getRow(r).height = satirYuksekligi([0, 1, 7, 9, 10].map((i) => [gorunenYazi(degerler[i]!.deger), SUTUNLAR[i]![1]] as const))
  })
  ws.autoFilter = { from: { row: baslikSatiri, column: 1 }, to: { row: baslikSatiri + siparisler.length, column: KIMLIK_SUTUNU } }
}

// Satırın düzenlenebilen hücreleri, sütun sırasıyla. Kategori adıyla yazılır.
function hucreleri(s: Omit<Siparis, 'kimlik' | 'yer' | 'baglar'>, yer: (alan: Alan) => string): DuzenlenenHucre[] {
  return [
    metinHucresi(s.kategori, yer('kategori')), metinHucresi(s.malzeme, yer('malzeme')), miktarHucresi(s.siparisMiktari, yer('siparis_miktari')), miktarHucresi(s.gelenMiktar, yer('gelen_miktar')),
    tarihHucresi(s.siparisTarihi, yer('siparis_tarihi')), tarihHucresi(s.tahminiGelis, yer('tahmini_gelis')), tarihHucresi(s.gelisTarihi, yer('gelis_tarihi')),
    metinHucresi(s.lot, yer('lot')), ayHucresi(s.skt, yer('skt')), metinHucresi(s.durum, yer('durum')), metinHucresi(s.aciklama, yer('aciklama'))
  ]
}
