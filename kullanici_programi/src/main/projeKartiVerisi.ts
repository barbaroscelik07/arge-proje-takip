import { isDeepStrictEqual } from 'node:util'
import { BAGLI_DOSYALAR, COP_BOLUMU, copTarihi, KART_DOSYALARI, kartGorunumu, kartIslemiUygula, kartUstBolumu, type DokumanlarVerisi, type MilestoneTanimi } from '@arge/veri'
import type { ArayuzProje, ArayuzProjeKarti, BilgiDosyalari, BilgiIstegi, BilgiSonucu, KartIslemi } from '../kopru'
import type { OtomatikKayit } from './otomatikKayit'
import { projeVerileri, projeVerileriniHizliOku, yerelGun, type ProjeVerileri } from './projelerEkraniVerisi'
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
  if (!('hata' in p)) sonTanimlar.set(o, p.tanim)
  return kartiKur(p)
}

// F2-52: Açılan kartın ilk gösterimi: varsa yerel kopyadan, ağ beklenmeden. Arayüz hemen ardından projeKartiniGetir'i ister.
export async function projeKartiniHizliGetir(o: VeriOrtami, kimlik: string, oto?: OtomatikKayit): Promise<ArayuzProjeKarti> {
  const p = await projeVerileriniHizliOku(o, kimlik, oto, sonTanim(o))
  if ('hata' in p) return p
  if (!sonTanimlar.has(o)) sonTanimlar.set(o, p.tanim)
  return { ...kartiKur(p), ilk: true } as ArayuzProjeKarti
}

function kartiKur(p: ProjeVerileri | { hata: string }): ArayuzProjeKarti {
  if ('hata' in p) return p
  const dosyalar: BilgiDosyalari = Object.fromEntries(KART_DOSYALARI.flatMap((d) => (p.bolumler[d] === undefined ? [] : [[d, p.bolumler[d]]])))
  return { ust: kartUstBolumu(p.veriler, p.tanim, p.bugun), dosyalar, ...kartGorunumu(verileri(dosyalar), p.tanim, p.bugun), okunamayanVar: p.okunamayanVar, cakismaVar: p.cakismaVar, copte: copTarihi(p.veriler[COP_BOLUMU]) }
}

// F2-41c: Kartta yapılan işlemler, eskiden yeniye (otomatik kayıt nesnesi → proje); Ctrl+Z ile geri alınır
// (kartGeriAlma.ts). Yalnızca kullanıcının kendi işlemleridir, kart kapanınca kalır, program kapanınca silinir. Projeler
// tablosunun geri alması ayrıdır (F2-32).
export interface YapilanIslem {
  islem: KartIslemi
  degisen: Record<string, { once: unknown; sonra: unknown }> // dosya → verisi
}
const yapilanlar = new WeakMap<OtomatikKayit, Map<string, YapilanIslem[]>>()
export function yapilanIslemler(oto: OtomatikKayit, kimlik: string): YapilanIslem[] {
  if (!yapilanlar.has(oto)) yapilanlar.set(oto, new Map())
  const projeler = yapilanlar.get(oto)!
  if (!projeler.has(kimlik)) projeler.set(kimlik, [])
  return projeler.get(kimlik)!
}

// Geçmişteki görünen adlar için, dosyada adı geçen öteki dosyaların verisi (F2-43a).
export const bagliVeriler = (bolum: string, veriler: Record<string, unknown>): Record<string, unknown> => Object.fromEntries((BAGLI_DOSYALAR[bolum] ?? []).map((d) => [d, veriler[d]]))

// Dosyaların yeni verisini otomatik kayda verir; ekranın yeni halini döndürür. Her dosya kendi kaydıyla yazılır.
export function degisiklikleriVer(oto: OtomatikKayit, { kimlik, dosyalar }: Pick<BilgiIstegi, 'kimlik' | 'dosyalar'>, degisen: Record<string, unknown>, simdi: Date, tanim: MilestoneTanimi | null, surenIsten = false): BilgiSonucu {
  const yeni = { ...dosyalar }
  const son: Record<string, unknown> = { ...verileri(dosyalar), ...degisen }
  // F3-29: işlemle listeden çıkan doküman, geçmişte boşalan alanda da adıyla yazılır
  const dokumanlari = (veri: unknown) => (veri as Partial<DokumanlarVerisi> | undefined)?.dokumanlar
  const adlar = { ...son, dokumanlar: { dokumanlar: { ...dokumanlari(dosyalar.dokumanlar?.veri), ...dokumanlari(son.dokumanlar) } } }
  for (const [bolum, veri] of Object.entries(degisen)) {
    const once = dosyalar[bolum]
    if (once === undefined) return { durum: 'yazılmadı', hata: 'DOSYA_YOK' }
    if (isDeepStrictEqual(once.veri, veri)) continue
    const r = oto.degisiklik({ kimlik, bolum, dayanak: once.dayanak, onceki: oto.canli.yoldakilersiz(kimlik, bolum, once.veri), veri, bagli: bagliVeriler(bolum, adlar) }, surenIsten)
    if (r.durum !== 'alındı') return { durum: 'yazılmadı', hata: r.hata }
    yeni[bolum] = { dayanak: once.dayanak, veri }
  }
  const veriler = verileri(yeni)
  const bugun = yerelGun(simdi)
  return { durum: 'alındı', dosyalar: yeni, gorunum: kartGorunumu(veriler, tanim, bugun), ust: kartUstBolumu(veriler, tanim, bugun) }
}

// Bir işlem birden çok dosyayı değiştirebilir (F2-36).
export function bilgiDegistir(oto: OtomatikKayit, istek: BilgiIstegi, simdi = new Date(), tanim: MilestoneTanimi | null = null): BilgiSonucu {
  const s = kartIslemiUygula(verileri(istek.dosyalar), istek.islem, simdi)
  if ('hata' in s) return { durum: 'yazılmadı', hata: s.hata }
  const sonuc = degisiklikleriVer(oto, istek, s.degisen, simdi, tanim)
  if (sonuc.durum !== 'alındı') return sonuc
  const degisen = Object.entries(s.degisen).flatMap(([d, sonra]) => (isDeepStrictEqual(istek.dosyalar[d].veri, sonra) ? [] : [[d, { once: istek.dosyalar[d].veri, sonra }] as const]))
  if (degisen.length > 0) yapilanIslemler(oto, istek.kimlik).push({ islem: istek.islem, degisen: Object.fromEntries(degisen) })
  return { ...sonuc, ...(s.eklenen === undefined ? {} : { eklenen: s.eklenen }) }
}
