import { bakimDenetimi } from './bakimModu'
import { isDeepStrictEqual } from 'node:util'
import type { SecilmeyenDeger } from './birlestirme'
import { gecmisGosterimleri, yoldakiDeger, type GecmisGosterimi, type GosterimBaglami } from './gecmisGosterimi'
import { bolumuOku, type BolumOkumaSonucu } from './bolumOkuma'
import { cakismalariBul } from './cakismaBulma'
import { VERI_SEMA_SURUMU, type Kayit } from './kayitDosyasi'
import { kayitYaz, type KayitYazmaAyarlari } from './kayitYazma'
import { semaDenetimi, type GuncellemeGerekiyor } from './semaSurumu'

// F1-12: Değişiklik geçmişi (TASARIM.md "Kayıt kuralları" 5, "Faz 1 öncesi kararlar" 1 ve 6).
// Geçmiş, proje başına yıl başına ayrı bir bölümdür (gecmis_<yıl>, ör. gecmis_2026) ve diğer bölümlerle aynı yöntemle
// yazılır (kilitsiz, her kayıt yeni dosya). Bölümün verisi { girisler: GecmisGirisi[] } dir. Her veri kaydı için
// değişen alanların önceki ve yeni değeri ile tarih yazılır; kişi ya da bilgisayar kimliği yazılmaz.
// Çakışmada iki listenin birleşimi alınır, kullanıcıya soru sorulmaz (otomatik birleştirme kullanılmaz).
// Kullanıcı seçimiyle yapılan birleştirmede (F1-09) seçilmeyen değer de ayrı bir giriş olarak yazılır.

export interface GecmisGirisi {
  kimlik: string // girişin kimliği: kayıt adı ve alandan türetilir; birleşimde aynı giriş bir kez tutulur
  tarih: string // ISO 8601; girişin yılı bölümü belirler
  bolum: string // değişen veri bölümü (ör. genel)
  kayit: string // değişikliği yapan kayıt dosyasının adı
  alan: string // ör. "sorumlu.ad"
  onceki?: unknown // önceki değer (alan yoksa yazılmaz)
  yeni?: unknown // yeni değer (alan silindiyse yazılmaz)
  secilmeyen?: true // F1-09 seçiminde seçilmeyen değer: "yeni" seçilmeyen taraftaki değerdir, "onceki" ortak değerdir
  // F2-43a: Geçmiş sekmesinde görünecek satırlar, değişikliğin yapıldığı andaki adlarla (gecmisGosterimi.ts). Boş liste:
  // giriş ekranda ayrıca gösterilmez. Eski biçimdeki girişte yoktur.
  gosterim?: GecmisGosterimi[]
}

export interface GecmisVerisi {
  girisler: GecmisGirisi[]
}

export function gecmisBolumAdi(tarih: Date | string): string {
  const t = typeof tarih === 'string' ? new Date(tarih) : tarih
  return `gecmis_${t.getFullYear()}`
}

const alanDegeri = (veri: unknown, alan: string): unknown => yoldakiDeger(veri, alan.split('.'))

function giris(g: Omit<GecmisGirisi, 'onceki' | 'yeni'>, onceki: unknown, yeni: unknown): GecmisGirisi {
  const sonuc: GecmisGirisi = { ...g }
  if (sonuc.gosterim === undefined) delete sonuc.gosterim
  if (onceki !== undefined) sonuc.onceki = onceki
  if (yeni !== undefined) sonuc.yeni = yeni
  return sonuc
}

