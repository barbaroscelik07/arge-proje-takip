import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { setTimeout as bekle } from 'node:timers/promises'
import type { TestSonucu } from '../kopru'

// F0-46: "Liste ölçümü" düğmesi (TASARIM "Tanı sonucu kararları" 3–4; KARARLAR 15.12.2026 08:45).
// faz0_test\liste\ klasöründe 100 küçük .dat dosyası yoksa yazılır, varsa yeniden kullanılır (üzerine yazılmaz).
// Ardından klasör listesi dosyaların değişme tarihleriyle birlikte 3 kez alınır. Liste: klasör okunur (readdir),
// her .dat dosyasının değişme tarihi paralel olarak okunur (stat). Her ölçüm ayrı satırdır; satırın süresi
// yalnızca listeyi almanın süresidir.
// F0-47: Aynı ölçümde liste_001.dat dosyasının üzerine yazılır; liste en fazla 10 sn boyunca aralıklarla yeniden
// alınır ve dosyanın değişme tarihinin listede yeni haliyle kaç ms sonra göründüğü ayrı bir satıra yazılır.
export const LISTE_KLASOR_ADI = 'liste'
export const LISTE_DOSYA_SAYISI = 100
export const LISTE_OLCUM_SAYISI = 3
export const LISTE_DEGISIKLIK_DOSYA_NO = 1
export const LISTE_DEGISIKLIK_BEKLEME_MS = 10_000
export const LISTE_DEGISIKLIK_ARALIK_MS = 200
export const LISTE_DEGISIKLIK_SATIR_ADI = 'Liste ölçümü · değişikliğin görünmesi'

export function listeDosyaAdi(no: number): string {
  return `liste_${String(no).padStart(3, '0')}.dat`
}

export function listeDosyaIcerigi(no: number): string {
  return JSON.stringify({ liste: 'ölçüm dosyası', no }) + '\n'
}

// F0-47: Üzerine yazılan içerik; her seferinde farklıdır.
export function listeDegisiklikIcerigi(no: number, zaman: Date = new Date()): string {
  return JSON.stringify({ liste: 'ölçüm dosyası', no, degisiklik: zaman.toISOString() }) + '\n'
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
    return [
      ...Array.from({ length: LISTE_OLCUM_SAYISI }, (_, i) => ({ ad: listeSatirAdi(i + 1), gecti: false, sureMs: 0, hata })),
      { ad: LISTE_DEGISIKLIK_SATIR_ADI, gecti: false, sureMs: 0, hata }
    ]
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
  satirlar.push(await listeDegisiklikOlcumu(klasor))
  return satirlar
}

export interface DegisiklikAyarlari {
  beklemeMs?: number
  aralikMs?: number
  listeAl?: (klasor: string) => Promise<ListeOgesi[]> // testte değiştirilebilir
}

// F0-47: Dosyanın üzerine yazılır; yazma bitince liste aralıklarla yeniden alınır. Dosyanın listedeki değişme
// tarihi yazmadan önceki değerden farklı olunca, yazmanın bitişinden o listenin alınışının bitişine kadar geçen
// süre yazılır. Süre içinde görünmezse satır kalır.
export async function listeDegisiklikOlcumu(klasor: string, ayar: DegisiklikAyarlari = {}): Promise<TestSonucu> {
  const beklemeMs = ayar.beklemeMs ?? LISTE_DEGISIKLIK_BEKLEME_MS
  const aralikMs = ayar.aralikMs ?? LISTE_DEGISIKLIK_ARALIK_MS
  const listeAl = ayar.listeAl ?? listeyiAl
  const ad = LISTE_DEGISIKLIK_SATIR_ADI
  const dosyaAdi = listeDosyaAdi(LISTE_DEGISIKLIK_DOSYA_NO)
  const yol = join(klasor, dosyaAdi)
  const baslangic = performance.now()
  const kaldi = (hata: string, bilgi?: string): TestSonucu => ({ ad, gecti: false, sureMs: performance.now() - baslangic, bilgi, hata })

  let onceki: number
  try {
    onceki = (await stat(yol)).mtimeMs
    await writeFile(yol, listeDegisiklikIcerigi(LISTE_DEGISIKLIK_DOSYA_NO), 'utf8')
  } catch (e) {
    return kaldi(`${dosyaAdi} üzerine yazılamadı: ${hataMetni(e)}`)
  }
  const yazmaBitti = performance.now()

  let listeSayisi = 0
  while (performance.now() - yazmaBitti <= beklemeMs) {
    let liste: ListeOgesi[]
    try {
      liste = await listeAl(klasor)
    } catch (e) {
      return kaldi(`Liste alınamadı: ${hataMetni(e)}`, `${listeSayisi} liste alındı`)
    }
    listeSayisi++
    const oge = liste.find((o) => o.ad === dosyaAdi)
    if (oge !== undefined && oge.degismeMs !== onceki) {
      const gorunme = performance.now() - yazmaBitti
      return {
        ad,
        gecti: true,
        sureMs: performance.now() - baslangic,
        bilgi: `${dosyaAdi} değişikliği ${Math.round(gorunme)} ms sonra listede göründü (${listeSayisi} liste alındı)`
      }
    }
    await bekle(aralikMs)
  }
  return kaldi(`${(beklemeMs / 1000).toLocaleString('tr-TR')} sn içinde listede görünmedi.`, `${dosyaAdi}; ${listeSayisi} liste alındı`)
}
