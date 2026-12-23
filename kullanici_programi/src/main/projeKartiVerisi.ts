import { isDeepStrictEqual } from 'node:util'
import { BAGLI_DOSYALAR, KART_DOSYALARI, kartGorunumu, kartIslemiUygula, kartUstBolumu, type MilestoneTanimi } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeKarti, BilgiDosyalari, BilgiIstegi, BilgiSonucu } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeVerileri, yerelGun } from './projelerEkraniVerisi'
import type { VeriOrtami } from './veriIsleyicileri'

// F2-33, F2-34: Açılan proje kartının ana süreçte hazırlanan verisi ve kartta düzenleme. Ekran, gördüğü
// dosya verilerini (dayandığı kaydın adıyla) ve yapılan işlemi gönderir; işlem burada veriye uygulanır ve otomatik
// kayda (F2-24) verilir. Yazma kuralları orada ve merkezi yazma işlevindedir; burada dosya yazılmaz.

const verileri = (d: BilgiDosyalari): Record<string, unknown> => Object.fromEntries(Object.entries(d).map(([ad, x]) => [ad, x.veri]))

// F2-39: Kart okunurken gelen Milestone tanımı; karttaki değişikliklerden sonra ilerlemeler bununla hesaplanır (her
// değişiklikte ağdan yeniden okunmaz, düzenli yenilemede tazelenir).
const sonTanimlar = new WeakMap<VeriOrtami, MilestoneTanimi | null>()
export const sonTanim = (o: VeriOrtami): MilestoneTanimi | null => sonTanimlar.get(o) ?? null

// okundu: okunan proje (bozuk dosya uyarısı için; F2-23).
export async function projeKartiniGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit, okundu?: (p: ArayuzProje) => void): Promise<ArayuzProjeKarti> {
  const p = await projeVerileri(o, kimlik, oto, okundu)
  if ('hata' in p) return p
  const dosyalar: BilgiDosyalari = Object.fromEntries(KART_DOSYALARI.flatMap((d) => (p.bolumler[d] === undefined ? [] : [[d, p.bolumler[d]]])))
  sonTanimlar.set(o, p.tanim)
  return { ust: kartUstBolumu(p.veriler, p.tanim, p.bugun), dosyalar, ...kartGorunumu(verileri(dosyalar), p.tanim, p.bugun), okunamayanVar: p.okunamayanVar, cakismaVar: p.cakismaVar }
}

// Bir işlem birden çok dosyayı değiştirebilir (F2-36); her dosya kendi kaydıyla yazılır.
export function bilgiDegistir(oto: OtomatikKayit, { kimlik, dosyalar, islem }: BilgiIstegi, simdi = new Date(), tanim: MilestoneTanimi | null = null): BilgiSonucu {
  const s = kartIslemiUygula(verileri(dosyalar), islem, simdi)
  if ('hata' in s) return { durum: 'yazılmadı', hata: s.hata }
  const yeni = { ...dosyalar }
  const son: Record<string, unknown> = { ...verileri(dosyalar), ...s.degisen }
  for (const [bolum, veri] of Object.entries(s.degisen)) {
    const once = dosyalar[bolum]
    if (once === undefined) return { durum: 'yazılmadı', hata: 'DOSYA_YOK' }
    if (isDeepStrictEqual(once.veri, veri)) continue
    const r = oto.degisiklik({ kimlik, bolum, dayanak: once.dayanak, onceki: once.veri, veri, bagli: Object.fromEntries((BAGLI_DOSYALAR[bolum] ?? []).map((d) => [d, son[d]])) }) // F2-43a: geçmişteki görünen adlar
    if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
    yeni[bolum] = { dayanak: once.dayanak, veri }
  }
  const veriler = verileri(yeni)
  const bugun = yerelGun(simdi)
  return { durum: 'alındı', dosyalar: yeni, gorunum: kartGorunumu(veriler, tanim, bugun), ust: kartUstBolumu(veriler, tanim, bugun), ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }) }
}
