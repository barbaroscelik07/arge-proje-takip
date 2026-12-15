import { randomBytes } from 'node:crypto'
import { mkdir, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { performance } from 'node:perf_hooks'
import { setTimeout as bekle } from 'node:timers/promises'
import { KILIT_SURE_ASIMI_MS, kilitAl, kilitBirak } from './kilit'

// F0-12, F0-44: Eşzamanlı yazma testi. Bütün bilgisayarlar faz0_test\eszamanli_dat\ klasöründeki aynı sayaca
// kesinleşen kayıt yöntemiyle yazar (TASARIM "Tanı sonucu kararları"): .dat uzantısı, kilit dosyası ve
// revizyon numaralı dosya. Sayaç sayac_r<n>.dat dosyalarıdır (içerik JSON). Her artış şu sırayla yapılır:
// kilidi al → en yüksek revizyonu oku → (çalıştırma kimliği, sıra no) kaydını ekleyip bir sonraki revizyonu
// yaz → eski revizyonları sil → kilidi bırak. En yüksek numaralı dosya okunamazsa bir alttaki geçerli
// revizyon okunur (sonSayaciOku). Kilit doluysa bekleyip yeniden dener. Her bilgisayar sabit
// 30 artış yapar (süreye bağlı değil). Çalıştırma kimliği rastgeledir; bilgisayar ya da kullanıcı adı yazılmaz.
// Ad değiştirme kullanılmaz.
// F0-45: Hata olursa artış yeniden denenir ve hata sayılır; bu çalıştırmada 10 hata olursa test durur. Bitince
// son revizyon kilit altında okunur ve bu çalıştırmanın kaybolan ve çift yazılan kayıtları sayılır.
export const ESZAMANLI_YAZMA_TEST_ADI = 'Eşzamanlı yazma'
export const ESZAMANLI_ARTIS_SAYISI = 30
export const ESZAMANLI_KLASOR_ADI = 'eszamanli_dat'
export const ESZAMANLI_KILIT_ADI = 'kilit.dat'
export const ESZAMANLI_HATA_SINIRI = 10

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
  hedefArtis: number // yapılması gereken artış sayısı (30)
  artis: number // bu çalıştırmanın yaptığı başarılı artış sayısı
  kilitBekleme: number // kilit başkasında olduğu için beklenen sayı
  dusurulenKilit: number // süre aşımıyla düşürülen kilit sayısı
  hataSayisi: number // yeniden denenen ya da testi durduran hata sayısı
  ilkHata?: string
  kilitTutmaOrtalamaMs: number // artışlarda kilidin tutulduğu süre
  kilitTutmaEnUzunMs: number
  kilitSureAsimiMs: number // kullanılan kilit süre aşımı değeri
  catisma: number // kilit altındayken yazılacak revizyonun zaten var olduğu durum sayısı
  // Son revizyona göre (okunamadıysa yok):
  kayip?: number // bu çalıştırmanın dosyada bulunmayan kayıtları
  cift?: number // bu çalıştırmanın birden fazla yazılmış kayıtları (fazla olanlar)
  toplam?: number // dosyadaki toplam kayıt
  hata?: string // test durduysa nedeni
}

