import { randomBytes } from 'node:crypto'
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { setTimeout as bekle } from 'node:timers/promises'
import { kilitAl, kilitBirak } from './kilit'

// F0-12, F0-44: Eşzamanlı yazma testi. Bütün bilgisayarlar faz0_test\eszamanli_dat\ klasöründeki aynı sayaca
// kesinleşen kayıt yöntemiyle yazar (TASARIM "Tanı sonucu kararları"): .dat uzantısı, kilit dosyası ve
// revizyon numaralı dosya. Sayaç sayac_r<n>.dat dosyalarıdır (içerik JSON). Her artış şu sırayla yapılır:
// kilidi al → en yüksek revizyonu oku → (çalıştırma kimliği, sıra no) kaydını ekleyip bir sonraki revizyonu
// yaz → eski revizyonları sil → kilidi bırak. Kilit doluysa bekleyip yeniden dener. Her bilgisayar sabit
// 30 artış yapar (süreye bağlı değil). Çalıştırma kimliği rastgeledir; bilgisayar ya da kullanıcı adı yazılmaz.
// Ad değiştirme kullanılmaz.
export const ESZAMANLI_YAZMA_TEST_ADI = 'Eşzamanlı yazma'
export const ESZAMANLI_ARTIS_SAYISI = 30
export const ESZAMANLI_KLASOR_ADI = 'eszamanli_dat'
export const ESZAMANLI_KILIT_ADI = 'kilit.dat'

export interface SayacKaydi {
  kimlik: string // çalıştırma kimliği
  sira: number // bu çalıştırmanın kaçıncı artışı (1'den başlar)
}

export interface Sayac {
  revizyon: number
  kayitlar: SayacKaydi[]
}

export interface EszamanliYazmaSonucu {
  kimlik: string // bu çalıştırmanın kimliği
  artis: number // bu çalıştırmanın yaptığı başarılı artış sayısı
  toplam: number // bitince son revizyondaki toplam kayıt sayısı
  catisma: number // kilit altındayken yazılacak revizyonun zaten var olduğu durum sayısı
  hata?: string
}

export function sayacDosyaAdi(revizyon: number): string {
  return `sayac_r${revizyon}.dat`
}

export function yeniCalistirmaKimligi(): string {
  return randomBytes(6).toString('hex')
}

const SAYAC_KALIBI = /^sayac_r(\d+)\.dat$/

// Klasördeki sayaç revizyonlarının numaraları (küçükten büyüğe).
export async function sayacRevizyonlari(klasor: string): Promise<number[]> {
  const numaralar: number[] = []
  for (const ad of await readdir(klasor)) {
    const eslesme = SAYAC_KALIBI.exec(ad)
    if (eslesme) numaralar.push(Number(eslesme[1]))
  }
  return numaralar.sort((a, b) => a - b)
}

// En yüksek revizyonu okur; hiç revizyon yoksa boş sayaç döner.
async function sonSayaciOku(klasor: string): Promise<{ sayac: Sayac; revizyonlar: number[] }> {
  const revizyonlar = await sayacRevizyonlari(klasor)
  const son = revizyonlar[revizyonlar.length - 1]
  if (son === undefined) return { sayac: { revizyon: 0, kayitlar: [] }, revizyonlar }
  const sayac = JSON.parse(await readFile(join(klasor, sayacDosyaAdi(son)), 'utf8')) as Sayac
  return { sayac: { revizyon: son, kayitlar: sayac.kayitlar }, revizyonlar }
}

// Kilit başkasındayken kısa ve rastgele bir süre beklenir.
const kilitBekle = (): Promise<void> => bekle(20 + Math.floor(Math.random() * 80))

async function kilitAltindaToplamOku(klasor: string, kilitYolu: string, beklemeMs = 60_000): Promise<number> {
  const bitis = performance.now() + beklemeMs
  while (performance.now() < bitis) {
    const kilit = await kilitAl(kilitYolu)
    if (kilit === null) {
      await kilitBekle()
      continue
    }
    try {
      return (await sonSayaciOku(klasor)).sayac.kayitlar.length
    } finally {
      await kilitBirak(kilit)
    }
  }
  throw new Error('Son toplamı okumak için kilit alınamadı.')
}

export async function eszamanliYazma(
  testKlasoru: string,
  artisSayisi: number = ESZAMANLI_ARTIS_SAYISI,
  kimlik: string = yeniCalistirmaKimligi()
): Promise<EszamanliYazmaSonucu> {
  const klasor = join(testKlasoru, ESZAMANLI_KLASOR_ADI)
  const kilitYolu = join(klasor, ESZAMANLI_KILIT_ADI)
  const sonuc: EszamanliYazmaSonucu = { kimlik, artis: 0, toplam: 0, catisma: 0 }

  try {
    await mkdir(klasor, { recursive: true })
    while (sonuc.artis < artisSayisi) {
      const kilit = await kilitAl(kilitYolu)
      if (kilit === null) {
        await kilitBekle()
        continue
      }
      try {
        const { sayac, revizyonlar } = await sonSayaciOku(klasor)
        const yeni: Sayac = {
          revizyon: sayac.revizyon + 1,
          kayitlar: [...sayac.kayitlar, { kimlik, sira: sonuc.artis + 1 }]
        }
        try {
          // "wx": dosya yoksa oluşturulur. Kilit doğru çalışıyorsa bu revizyon henüz yoktur.
          await writeFile(join(klasor, sayacDosyaAdi(yeni.revizyon)), JSON.stringify(yeni) + '\n', { encoding: 'utf8', flag: 'wx' })
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
          sonuc.catisma++
          continue // kilit bırakılır, artış yeniden denenir
        }
        sonuc.artis++
        for (const eski of revizyonlar) {
          try {
            await unlink(join(klasor, sayacDosyaAdi(eski)))
          } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
          }
        }
      } finally {
        await kilitBirak(kilit)
      }
    }
    // Son toplam da kilit altında okunur; başka bir bilgisayar o sırada yazıyor olabilir.
    sonuc.toplam = await kilitAltindaToplamOku(klasor, kilitYolu)
  } catch (e) {
    sonuc.hata = e instanceof Error ? e.message : String(e)
  }
  return sonuc
}

// Windows'ta hedef dosya o an başka bir işlemde (ya da virüs tarayıcısında; doğrulanmadı) açıksa
// ad değiştirme EPERM/EBUSY/EACCES verebilir. Bu durumda kısa aralıklarla birkaç kez yeniden denenir.
// F0-44'ten beri eşzamanlı yazma ad değiştirme kullanmıyor; işlev kendi testiyle duruyor.
const GECICI_HATALAR = new Set(['EPERM', 'EBUSY', 'EACCES'])

export async function yenidenDeneyerekAdDegistir(kaynak: string, hedef: string, denemeSayisi = 10): Promise<void> {
  for (let deneme = 1; ; deneme++) {
    try {
      await rename(kaynak, hedef)
      return
    } catch (e) {
      if (deneme >= denemeSayisi || !GECICI_HATALAR.has((e as NodeJS.ErrnoException).code ?? '')) throw e
      await bekle(10 * deneme)
    }
  }
}
