import { randomBytes } from 'node:crypto'
import { access, mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { performance } from 'node:perf_hooks'
import type { TestSonucu } from '../kopru'

// F0-32 – F0-38: Tanı testi (BT-009; TASARIM "WebDAV kararları"). Yalnızca "Tanı testi" düğmesiyle çalışır ve
// ağ klasöründe faz0_test\tani\ alt klasörüne yazar. Her deneme sonuç listesinde tek satırdır:
// "Tanı · <konum> · <uzantı> · <işlem> | Geçti/Kaldı | süre | hata". Bir deneme başarısız olsa da
// test sonraki satıra geçer. Şirkette ad değiştirme çalışmadığı için dosyalar doğrudan yazılır
// (geçici dosya + ad değiştirme kullanılmaz); F0-08'deki gibi düz writeFile kullanılır, dosya adları
// her çalıştırmada benzersizdir. F0-33 – F0-35 aynı dosyaları kullanır; F0-36 en sonda siler.
export const TANI_KLASOR_ADI = 'tani'
export const TANI_UZANTILARI = ['.json', '.dat', '.txt', '.bin', '.lock', ''] as const
export const TANI_KONUMLARI = ['kök', 'yeni alt klasör'] as const

export type TaniUzantisi = (typeof TANI_UZANTILARI)[number]
export type TaniKonumu = (typeof TANI_KONUMLARI)[number]

export interface TaniDosyasi {
  konum: TaniKonumu
  uzanti: TaniUzantisi
  yol: string
  yeniAdYol: string // F0-35: aynı uzantıyla yeni ad
  tmpYol: string // F0-35: önce bu .tmp dosyası yazılır...
  hedefYol: string // ...sonra adı hedef uzantıya çevrilir
}

export function uzantiEtiketi(uzanti: TaniUzantisi): string {
  return uzanti === '' ? 'uzantısız' : uzanti
}

export function taniSatirAdi(konum: TaniKonumu, uzanti: TaniUzantisi, islem: string): string {
  return `Tanı · ${konum} · ${uzantiEtiketi(uzanti)} · ${islem}`
}

// Her çalıştırmanın kendi kimliği vardır; yeni alt klasör ve dosya adları bu kimlikle kurulur.
export function yeniKimlik(zaman: Date = new Date()): string {
  const iki = (n: number): string => String(n).padStart(2, '0')
  const damga = `${zaman.getFullYear()}${iki(zaman.getMonth() + 1)}${iki(zaman.getDate())}_${iki(zaman.getHours())}${iki(zaman.getMinutes())}${iki(zaman.getSeconds())}`
  return `${damga}_${randomBytes(3).toString('hex')}`
}

export interface TaniCalismasi {
  kimlik: string
  taniKlasoru: string
  altKlasor: string
  dosyalar: TaniDosyasi[] // önce kök, sonra yeni alt klasör; her konumda uzantı sırasıyla
}

export function taniPlani(testKlasoru: string, kimlik: string): TaniCalismasi {
  const taniKlasoru = join(testKlasoru, TANI_KLASOR_ADI)
  const altKlasor = join(taniKlasoru, `alt_${kimlik}`)
  const dosyalar: TaniDosyasi[] = []
  for (const konum of TANI_KONUMLARI) {
    const klasor = konum === 'kök' ? taniKlasoru : altKlasor
    for (const uzanti of TANI_UZANTILARI) {
      dosyalar.push({
        konum,
        uzanti,
        yol: join(klasor, `tani_${kimlik}${uzanti}`),
        yeniAdYol: join(klasor, `tani_${kimlik}_yeniad${uzanti}`),
        tmpYol: join(klasor, `tani_${kimlik}_hedef${uzanti}.tmp`),
        hedefYol: join(klasor, `tani_${kimlik}_hedef${uzanti}`)
      })
    }
  }
  return { kimlik, taniKlasoru, altKlasor, dosyalar }
}

// Dosyaya yazılan içerik; F0-33 geri okuyup bununla karşılaştırır.
export function taniIcerigi(dosya: TaniDosyasi, kimlik: string): string {
  return JSON.stringify({ tani: 'yeni dosya yazma', kimlik, konum: dosya.konum, uzanti: uzantiEtiketi(dosya.uzanti), not: 'ğüşiöç' }) + '\n'
}

// F0-34: Üzerine yazılan içerik. Bilerek farklı ve daha uzundur; eski içeriğin bir kısmı dosyada
// kalırsa da karşılaştırma bunu yakalar.
export function taniUzerineYazmaIcerigi(dosya: TaniDosyasi, kimlik: string): string {
  return (
    JSON.stringify({ tani: 'üzerine yazma', kimlik, konum: dosya.konum, uzanti: uzantiEtiketi(dosya.uzanti), dolgu: 'ÇĞİÖŞÜ'.repeat(4) + 'x'.repeat(40) }) + '\n'
  )
}

// F0-35: .tmp dosyasına yazılan içerik; ad değiştirmeden sonra hedef dosyada aranır.
export function taniTmpIcerigi(dosya: TaniDosyasi, kimlik: string): string {
  return JSON.stringify({ tani: '.tmp ad değiştirme', kimlik, konum: dosya.konum, uzanti: uzantiEtiketi(dosya.uzanti), not: 'ğüşiöç' }) + '\n'
}

function hataMetni(e: unknown): string {
  const kod = (e as NodeJS.ErrnoException).code
  const mesaj = e instanceof Error ? e.message : String(e)
  return kod && !mesaj.startsWith(kod) ? `${kod}: ${mesaj}` : mesaj
}

async function dene(ad: string, islem: () => Promise<void>): Promise<TestSonucu> {
  const baslangic = performance.now()
  try {
    await islem()
    return { ad, gecti: true, sureMs: performance.now() - baslangic }
  } catch (e) {
    return { ad, gecti: false, sureMs: performance.now() - baslangic, hata: hataMetni(e) }
  }
}

// İşlem 1: her uzantı ve her konum için yeni dosya yazma. 12 satır döner.
export async function taniYeniDosyaYazma(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  let klasorHatasi: string | undefined
  try {
    await mkdir(calisma.taniKlasoru, { recursive: true })
  } catch (e) {
    klasorHatasi = `tani klasörü açılamadı: ${hataMetni(e)}`
  }
  let altKlasorHatasi: string | undefined = klasorHatasi
  if (altKlasorHatasi === undefined) {
    try {
      await mkdir(calisma.altKlasor)
    } catch (e) {
      altKlasorHatasi = `Yeni alt klasör açılamadı: ${hataMetni(e)}`
    }
  }

  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, 'yeni dosya yazma')
    const onHata = dosya.konum === 'kök' ? klasorHatasi : altKlasorHatasi
    if (onHata !== undefined) {
      satirlar.push({ ad, gecti: false, sureMs: 0, hata: onHata })
      continue
    }
    satirlar.push(await dene(ad, () => writeFile(dosya.yol, taniIcerigi(dosya, calisma.kimlik), 'utf8')))
  }
  return satirlar
}

