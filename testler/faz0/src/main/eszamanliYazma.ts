import { randomBytes } from 'node:crypto'
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { setTimeout as bekle } from 'node:timers/promises'
import { kilitAl, kilitBirak } from './kilit'

// F0-12: Eşzamanlı yazma testi. Bütün bilgisayarlar faz0_test/eszamanli klasöründeki aynı sayaç
// dosyasını, verilen süre boyunca kilit ve revizyon numarasıyla birer birer artırır.
export const ESZAMANLI_YAZMA_TEST_ADI = 'Eşzamanlı yazma'
export const ESZAMANLI_YAZMA_SURESI_MS = 60_000
export const ESZAMANLI_KLASOR_ADI = 'eszamanli'

export interface Sayac {
  revizyon: number
  toplam: number
}

export interface EszamanliYazmaSonucu {
  artis: number // bu bilgisayarın (işlemin) yaptığı artış sayısı
  toplam: number // süre bitince sayaç dosyasındaki toplam
  catisma: number // kilit altındayken revizyonun beklenmedik şekilde değiştiği yazma sayısı
  hata?: string
}

// Windows'ta hedef dosya o an başka bir işlemde (ya da virüs tarayıcısında; doğrulanmadı) açıksa
// ad değiştirme EPERM/EBUSY/EACCES verebilir. Bu durumda kısa aralıklarla birkaç kez yeniden denenir.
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

async function sayacOku(yol: string): Promise<Sayac> {
  try {
    return JSON.parse(await readFile(yol, 'utf8')) as Sayac
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT') return { revizyon: 0, toplam: 0 }
    throw e
  }
}

async function kilitAltindaToplamOku(kilitYolu: string, sayacYolu: string, beklemeMs = 10_000): Promise<number> {
  const bitis = performance.now() + beklemeMs
  while (performance.now() < bitis) {
    const kilit = await kilitAl(kilitYolu)
    if (kilit === null) {
      await bekle(1 + Math.floor(Math.random() * 5))
      continue
    }
    try {
      return (await sayacOku(sayacYolu)).toplam
    } finally {
      await kilitBirak(kilit)
    }
  }
  throw new Error('Son toplamı okumak için kilit alınamadı.')
}

export async function eszamanliYazma(testKlasoru: string, sureMs: number = ESZAMANLI_YAZMA_SURESI_MS): Promise<EszamanliYazmaSonucu> {
  const klasor = join(testKlasoru, ESZAMANLI_KLASOR_ADI)
  const sayacYolu = join(klasor, 'sayac.json')
  const kilitYolu = join(klasor, 'sayac.lock')
  const sonuc: EszamanliYazmaSonucu = { artis: 0, toplam: 0, catisma: 0 }

  try {
    await mkdir(klasor, { recursive: true })
    const bitis = performance.now() + sureMs
    while (performance.now() < bitis) {
      const kilit = await kilitAl(kilitYolu)
      if (kilit === null) {
        // Kilit başkasında: kısa ve rastgele bir süre bekleyip yeniden dene.
        await bekle(1 + Math.floor(Math.random() * 5))
        continue
      }
      try {
        const okunan = await sayacOku(sayacYolu)
        const yeni: Sayac = { revizyon: okunan.revizyon + 1, toplam: okunan.toplam + 1 }
        const gecici = join(klasor, `sayac.json.tmp_${randomBytes(6).toString('hex')}`)
        await writeFile(gecici, JSON.stringify(yeni) + '\n', 'utf8')
        // Revizyon numarası yazmadan hemen önce yeniden kontrol edilir; kilit doğru çalışıyorsa değişmemiştir.
        if ((await sayacOku(sayacYolu)).revizyon !== okunan.revizyon) {
          sonuc.catisma++
          await rm(gecici, { force: true })
        } else {
          await yenidenDeneyerekAdDegistir(gecici, sayacYolu)
          sonuc.artis++
        }
      } finally {
        await kilitBirak(kilit)
      }
    }
    // Son toplam da kilit altında okunur; başka bir işlem o sırada yazıyor olabilir.
    sonuc.toplam = await kilitAltindaToplamOku(kilitYolu, sayacYolu)
  } catch (e) {
    sonuc.hata = e instanceof Error ? e.message : String(e)
  }
  return sonuc
}