// Bir veri kaydının geçmiş girişleri: kaydın "degisenAlanlar" listesindeki her alan için önceki (dayanağın verisi) ve
// yeni değer. Seçimle birleştirmede seçilmeyen değerler ayrı girişler olarak eklenir. baglam (F2-43a): görünen adlar için
// öteki dosyalar ve birleşik kayıtta öteki dalın verisi.
export function gecmisGirisleriUret(
  kayitAdi: string,
  kayit: Kayit,
  oncekiVeri: unknown,
  secilmeyenler: SecilmeyenDeger[] = [],
  baglam: GosterimBaglami = {}
): GecmisGirisi[] {
  let g: Partial<ReturnType<typeof gecmisGosterimleri>> = {}
  try {
    g = gecmisGosterimleri(kayit.bolum, kayit.degisenAlanlar, oncekiVeri, kayit.veri, secilmeyenler, baglam)
  } catch {
    // beklenmeyen biçimde veri: kayıt durmasın, girişler gösterimsiz (eski biçimdeki gibi) yazılır
  }
  const ortak = { tarih: kayit.tarih, bolum: kayit.bolum, kayit: kayitAdi }
  const girisler = kayit.degisenAlanlar.map((alan) =>
    giris({ ...ortak, kimlik: `${kayitAdi}|${alan}`, alan, gosterim: g.alanlar?.get(alan) }, alanDegeri(oncekiVeri, alan), alanDegeri(kayit.veri, alan))
  )
  for (const s of secilmeyenler) {
    girisler.push(giris({ ...ortak, kimlik: `${kayitAdi}|${s.alan}|secilmeyen`, alan: s.alan, secilmeyen: true, gosterim: g.sorular?.get(s.alan) }, s.ortakDeger, s.deger))
  }
  return girisler
}

const siraliGirisler = (girisler: Iterable<GecmisGirisi>): GecmisGirisi[] =>
  [...girisler].sort((a, b) => (a.tarih < b.tarih ? -1 : a.tarih > b.tarih ? 1 : a.kimlik < b.kimlik ? -1 : a.kimlik > b.kimlik ? 1 : 0))

// İki ya da daha fazla listenin birleşimi; aynı kimlikli giriş bir kez tutulur.
export function gecmisBirlesimi(...listeler: GecmisGirisi[][]): GecmisGirisi[] {
  const harita = new Map<string, GecmisGirisi>()
  for (const liste of listeler) for (const g of liste) if (!harita.has(g.kimlik)) harita.set(g.kimlik, g)
  return siraliGirisler(harita.values())
}

const girisleriAl = (o: { kayit: Kayit } | undefined): GecmisGirisi[] => {
  const v = o?.kayit.veri as Partial<GecmisVerisi> | undefined
  return Array.isArray(v?.girisler) ? v.girisler : []
}

export interface GecmisAyarlari extends KayitYazmaAyarlari {
  tarih?: Date // yazılan geçmiş kayıtlarının tarihi (varsayılan şimdi)
  programSemasi?: number // testte değiştirilebilir (varsayılan VERI_SEMA_SURUMU)
}

export interface GecmisYazmaSonucu {
  yazilanlar: string[] // yazılan geçmiş kayıtlarının adları
  guncellemeGerekiyor: GuncellemeGerekiyor[] // F1-13: programdan yeni şemalı olduğu için yazılmayan geçmiş bölümleri
  bakimModu?: true // F1-22: bakım açık; hiçbir şey yazılmadı
}

