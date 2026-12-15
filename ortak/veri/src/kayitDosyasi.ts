import { randomBytes } from 'node:crypto'
import { VERI_UZANTISI } from './sabitler'

// F1-03: Kayıt dosyası biçimi (TASARIM.md "Kilitsiz kayıt yöntemi" 2–3, "Faz 1 öncesi kararlar" 5; DENETIM D1–D3).
// Her kayıt yeni bir dosyadır: <bölüm>_r<n>_<rastgele>.dat. İçerik JSON'dur.

// Şema sürümü (TASARIM "Ek kararlar" → Veri sürümü). Şema değişince artar.
export const VERI_SEMA_SURUMU = 1

// Bölüm adı: harf ya da rakamla başlar; harf, rakam, "_" ve "-" içerir (ör. genel, etkin_madde, gecmis_2026, P-0001).
const BOLUM_KALIBI = /^[A-Za-z0-9][A-Za-z0-9_-]*$/
// Rastgele ek: 8 küçük harfli onaltılık karakter.
const RASTGELE_KALIBI = /^[0-9a-f]{8}$/
// Ad çözme adın sonuna göre yapılır; bölüm adındaki "_" karakterleri sorun çıkarmaz.
const AD_KALIBI = /^([A-Za-z0-9][A-Za-z0-9_-]*)_r([1-9][0-9]*)_([0-9a-f]{8})\.dat$/

export interface KayitAdi {
  bolum: string
  n: number
  rastgele: string
}

export function yeniRastgeleEk(): string {
  return randomBytes(4).toString('hex')
}

export function gecerliBolumAdi(bolum: string): boolean {
  return BOLUM_KALIBI.test(bolum)
}

export function kayitAdiUret(bolum: string, n: number, rastgele: string = yeniRastgeleEk()): string {
  if (!gecerliBolumAdi(bolum)) throw new Error(`Geçersiz bölüm adı: "${bolum}"`)
  if (!Number.isSafeInteger(n) || n < 1) throw new Error(`Geçersiz revizyon numarası: ${n}`)
  if (!RASTGELE_KALIBI.test(rastgele)) throw new Error(`Geçersiz rastgele ek: "${rastgele}"`)
  return `${bolum}_r${n}_${rastgele}${VERI_UZANTISI}`
}

// Biçime uymayan adlar için null döner (ör. .json uzantısı, eksik parça, r0, başında sıfır olan n).
export function kayitAdiCoz(ad: string): KayitAdi | null {
  const eslesme = AD_KALIBI.exec(ad)
  if (eslesme === null) return null
  const n = Number(eslesme[2])
  if (!Number.isSafeInteger(n)) return null
  return { bolum: eslesme[1], n, rastgele: eslesme[3] }
}

// Kayıt dosyasının içeriği. Kişi ya da bilgisayar kimliği yazılmaz.
export interface Kayit<V = unknown> {
  sema: number // şema sürümü
  bolum: string
  n: number
  dayanak: string[] // üzerine yapıldığı kaydın adı; ilk kayıtta (n = 1) boş, birleştirme kaydında iki ad
  tarih: string // ISO 8601
  veri: V
  degisenAlanlar: string[]
}

// Kayıt içeriğinin biçimini denetler. Geçersizse nedenini döndürür, geçerliyse null.
export function kayitBicimHatasi(kayit: unknown): string | null {
  if (typeof kayit !== 'object' || kayit === null || Array.isArray(kayit)) return 'içerik bir nesne değil'
  const k = kayit as Record<string, unknown>
  if (!Number.isSafeInteger(k.sema) || (k.sema as number) < 1) return 'şema sürümü geçersiz'
  if (typeof k.bolum !== 'string' || !gecerliBolumAdi(k.bolum)) return 'bölüm adı geçersiz'
  if (!Number.isSafeInteger(k.n) || (k.n as number) < 1) return 'n geçersiz'
  if (!Array.isArray(k.dayanak)) return 'dayanak bir liste değil'
  if (k.n === 1 && k.dayanak.length !== 0) return 'ilk kaydın (n = 1) dayanağı olmaz'
  if ((k.n as number) > 1 && (k.dayanak.length < 1 || k.dayanak.length > 2)) return 'dayanak bir ya da iki ad olmalı'
  if (k.dayanak.length === 2 && k.dayanak[0] === k.dayanak[1]) return 'iki dayanak aynı'
  for (const d of k.dayanak) {
    const cozulen = typeof d === 'string' ? kayitAdiCoz(d) : null
    if (cozulen === null) return `dayanak geçersiz: ${String(d)}`
    if (cozulen.bolum !== k.bolum) return `dayanak başka bölüme ait: ${d}`
    if (Number.isSafeInteger(k.n) && cozulen.n >= (k.n as number)) return `dayanağın n'i kayıttan küçük olmalı: ${d}`
  }
  if (typeof k.tarih !== 'string' || Number.isNaN(Date.parse(k.tarih))) return 'tarih geçersiz'
  if (!('veri' in k)) return 'veri yok'
  if (!Array.isArray(k.degisenAlanlar) || !k.degisenAlanlar.every((a) => typeof a === 'string')) return 'değişen alanlar geçersiz'
  return null
}

// Dosya metnini çözer. JSON değilse, biçimi geçersizse ya da içerikteki bölüm ve n dosya adıyla uyuşmuyorsa
// null döner; böyle bir dosya bozuk sayılır (D2).
export function kayitIceriginiCoz<V = unknown>(ad: string, metin: string): Kayit<V> | null {
  const adBilgisi = kayitAdiCoz(ad)
  if (adBilgisi === null) return null
  let icerik: unknown
  try {
    icerik = JSON.parse(metin)
  } catch {
    return null
  }
  if (kayitBicimHatasi(icerik) !== null) return null
  const kayit = icerik as Kayit<V>
  if (kayit.bolum !== adBilgisi.bolum || kayit.n !== adBilgisi.n) return null
  return kayit
}

export function kayitMetni(kayit: Kayit): string {
  const hata = kayitBicimHatasi(kayit)
  if (hata !== null) throw new Error(`Kayıt biçimi geçersiz: ${hata}`)
  return JSON.stringify(kayit) + '\n'
}
