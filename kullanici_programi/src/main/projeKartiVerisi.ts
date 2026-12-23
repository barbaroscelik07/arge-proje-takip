import { isDeepStrictEqual } from 'node:util'
import { etkinMaddeAdlari, KART_DOSYALARI, kartGenelBilgisi, kartGorunumu, kartIslemiUygula, kartUstBolumu } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeKarti, BilgiDosyalari, BilgiIstegi, BilgiSonucu } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeVerileri } from './projelerEkraniVerisi'
import type { VeriOrtami } from './veriIsleyicileri'

// F2-33, F2-34: Açılan proje kartının ana süreçte hazırlanan verisi ve kartta düzenleme. Ekran, gördüğü
// dosya verilerini (dayandığı kaydın adıyla) ve yapılan işlemi gönderir; işlem burada veriye uygulanır ve otomatik
// kayda (F2-24) verilir. Yazma kuralları orada ve merkezi yazma işlevindedir; burada dosya yazılmaz.

const verileri = (d: BilgiDosyalari): Record<string, unknown> => Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri]))

// okundu: okunan proje (bozuk dosya uyarısı için; F2-23).
export async function projeKartiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<ArayuzProjeKarti> {
  const p = await projeVerileri(o, kimlik, oto, okundu)
  if ('hata' in p) return p
  const dosyalar: BilgiDosyalari = Object.fromEntries(KART_DOSYALARI.flatMap((d) => (p.bolumler[d] === undefined ? [] : [[d, p.bolumler[d]]])))
  return { ust: kartUstBolumu(p.veriler, p.tanim, p.bugun), dosyalar, ...kartGorunumu(verileri(dosyalar)), okunamayanVar: p.okunamayanVar, cakismaVar: p.cakismaVar }
}

// Bir işlem birden çok dosyayı değiştirebilir (F2-36); her dosya kendi kaydıyla yazılır.
export function bilgiDegistir(oto: OtomatikKayit, { kimlik, dosyalar, islem }: BilgiIstegi, simdi = new Date()): BilgiSonucu {
  const s = kartIslemiUygula(verileri(dosyalar), islem, simdi)
  if ('hata' in s) return { durum: 'yazılmadı', hata: s.hata }
  const yeni = { ...dosyalar }
  for (const [bolum, veri] of Object.entries(s.degisen)) {
    const once = dosyalar[bolum]
    if (once === undefined) return { durum: 'yazılmadı', hata: 'DOSYA_YOK' }
    if (isDeepStrictEqual(once.veri, veri)) continue
    const r = oto.degisiklik({ kimlik, bolum, dayanak: once.dayanak, onceki: once.veri, veri })
    if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
    yeni[bolum] = { dayanak: once.dayanak, veri }
  }
  return { durum: 'alındı', dosyalar: yeni, gorunum: kartGorunumu(verileri(yeni)), ust: { ...kartGenelBilgisi(yeni.genel?.veri), etkinMaddeler: etkinMaddeAdlari(yeni.etkin_madde?.veri) }, ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }) }
}
