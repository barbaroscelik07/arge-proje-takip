import { AsyncLocalStorage } from 'node:async_hooks'
import * as fs from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { kayitAdiCoz } from './kayitDosyasi'

// F2-48, F2-49: Ortak klasördeki dosya işlemleri. Proje oluşturmanın geçtiği bütün işlemler buradan yapılır; böylece
// başarısız bir oluşturmada hangi işlemin ne kadar sürdüğü ve hangi hata koduyla bittiği yazılabilir (tanı kaydı).
// Kayıtta yol, dosya adı, proje numarası ve kullanıcı ya da bilgisayar bilgisi bulunmaz (DENETIM F6): yalnızca programın
// kendi klasör ve bölüm adları yazılır.
export interface AgIslemiKaydi {
  islem: string // ör. "liste · projeler", "yazma · genel kaydı"
  baslangic: number // izlemenin başından beri, ms
  sure: number | null // ms; null: izleme biterken henüz bitmemişti
  hata: string | null // hata kodu; null: başarılı
}

const izlenen = new AsyncLocalStorage<{ basi: number; kayitlar: AgIslemiKaydi[] }>()

// is çalışırken yapılan ağ işlemlerini kayitlar listesine ekler (is hata verse de liste dolar).
export function agIslemleriniIzle<T>(kayitlar: AgIslemiKaydi[], is: () => Promise<T>): Promise<T> {
  return izlenen.run({ basi: performance.now(), kayitlar }, is)
}

export const hataKodu = (e: unknown): string => {
  const kod = (e as NodeJS.ErrnoException | null)?.code
  return typeof kod === 'string' ? kod : 'bilinmeyen hata'
}

const PROGRAM_ADLARI = new Set(['sistem', 'sablonlar', 'projeler', 'ozetler', 'cop_kutusu', 'yedekler', 'hata_kayitlari', 'dokumanlar'])
const BOLUM_KALIBI = /^[a-z_]+(_v?\d+)?$/ // programın bölüm adları (ör. genel, sablon_v1); proje numarası değil

// Yolun yalnızca programa ait son adı; başka her ad "ortak klasör" diye geçer.
function hedefAdi(yol: string): string {
  const ad = basename(yol)
  if (PROGRAM_ADLARI.has(ad)) return ad
  if (/^P-\d+$/.test(ad)) return 'proje klasörü'
  const bolum = kayitAdiCoz(ad)?.bolum
  if (bolum === undefined) return 'ortak klasör'
  return BOLUM_KALIBI.test(bolum) ? `${bolum} kaydı` : 'proje özeti kaydı'
}

async function izle<T>(islem: string, yol: string, is: () => Promise<T>): Promise<T> {
  const i = izlenen.getStore()
  if (i === undefined) return is()
  const t = performance.now()
  const kayit: AgIslemiKaydi = { islem: `${islem} · ${hedefAdi(yol)}`, baslangic: Math.round(t - i.basi), sure: null, hata: null }
  i.kayitlar.push(kayit)
  try {
    return await is()
  } catch (e) {
    kayit.hata = hataKodu(e)
    throw e
  } finally {
    kayit.sure = Math.round(performance.now() - t)
  }
}

// F5-34: Windows, bir bilgisayar (ya da program) bir dosyayı silerken öteki onu okuyorsa ikisine de kısa süre bu kodları verebilir; dosya o
// sırada listede de görünür. Bozuk ya da silinemeyen dosya sanılmasın diye kısa beklenip yeniden denenir; dosya silindiyse ENOENT gelir.
const SILINIYOR_KODLARI = new Set(['EPERM', 'EACCES', 'EBUSY'])
const SILINME_DENEMESI = 3
const SILINME_BEKLEMESI_MS = 100
export async function silinirkenBekle<T>(is: () => Promise<T>): Promise<T> {
  for (let deneme = 1; ; deneme++) {
    try {
      return await is()
    } catch (e) {
      if (deneme === SILINME_DENEMESI || !SILINIYOR_KODLARI.has(hataKodu(e))) throw e
      await new Promise((r) => setTimeout(r, SILINME_BEKLEMESI_MS))
    }
  }
}

