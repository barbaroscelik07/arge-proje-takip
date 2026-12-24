import { BAKIM_MODU, bakimDurumu, type BakimModu } from './bakimModu'
import { mkdir, open, readdir, readFile, rm, stat, type FileHandle } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { bolumuOku } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { kayitAdiCoz, kayitAdiUret, kayitBicimHatasi, kayitMetni, yeniRastgeleEk, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'

// F1-21: Bekleyen kayıtlar (TASARIM.md "Senkronizasyon": ağ koparsa değişiklikler C:\ARGE_Takip\bekleyen\ klasöründe
// tutulur; bağlantı gelince aynı çakışma kontrolüyle kaydedilir).
// - Ağa yazma bir dosya sistemi hatasıyla (kodu olan hata: ör. EIO, ENOENT, EACCES, ETIMEDOUT) başarısız olursa kayıt
//   yerel bekleyen\ klasörüne, hedef klasörüyle birlikte bir dosya olarak yazılır. Biçimi geçersiz kayıt bekletilmez,
//   hata verir. Bekleyen dosyalarının içeriği JSON, uzantısı .dat'tır (teknik sabit; 1. ret, D1).
// - Bağlantı gelince bekleyenler eklenme sırasıyla ağa yazılır: her biri yeni bir adla (kayitYaz), kendi dayanağıyla.
//   Bölüm programdan yeni şemalıysa (F1-13) yazılmaz, bekler. Yazdıktan sonra bölümde çakışma olup olmadığına bakılır
//   ve sonuçta bildirilir (çakışmanın çözümü F1-06–F1-09 kurallarıyla programın işidir). Ağa yazılan kayıt yerelden
//   silinir.
// - Ağa hiçbir geçerli bekleyen kaydın eski adına dayanarak kayıt yazılmaz (1. ret, D4). Ağa geçen her bekleyen kaydın eski adı ile
//   ağdaki adı, bekleyen\ klasöründe kalıcı bir eşleşme dosyasına yazılır; bu yüzden eşleşme gönderimler arasında ve
//   program yeniden açıldığında da korunur. Dayanağı ağa geçmiş bir bekleyen adı olan kayıt, ağdaki adla yazılır;
//   dayanağı hâlâ bekleyen kayıt (gönderimde de, kayitYazVeyaBeklet'te de) beklemeye devam eder.
// - Bir kaydın hatası ötekileri durdurmaz (1. ret, D11): hatalı kayıt nedeniyle birlikte bekler. Aynı hedef klasöre
//   (projeye) giden sonraki kayıtlar o gönderimde denenmez, bekler; başka hedeflerin kayıtları gönderilir.
// - Ağa yazıldıktan sonra yerel dosya silinemeden program kapanırsa, aynı kayıt ağda zaten var olduğu için ikinci kez
//   yazılmaz (içerik aynıysa var olan ad kullanılır).
// - Aynı programda gönderimler sırayla çalışır; aynı anda iki gönderim aynı kaydı iki kez yazmaz.
// - Bozuk bekleyen dosyası (okunamayan ya da biçimi geçersiz) gönderilmez ve otomatik silinmez; ayrı listede döner.
//   Bozuk bir bekleyen dosyaya dayanan sonraki kayıt eski adla ağa yazılır ve çakışma olarak bildirilir; eşleşme dosyası
//   yerel diske yazılamazsa gönderim hata verip durur (ikisi de KARARLAR 21.12.2026 10:38 ile kabul edildi).
// F2-23a: Yarım dosya (KARARLAR 22.12.2026 09:51).
// - bekleyen\ klasörüne bir dosyanın (bekleyen kayıt ya da eşleşme) yazılması dosya oluştuktan sonra başarısız olursa
//   (ör. disk dolu) oluşan yarım ya da boş dosya hemen silinir.
// - Bekleyen kaydın kendisi yazılamazsa kayıt bellekte bekler ("bellekte" sonucu) ve yeniden denenir: her kaydetmede
//   ve gönderimden önce bellekteki kayıtlar, eklenme sırasıyla ve ilk eklendikleri tarihle bekleyen\ klasörüne
//   yazılmaya çalışılır. Bellekteki kayıtların adları da bekleyen ad sayılır (onlara dayanan kayıt ağa yazılmaz, bekler).
//   Bellek program kapanınca kaybolur (diske yazılamadığı için başka yol yoktur; kullanıcı uyarılır).
// - Gönderimden önce (ve program açılışta, bosBekleyenDosyalariniSil) bekleyen\ klasöründeki 0 baytlık dosyalar silinir;
//   veri içermezler. O anda bu programda yazılmakta olan dosyalar ve son BOS_DOSYA_KORUMA_SURESI_MS içinde değişmiş
//   dosyalar (başka bir program o an yazıyor olabilir) silinmez. İçeriği bozuk (boş olmayan) dosyalar silinmez; atlanır
//   ve ayrı listede döner (F1-16).
// F2-24: Program kapanırken bellekteki değişiklik ve bekleyen bir veri kaydının geçmiş kaydı ağa yazılmayı denemeden
// bekletilir (kaydiBeklet). Bekleyen geçmiş kayıtlarındaki kayıt adları gönderimde ağdaki adlara çevrilir.
// F2-24 (MIM-53): Bekleyen birim: bir bekleyen dosyası ana kaydın yanında ek kayıtlar (ör. aynı değişikliğin geçmiş
// kaydı) taşıyabilir. Birim tek dosyadır: kayıtları birlikte bekler (biri yazılıp öteki yarıda kalamaz), birlikte ve
// sırayla gönderilir; dosya ancak hepsi ağa geçince silinir. Eklerin adları da bekleyen ad sayılır.
// F2-24 (MIM-52): Kaydın adı önceden verilebilir (ad): ağa önce bu adla yazılır, bekletilirse bekleyen adı da budur;
// gönderim de önce bekleyen adını dener. Ağa yazılmakta olan bir kaydın birebir aynısı (ad, içerik, tarih) bekletilirse
// gönderim onu ağda bulur ve ikinci kez yazmaz (içerik aynıysa var olan ad kullanılır); ikinci dal oluşmaz.

export interface BekleyenKayit {
  dosya: string // bekleyen\ içindeki dosya adı (sıra adın başındadır)
  hedef: string // kayıt klasörünün ortak kökten göreli yolu, "/" ile (ör. projeler/P-0001)
  ad: string // bekletilen kaydın adı: ağa yazılamadan önce verilen ad; sonraki kayıtlar bunu dayanak olarak kullanabilir
  kayit: Kayit
  eklendi: string // ISO 8601
  ekler?: EkKayit[] // F2-24 (MIM-53): aynı birimdeki ek kayıtlar (ör. bu değişikliğin geçmiş kaydı); aynı hedefe
}

// F2-24 (MIM-53): Bekleyen birimin ek kaydı. Birim tek dosyadır: ana kayıt ve ekleri birlikte bekler, birlikte gönderilir.
export interface EkKayit {
  ad: string
  kayit: Kayit
}

// Ağa geçmiş bir bekleyen kaydın eski adı → ağdaki adı.
export interface BekleyenEslesmesi {
  hedef: string
  bekleyenAd: string
  agAdi: string
}

export type KayitYazmaSonucu =
  | { durum: 'yazıldı'; ad: string } // ağa yazıldı
  | { durum: 'bekliyor'; ad: string; hata: string } // ağa yazılmadı, bekleyen\ klasörüne yazıldı (hata: kod ya da DAYANAK_BEKLIYOR)
  | { durum: 'bellekte'; ad: string; hata: string } // F2-23a: bekleyen\ klasörüne de yazılamadı (hata: yerel kod); bellekte bekliyor, yeniden denenecek
  | BakimModu // F1-22: bakım açık (bakimKoku verildiyse); ne ağa ne bekleyen\ klasörüne yazıldı

export interface BekleyenAyarlari extends KayitYazmaAyarlari {
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
  tarih?: Date // eklenme tarihi (testte)
  yerelYazici?: (dosya: FileHandle, metin: string) => Promise<void> // F2-23a: testte değiştirilebilir (ör. disk dolu taklidi)
  // F2-24 (MIM-52): Kaydın önceden seçilmiş adı. Ağa önce bu adla yazılır (doluysa yeni bir adla); bekletilirse bekleyen
  // adı da budur. Böylece ağa yazılmakta olan kaydın kapanışta bekletilen kopyası ağdakiyle aynı ad ve içeriği taşır.
  ad?: string
  // F2-24 (MIM-53): Kayıt bekletilirse aynı birime (aynı dosyaya) konacak ek kayıtlar (ör. geçmiş kaydı). kaydiBeklet'te
  // ekler, kayitYazVeyaBeklet'te bekletmeEkleri (yalnızca bekletilirken çağrılır) verilir.
  ekler?: EkKayit[]
  bekletmeEkleri?: () => Promise<EkKayit[]>
}

// F2-23a: Bu süreden yeni 0 baytlık dosyalar temizlikte silinmez (başka bir program o an yazıyor olabilir).
export const BOS_DOSYA_KORUMA_SURESI_MS = 60_000

const BEKLEYEN_KALIBI = /^bekleyen_.*\.dat$/
const ESLESME_ONEKI = 'eslesme_'
const hataKodu = (e: unknown): string | undefined => (e as NodeJS.ErrnoException).code
const anahtar = (hedef: string, ad: string): string => `${hedef}|${ad}`
// bekleyenEslesmeleri haritasının anahtarı (hedef ve bekleyen kaydın eski adı).
export const bekleyenEslesmeAnahtari = anahtar

function hedefParcalari(hedef: string): string[] {
  const parcalar = hedef.split('/')
  if (parcalar.length === 0 || parcalar.some((p) => p === '' || p === '.' || p === '..' || /[\\:]/.test(p))) throw new Error(`Geçersiz hedef: "${hedef}"`)
  return parcalar
}

// F2-24 (MIM-52): Önce verilen adın rastgele ekini, sonra (ad doluysa) yeni rastgele ekler üreten ek üretici.
function adlaEkUret(ad: string | undefined, kayit: Kayit): (() => string) | undefined {
  const c = ad === undefined ? null : kayitAdiCoz(ad)
  if (c === null || c.bolum !== kayit.bolum || c.n !== kayit.n) return undefined
  let ilk = true
  return () => {
    if (!ilk) return yeniRastgeleEk()
    ilk = false
    return c.rastgele
  }
}

let sayac = 0
function bekleyenDosyaAdi(tarih: Date): string {
  sayac = (sayac + 1) % 10000
  return `bekleyen_${String(tarih.getTime()).padStart(15, '0')}_${String(sayac).padStart(4, '0')}_${yeniRastgeleEk()}.dat`
}

async function klasorAdlari(klasor: string): Promise<string[]> {
  try {
    return await readdir(klasor)
  } catch (e) {
    if (hataKodu(e) === 'ENOENT') return []
    throw e
  }
}

// Kalıcı eşleşmeleri okur (hedef|bekleyen ad → ağdaki ad). Bozuk eşleşme dosyası atlanır.
export async function bekleyenEslesmeleri(bekleyenKlasoru: string): Promise<Map<string, string>> {
  const harita = new Map<string, string>()
  for (const dosya of (await klasorAdlari(bekleyenKlasoru)).filter((a) => a.startsWith(ESLESME_ONEKI) && a.endsWith('.dat'))) {
    try {
      const v = JSON.parse(await readFile(join(bekleyenKlasoru, dosya), 'utf8')) as Partial<BekleyenEslesmesi>
      if (typeof v.hedef === 'string' && typeof v.bekleyenAd === 'string' && typeof v.agAdi === 'string') harita.set(anahtar(v.hedef, v.bekleyenAd), v.agAdi)
    } catch {
      // bozuk eşleşme dosyası: atlanır
    }
  }
  return harita
}

// F2-23a: bu programda o anda yazılmakta olan yerel dosyalar (temizlik bunlara dokunmaz).
const yaziliyor = new Set<string>()

// Yerel bekleyen\ klasörüne yeni bir dosya yazar. Dosya oluştuktan sonra yazma başarısız olursa yarım ya da boş dosya
// hemen silinir ve hata fırlatılır. Var olan bir dosyanın üzerine yazılmaz (wx).
async function yerelDosyaYaz(yol: string, metin: string, ayar: Pick<BekleyenAyarlari, 'yerelYazici'>): Promise<void> {
  const tam = resolve(yol)
  yaziliyor.add(tam)
  try {
    const fh = await open(yol, 'wx')
    try {
      await (ayar.yerelYazici ?? ((f, m) => f.writeFile(m, 'utf8')))(fh, metin)
      await fh.close()
    } catch (e) {
      await fh.close().catch(() => undefined)
      await rm(yol, { force: true }).catch(() => undefined)
      throw e
    }
  } finally {
    yaziliyor.delete(tam)
  }
}

async function eslesmeYaz(bekleyenKlasoru: string, e: BekleyenEslesmesi, ayar: Pick<BekleyenAyarlari, 'yerelYazici'>): Promise<void> {
  const dosya = `${ESLESME_ONEKI}${yeniRastgeleEk()}_${e.bekleyenAd}`
  await yerelDosyaYaz(join(bekleyenKlasoru, dosya), JSON.stringify(e), ayar)
}

// F2-23a: bekleyen\ klasöründeki 0 baytlık dosyaları siler (veri içermezler). Bu programda o anda yazılmakta olan ve
// son BOS_DOSYA_KORUMA_SURESI_MS içinde değişmiş dosyalar silinmez. Boş olmayan (bozuk içerikli) dosyalara dokunulmaz.
// Silinenlerin adlarını döndürür. Klasör yoksa boş liste.
export async function bosBekleyenDosyalariniSil(bekleyenKlasoru: string, simdi: Date = new Date()): Promise<string[]> {
  const silinenler: string[] = []
  for (const ad of (await klasorAdlari(bekleyenKlasoru)).sort()) {
    const yol = join(bekleyenKlasoru, ad)
    if (yaziliyor.has(resolve(yol))) continue
    try {
      const b = await stat(yol)
      if (!b.isFile() || b.size !== 0 || simdi.getTime() - b.mtimeMs < BOS_DOSYA_KORUMA_SURESI_MS || yaziliyor.has(resolve(yol))) continue
      await rm(yol)
      silinenler.push(ad)
    } catch {
      // okunamadı ya da silinemedi: sonraki temizlikte yeniden denenir
    }
  }
  return silinenler
}

const ekGecerliMi = (e: unknown): e is EkKayit =>
  typeof e === 'object' && e !== null && typeof (e as EkKayit).ad === 'string' && kayitBicimHatasi((e as EkKayit).kayit) === null

function bekleyenGecerliMi(v: unknown): v is Omit<BekleyenKayit, 'dosya'> {
  if (typeof v !== 'object' || v === null) return false
  const b = v as Record<string, unknown>
  if (typeof b.hedef !== 'string' || typeof b.ad !== 'string' || typeof b.eklendi !== 'string') return false
  if (b.ekler !== undefined && (!Array.isArray(b.ekler) || !b.ekler.every(ekGecerliMi))) return false
  try {
    hedefParcalari(b.hedef)
  } catch {
    return false
  }
  return kayitBicimHatasi(b.kayit) === null
}

// Bekleyen kayıtları eklenme sırasıyla listeler. Klasör yoksa liste boştur.
export async function bekleyenleriListele(bekleyenKlasoru: string): Promise<{ bekleyenler: BekleyenKayit[]; bozuklar: string[] }> {
  const bekleyenler: BekleyenKayit[] = []
  const bozuklar: string[] = []
  for (const dosya of (await klasorAdlari(bekleyenKlasoru)).filter((a) => BEKLEYEN_KALIBI.test(a)).sort()) {
    try {
      const v: unknown = JSON.parse(await readFile(join(bekleyenKlasoru, dosya), 'utf8'))
      if (bekleyenGecerliMi(v)) bekleyenler.push({ dosya, hedef: v.hedef, ad: v.ad, kayit: v.kayit, eklendi: v.eklendi, ...(v.ekler !== undefined && v.ekler.length > 0 ? { ekler: v.ekler } : {}) })
      else bozuklar.push(dosya)
    } catch {
      bozuklar.push(dosya)
    }
  }
  return { bekleyenler, bozuklar }
}

// Bellekte bekleyen kayıt (F2-23a): bekleyen\ klasörüne yazılamadı.
export interface BellektekiKayit {
  hedef: string
  ad: string
  kayit: Kayit
  eklendi: string // ISO 8601; klasöre yazılınca dosya adının tarihi bu olur (eklenme sırası korunur)
  ekler?: EkKayit[] // F2-24 (MIM-53): aynı birimin ek kayıtları
}

// F2-24 (MIM-53): Bir bekleyen birimin bütün kayıtları (ana kayıt ve ekleri), sırayla.
export function birimKayitlari(b: { ad: string; kayit: Kayit; ekler?: EkKayit[] }): EkKayit[] {
  return [{ ad: b.ad, kayit: b.kayit }, ...(b.ekler ?? [])]
}

const bellek = new Map<string, BellektekiKayit[]>() // bekleyen klasörü → bellekteki kayıtlar (eklenme sırasıyla)
const bellekZinciri = new Map<string, Promise<unknown>>()

// Bellekte bekleyen kayıtlar (kopya).
export function bellektekiBekleyenler(bekleyenKlasoru: string): BellektekiKayit[] {
  return structuredClone(bellek.get(resolve(bekleyenKlasoru)) ?? [])
}

async function dosyayaYaz(bekleyenKlasoru: string, b: BellektekiKayit, ayar: BekleyenAyarlari): Promise<void> {
  await mkdir(bekleyenKlasoru, { recursive: true })
  await yerelDosyaYaz(join(bekleyenKlasoru, bekleyenDosyaAdi(new Date(b.eklendi))), JSON.stringify(b), ayar)
}

// Aynı bekleyen klasörünün bellek işleri sırayla çalışır: bellekteki liste yalnızca bu işlerin içinde değişir.
function bellekIsi<T>(k: string, is: () => Promise<T>): Promise<T> {
  const bu = (bellekZinciri.get(k) ?? Promise.resolve()).then(is, is)
  bellekZinciri.set(k, bu.catch(() => undefined))
  return bu
}

// Listedeki kayıtları baştan başlayarak klasöre yazar; bir kayıt listeden yalnızca klasöre yazıldıktan sonra çıkar
// (her kayıt bir kez yazılır). İlk hatada durur (sıra korunur) ve hata kodunu döndürür; hepsi yazıldıysa null.
async function listeyiYaz(bekleyenKlasoru: string, liste: BellektekiKayit[], ayar: BekleyenAyarlari): Promise<string | null> {
  while (liste.length > 0) {
    try {
      await dosyayaYaz(bekleyenKlasoru, liste[0], ayar)
    } catch (e) {
      const kod = hataKodu(e)
      if (kod === undefined) throw e
      return kod // disk hâlâ yazılamıyor: bellekte kalır
    }
    liste.shift()
  }
  return null
}

// Bellekteki kayıtları eklenme sırasıyla bekleyen\ klasörüne yazar; ilk hatada durur ve hata kodunu döndürür (hepsi
// yazıldıysa ya da bellek boşsa null). MIM-44: Program bellekte kayıt varken her düzenli denetimde (ağ olmasa da) çağırır.
export function bellektekileriKlasoreYaz(bekleyenKlasoru: string, ayar: Pick<BekleyenAyarlari, 'yerelYazici'> = {}): Promise<string | null> {
  return bellektekileriYaz(bekleyenKlasoru, ayar)
}

function bellektekileriYaz(bekleyenKlasoru: string, ayar: BekleyenAyarlari): Promise<string | null> {
  const k = resolve(bekleyenKlasoru)
  return bellekIsi(k, async () => {
    const liste = bellek.get(k)
    if (liste === undefined) return null
    const hata = await listeyiYaz(bekleyenKlasoru, liste, ayar)
    if (liste.length === 0) bellek.delete(k)
    return hata
  })
}

// Kaydı bekletir. Kayıt önce bellekteki listenin sonuna eklenir (klasöre yazılana kadar bellekte görünür), sonra liste
// eklenme sırasıyla klasöre yazılır. Kayıt klasöre yazıldıysa "bekliyor", yazılamadıysa (ya da önündeki bir kayıt
// yazılamadığı için sırası gelmediyse) "bellekte" döner.
async function beklet(bekleyenKlasoru: string, hedef: string, kayit: Kayit, ayar: BekleyenAyarlari, hata: string): Promise<KayitYazmaSonucu> {
  const verilen = ayar.ad !== undefined && adlaEkUret(ayar.ad, kayit) !== undefined ? ayar.ad : undefined
  const ekler = [...(ayar.ekler ?? []), ...((await ayar.bekletmeEkleri?.()) ?? [])]
  for (const e of ekler) kayitMetni(e.kayit) // biçim geçersizse hata verir; birim bekletilmez
  const b: BellektekiKayit = { hedef, ad: verilen ?? kayitAdiUret(kayit.bolum, kayit.n), kayit, eklendi: (ayar.tarih ?? new Date()).toISOString(), ...(ekler.length > 0 ? { ekler } : {}) }
  const k = resolve(bekleyenKlasoru)
  return bellekIsi(k, async (): Promise<KayitYazmaSonucu> => {
    let liste = bellek.get(k)
    if (liste === undefined) bellek.set(k, (liste = []))
    liste.push(b)
    let yerelHata: string | null
    try {
      yerelHata = await listeyiYaz(bekleyenKlasoru, liste, ayar)
    } catch (e) {
      const i = liste.indexOf(b) // beklenmeyen (kodsuz) hata: bu kayıt saklanmadı sayılır
      if (i >= 0) liste.splice(i, 1)
      throw e
    } finally {
      if (liste.length === 0) bellek.delete(k)
    }
    if (!liste.includes(b)) return { durum: 'bekliyor', ad: b.ad, hata }
    return { durum: 'bellekte', ad: b.ad, hata: yerelHata ?? 'bilinmeyen hata' }
  })
}

// Dayanakları kalıcı eşleşmeye göre ağdaki adlara çevirir; hâlâ bekleyen bir ada dayanıyorsa bekliyor: true.
// F2-24 (MIM-52): Ağdaki ad bekleyen adla aynı olabilir; eşleşmesi olan dayanak ağa geçmiştir, beklemez.
function dayanakCevir(hedef: string, dayanak: string[], eslesmeler: Map<string, string>, bekleyenAdlar: Set<string>): { dayanak: string[]; bekliyor: boolean } {
  let bekliyor = false
  const cevrilmis = dayanak.map((d) => {
    const agAdi = eslesmeler.get(anahtar(hedef, d))
    if (agAdi !== undefined) return agAdi
    if (bekleyenAdlar.has(anahtar(hedef, d))) bekliyor = true
    return d
  })
  return { dayanak: cevrilmis, bekliyor }
}

// Kaydı ağa yazar; ağa yazma bir dosya sistemi hatasıyla başarısız olursa bekleyen\ klasörüne yazar. Dayanağı ağa
// geçmiş bir bekleyen kaydın eski adıysa ağdaki adla yazılır; dayanağı hâlâ bekliyorsa kayıt ağa yazılmaz, bekler.
// F2-23a: bekleyen\ klasörüne de yazılamazsa kayıt bellekte bekler ve "bellekte" döner (yeniden denenir). bekleyen\
// klasörü okunamazsa da kayıt bekletilir (MIM-44). Yalnızca beklenmeyen (kodsuz) hatalar fırlatılır.
export async function kayitYazVeyaBeklet(kok: string, hedef: string, kayit: Kayit, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<KayitYazmaSonucu> {
  const parcalar = hedefParcalari(hedef)
  kayitMetni(kayit) // biçim geçersizse burada hata verir; bekletilmez
  // F1-22: Bakım açıksa hiçbir yere yazılmaz. Bakım durumu bilinmiyorsa (bakım kaydı bir dosya ya da ağ hatası yüzünden
  // okunamadı) ağa yazılmaz, kayıt bekletilir (hata: bakım kaydını okurken alınan kod).
  let bakimBilinmiyor: string | null = null
  if (ayar.bakimKoku !== undefined) {
    const d = await bakimDurumu(ayar.bakimKoku)
    if (d.durum === 'açık') return BAKIM_MODU
    if (d.durum === 'bilinmiyor') bakimBilinmiyor = d.hata
  }
  // Önce bekleyen listesi, sonra eşleşmeler okunur (KARARLAR 21.12.2026 10:38). Gönderim bir kaydı ağa yazınca önce
  // eşleşmesini yazar, sonra bekleyen dosyasını siler. Bu sırayla okununca gönderim aradaki herhangi bir anda olursa da
  // eski ad ya bekleyen listesinde ya da eşleşmelerde görülür; kayıt ağda bulunmayan bir ada dayanarak yazılmaz.
  // F2-23a: Okuma sırası bellek → bekleyen listesi → eşleşmeler. Bir kayıt bellekten çıkmadan önce klasöre, klasörden
  // silinmeden önce eşleşmesi yazıldığı için geçiş aradaki herhangi bir anda olursa da ad üçünden birinde görülür.
  // MIM-44: bekleyen\ klasörü okunamazsa (ör. yerel disk) dayanağın durumu bilinemez; kayıt ağa yazılmaz, bekletilir
  // (klasöre de yazılamazsa bellekte bekler). Dayanak gönderimde eşleşmeye göre çevrilir.
  const bellektekiler = bellektekiBekleyenler(bekleyenKlasoru)
  let bekleyenAdlar: Set<string>
  let eslesmeler: Map<string, string>
  try {
    bekleyenAdlar = new Set((await bekleyenleriListele(bekleyenKlasoru)).bekleyenler.flatMap((b) => birimKayitlari(b).map((x) => anahtar(b.hedef, x.ad))))
    eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru)
  } catch (e) {
    const kod = hataKodu(e)
    if (kod === undefined) throw e
    return beklet(bekleyenKlasoru, hedef, kayit, ayar, kod)
  }
  for (const b of bellektekiler) for (const x of birimKayitlari(b)) bekleyenAdlar.add(anahtar(b.hedef, x.ad))
  const c = dayanakCevir(hedef, kayit.dayanak, eslesmeler, bekleyenAdlar)
  const yazilacak: Kayit = { ...kayit, dayanak: c.dayanak }
  if (c.bekliyor) return beklet(bekleyenKlasoru, hedef, yazilacak, ayar, 'DAYANAK_BEKLIYOR')
  if (bakimBilinmiyor !== null) return beklet(bekleyenKlasoru, hedef, yazilacak, ayar, bakimBilinmiyor)
  try {
    return { durum: 'yazıldı', ad: await kayitYaz(join(kok, ...parcalar), yazilacak, { ...ayar, ekUret: adlaEkUret(ayar.ad, yazilacak) ?? ayar.ekUret }) }
  } catch (e) {
    const kod = hataKodu(e)
    if (kod === undefined) throw e
    return beklet(bekleyenKlasoru, hedef, yazilacak, ayar, kod)
  }
}

// F2-24: Kaydı ağa yazmayı denemeden bekletir (ör. program kapanırken bellekteki değişiklik ya da bekleyen bir veri
// kaydının geçmiş kaydı). Biçimi geçersiz kayıt bekletilmez, hata verir. bakimKoku verilmişse bakım açıkken hiçbir
// yere yazılmaz (kayitYazVeyaBeklet ile aynı kural). Dayanak gönderimde eşleşmeye göre çevrilir.
export async function kaydiBeklet(hedef: string, kayit: Kayit, bekleyenKlasoru: string, neden: string, ayar: BekleyenAyarlari = {}): Promise<KayitYazmaSonucu> {
  hedefParcalari(hedef)
  kayitMetni(kayit)
  if (ayar.bakimKoku !== undefined && (await bakimDurumu(ayar.bakimKoku)).durum === 'açık') return BAKIM_MODU
  return beklet(bekleyenKlasoru, hedef, kayit, ayar, neden)
}

// F2-24: Bekleyen bir geçmiş kaydının (gecmis_<yıl>) girişleri, değişikliği yapan veri kaydını bekleyen adıyla anar.
// Gönderimde o veri kaydı ağa geçtiyse girişlerin kayıt adı (ve girişin kimliğindeki ad) ağdaki adla değiştirilir;
// böylece ağdaki geçmiş, ağdaki kayıtları anar. Çeviri eşleşmeye göre yapıldığı için her gönderimde aynı sonucu verir.
const GECMIS_BOLUMU = /^gecmis_\d+$/
function gecmisAdlariniCevir(hedef: string, kayit: Kayit, eslesmeler: Map<string, string>): Kayit {
  const v = kayit.veri as { girisler?: unknown } | null
  if (!GECMIS_BOLUMU.test(kayit.bolum) || typeof v !== 'object' || v === null || !Array.isArray(v.girisler)) return kayit
  let degisti = false
  const girisler = v.girisler.map((g: unknown) => {
    if (typeof g !== 'object' || g === null) return g
    const x = g as Record<string, unknown>
    if (typeof x.kayit !== 'string') return g
    const agAdi = eslesmeler.get(anahtar(hedef, x.kayit))
    if (agAdi === undefined) return g
    degisti = true
    const onek = `${x.kayit}|`
    const kimlik = typeof x.kimlik === 'string' && x.kimlik.startsWith(onek) ? `${agAdi}|${x.kimlik.slice(onek.length)}` : x.kimlik
    return { ...x, kayit: agAdi, kimlik }
  })
  return degisti ? { ...kayit, veri: { ...v, girisler } } : kayit
}

export interface GonderilenKayit {
  bekleyenAd: string
  agAdi: string // ağdaki adı
  kayit: Kayit // ağdaki içeriği
  hedef: string
  cakismaVar: boolean | null // yazdıktan sonra bölümde birleştirilmemiş dal ucu var (okunamadıysa null)
  zatenVardi: boolean // aynı kayıt ağda zaten vardı (önceki gönderimde yazılıp yerelden silinememiş)
  yereldenSilindi: boolean // bekleyen dosyası silinemediyse false (sonraki gönderimde ikinci kez yazılmaz)
}

export interface GonderimSonucu {
  gonderilenler: GonderilenKayit[]
  bekleyenler: { bekleyenAd: string; hedef: string; neden: string }[] // hâlâ bekleyenler (neden: hata kodu ya da açıklama)
  guncellemeGerekiyor: GuncellemeGerekiyor[] // F1-13: bölüm programdan yeni şemalı olduğu için bekleyenler
  bozuklar: string[] // bozuk bekleyen dosyaları (gönderilmedi, silinmedi)
  bakimModu?: true // F1-22: bakım açık (bakimKoku verildiyse); hiçbir kayıt gönderilmedi
  bakimBilinmiyor?: string // F1-22: bakım kaydı okunamadı (hata kodu); hiçbir kayıt gönderilmedi
}

const gonderimZinciri = new Map<string, Promise<unknown>>()

// Bekleyen kayıtları ağa gönderir. Aynı programda aynı bekleyen\ klasörünün gönderimleri sırayla çalışır.
export function bekleyenleriGonder(kok: string, bekleyenKlasoru: string, ayar: BekleyenAyarlari = {}): Promise<GonderimSonucu> {
  const k = resolve(bekleyenKlasoru)
  const onceki = gonderimZinciri.get(k) ?? Promise.resolve()
  const bu = onceki.then(
    () => gonder(kok, bekleyenKlasoru, ayar),
    () => gonder(kok, bekleyenKlasoru, ayar)
  )
  const kuyrukta = bu.then(
    () => undefined,
    () => undefined
  )
  gonderimZinciri.set(k, kuyrukta)
  void kuyrukta.then(() => {
    if (gonderimZinciri.get(k) === kuyrukta) gonderimZinciri.delete(k)
  })
  return bu
}

async function gonder(kok: string, bekleyenKlasoru: string, ayar: BekleyenAyarlari): Promise<GonderimSonucu> {
  // F2-23a: Önce bellekteki kayıtlar klasöre yazılmaya çalışılır, sonra 0 baytlık dosyalar silinir.
  await bellektekileriYaz(bekleyenKlasoru, ayar)
  await bosBekleyenDosyalariniSil(bekleyenKlasoru)
  const { bekleyenler, bozuklar } = await bekleyenleriListele(bekleyenKlasoru)
  const eslesmeler = await bekleyenEslesmeleri(bekleyenKlasoru)
  const sonuc: GonderimSonucu = { gonderilenler: [], bekleyenler: [], guncellemeGerekiyor: [], bozuklar }
  // F1-22: Bakım açıksa ya da durumu bilinmiyorsa (bakım kaydı okunamadı) hiçbir kayıt gönderilmez, hepsi bekler.
  if (ayar.bakimKoku !== undefined) {
    const d = await bakimDurumu(ayar.bakimKoku)
    if (d.durum === 'açık') {
      for (const b of bekleyenler) sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'bakım modu' })
      return { ...sonuc, bakimModu: true }
    }
    if (d.durum === 'bilinmiyor') {
      for (const b of bekleyenler) sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: `bakım durumu bilinmiyor: ${d.hata}` })
      return { ...sonuc, bakimBilinmiyor: d.hata }
    }
  }
  const kalanAdlar = new Set(bekleyenler.flatMap((b) => birimKayitlari(b).map((x) => anahtar(b.hedef, x.ad))))
  const hataliHedefler = new Map<string, string>() // bu gönderimde ağ hatası alınan hedef → hata kodu
  for (const b of bekleyenler) {
    const hedefHatasi = hataliHedefler.get(b.hedef)
    if (hedefHatasi !== undefined) {
      sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: hedefHatasi })
      continue
    }
    // F2-24 (MIM-53): Birimin kayıtları (ana kayıt ve ekleri) sırayla gönderilir; dosya ancak hepsi ağa geçince silinir.
    // Arada kesilirse sonraki gönderim ağa geçmiş olanları ağda bulur (içerik aynı) ve ikinci kez yazmaz.
    const birim = birimKayitlari(b)
    const gonderilenler: { x: EkKayit; agAdi: string; kayit: Kayit; zatenVardi: boolean; klasor: string; bolum: string }[] = []
    let durdu = false
    for (const x of birim) {
      const kalanlarBaskasi = new Set([...kalanAdlar].filter((a) => a !== anahtar(b.hedef, x.ad)))
      const c = dayanakCevir(b.hedef, x.kayit.dayanak, eslesmeler, kalanlarBaskasi)
      if (c.bekliyor) {
        sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'dayanağı hâlâ bekliyor' })
        durdu = true
        break
      }
      const kayit: Kayit = gecmisAdlariniCevir(b.hedef, { ...x.kayit, dayanak: c.dayanak }, eslesmeler)
      const klasor = join(kok, ...hedefParcalari(b.hedef))
      let agAdi: string
      let zatenVardi: boolean
      try {
        const s = await bolumuOku(klasor, kayit.bolum)
        const guncelleme = semaDenetimi(s, ayar.programSemasi)
        if (guncelleme !== null) {
          sonuc.guncellemeGerekiyor.push(guncelleme)
          sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: 'güncelleme gerekiyor' })
          durdu = true
          break
        }
        const varOlan = [...s.kayitlar.values()].find((o) => isDeepStrictEqual(o.kayit, kayit))
        agAdi = varOlan?.ad ?? (await kayitYaz(klasor, kayit, { ...ayar, ekUret: adlaEkUret(x.ad, kayit) ?? ayar.ekUret })) // önce bekleyen adıyla (MIM-52)
        zatenVardi = varOlan !== undefined
      } catch (e) {
        const kod = hataKodu(e)
        if (kod === undefined) throw e
        hataliHedefler.set(b.hedef, kod) // bu projenin sonraki kayıtları bekler; öteki projeler gönderilir
        sonuc.bekleyenler.push({ bekleyenAd: b.ad, hedef: b.hedef, neden: kod })
        durdu = true
        break
      }
      // Ağa yazıldı. Önce kalıcı eşleşme yazılır, sonra (birimin hepsi geçince) bekleyen dosyası silinir: arada kapanırsa
      // sonraki gönderim aynı kaydı ağda bulur (zatenVardi) ve eşleşmeyi yeniden yazar.
      eslesmeler.set(anahtar(b.hedef, x.ad), agAdi)
      kalanAdlar.delete(anahtar(b.hedef, x.ad))
      await eslesmeYaz(bekleyenKlasoru, { hedef: b.hedef, bekleyenAd: x.ad, agAdi }, ayar)
      gonderilenler.push({ x, agAdi, kayit, zatenVardi, klasor, bolum: kayit.bolum })
    }
    if (durdu) continue
    let yereldenSilindi = true
    try {
      await rm(join(bekleyenKlasoru, b.dosya), { force: true })
    } catch {
      yereldenSilindi = false
    }
    for (const g of gonderilenler) {
      let cakismaVar: boolean | null = null
      try {
        cakismaVar = cakismalariBul(await bolumuOku(g.klasor, g.bolum)).dalUclari.length > 0
      } catch {
        // bilinmiyor: sonraki okumada görülür
      }
      sonuc.gonderilenler.push({ bekleyenAd: g.x.ad, agAdi: g.agAdi, kayit: g.kayit, hedef: b.hedef, cakismaVar, zatenVardi: g.zatenVardi, yereldenSilindi })
    }
  }
  return sonuc
}