// Son revizyondaki kayıtlara göre bu çalıştırmanın kayıp ve çift kayıtlarını sayar. Beklenen: sıra no 1..artis
// her biri bir kez. Kayıp: hiç bulunmayan sıra no sayısı. Çift: bir sıra no'nun fazladan yazılma sayısı.
export function kayipVeCiftSay(sayac: Sayac, kimlik: string, artis: number): { kayip: number; cift: number } {
  const adet = new Map<number, number>()
  for (const k of sayac.kayitlar) {
    if (k.kimlik === kimlik) adet.set(k.sira, (adet.get(k.sira) ?? 0) + 1)
  }
  let kayip = 0
  for (let sira = 1; sira <= artis; sira++) if (!adet.has(sira)) kayip++
  let cift = 0
  for (const n of adet.values()) cift += n - 1
  return { kayip, cift }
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

export interface SonSayac {
  sayac: Sayac // en yüksek numaralı geçerli revizyon (hiç yoksa boş sayaç, revizyon 0)
  enYuksek: number // klasördeki en yüksek revizyon numarası (okunamayanlar dahil); yeni revizyon bunun bir fazlası
  silinecekler: number[] // okunan geçerli revizyon ve ondan eski geçerli revizyonlar
}

// Revizyonu okur; okunamıyorsa ya da içeriği geçersizse (örneğin yarım yazılmışsa) null döner.
async function gecerliRevizyonuOku(klasor: string, revizyon: number): Promise<Sayac | null> {
  let okunan: unknown
  try {
    okunan = JSON.parse(await readFile(join(klasor, sayacDosyaAdi(revizyon)), 'utf8'))
  } catch {
    return null
  }
  const kayitlar = (okunan as Partial<Sayac> | null)?.kayitlar
  return Array.isArray(kayitlar) ? { revizyon, kayitlar } : null
}

// TASARIM "Tanı sonucu kararları" 2: okuyan program en yüksek numaralı geçerli dosyayı alır. Okunamayan ya da
// içeriği geçersiz revizyon atlanır ve bir alttakine geçilir. Geçersiz dosyaya dokunulmaz: üzerine yazılmaz,
// silinmez (silinecekler yalnızca okunarak geçerli olduğu görülen revizyonlardır). Yeni revizyon numarası
// geçersiz dosyanınkinden de büyüktür.
export async function sonSayaciOku(klasor: string): Promise<SonSayac> {
  const revizyonlar = await sayacRevizyonlari(klasor)
  const enYuksek = revizyonlar[revizyonlar.length - 1] ?? 0
  for (let i = revizyonlar.length - 1; i >= 0; i--) {
    const sayac = await gecerliRevizyonuOku(klasor, revizyonlar[i])
    if (sayac === null) continue // bir alttaki revizyona geç
    const silinecekler = [revizyonlar[i]]
    for (const eski of revizyonlar.slice(0, i)) {
      if ((await gecerliRevizyonuOku(klasor, eski)) !== null) silinecekler.unshift(eski)
    }
    return { sayac, enYuksek, silinecekler }
  }
  return { sayac: { revizyon: 0, kayitlar: [] }, enYuksek, silinecekler: [] }
}

// Kilit başkasındayken kısa ve rastgele bir süre beklenir.
const kilitBekle = (): Promise<void> => bekle(20 + Math.floor(Math.random() * 80))

function hataMetni(e: unknown): string {
  const kod = (e as NodeJS.ErrnoException).code
  const mesaj = e instanceof Error ? e.message : String(e)
  return kod && !mesaj.startsWith(kod) ? `${kod}: ${mesaj}` : mesaj
}

export async function eszamanliYazma(
  testKlasoru: string,
  artisSayisi: number = ESZAMANLI_ARTIS_SAYISI,
  kimlik: string = yeniCalistirmaKimligi(),
  sureAsimiMs: number = KILIT_SURE_ASIMI_MS,
  hataSiniri: number = ESZAMANLI_HATA_SINIRI
): Promise<EszamanliYazmaSonucu> {
  const klasor = join(testKlasoru, ESZAMANLI_KLASOR_ADI)
  const kilitYolu = join(klasor, ESZAMANLI_KILIT_ADI)
  const sonuc: EszamanliYazmaSonucu = {
    kimlik,
    hedefArtis: artisSayisi,
    artis: 0,
    kilitBekleme: 0,
    dusurulenKilit: 0,
    hataSayisi: 0,
    kilitTutmaOrtalamaMs: 0,
    kilitTutmaEnUzunMs: 0,
    kilitSureAsimiMs: sureAsimiMs,
    catisma: 0
  }
  const tutmaSureleri: number[] = []
  const hataSay = (e: unknown): void => {
    sonuc.hataSayisi++
    sonuc.ilkHata ??= hataMetni(e)
  }
  const sinirAsildi = (): boolean => sonuc.hataSayisi >= hataSiniri
  const dusurulunce = (): void => {
    sonuc.dusurulenKilit++
  }

  // Kilit alınana kadar bekler; kilit altında işi yapar, kilidi bırakır. Hata sayılır ve false döner.
  async function kilitAltinda(is: () => Promise<void>, sureyiSay: boolean): Promise<boolean> {
    let kilit
    try {
      kilit = await kilitAl(kilitYolu, sureAsimiMs, dusurulunce)
    } catch (e) {
      hataSay(e)
      return false
    }
    if (kilit === null) {
      sonuc.kilitBekleme++
      return false
    }
    const alinma = performance.now()
    let basarili = true
    try {
      await is()
    } catch (e) {
      hataSay(e)
      basarili = false
    } finally {
      try {
        await kilitBirak(kilit)
      } catch (e) {
        hataSay(e)
      }
      if (sureyiSay) tutmaSureleri.push(performance.now() - alinma)
    }
    return basarili
  }

  try {
    await mkdir(klasor, { recursive: true })
  } catch (e) {
    hataSay(e)
    sonuc.hata = `Klasör açılamadı: ${hataMetni(e)}`
    return sonuc
  }

  while (sonuc.artis < artisSayisi && !sinirAsildi()) {
    const tamam = await kilitAltinda(async () => {
      const { sayac, enYuksek, silinecekler } = await sonSayaciOku(klasor)
      const yeni: Sayac = {
        revizyon: enYuksek + 1,
        kayitlar: [...sayac.kayitlar, { kimlik, sira: sonuc.artis + 1 }]
      }
      try {
        // "wx": dosya yoksa oluşturulur. Kilit doğru çalışıyorsa bu revizyon henüz yoktur.
        await writeFile(join(klasor, sayacDosyaAdi(yeni.revizyon)), JSON.stringify(yeni) + '\n', { encoding: 'utf8', flag: 'wx' })
      } catch (e) {
        if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e
        sonuc.catisma++
        return // kilit bırakılır, artış yeniden denenir
      }
      sonuc.artis++
      for (const eski of silinecekler) {
        try {
          await unlink(join(klasor, sayacDosyaAdi(eski)))
        } catch (e) {
          if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e
        }
      }
    }, true)
    if (!tamam) await kilitBekle()
  }

  if (tutmaSureleri.length > 0) {
    sonuc.kilitTutmaOrtalamaMs = tutmaSureleri.reduce((a, b) => a + b, 0) / tutmaSureleri.length
    sonuc.kilitTutmaEnUzunMs = Math.max(...tutmaSureleri)
  }

  // Son revizyon da kilit altında okunur; başka bir bilgisayar o sırada yazıyor olabilir.
  let son: Sayac | undefined
  while (son === undefined && !sinirAsildi()) {
    await kilitAltinda(async () => {
      son = (await sonSayaciOku(klasor)).sayac
    }, false)
    if (son === undefined) await kilitBekle()
  }
  if (son !== undefined) {
    Object.assign(sonuc, kayipVeCiftSay(son, kimlik, sonuc.artis))
    sonuc.toplam = son.kayitlar.length
  }
  if (sinirAsildi()) sonuc.hata = `${hataSiniri} hata oldu; test durdu.`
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
