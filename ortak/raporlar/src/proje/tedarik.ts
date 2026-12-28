import type ExcelJS from 'exceljs'
import { etkinMaddeSekmesi, tedarikSekmesi, type Miktar } from '../../../veri/src/index.js'
import { griBag, gorunenYazi } from './deger.js'
import { ayDegeri, BANT_SATIRI, degerYaz, metinDegeri, miktarDegeri, satirYuksekligi, sayfaAc, tabloBasligi, tarihDegeri, yazi, type Deger } from './gorunum.js'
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

interface Siparis {
  kimlik: string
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
      kimlik: `lot:${em.kimlik}/${m.kimlik}/${s.kimlik}`, kategori: 'Etkin madde', malzeme: em.ad, siparisMiktari: s.miktar.siparis, gelenMiktar: s.miktar.gelen, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: m.uretici,
      baglar: { malzeme: kart.apiAdi.get(em.kimlik), aciklama: m.bag === null ? undefined : kart.ureticiler.get(m.bag) }
    })))),
    ...tedarik.satirlar.map((s): Siparis => ({
      kimlik: `ted:${s.kimlik}`, kategori: s.kategoriAdi, malzeme: s.malzeme, siparisMiktari: s.siparis_miktari, gelenMiktar: s.gelen_miktar, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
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
  ws.getCell(baslikSatiri, KIMLIK_SUTUNU).value = 'Kimlik'
  ws.getRow(baslikSatiri).height = 32
  siparisler.forEach((s, n) => {
    const r = baslikSatiri + 1 + n
    // Etkin maddenin adı ve üreticisi Proje Kartı'nda düzenlenir; burada gridir.
    const etkin = s.kategori === 'Etkin madde' && s.kimlik.startsWith('lot:')
    const ad = (m: string | null, adres: string | undefined, kapali: boolean): { deger: Deger; gri: boolean } =>
      adres !== undefined ? { deger: griBag(adres, metinDegeri(m)).deger, gri: true } : { deger: metinDegeri(m), gri: kapali }
    const degerler: Array<{ deger: Deger; gri: boolean }> = [
      ad(s.kategori, undefined, etkin), ad(s.malzeme, s.baglar.malzeme, etkin),
      ...[miktarDegeri(s.siparisMiktari), miktarDegeri(s.gelenMiktar), tarihDegeri(s.siparisTarihi), tarihDegeri(s.tahminiGelis), tarihDegeri(s.gelisTarihi), metinDegeri(s.lot), ayDegeri(s.skt), metinDegeri(s.durum)].map((deger) => ({ deger, gri: false })),
      ad(s.aciklama, s.baglar.aciklama, etkin)
    ]
    degerler.forEach((d, i) => degerYaz(ws.getCell(r, i + 1), d.deger, { gri: d.gri }))
    ws.getCell(r, KIMLIK_SUTUNU).value = s.kimlik
    ws.getRow(r).height = satirYuksekligi([0, 1, 7, 9, 10].map((i) => [gorunenYazi(degerler[i]!.deger), SUTUNLAR[i]![1]] as const))
  })
  ws.autoFilter = { from: { row: baslikSatiri, column: 1 }, to: { row: baslikSatiri + siparisler.length, column: KIMLIK_SUTUNU } }
}
