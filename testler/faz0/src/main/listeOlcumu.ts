import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-46: "Liste ölçümü" düğmesi (TASARIM "Tanı sonucu kararları" 3–4; KARARLAR 15.12.2026 08:45).
// faz0_test\liste\ klasöründe 100 küçük .dat dosyası yoksa yazılır, varsa yeniden kullanılır (üzerine yazılmaz).
// Ardından klasör listesi dosyaların değişme tarihleriyle birlikte 3 kez alınır. Liste: klasör okunur (readdir),
// her .dat dosyasının değişme tarihi paralel olarak okunur (stat). Her ölçüm ayrı satırdır; satırın süresi
// yalnızca listeyi almanın süresidir.
export const LISTE_KLASOR_ADI = 'liste'
export const LISTE_DOSYA_SAYISI = 100
export const LISTE_OLCUM_SAYISI = 3

export function listeDosyaAdi(no: number): string {
  return `liste_${String(no).padStart(3, '0')}.dat`
}

export function listeDosyaIcerigi(no: number): string {
  return JSON.stringify({ liste: 'ölçüm dosyası', no }) + '\n'
}

export interface ListeOgesi {
  ad: string
  degismeMs: number // değişme tarihi (ms)
}

// Klasördeki .dat dosyalarını değişme tarihleriyle birlikte döndürür (ada göre sıralı).
export async function listeyiAl(klasor: string): Promise<ListeOgesi[]> {
  const girdiler = await readdir(klasor, { withFileTypes: true })
  const datlar = girdiler.filter((g) => g.isFile() && g.name.endsWith('.dat')).map((g) => g.name)
  const ogeler = await Promise.all(datlar.map(async (ad) => ({ ad, degismeMs: (await stat(join(klasor, ad))).mtimeMs })))
  return ogeler.sort((a, b) => a.ad.localeCompare(b.ad))
}

function hataMetni(e: unknown): string {
  const kod = (e as NodeJS.ErrnoException).code
  const mesaj = e instanceof Error ? e.message : String(e)
  return kod && !mesaj.startsWith(kod) ? `${kod}: ${mesaj}` : mesaj
}

export interface ListeHazirligi {
  yeniYazilan: number
  yenidenKullanilan: number
  yazilamayan: number
  ilkHata?: string
}

// Eksik dosyaları yazar; var olanlara dokunmaz.
export async function listeKlasorunuHazirla(klasor: string): Promise<ListeHazirligi> {
  await mkdir(klasor, { recursive: true })
  const mevcut = new Set(await readdir(klasor))
  const h: ListeHazirligi = { yeniYazilan: 0, yenidenKullanilan: 0, yazilamayan: 0 }
  for (let no = 1; no <= LISTE_DOSYA_SAYISI; no++) {
    const ad = listeDosyaAdi(no)
    if (mevcut.has(ad)) {
      h.yenidenKullanilan++
      continue
    }
    try {
      await writeFile(join(klasor, ad), listeDosyaIcerigi(no), 'utf8')
      h.yeniYazilan++
    } catch (e) {
      h.yazilamayan++
      h.ilkHata ??= hataMetni(e)
    }
  }
  return h
}

export function listeSatirAdi(no: number): string {
  return `Liste ölçümü · ${no}/${LISTE_OLCUM_SAYISI}`
}

export async function listeOlcumu(testKlasoru: string): Promise<TestSonucu[]> {
  const klasor = join(testKlasoru, LISTE_KLASOR_ADI)
  let hazirlik: ListeHazirligi
  try {
    hazirlik = await listeKlasorunuHazirla(klasor)
  } catch (e) {
    const hata = `liste klasörü hazırlanamadı: ${hataMetni(e)}`
    return Array.from({ length: LISTE_OLCUM_SAYISI }, (_, i) => ({ ad: listeSatirAdi(i + 1), gecti: false, sureMs: 0, hata }))
  }
  const hazirlikMetni =
    `hazırlık: ${hazirlik.yeniYazilan} yeni yazıldı, ${hazirlik.yenidenKullanilan} yeniden kullanıldı` +
    (hazirlik.yazilamayan > 0 ? `, ${hazirlik.yazilamayan} yazılamadı (ilk hata: ${hazirlik.ilkHata})` : '')

  const satirlar: TestSonucu[] = []
  for (let no = 1; no <= LISTE_OLCUM_SAYISI; no++) {
    const ad = listeSatirAdi(no)
    const baslangic = performance.now()
    let liste: ListeOgesi[]
    try {
      liste = await listeyiAl(klasor)
    } catch (e) {
      satirlar.push({ ad, gecti: false, sureMs: performance.now() - baslangic, hata: hataMetni(e) })
      continue
    }
    const sureMs = performance.now() - baslangic
    const bilgi = `${liste.length} dosya (değişme tarihleriyle)` + (no === 1 ? `; ${hazirlikMetni}` : '')
    const satir: TestSonucu = { ad, gecti: liste.length === LISTE_DOSYA_SAYISI, sureMs, bilgi }
    if (!satir.gecti) satir.hata = `${LISTE_DOSYA_SAYISI} dosya bekleniyordu, ${liste.length} bulundu.`
    satirlar.push(satir)
  }
  return satirlar
}
