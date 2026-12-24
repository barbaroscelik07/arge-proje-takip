import type ExcelJS from 'exceljs'
import { etkinMaddeSekmesi, tedarikSekmesi, type Miktar } from '../../../veri/src/index.js'
import { ayDegeri, BANT_SATIRI, degerYaz, metinDegeri, miktarDegeri, satirYuksekligi, sayfaAc, tabloBasligi, tarihDegeri, yazi, type Deger } from './gorunum.js'
import type { ProjeRaporuVerisi } from './rapor.js'

// F4-06: Proje Raporu'nun Tedarik sayfası ("RaporTedarik" çizimi). Etkin Madde sekmesindeki siparişler ile Tedarik
// sekmesindekiler tek tablodadır; önce etkin maddeler, sonra programdaki sırayla ötekiler.

const SUTUNLAR: ReadonlyArray<readonly [ad: string, px: number]> = [
  ['Kategori', 120], ['Malzeme / madde', 220], ['Sipariş miktarı', 92], ['Gelen miktar', 92], ['Sipariş tarihi', 100], ['Tahmini geliş', 100], ['Geliş tarihi', 96], ['Lot', 96], ['SKT', 72], ['Durum', 140], ['Açıklama', 210]
]

interface Siparis {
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
}

export function tedarikSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi): void {
  const etkin = etkinMaddeSekmesi(p.veriler)
  const tedarik = tedarikSekmesi(p.veriler)
  const siparisler: Siparis[] = [
    ...etkin.etkinMaddeler.flatMap((em) => em.menseiler.flatMap((m) => m.satirlar.map((s): Siparis => ({
      kategori: 'Etkin madde', malzeme: em.ad, siparisMiktari: s.miktar.siparis, gelenMiktar: s.miktar.gelen, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: m.uretici
    })))),
    ...tedarik.satirlar.map((s): Siparis => ({
      kategori: s.kategoriAdi, malzeme: s.malzeme, siparisMiktari: s.siparis_miktari, gelenMiktar: s.gelen_miktar, siparisTarihi: s.siparis_tarihi, tahminiGelis: s.tahmini_gelis,
      gelisTarihi: s.gelis_tarihi, lot: s.lot, skt: s.skt, durum: s.durum.metin, aciklama: s.aciklama
    }))
  ]
  const temin = siparisler.filter((s) => s.durum === 'Temin edildi').length
  const bekleyen = etkin.ozet.bekleyen + tedarik.ozet.bekleyen // programdaki "Bekleyen" sayısı

  const [ozetSatiri, baslikSatiri] = [BANT_SATIRI + 1, BANT_SATIRI + 2]
  const ws = sayfaAc(kitap, { ad: 'Tedarik', yon: 'landscape', sutunlar: SUTUNLAR.map(([, px]) => px), basliklar: [baslikSatiri, baslikSatiri] }, p)
  ws.mergeCells(ozetSatiri, 1, ozetSatiri, SUTUNLAR.length)
  ws.getRow(ozetSatiri).height = 22
  Object.assign(ws.getCell(ozetSatiri, 1), {
    value: { richText: [{ text: `${siparisler.length} kayıt`, font: yazi({ kalin: true }) }, { text: ` · ${temin} temin edildi · ${bekleyen} bekliyor`, font: yazi() }] },
    alignment: { vertical: 'middle', horizontal: 'left', indent: 1 }
  })
  SUTUNLAR.forEach(([ad], i) => tabloBasligi(ws.getCell(baslikSatiri, i + 1), ad))
  ws.getRow(baslikSatiri).height = 32
  siparisler.forEach((s, n) => {
    const r = baslikSatiri + 1 + n
    const degerler: Deger[] = [
      metinDegeri(s.kategori), metinDegeri(s.malzeme), miktarDegeri(s.siparisMiktari), miktarDegeri(s.gelenMiktar), tarihDegeri(s.siparisTarihi), tarihDegeri(s.tahminiGelis),
      tarihDegeri(s.gelisTarihi), metinDegeri(s.lot), ayDegeri(s.skt), metinDegeri(s.durum), metinDegeri(s.aciklama)
    ]
    degerler.forEach((d, i) => degerYaz(ws.getCell(r, i + 1), d))
    ws.getRow(r).height = satirYuksekligi(([[s.kategori, 0], [s.malzeme, 1], [s.lot, 7], [s.durum, 9], [s.aciklama, 10]] as const).map(([m, i]) => [m ?? '', SUTUNLAR[i]![1]] as const))
  })
  ws.autoFilter = { from: { row: baslikSatiri, column: 1 }, to: { row: baslikSatiri + siparisler.length, column: SUTUNLAR.length } }
}
