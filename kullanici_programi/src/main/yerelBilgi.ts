import { randomBytes } from 'node:crypto'
import { mkdir, readdir, readFile, rename, rm, rmdir, stat, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { bekleyenleriListele, bellektekiBekleyenler, bellektekileriKlasoreYaz, yerelBilgilerBuKlasorunMu } from '@arge/veri'

// F4-16: Yerel bilgilerin (yerel_kopya\ ve bekleyen\) ait olduğu ortak klasör (TASARIM.md "Ortak klasörün kimliği ve yerel
// bilgiler" 2–4). C:\ARGE_Takip\klasor_kimligi.json, C:\ARGE_Takip\ altındaki yerel bilgilerin hangi ortak klasörün
// olduğunu söyler. Program başka bir ortak klasöre bağlanınca bunlar onceki_klasorler\<kimlik>\ altına taşınır; o
// klasöre yeniden bağlanınca geri gelir. Hiçbir bekleyen kayıt silinmez.
// Kural: C:\ARGE_Takip\ altındaki bilgi her an etiketteki klasöründür. Bu yüzden önce eskiler kenara alınır, sonra etiket
// değişir, en son yeni klasörün bilgileri geri getirilir; program arada kesilirse sonraki açılış kaldığı yerden sürdürür.
export const ETIKET_DOSYASI = 'klasor_kimligi.json'
export const ONCEKI_KLASORLER = 'onceki_klasorler'
export const GECICI_KLASOR = 'gecici' // kimlik yazılamadığı sürece okunan projelerin yerel kopyası
const BILGILER = ['bekleyen', 'yerel_kopya'] as const

export interface Etiket {
  kimlikler: string[] // klasörün bilinen kimlikleri; boş: 0.1.x'ten kalan, hangi klasörün olduğu bulunamayan bilgiler
  yollar: string[] // bu klasöre bağlanılan yollar; bir yol yalnızca son gösterdiği klasörde yazılıdır
  yazildi?: number // kimliği bu program yazdıysa zamanı
}

const kod = (e: unknown): string | undefined => (e as NodeJS.ErrnoException).code
const yok = (e: unknown): boolean => kod(e) === 'ENOENT' || kod(e) === 'ENOTDIR'
export const yolAnahtari = (yol: string): string => yol.trim().replace(/[\\/]+$/, '').toLowerCase()
export const yoluVar = (e: Etiket, yol: string): boolean => e.yollar.includes(yolAnahtari(yol))
const metinler = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')

// Etiket yoksa ya da içeriği bozuksa null; okunamadıysa hata.
export async function etiketOku(klasor: string): Promise<Etiket | null> {
  try {
    const v = JSON.parse(await readFile(join(klasor, ETIKET_DOSYASI), 'utf8')) as Partial<Etiket> | null
    if (!metinler(v?.kimlikler) || !metinler(v.yollar)) return null
    return { kimlikler: v.kimlikler, yollar: v.yollar, ...(typeof v.yazildi === 'number' ? { yazildi: v.yazildi } : {}) }
  } catch (e) {
    if (yok(e) || e instanceof SyntaxError) return null
    throw e
  }
}

// Windows'ta içindeki bir dosya o an okunuyorsa (bu program, virüs tarayıcı) klasör taşınamaz; kısa aralarla yeniden denenir.
const TASIMA_DENEMESI = 10
const TASIMA_ARASI_MS = 100
async function yerineGecir(kaynak: string, hedef: string): Promise<void> {
  for (let deneme = 1; ; deneme++) {
    try {
      return await rename(kaynak, hedef)
    } catch (e) {
      if (deneme === TASIMA_DENEMESI || !['EPERM', 'EACCES', 'EBUSY'].includes(kod(e) ?? '')) throw e
      await new Promise((r) => setTimeout(r, TASIMA_ARASI_MS))
    }
  }
}

// Yarım kalmasın diye önce yanına yazılır, sonra yerine geçer.
const etiketYaz = (klasor: string, e: Etiket): Promise<void> => jsonYaz(klasor, ETIKET_DOSYASI, e)
export async function jsonYaz(klasor: string, dosya: string, veri: unknown): Promise<void> {
  await mkdir(klasor, { recursive: true })
  const gecici = join(klasor, `${dosya}.${randomBytes(4).toString('hex')}`)
  try {
    await writeFile(gecici, JSON.stringify(veri), 'utf8')
    await yerineGecir(gecici, join(klasor, dosya))
  } catch (h) {
    await rm(gecici, { force: true }).catch(() => undefined)
    throw h
  }
}

const varMi = (yol: string): Promise<boolean> => stat(yol).then(() => true, (e) => (yok(e) ? false : Promise.reject(e)))

// Klasörü taşır; hedefte aynı adlı klasör varsa içindekiler tek tek taşınır, hedefte zaten olan dosya kalır.
async function tasi(kaynak: string, hedef: string): Promise<void> {
  if (!(await varMi(kaynak))) return
  if (!(await varMi(hedef))) return yerineGecir(kaynak, hedef)
  if (!(await stat(kaynak)).isDirectory()) return rm(kaynak)
  for (const ad of (await readdir(kaynak)).sort()) await tasi(join(kaynak, ad), join(hedef, ad))
  await rmdir(kaynak)
}

export const oncekiler = async (kok: string): Promise<{ klasor: string; etiket: Etiket }[]> => {
  const ust = join(kok, ONCEKI_KLASORLER)
  const adlar = await readdir(ust).catch((e) => (yok(e) ? [] : Promise.reject(e)))
  const liste: { klasor: string; etiket: Etiket }[] = []
  for (const ad of adlar.sort()) liste.push({ klasor: join(ust, ad), etiket: (await etiketOku(join(ust, ad))) ?? { kimlikler: [], yollar: [] } })
  return liste
}

async function kenaraAl(kok: string, etiket: Etiket | null, yol: string): Promise<void> {
  // Yerel diske yazılamadığı için bellekte bekleyen kayıtlar da bu klasöründür; önce diske yazılır.
  const bekleyen = join(kok, 'bekleyen')
  await bellektekileriKlasoreYaz(bekleyen)
  if (bellektekiBekleyenler(bekleyen).length > 0) throw new Error('Bellekte bekleyen kayıt var')
  const hedef = join(kok, ONCEKI_KLASORLER, etiket?.kimlikler[0]?.replace(/\.dat$/, '') ?? `bilinmeyen_${randomBytes(4).toString('hex')}`)
  await etiketYaz(hedef, { kimlikler: etiket?.kimlikler ?? [], yollar: (etiket?.yollar ?? []).filter((y) => y !== yolAnahtari(yol)) })
  for (const b of BILGILER) await tasi(join(kok, b), join(hedef, b))
}

async function geriGetir(kok: string, klasor: string): Promise<void> {
  for (const b of BILGILER) await tasi(join(klasor, b), join(kok, b))
  await rm(klasor, { recursive: true, force: true }) // yalnızca etiketi kaldı
}

const kesisir = (a: readonly string[], b: readonly string[]): boolean => a.some((x) => b.includes(x))
export const ayniKlasor = (e: Etiket, kimlikler: readonly string[]): boolean => kesisir(e.kimlikler, kimlikler)

// Bağlanılan klasörün kimlikleri biliniyor: C:\ARGE_Takip\ altındaki bilgiler o klasörün olur. Hata fırlatılırsa (yerel
// diske yazılamadı ya da eski bilgilerin hangi klasörün olduğuna bakılamadı) bilgiler kullanılmaz, sonra yeniden denenir.
export async function klasoruEtkinlestir(kok: string, agYolu: string, kimlikler: readonly string[], yazildi?: number): Promise<Etiket> {
  const eski = await etiketOku(kok)
  const ayni = eski !== null && ayniKlasor(eski, kimlikler)
  if (!ayni) {
    const bilgiVar = (await Promise.all(BILGILER.map((b) => varMi(join(kok, b))))).some(Boolean) || bellektekiBekleyenler(join(kok, 'bekleyen')).length > 0
    if (bilgiVar && (eski !== null || !(await yerelBilgilerBuKlasorunMu(agYolu, kok)))) await kenaraAl(kok, eski, agYolu)
  }
  const yeni: Etiket = {
    kimlikler: [...new Set([...(ayni ? eski.kimlikler : []), ...kimlikler])].sort(),
    yollar: [...new Set([yolAnahtari(agYolu), ...(ayni ? eski.yollar : [])])],
    ...(yazildi !== undefined ? { yazildi } : ayni && eski.yazildi !== undefined ? { yazildi: eski.yazildi } : {})
  }
  if (JSON.stringify(yeni) !== JSON.stringify(eski)) {
    try {
      await etiketYaz(kok, yeni)
    } catch (e) {
      if (eski !== null && !ayni) throw e // etiket hâlâ önceki klasörü gösteriyor: buraya yazılan onun sanılırdı
      // Yerel diske yazılamıyor, ama buradaki bilgi zaten bu klasörün: program sürer, etiket sonraki açılışta yazılır.
    }
  }
  for (const o of await oncekiler(kok).catch(() => [])) await buKlasorunseGetir(kok, agYolu, yeni, o).catch(() => undefined) // getirilemezse yerinde kalır
  return yeni
}

async function buKlasorunseGetir(kok: string, agYolu: string, yeni: Etiket, o: { klasor: string; etiket: Etiket }): Promise<void> {
  if (o.etiket.kimlikler.length > 0 ? ayniKlasor(o.etiket, yeni.kimlikler) : (await bekleyenVar(o.klasor)) && (await yerelBilgilerBuKlasorunMu(agYolu, o.klasor))) await geriGetir(kok, o.klasor)
}

const bekleyenVar = async (klasor: string): Promise<boolean> => (await bekleyenleriListele(join(klasor, 'bekleyen'))).bekleyenler.length > 0

// Ortak klasöre ulaşılamadan (3. madde): bu yoldan en son bağlanılan klasörün bilgileri. Bilinmiyorsa null; yerel kopya
// açılmaz.
export async function yoldanEtkinlestir(kok: string, agYolu: string): Promise<Etiket | null> {
  const eski = await etiketOku(kok)
  if (eski !== null && yoluVar(eski, agYolu)) return eski
  const o = (await oncekiler(kok)).find((x) => x.etiket.kimlikler.length > 0 && yoluVar(x.etiket, agYolu))
  if (o === undefined) return null
  if (eski === null && (await Promise.all(BILGILER.map((b) => varMi(join(kok, b))))).some(Boolean)) return null // 0.1.x'ten kalan bilgiler: önce klasöre bakılmalı
  if (eski !== null) await kenaraAl(kok, eski, agYolu)
  await etiketYaz(kok, o.etiket)
  await geriGetir(kok, o.klasor)
  return o.etiket
}