// İşlem 2 (F0-33): F0-32'de yazılan her dosya geri okunur ve içerik yazılanla karşılaştırılır. 12 satır döner.
// Dosya yazılamamışsa okuma hatası (örneğin ENOENT) satıra yazılır.
export async function taniOkuyupKarsilastirma(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, 'okuyup karşılaştırma')
    satirlar.push(
      await dene(ad, async () => {
        const beklenen = taniIcerigi(dosya, calisma.kimlik)
        const okunan = await readFile(dosya.yol, 'utf8')
        if (okunan !== beklenen) {
          throw new Error(`İçerik farklı (yazılan ${Buffer.byteLength(beklenen)} bayt, okunan ${Buffer.byteLength(okunan)} bayt).`)
        }
      })
    )
  }
  return satirlar
}

// İşlem 3 (F0-34): aynı dosyaya farklı içerik yazılır (dosya açılıp kısaltılarak yeniden yazılır),
// geri okunup yeni içerikle karşılaştırılır. 12 satır döner.
export async function taniUzerineYazma(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, 'üzerine yazma')
    satirlar.push(
      await dene(ad, async () => {
        const yeni = taniUzerineYazmaIcerigi(dosya, calisma.kimlik)
        await writeFile(dosya.yol, yeni, 'utf8')
        const okunan = await readFile(dosya.yol, 'utf8')
        if (okunan !== yeni) {
          throw new Error(`İçerik farklı (yazılan ${Buffer.byteLength(yeni)} bayt, okunan ${Buffer.byteLength(okunan)} bayt).`)
        }
      })
    )
  }
  return satirlar
}

