import { win32 } from 'node:path'
import { bilgiBolumleriniOku, type BilgiDosyasiVerisi } from './bilgiBolumleri'
import { dosyaBagiMi } from './bilgiDuzenleme'
import type { ProjeGorevleriVerisi } from './yeniProje'

// F2-42: Doküman listesi (TASARIM.md "Dokümanlar ve Geçmiş sekmeleri"). Projenin ayrı bir bölümünde, kalıcı kimlikle
// tutulur; iki bilgisayarın eklediği dokümanlar birleşir. Sırası yoktur: en yeni eklenen üstte gösterilir. Dosyanın
// kopyalanması, bulunması ve açılması programın ana sürecindedir; burada yalnızca liste ve adların kuralları vardır.
export interface Dokuman {
  ad: string // dosyanın adı (uzantısıyla)
  saklama: 'kopya' | 'bağlantı'
  yol: string // kopyada dokumanlar\ klasöründeki dosya adı; bağlantıda tam ağ adresi (\\sunucu\paylaşım\…)
  gorev: string | null // görevin kimliği; null: Proje geneli
  eklenme_tarihi: string // ISO 8601
  aciklama: string | null
}
export interface DokumanlarVerisi {
  dokumanlar: Record<string, Dokuman>
}
export const bosDokumanlar = (): DokumanlarVerisi => ({ dokumanlar: {} })

// Ne kopya ne bağlantı olarak eklenen, listeden de açılmayan dosya türleri (TASARIM.md "Görevler, sürükleme, doküman
// ekleme ve geri alma ayrıntıları" 13).
export const CALISTIRILABILIR_UZANTILAR: readonly string[] = ['.exe', '.bat', '.cmd', '.com', '.scr', '.ps1', '.vbs', '.vbe', '.js', '.jse', '.wsf', '.hta', '.msi', '.reg', '.lnk', '.url', '.jar']

// Windows adın sonundaki nokta ve boşlukları yok sayar ("x.exe." de çalışır).
export const calistirilabilirMi = (yol: string): boolean => CALISTIRILABILIR_UZANTILAR.includes(win32.extname(yol.replace(/[. ]+$/, '')).toLowerCase())