// Geçmiş bölümündeki çakışmaları birleşimle çözer: esas ile her dal ucu için iki listenin birleşimini taşıyan, iki
// dayanaklı yeni bir kayıt yazar. Soru sorulmaz. Son okuma sonucunu döndürür. Bölüm programdan yeni şemalıysa (F1-13)
// hiçbir şey yazmaz.
// F1-22: Bakım açıksa birleştirme yazılmaz; okuma sonucu olduğu gibi döner.
// F2-66a: Aynı anda birleştiren iki iş (iki bölümün kaydı ya da iki bilgisayar) birbirinin birleşik kaydını dal olarak
// görür; ikisi de birleştirmeyi sürdürürse bu hiç bitmez ve klasör dolar. Bu yüzden iş, kendi birleşimini yazdıktan sonra
// kalan iki ucun içeriği aynıysa ya da yazdığı kayıt ağın listesinde henüz görünmüyorsa durur. Kaybolan giriş yoktur;
// kalan dal, geçmişe sonraki yazmada ya da proje açılınca birleşir.
export async function gecmisBolumunuBirlestir(klasor: string, bolum: string, ayar: GecmisAyarlari = {}): Promise<BolumOkumaSonucu> {
  if ((await bakimDenetimi(ayar)) !== null) return bolumuOku(klasor, bolum)
  let yazilan: string | null = null // bu işin yazdığı son birleşik kayıt
  for (let tur = 0; tur < 1000; tur++) {
    const s = await bolumuOku(klasor, bolum)
    const c = cakismalariBul(s)
    if (c.dalUclari.length === 0 || semaDenetimi(s, ayar.programSemasi) !== null) return s
    const esas = s.kayitlar.get(c.bagli[0])!
    const uc = s.kayitlar.get(c.dalUclari[0])!
    if (yazilan !== null && (!s.kayitlar.has(yazilan) || isDeepStrictEqual(girisleriAl(esas), girisleriAl(uc)))) return s
    const n = Math.max(...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
    const girisler = gecmisBirlesimi(girisleriAl(esas), girisleriAl(uc))
    yazilan = await kayitYaz(
      klasor,
      {
        sema: VERI_SEMA_SURUMU,
        bolum,
        n,
        dayanak: [esas.ad, uc.ad],
        tarih: (ayar.tarih ?? new Date()).toISOString(),
        veri: { girisler } satisfies GecmisVerisi,
        degisenAlanlar: isDeepStrictEqual(girisler, girisleriAl(esas)) ? [] : ['girisler']
      },
      ayar
    )
  }
  throw new Error(`Geçmiş bölümü birleştirilemedi: ${bolum}`)
}

// Girişleri yıllarına göre ilgili geçmiş bölümlerine yazar. Her bölümde önce çakışmalar birleşimle çözülür, sonra
// yeni girişler (zaten var olanlar hariç) esasın üzerine yeni bir kayıtla eklenir. Programdan yeni şemalı bir geçmiş
// bölümüne yazılmaz; o bölüm "güncelleme gerekiyor" listesinde döner (F1-13), diğer yılların bölümleri yazılır.
export async function gecmiseYaz(klasor: string, girisler: GecmisGirisi[], ayar: GecmisAyarlari = {}): Promise<GecmisYazmaSonucu> {
  if ((await bakimDenetimi(ayar)) !== null) return { yazilanlar: [], guncellemeGerekiyor: [], bakimModu: true }
  const yillara = new Map<string, GecmisGirisi[]>()
  for (const g of girisler) {
    const bolum = gecmisBolumAdi(g.tarih)
    yillara.set(bolum, [...(yillara.get(bolum) ?? []), g])
  }
  const yazilanlar: string[] = []
  const guncellemeGerekiyor: GuncellemeGerekiyor[] = []
  for (const [bolum, yeniler] of [...yillara.entries()].sort()) {
    const s = await gecmisBolumunuBirlestir(klasor, bolum, ayar)
    const guncelleme = semaDenetimi(s, ayar.programSemasi)
    if (guncelleme !== null) {
      guncellemeGerekiyor.push(guncelleme)
      continue
    }
    const eski = girisleriAl(s.esas ?? undefined)
    const tum = gecmisBirlesimi(eski, yeniler)
    if (tum.length === eski.length) continue // hepsi zaten var
    const n = Math.max(0, ...[...s.kayitlar.values()].map((o) => o.kayit.n)) + 1
    yazilanlar.push(
      await kayitYaz(
        klasor,
        {
          sema: VERI_SEMA_SURUMU,
          bolum,
          n,
          dayanak: s.esas === null ? [] : [s.esas.ad],
          tarih: (ayar.tarih ?? new Date()).toISOString(),
          veri: { girisler: tum } satisfies GecmisVerisi,
          degisenAlanlar: ['girisler']
        },
        ayar
      )
    )
  }
  return { yazilanlar, guncellemeGerekiyor }
}

// Bir bölümün geçmiş girişlerini okur (çakışan dalların girişleri de dahil: esas ve bütün dal uçlarının birleşimi).
export async function gecmisiOku(klasor: string, yil: number): Promise<GecmisGirisi[]> {
  return bolumunGirisleri(await bolumuOku(klasor, `gecmis_${yil}`))
}

// Aynısı, okunmuş bölümden (ör. yerel kopya üzerinden okunan bölüm; F2-43).
export function bolumunGirisleri(s: BolumOkumaSonucu): GecmisGirisi[] {
  const c = cakismalariBul(s)
  return gecmisBirlesimi(...[c.bagli[0], ...c.dalUclari].filter((x) => x !== undefined).map((ad) => girisleriAl(s.kayitlar.get(ad))))
}