async function icerigiDogrula(yol: string, beklenen: string): Promise<void> {
  const okunan = await readFile(yol, 'utf8')
  if (okunan !== beklenen) {
    throw new Error(`İçerik farklı (beklenen ${Buffer.byteLength(beklenen)} bayt, okunan ${Buffer.byteLength(okunan)} bayt).`)
  }
}

// Eski adın gerçekten gittiğini kontrol eder.
async function eskiAdYok(yol: string): Promise<void> {
  try {
    await access(yol)
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return
    throw e
  }
  throw new Error('Eski ad hâlâ duruyor.')
}

// İşlem 4a (F0-35): dosyanın adı aynı uzantıyla yeni bir ada çevrilir; yeni adla okunup üzerine yazılan
// içerikle karşılaştırılır, eski adın kalmadığı kontrol edilir. 12 satır döner.
export async function taniAdDegistirme(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, 'ad değiştirme')
    satirlar.push(
      await dene(ad, async () => {
        await rename(dosya.yol, dosya.yeniAdYol)
        await icerigiDogrula(dosya.yeniAdYol, taniUzerineYazmaIcerigi(dosya, calisma.kimlik))
        await eskiAdYok(dosya.yol)
      })
    )
  }
  return satirlar
}

// İşlem 4b (F0-35): .tmp uzantılı bir dosya yazılır, adı hedef uzantıya çevrilir; hedef okunup
// karşılaştırılır, .tmp dosyasının kalmadığı kontrol edilir. 12 satır döner.
export async function taniTmpAdDegistirme(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, ".tmp'den ad değiştirme")
    satirlar.push(
      await dene(ad, async () => {
        const icerik = taniTmpIcerigi(dosya, calisma.kimlik)
        try {
          await writeFile(dosya.tmpYol, icerik, 'utf8')
        } catch (e) {
          throw new Error(`.tmp dosyası yazılamadı: ${hataMetni(e)}`)
        }
        await rename(dosya.tmpYol, dosya.hedefYol)
        await icerigiDogrula(dosya.hedefYol, icerik)
        await eskiAdYok(dosya.tmpYol)
      })
    )
  }
  return satirlar
}

// F0-37: revizyon numaralı dosya yöntemi (TASARIM "WebDAV kararları" 2). Yalnızca yeni alt klasörde,
// her uzantı için bir satır. Dosya adı: tani_<kimlik>_rev_r<no><uzantı>.
export const TANI_REVIZYON_SAYISI = 3

export function taniRevizyonYolu(calisma: TaniCalismasi, uzanti: TaniUzantisi, no: number): string {
  return join(calisma.altKlasor, `tani_${calisma.kimlik}_rev_r${no}${uzanti}`)
}

export function taniRevizyonIcerigi(uzanti: TaniUzantisi, kimlik: string, no: number): string {
  return JSON.stringify({ tani: 'revizyon numaralı dosya', kimlik, uzanti: uzantiEtiketi(uzanti), revizyon: no, not: 'ğüşiöç' }) + '\n'
}

// Klasördeki bu uzantıya ait revizyon dosyalarını numaralarıyla döndürür (küçükten büyüğe).
async function revizyonDosyalari(calisma: TaniCalismasi, uzanti: TaniUzantisi): Promise<{ no: number; ad: string }[]> {
  const kalip = new RegExp(`^tani_${calisma.kimlik}_rev_r(\\d+)${uzanti.replace(/\./g, '\\.')}$`)
  const bulunan: { no: number; ad: string }[] = []
  for (const ad of await readdir(calisma.altKlasor)) {
    const eslesme = kalip.exec(ad)
    if (eslesme) bulunan.push({ no: Number(eslesme[1]), ad })
  }
  return bulunan.sort((a, b) => a.no - b.no)
}