// Klasör ve özel karakter içermeyen dosya adı.
export const dosyaAdiGecerli = (ad: unknown): ad is string => typeof ad === 'string' && ad.trim() !== '' && !/[\\/:*?"<>|\u0000-\u001f]/.test(ad) && !/^\.+$/.test(ad)

// Tam ağ adresi: \\sunucu\paylaşım\dosya. Aygıt yolları (\\?\, \\.\) ve üst klasöre çıkan yollar sayılmaz.
export const agAdresiMi = (yol: unknown): yol is string => {
  if (typeof yol !== 'string' || !/^\\\\[^\\/?.][^\\/]*\\[^\\/]+\\./.test(yol)) return false
  const parcalar = yol.slice(2).split('\\')
  return parcalar.every((p, i) => p !== '..' && p !== '.' && (i === 0 || p !== '')) && !yol.includes('/')
}

// Aynı adda dosya varsa denenecek ad: "Rapor.docx" → "Rapor (2).docx".
export function numaraliAd(ad: string, no: number): string {
  if (no <= 1) return ad
  const { name, ext } = win32.parse(ad)
  return `${name} (${no})${ext}`
}

const dosyaGecerli = (d: { ad: unknown; saklama: unknown; yol: unknown }): boolean =>
  dosyaAdiGecerli(d.ad) && !calistirilabilirMi(d.ad) && (d.saklama === 'kopya' ? d.yol === d.ad : d.saklama === 'bağlantı' && agAdresiMi(d.yol) && !calistirilabilirMi(d.yol))

// F3-29: Eklenen dokümanın bağlanacağı dosya / bağlantı alanı ya da hücresi. satirEkle: tablonun yeni satırı.
export type DokumanBagYeri = { tur: 'deger'; bolum: string; alan: string } | { tur: 'satirEkle' | 'satirDeger'; yer: { tur: 'bilgi'; bolum: string; tablo: string }; satir: string; sutun: string }
export type DokumanIslemi =
  // bag verilirse doküman kaydı ve bağ tek işlemdir (bir Ctrl+Z ikisini birlikte geri alır).
  | { tur: 'dokumanEkle'; dokuman: Pick<Dokuman, 'ad' | 'saklama' | 'yol' | 'gorev' | 'aciklama'>; bag?: DokumanBagYeri } // dosya hazırlandıktan sonra (kopyalandı ya da adresi bulundu)
  | { tur: 'dokumanAlani'; dokuman: string; alan: 'gorev' | 'aciklama'; deger: string | null }
  | { tur: 'dokumanBaglantisi'; dokuman: string; ad: string; yol: string } // yalnızca bağlantıda
  | { tur: 'dokumanKaldir'; dokuman: string } // yalnızca kayıt ve ona bağlı alanlar; dosyaya dokunulmaz
export const DOKUMAN_ISLEMLERI: readonly string[] = ['dokumanEkle', 'dokumanAlani', 'dokumanBaglantisi', 'dokumanKaldir'] satisfies DokumanIslemi['tur'][]

const nesne = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const dokumanlariAl = (veri: unknown): Record<string, Dokuman> => nesne(nesne(veri).dokumanlar) as Record<string, Dokuman>

export const dokumanVar = (dokumanlarVerisi: unknown, kimlik: string): boolean => Object.hasOwn(dokumanlariAl(dokumanlarVerisi), kimlik)

// ---- Dosya / bağlantı alanları (F3-29) ----

// Alandaki değerin gösterimi. kaldirilmis: doküman artık listede değil. Boş alanda ve tanınmayan değerde null.
export type BagliDosyaBilgisi = { tur: 'dosya'; kimlik: string; ad: string } | { tur: 'kaldirilmis' } | { tur: 'internet'; adres: string; ad: string }
export const KALDIRILMIS_DOKUMAN = 'Doküman listeden kaldırılmış'
export function bagliDosya(deger: unknown, dokumanlarVerisi: unknown): BagliDosyaBilgisi | null {
  if (!dosyaBagiMi(deger)) return null
  if ('adres' in deger) return { tur: 'internet', adres: deger.adres, ad: deger.ad }
  return dokumanVar(dokumanlarVerisi, deger.dokuman) ? { tur: 'dosya', kimlik: deger.dokuman, ad: dokumanlariAl(dokumanlarVerisi)[deger.dokuman].ad } : { tur: 'kaldirilmis' }
}

// Bilgiler'de dokümana bağlı alanlar ve hücreler; bosalt: değeri kaldırır (verilen verinin üstünde).
interface DokumanBagi {
  dokuman: string
  yer: string // alanın ya da tablonun adı
  dosya: string
  bosalt: (veri: BilgiDosyasiVerisi) => void
}
function dokumanBaglari(dosyalar: Record<string, unknown>): DokumanBagi[] {
  const bagli = (deger: unknown): string[] => (dosyaBagiMi(deger) && 'dokuman' in deger ? [deger.dokuman] : [])
  return bilgiBolumleriniOku(dosyalar).flatMap(({ kimlik: b, dosya, alanlar, tablolar }) => [
    ...alanlar.filter((a) => a.tur === 'dosya').flatMap((a) => bagli(a.deger).map((dokuman): DokumanBagi => ({ dokuman, yer: a.ad, dosya, bosalt: (v) => (v.bilgiBolumleri[b].alanlar[a.kimlik].deger = null) }))),
    ...tablolar.flatMap((t) =>
      t.sutunlar
        .filter((s) => s.tur === 'dosya')
        .flatMap((s) => t.satirlar.flatMap((r) => bagli(r[s.kimlik]).map((dokuman): DokumanBagi => ({ dokuman, yer: t.ad, dosya, bosalt: (v) => (v.bilgiBolumleri[b].tablolar[t.kimlik].satirlar[r.kimlik][s.kimlik] = null) }))))
    )
  ])
}

// Listeden kaldırılan dokümana bağlı alanlar boşalır: değişen dosyalar.
export function dokumanBaglariniKaldir(dosyalar: Record<string, unknown>, dokuman: string): Record<string, BilgiDosyasiVerisi> {
  const degisen: Record<string, BilgiDosyasiVerisi> = {}
  for (const x of dokumanBaglari(dosyalar)) if (x.dokuman === dokuman) x.bosalt((degisen[x.dosya] ??= structuredClone(dosyalar[x.dosya]) as BilgiDosyasiVerisi))
  return degisen
}

export function dokumanIslemi(dosyalar: Record<string, unknown>, islem: DokumanIslemi, simdi: Date, yeniKimlik: (var_: readonly string[]) => string): { degisen: Record<string, unknown>; eklenen?: string } | { hata: string } {
  if (dosyalar.dokumanlar === undefined) return { hata: 'DOSYA_YOK' }
  const dokumanlar = { ...dokumanlariAl(dosyalar.dokumanlar) }
  const gorevVar = (k: string | null): boolean => k === null || Object.hasOwn(nesne(nesne(dosyalar.gorevler).gorevler), k)
  const metin = (m: string | null): string | null => (typeof m === 'string' && m.trim() !== '' ? m.trimEnd() : null)
  const sonuc = (eklenen?: string) => ({ degisen: { dokumanlar: { ...nesne(dosyalar.dokumanlar), dokumanlar } }, ...(eklenen === undefined ? {} : { eklenen }) })
  if (islem.tur === 'dokumanEkle') {
    const { ad, saklama, yol, gorev, aciklama } = islem.dokuman
    if (!dosyaGecerli(islem.dokuman)) return { hata: 'GECERSIZ_DOSYA' }
    if (!gorevVar(gorev)) return { hata: 'GOREV_YOK' }
    const kimlik = yeniKimlik(Object.keys(dokumanlar))
    dokumanlar[kimlik] = { ad, saklama, yol, gorev, eklenme_tarihi: simdi.toISOString(), aciklama: metin(aciklama) }
    return sonuc(kimlik)
  }
  const d = Object.hasOwn(dokumanlar, islem.dokuman) ? dokumanlar[islem.dokuman] : undefined
  if (d === undefined) return { hata: 'DOKUMAN_YOK' }
  if (islem.tur === 'dokumanKaldir') delete dokumanlar[islem.dokuman]
  else if (islem.tur === 'dokumanBaglantisi') {
    if (d.saklama !== 'bağlantı' || !dosyaGecerli({ ...islem, saklama: 'bağlantı' })) return { hata: 'GECERSIZ_DOSYA' }
    dokumanlar[islem.dokuman] = { ...d, ad: islem.ad, yol: islem.yol }
  } else {
    if (islem.alan === 'gorev' && !gorevVar(islem.deger)) return { hata: 'GOREV_YOK' }
    if (islem.alan !== 'gorev' && islem.alan !== 'aciklama') return { hata: 'GECERSIZ_DEGER' }
    dokumanlar[islem.dokuman] = { ...d, [islem.alan]: islem.alan === 'gorev' ? islem.deger : metin(islem.deger) }
  }
  return sonuc()
}

// Ekrandaki doküman. yerler (F3-29): Bilgiler'de bağlı olduğu her alan ve hücre için alanın ya da tablonun adı. gorev: yalnızca görevi projede varsa; görev silindiyse null ("Proje geneli"). Kayıttaki bağ durur,
// görev geri gelirse yeniden görünür.
export type KartDokumani = { kimlik: string } & Omit<Dokuman, 'eklenme_tarihi'> & { eklenmeTarihi: string; yerler: string[] }

// En yeni eklenen üstte.
export function dokumanlarSekmesi(dosyalar: Record<string, unknown>): KartDokumani[] {
  const baglar = dokumanBaglari(dosyalar)
  const gorevler = nesne((nesne(dosyalar.gorevler) as Partial<ProjeGorevleriVerisi>).gorevler)
  return Object.entries(dokumanlariAl(dosyalar.dokumanlar))
    .filter(([, d]) => typeof d?.ad === 'string' && typeof d.yol === 'string')
    .map(([kimlik, { ad, saklama, yol, gorev, eklenme_tarihi, aciklama }]) => ({
      kimlik,
      ad,
      saklama,
      yol,
      gorev: typeof gorev === 'string' && Object.hasOwn(gorevler, gorev) ? gorev : null,
      eklenmeTarihi: eklenme_tarihi,
      aciklama: aciklama ?? null,
      yerler: baglar.filter((b) => b.dokuman === kimlik).map((b) => b.yer)
    }))
    .sort((a, b) => (a.eklenmeTarihi < b.eklenmeTarihi ? 1 : a.eklenmeTarihi > b.eklenmeTarihi ? -1 : a.kimlik < b.kimlik ? -1 : 1))
}