export const listele = (klasor: string): Promise<string[]> => izle('liste', klasor, () => fs.readdir(klasor))
export const metinOku = (dosya: string): Promise<string> => izle('okuma', dosya, () => silinirkenBekle(() => fs.readFile(dosya, 'utf8')))
export const yeniDosyaYaz = (dosya: string, icerik: string | Buffer): Promise<void> => izle('yazma', dosya, () => fs.writeFile(dosya, icerik, { encoding: 'utf8', flag: 'wx' }))
// F5-30: günlük yedek
export const baytOku = (dosya: string): Promise<Buffer> => izle('okuma', dosya, () => silinirkenBekle(() => fs.readFile(dosya)))
export const turluListele = (klasor: string): Promise<{ ad: string; klasorMu: boolean }[]> => izle('liste', klasor, async () => (await fs.readdir(klasor, { withFileTypes: true })).map((g) => ({ ad: g.name, klasorMu: g.isDirectory() })))
export const klasorAc = (klasor: string): Promise<void> => izle('klasör açma', klasor, async () => void (await fs.mkdir(klasor))) // recursive değil: üst klasör oluşturulmaz
export const klasorMu = (yol: string): Promise<boolean> => izle('klasör denetimi', yol, async () => (await fs.stat(yol)).isDirectory())

// F2-48: Ortak klasörün altındaki bir klasörün listesi; klasör yoksa null. Ağ, olmayan klasör için ENOENT yerine başka bir
// kod verirse üst klasörün listesine bakılır: orada yoksa klasör yok sayılır, varsa ya da üst klasör de okunamazsa
// klasör okunamamıştır (asıl hata fırlatılır). altKlasorler: kökten başlayarak, ör. ['sistem', 'sablonlar'].
// kesin: ENOENT'e de güvenilmez (ağ koptuğunda da gelir); klasör ancak üst klasörün listesinde yoksa yok sayılır.
export async function klasorListesi(kok: string, altKlasorler: readonly string[], { kesin = false } = {}): Promise<string[] | null> {
  const klasor = join(kok, ...altKlasorler)
  try {
    return await listele(klasor)
  } catch (e) {
    if (hataKodu(e) === 'ENOENT' && !kesin) return null
    if (altKlasorler.length === 0) throw e
    if (!(await ustListedeVar(kok, altKlasorler))) return null
    if (hataKodu(e) !== 'ENOENT') throw e
    return listele(klasor) // az önce yoktu, şimdi listede: klasör bu arada açılmış olabilir
  }
}

async function ustListedeVar(kok: string, altKlasorler: readonly string[]): Promise<boolean> {
  try {
    const ust = await klasorListesi(kok, altKlasorler.slice(0, -1))
    if (ust === null) return altKlasorler.length === 1 // kökün kendisi yoksa altındaki klasör "yok" sayılmaz
    return listedeVar(ust, altKlasorler.at(-1)!)
  } catch {
    return true // üst klasör de okunamadı: yokluğu kesin değil
  }
}

const listedeVar = (adlar: readonly string[], ad: string): boolean => adlar.some((a) => a.toLowerCase() === ad.toLowerCase())

// F2-48: Klasör açma. Klasör zaten varsa "zaten var": ağ bunu EEXIST yerine başka bir kodla bildirirse klasörün kendisine,
// o da okunamazsa üst klasörün listesine bakılır. Klasörün var olduğu görülmezse asıl hata fırlatılır.
export async function klasorAcVeyaVar(klasor: string): Promise<'açıldı' | 'zaten var'> {
  try {
    await klasorAc(klasor)
    return 'açıldı'
  } catch (e) {
    if (hataKodu(e) === 'EEXIST') return 'zaten var'
    if (hataKodu(e) === 'ENOENT') throw e // üst klasör yok
    if (await klasorMu(klasor).catch(() => false)) return 'zaten var'
    if (listedeVar(await listele(dirname(klasor)).catch(() => []), basename(klasor))) return 'zaten var'
    throw e
  }
}
