import { isDeepStrictEqual } from 'node:util'
import { BILGI_DOSYALARI, bilgiIslemiUygula, kartBolumleri, kartGenelBilgisi, kartUstBolumu } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeKarti, BilgiDosyalari, BilgiIstegi, BilgiSonucu } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeVerileri } from './projelerEkraniVerisi'
import type { VeriOrtami } from './veriIsleyicileri'

// F2-33, F2-34: Açılan proje kartının ana süreçte hazırlanan verisi ve Bilgiler sekmesindeki düzenleme. Ekran, gördüğü
// dosya verilerini (dayandığı kaydın adıyla) ve yapılan işlemi gönderir; işlem burada veriye uygulanır ve otomatik
// kayda (F2-24) verilir. Yazma kuralları orada ve merkezi yazma işlevindedir; burada dosya yazılmaz.

const bolumleriOku = (d: BilgiDosyalari): ReturnType<typeof kartBolumleri> => kartBolumleri(verileri(d))
const verileri = (d: BilgiDosyalari): Record<string, unknown> => Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri]))

// okundu: okunan proje (bozuk dosya uyarısı için; F2-23).
export async function projeKartiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<ArayuzProjeKarti> {
  const p = await projeVerileri(o, kimlik, oto, okundu)
  if ('hata' in p) return p
  const dosyalar: BilgiDosyalari = Object.fromEntries(BILGI_DOSYALARI.flatMap((d) => (p.bolumler[d] === undefined ? [] : [[d, p.bolumler[d]]])))
  return { ust: kartUstBolumu(p.veriler, p.tanim, p.bugun), dosyalar, bolumler: bolumleriOku(dosyalar), okunamayanVar: p.okunamayanVar, cakismaVar: p.cakismaVar }
}

export function bilgiDegistir(oto: OtomatikKayit, { kimlik, dosyalar, islem }: BilgiIstegi): BilgiSonucu {
  const s = bilgiIslemiUygula(verileri(dosyalar), islem)
  if ('hata' in s) return { durum: 'yazılmadı', hata: s.hata }
  const once = dosyalar[s.dosya]
  if (!isDeepStrictEqual(once.veri, s.veri)) {
    const r = oto.degisiklik({ kimlik, bolum: s.dosya, dayanak: once.dayanak, onceki: once.veri, veri: s.veri })
    if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
  }
  const yeni = { ...dosyalar, [s.dosya]: { dayanak: once.dayanak, veri: s.veri } }
  return { durum: 'alındı', dosyalar: yeni, bolumler: bolumleriOku(yeni), genel: kartGenelBilgisi(yeni.genel?.veri), ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }) }
}