// İşlem 5 (F0-37): her uzantı için aynı kayıt r1, r2, r3 olarak ayrı dosyalara yazılır; klasörde en yüksek
// numaralı dosya bulunup okunur ve r3 içeriğiyle karşılaştırılır; daha düşük numaralılar (r1, r2) silinir ve
// yalnızca r3'ün kaldığı kontrol edilir. r3 silmede (F0-36) silinir. 6 satır döner.
export async function taniRevizyon(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const uzanti of TANI_UZANTILARI) {
    const ad = taniSatirAdi('yeni alt klasör', uzanti, 'revizyon numaralı dosya')
    satirlar.push(
      await dene(ad, async () => {
        for (let no = 1; no <= TANI_REVIZYON_SAYISI; no++) {
          try {
            await writeFile(taniRevizyonYolu(calisma, uzanti, no), taniRevizyonIcerigi(uzanti, calisma.kimlik, no), 'utf8')
          } catch (e) {
            throw new Error(`r${no} yazılamadı: ${hataMetni(e)}`)
          }
        }
        const dosyalar = await revizyonDosyalari(calisma, uzanti)
        const enYuksek = dosyalar[dosyalar.length - 1]
        if (!enYuksek) throw new Error('Revizyon dosyası bulunamadı.')
        if (enYuksek.no !== TANI_REVIZYON_SAYISI) throw new Error(`En yüksek numara r${enYuksek.no} bulundu, r${TANI_REVIZYON_SAYISI} bekleniyordu.`)
        await icerigiDogrula(join(calisma.altKlasor, enYuksek.ad), taniRevizyonIcerigi(uzanti, calisma.kimlik, TANI_REVIZYON_SAYISI))
        for (const eski of dosyalar.slice(0, -1)) {
          try {
            await unlink(join(calisma.altKlasor, eski.ad))
          } catch (e) {
            throw new Error(`r${eski.no} silinemedi: ${hataMetni(e)}`)
          }
        }
        const kalan = (await revizyonDosyalari(calisma, uzanti)).map((d) => d.ad)
        if (kalan.length !== 1 || kalan[0] !== enYuksek.ad) throw new Error(`Kalan revizyon dosyaları: ${kalan.join(', ') || 'yok'}`)
      })
    )
  }
  return satirlar
}

// F0-38: 100 küçük dosya okuma süresi. .json, .dat ve .txt için ayrı ayrı, yeni alt klasörde.
// Dosya adı: tani_<kimlik>_kucuk_<001–100><uzantı>.
export const TANI_KUCUK_DOSYA_SAYISI = 100
export const TANI_KUCUK_UZANTILARI = ['.json', '.dat', '.txt'] as const

export function taniKucukDosyaYolu(calisma: TaniCalismasi, uzanti: TaniUzantisi, no: number): string {
  return join(calisma.altKlasor, `tani_${calisma.kimlik}_kucuk_${String(no).padStart(3, '0')}${uzanti}`)
}

export function taniKucukDosyaIcerigi(uzanti: TaniUzantisi, kimlik: string, no: number): string {
  return JSON.stringify({ tani: '100 küçük dosya', kimlik, uzanti: uzantiEtiketi(uzanti), no }) + '\n'
}

// İşlem 6 (F0-38): her uzantı için 100 küçük dosya yazılır, sonra yazılabilenlerin hepsi okunup içerikleri
// karşılaştırılır. Okuma süresi "bilgi" alanına yazılır. Yazma başarısız olursa hata metninde kaç dosyanın
// yazılabildiği görünür; yazılabilenler yine okunur. Dosyalar silmede (F0-36) silinir. 3 satır döner.
export async function taniKucukDosyaOkuma(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const uzanti of TANI_KUCUK_UZANTILARI) {
    const ad = taniSatirAdi('yeni alt klasör', uzanti, `${TANI_KUCUK_DOSYA_SAYISI} küçük dosya okuma`)
    const baslangic = performance.now()
    const yazilan: number[] = []
    let ilkYazmaHatasi: string | undefined
    for (let no = 1; no <= TANI_KUCUK_DOSYA_SAYISI; no++) {
      try {
        await writeFile(taniKucukDosyaYolu(calisma, uzanti, no), taniKucukDosyaIcerigi(uzanti, calisma.kimlik, no), 'utf8')
        yazilan.push(no)
      } catch (e) {
        ilkYazmaHatasi ??= hataMetni(e)
      }
    }

    let okunamayan = 0
    let ilkOkumaHatasi: string | undefined
    const okumaBaslangic = performance.now()
    for (const no of yazilan) {
      try {
        const okunan = await readFile(taniKucukDosyaYolu(calisma, uzanti, no), 'utf8')
        if (okunan !== taniKucukDosyaIcerigi(uzanti, calisma.kimlik, no)) throw new Error(`İçerik farklı (dosya ${no}).`)
      } catch (e) {
        okunamayan++
        ilkOkumaHatasi ??= hataMetni(e)
      }
    }
    const okumaMs = performance.now() - okumaBaslangic

    const hatalar: string[] = []
    if (ilkYazmaHatasi !== undefined) {
      hatalar.push(`Yazılabilen dosya: ${yazilan.length}/${TANI_KUCUK_DOSYA_SAYISI}. İlk hata: ${ilkYazmaHatasi}`)
    }
    if (ilkOkumaHatasi !== undefined) {
      hatalar.push(`Okunamayan dosya: ${okunamayan}/${yazilan.length}. İlk hata: ${ilkOkumaHatasi}`)
    }
    satirlar.push({
      ad,
      gecti: hatalar.length === 0,
      sureMs: performance.now() - baslangic,
      bilgi: yazilan.length > 0 ? `okuma ${Math.round(okumaMs)} ms (${yazilan.length - okunamayan}/${TANI_KUCUK_DOSYA_SAYISI} dosya)` : undefined,
      hata: hatalar.length > 0 ? hatalar.join(' ') : undefined
    })
  }
  return satirlar
}

// İşlem 7 (F0-36): her dosyanın dört olası yolu (eski ad, yeni ad, .tmp, hedef) silinir; sonra hiçbirinin
// kalmadığı kontrol edilir. Önceki işlemler başarılıysa yeni ad ve hedef silinir; ad değiştirme
// başarısız olduysa eski ad ya da .tmp de silinir. Yeni alt klasör satırları aynı uzantının revizyon
// dosyalarını (F0-37: r1–r3) ve .json, .dat, .txt için 100 küçük dosyayı (F0-38) da siler. Hiç dosya
// bulunamazsa satır kalır. 12 satır döner.
export async function taniSilme(calisma: TaniCalismasi): Promise<TestSonucu[]> {
  const satirlar: TestSonucu[] = []
  for (const dosya of calisma.dosyalar) {
    const ad = taniSatirAdi(dosya.konum, dosya.uzanti, 'silme')
    satirlar.push(
      await dene(ad, async () => {
        const yollar = [dosya.yol, dosya.yeniAdYol, dosya.tmpYol, dosya.hedefYol]
        if (dosya.konum === 'yeni alt klasör') {
          for (let no = 1; no <= TANI_REVIZYON_SAYISI; no++) yollar.push(taniRevizyonYolu(calisma, dosya.uzanti, no))
          if ((TANI_KUCUK_UZANTILARI as readonly TaniUzantisi[]).includes(dosya.uzanti)) {
            for (let no = 1; no <= TANI_KUCUK_DOSYA_SAYISI; no++) yollar.push(taniKucukDosyaYolu(calisma, dosya.uzanti, no))
          }
        }
        const hatalar: string[] = []
        let silinen = 0
        for (const yol of yollar) {
          try {
            await unlink(yol)
            silinen++
          } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'ENOENT') hatalar.push(hataMetni(e))
          }
        }
        if (hatalar.length > 0) throw new Error(hatalar.join('; '))
        if (silinen === 0) throw new Error('Silinecek dosya bulunamadı.')
        const kalanlar: string[] = []
        for (const yol of yollar) {
          try {
            await eskiAdYok(yol)
          } catch {
            kalanlar.push(basename(yol))
          }
        }
        if (kalanlar.length > 0) throw new Error(`Silindikten sonra hâlâ duruyor: ${kalanlar.join(', ')}`)
      })
    )
  }
  return satirlar
}

// Sıra: yazma (12), okuyup karşılaştırma (12), üzerine yazma (12), ad değiştirme (12), .tmp'den ad değiştirme (12),
// revizyon numaralı dosya (6), 100 küçük dosya okuma (3), silme (12). Silme en sonda kalır.
export async function taniTesti(testKlasoru: string, kimlik: string = yeniKimlik()): Promise<TestSonucu[]> {
  const calisma = taniPlani(testKlasoru, kimlik)
  return [
    ...(await taniYeniDosyaYazma(calisma)),
    ...(await taniOkuyupKarsilastirma(calisma)),
    ...(await taniUzerineYazma(calisma)),
    ...(await taniAdDegistirme(calisma)),
    ...(await taniTmpAdDegistirme(calisma)),
    ...(await taniRevizyon(calisma)),
    ...(await taniKucukDosyaOkuma(calisma)),
    ...(await taniSilme(calisma))
  ]
}
