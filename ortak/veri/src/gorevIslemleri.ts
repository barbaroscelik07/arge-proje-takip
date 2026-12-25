import { tasi, type TasimaYonu } from './bilgiDuzenleme'
import { gecerliSure, gorevTarihHesaplari, gunEkle, gunSayimi, type GorevTarihHesabi } from './gorevHesaplari'
import { gorevEkle } from './gorevNumarasi'
import { gorevDurumu, GOREV_DURUMLARI, projeIlerlemesi, type GorevDurumu, type GrupIlerlemesi } from './ilerleme'
import { fazIlerlemeleri, milestoneHesabi, type FazIlerlemesi, type MilestoneAdimHesabi } from './milestoneHesabi'
import type { MilestoneTanimi } from './milestoneTanimi'
import { tabloDegeriGecerli } from './tabloAlanlari'
import type { ProjeGorevi, ProjeGorevleriVerisi } from './yeniProje'

// F2-39, F2-40, F2-41: Görevler ve Milestone sekmelerinin işlemleri ve ekrandaki görünümleri (TASARIM.md "Görevler,
// sürükleme, doküman ekleme ve geri alma ayrıntıları"). Tarih hesapları F2-17'nin, ilerlemeler F2-18'in, Milestone
// sonuçları F2-19'un işlevinden gelir.
export type GorevAlani = Exclude<keyof ProjeGorevi, 'no' | 'grup'>
export type GorevIslemi =
  | { tur: 'gorevAlani'; gorev: string; alan: GorevAlani; deger: unknown }
  | { tur: 'gorevEkle'; ad: string; grup: number }
  | { tur: 'gorevCogalt' | 'gorevSil'; gorev: string }
  | { tur: 'gorevTasi'; gorev: string; yon: TasimaYonu } // kendi grubunun içinde
export const GOREV_ISLEMLERI: readonly string[] = ['gorevAlani', 'gorevEkle', 'gorevCogalt', 'gorevSil', 'gorevTasi'] satisfies GorevIslemi['tur'][]

type Gorevler = Record<string, ProjeGorevi>
type Sonuc = { degisen: Record<string, unknown>; eklenen?: string } | { hata: string }

const TARIH_ALANLARI: readonly string[] = ['planlanan_baslangic', 'planlanan_bitis', 'gerceklesen_baslangic', 'gerceklesen_bitis'] satisfies GorevAlani[]
const nesne = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {})
const metin = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')
const tarihOku = (v: unknown): string | null => (typeof v === 'string' && v !== '' ? v : null)

// Görevler, ekrandaki sırayla: sıra listesindekiler önce, listede olmayanlar sonra (kimliğe göre).
export function siraliGorevler(veri: unknown): [string, ProjeGorevi][] {
  const v = nesne(veri)
  const gorevler = nesne(v.gorevler) as Gorevler
  const sira = Array.isArray(v.gorevSirasi) ? v.gorevSirasi.filter((k: string) => Object.hasOwn(gorevler, k)) : []
  return [...new Set<string>([...sira, ...Object.keys(gorevler).sort()])].filter((k) => typeof gorevler[k]?.no === 'number').map((k) => [k, gorevler[k]])
}

// Öncül olarak seçilince zinciri göreve geri döndürecek görevler: görevin kendisi ve öncül zinciri ona ulaşanlar.
function onculOlamaz(gorevler: Gorevler, gorev: string): string[] {
  const ulasir = (k: string): boolean => {
    const gorulen = new Set<string>()
    for (let x: string | null | undefined = k; typeof x === 'string' && Object.hasOwn(gorevler, x) && !gorulen.has(x); x = gorevler[x].oncul) {
      if (x === gorev) return true
      gorulen.add(x)
    }
    return false
  }
  return Object.keys(gorevler).filter(ulasir)
}

// Alanın yeni değeri; geçersizse undefined.
function alanDegeri(gorevler: Gorevler, gorev: string, alan: GorevAlani, deger: unknown): unknown {
  if (deger === null) return alan === 'ad' || alan === 'durum' ? undefined : null
  if (alan === 'durum') return (GOREV_DURUMLARI as readonly unknown[]).includes(deger) ? deger : undefined
  if (alan === 'sure') return typeof deger === 'number' && Number.isInteger(deger) && deger > 0 ? deger : undefined
  if (alan === 'oncul') return typeof deger === 'string' && Object.hasOwn(gorevler, deger) && !onculOlamaz(gorevler, gorev).includes(deger) ? deger : undefined
  if (TARIH_ALANLARI.includes(alan)) return tabloDegeriGecerli('hedef_bitis_tarihi', deger) ? deger : undefined
  if (alan === 'ad' || alan === 'sorumlu') return metin(deger) || undefined
  return alan === 'aciklama' && typeof deger === 'string' && deger.trim() !== '' ? deger.trimEnd() : undefined
}

// Durum ile gerçekleşen tarihlerin ilişkisi (aynı bölüm 2 ve 3).
function alaniYaz(g: ProjeGorevi, alan: GorevAlani, deger: unknown): ProjeGorevi {
  const eski = gorevDurumu(g)
  const yeni = { ...g, [alan]: deger } as ProjeGorevi
  if (alan === 'gerceklesen_bitis' && deger !== null && eski !== 'Uygulanamaz') yeni.durum = 'Tamamlandı'
  if (alan === 'gerceklesen_baslangic' && deger !== null && eski === 'Başlamadı') yeni.durum = 'Devam ediyor'
  if (alan === 'durum' && eski === 'Tamamlandı' && deger !== 'Tamamlandı' && deger !== 'Uygulanamaz' && yeni.gerceklesen_bitis != null) yeni.gerceklesen_bitis = null
  return yeni
}

// F3-20c: Planlanan başlangıç, süre ve bitiş birbirine bağlıdır (TASARIM.md "Hesaplar"). Elle yazılan
// bitiş kayıtta durur. Başlangıcı öncülden gelen görevde süre boşsa yalnızca bitiş yazılır (süre gösterilir, kaydedilmez).
export const BITIS_BASLANGICTAN_ONCE = 'BITIS_BASLANGICTAN_ONCE'
const PLAN_ALANLARI = ['planlanan_baslangic', 'sure', 'planlanan_bitis'] as const satisfies readonly GorevAlani[]
type PlanAlani = (typeof PLAN_ALANLARI)[number]
type PlanDegisikligi = Partial<Record<PlanAlani, string | number | null>>
const planAlaniMi = (alan: GorevAlani): alan is PlanAlani => (PLAN_ALANLARI as readonly string[]).includes(alan)
const sakliSure = (g: ProjeGorevi): number | null => (gecerliSure(g.sure) ? g.sure : null)

// Değişen alanla birlikte yazılacak alanlar; bitiş başlangıçtan önceye düşüyorsa null. h: görevin değişiklikten önceki hesabı.
function planDegisikligi(g: ProjeGorevi, h: GorevTarihHesabi, oncuBaslangici: string | null, alan: PlanAlani, deger: unknown): PlanDegisikligi | null {
  const elle = tarihOku(g.planlanan_baslangic) !== null
  const bitis = tarihOku(g.planlanan_bitis)
  if (alan === 'sure') {
    const sure = deger as number | null
    return h.planlananBaslangic === null ? { sure } : { sure, planlanan_bitis: null }
  }
  if (alan === 'planlanan_bitis') {
    if (h.planlananBaslangic === null) return { planlanan_bitis: deger as string | null }
    if (deger === null) return { sure: null, planlanan_bitis: null }
    const sure = gunSayimi(h.planlananBaslangic, deger as string)
    if (sure === null) return null
    return elle || sakliSure(g) !== null ? { sure, planlanan_bitis: deger as string } : { planlanan_bitis: deger as string }
  }
  // Başlangıç: süre aynı kalır, bitiş kayar. Yalnızca bitiş yazılıysa bitiş kalır, süre iki tarihten bulunur.
  const sure = elle || sakliSure(g) !== null ? (h.planlananSure ?? sakliSure(g)) : null
  if (deger === null) return { planlanan_baslangic: null, ...(oncuBaslangici === null || sure === null ? {} : { sure, planlanan_bitis: null }) }
  const baslangic = deger as string
  if (sure !== null) return { planlanan_baslangic: baslangic, sure, ...(bitis === null ? {} : { planlanan_bitis: gunEkle(baslangic, sure - 1) }) }
  if (bitis === null) return { planlanan_baslangic: baslangic }
  const yeni = gunSayimi(baslangic, bitis)
  return yeni === null ? null : { planlanan_baslangic: baslangic, sure: yeni }
}

// Öncülden gelen başlangıcı bu işlemle değişen ya da ilk kez oluşan görevlerde süre aynı kalır, bitiş kayar: elle yazılmış
// bitiş hesaba bırakılır. Süresi boş, yalnızca bitişi yazılı görevin kaydı değişmez. Kayma zincir boyunca sürebilir.
function kayanlariYaz(gorevler: Gorevler, once: Record<string, GorevTarihHesabi>): void {
  for (;;) {
    const simdi = gorevTarihHesaplari({ gorevler })
    const kayan = Object.keys(gorevler).filter((k) => {
      const g = gorevler[k]
      const baslangic = simdi[k].planlananBaslangic
      return baslangic !== null && tarihOku(g.planlanan_baslangic) === null && baslangic !== once[k]?.planlananBaslangic && sakliSure(g) !== null && tarihOku(g.planlanan_bitis) !== null
    })
    if (kayan.length === 0) return
    for (const k of kayan) gorevler[k] = { ...gorevler[k], sure: once[k]?.planlananSure ?? sakliSure(gorevler[k]), planlanan_bitis: null }
  }
}

export function gorevIslemi(dosyalar: Record<string, unknown>, islem: GorevIslemi): Sonuc {
  const veri = structuredClone(dosyalar.gorevler) as ProjeGorevleriVerisi | undefined
  if (veri === undefined || typeof veri.gorevler !== 'object' || !Array.isArray(veri.gorevSirasi)) return { hata: 'DOSYA_YOK' }
  const sirali = siraliGorevler(veri)
  veri.gorevSirasi = sirali.map(([k]) => k)
  const sonuc = (v: ProjeGorevleriVerisi = veri, eklenen?: string): Sonuc => ({ degisen: { gorevler: v }, ...(eklenen === undefined ? {} : { eklenen }) })
  if (islem.tur === 'gorevEkle') {
    const ad = metin(islem.ad)
    if (ad === '') return { hata: 'GECERSIZ_AD' }
    if (!Object.values(veri.gruplar).some((g) => g.no === islem.grup)) return { hata: 'GRUP_YOK' }
    const s = gorevEkle(veri, { ad, grup: islem.grup })
    return sonuc(s.veri, s.kimlik)
  }
  const { gorevler } = veri
  const g = Object.hasOwn(gorevler, islem.gorev) ? gorevler[islem.gorev] : undefined
  if (g === undefined) return { hata: 'GOREV_YOK' }
  switch (islem.tur) {
    case 'gorevAlani': {
      const deger = alanDegeri(gorevler, islem.gorev, islem.alan, islem.deger)
      if (deger === undefined) return { hata: 'GECERSIZ_DEGER' }
      const { alan, gorev } = islem
      if (!planAlaniMi(alan) && alan !== 'oncul') {
        gorevler[gorev] = alaniYaz(g, alan, deger)
        return sonuc()
      }
      const once = gorevTarihHesaplari(veri)
      if (planAlaniMi(alan)) {
        const oncuBaslangici = gorevTarihHesaplari({ gorevler: { ...gorevler, [gorev]: { ...g, planlanan_baslangic: null } } })[gorev].planlananBaslangic
        const plan = planDegisikligi(g, once[gorev], oncuBaslangici, alan, deger)
        if (plan === null) return { hata: BITIS_BASLANGICTAN_ONCE }
        // Değişmeyen bağlı alan yazılmaz: boş alan boş kalır.
        gorevler[gorev] = { ...g, ...Object.fromEntries(Object.entries(plan).filter(([a, d]) => a === alan || (g[a as PlanAlani] ?? null) !== d)) }
      } else gorevler[gorev] = alaniYaz(g, alan, deger)
      kayanlariYaz(gorevler, once)
      return sonuc()
    }
    case 'gorevCogalt': {
      const { ad, grup, sorumlu, aciklama } = g
      const sure = gorevTarihHesaplari(veri)[islem.gorev].planlananSure
      const s = gorevEkle(veri, { ad, grup, ...(sorumlu == null ? {} : { sorumlu }), ...(sure == null ? {} : { sure }), ...(aciklama == null ? {} : { aciklama }) }, islem.gorev)
      return sonuc(s.veri, s.kimlik)
    }
    case 'gorevTasi': {
      // Grubun görevleri sıradaki kendi yerlerini aralarında paylaşır; öteki grupların görevleri yerinde kalır.
      const grup = sirali.filter(([, x]) => x.grup === g.grup).map(([k]) => k)
      const yeni = tasi(grup, islem.gorev, islem.yon)
      if (yeni === null) return { hata: 'TASINAMAZ' }
      veri.gorevSirasi = veri.gorevSirasi.map((k) => (grup.includes(k) ? yeni.shift()! : k))
      return sonuc()
    }
    case 'gorevSil': {
      // Öncülü silinen görevlerin son hesaplanan başlangıcı elle girilmiş gibi kalır (aynı bölüm 6).
      const hesap = gorevTarihHesaplari(veri)
      for (const [k, x] of Object.entries(gorevler)) {
        if (x.oncul === islem.gorev) gorevler[k] = { ...x, oncul: null, planlanan_baslangic: x.planlanan_baslangic ?? hesap[k].planlananBaslangic }
      }
      delete gorevler[islem.gorev]
      veri.gorevSirasi = veri.gorevSirasi.filter((k) => k !== islem.gorev)
      return sonuc()
    }
  }
}

// ---- Ekrandaki görünümler ----

export interface HesaplananTarih {
  tarih: string | null
  hesaplandi: boolean // öncülden ya da süreden hesaplandı; elle girilmedi
}

export interface KartGorevi {
  kimlik: string
  no: number
  ad: string
  durum: GorevDurumu
  sorumlu: string | null
  aciklama: string | null
  planlananBaslangic: HesaplananTarih
  sure: number | null // tarihlerle tutmuyorsa tarihlerden (F3-20c)
  planlananBitis: HesaplananTarih
  gerceklesenBaslangic: string | null
  gerceklesenBitis: string | null
  sapma: number | null
  gecikmeli: boolean // tamamlanmamış uygulanabilir görev ve planlanan bitişi bugünden önce
  oncul: string | null
  onculOlamaz: string[] // öncül olarak seçilemeyecek görevler
  milestonelar: string[] // görevin bağlı olduğu Milestone adımlarının adları
  ardillar: number // bu görevi öncül olarak gösteren görev sayısı
}

export interface GorevlerSekmesi {
  durumlar: readonly GorevDurumu[]
  gruplar: (Omit<GrupIlerlemesi, 'oran'> & { gorevler: KartGorevi[] })[]
}

export interface MilestoneSekmesi {
  fazlar: (FazIlerlemesi & { adimlar: (Omit<MilestoneAdimHesabi, 'gorevler'> & { gorevler: { no: number; uygulanamaz: boolean }[] })[] })[]
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null
  eslestirilmemis: number
}


function kartGorevi(gorevler: Gorevler, kimlik: string, h: GorevTarihHesabi, tanim: MilestoneTanimi | null, bugun: string): KartGorevi {
  const g = gorevler[kimlik]
  const durum = gorevDurumu(g)
  return {
    kimlik,
    no: g.no,
    ad: g.ad,
    durum,
    sorumlu: metin(g.sorumlu) || null,
    aciklama: metin(g.aciklama) || null,
    planlananBaslangic: { tarih: h.planlananBaslangic, hesaplandi: h.planlananBaslangic !== null && tarihOku(g.planlanan_baslangic) === null },
    sure: h.planlananSure,
    planlananBitis: { tarih: h.planlananBitis, hesaplandi: h.planlananBitis !== null && tarihOku(g.planlanan_bitis) === null },
    gerceklesenBaslangic: tarihOku(g.gerceklesen_baslangic),
    gerceklesenBitis: tarihOku(g.gerceklesen_bitis),
    sapma: h.sapma,
    gecikmeli: durum !== 'Tamamlandı' && durum !== 'Uygulanamaz' && h.planlananBitis !== null && h.planlananBitis < bugun,
    oncul: typeof g.oncul === 'string' && Object.hasOwn(gorevler, g.oncul) ? g.oncul : null,
    onculOlamaz: onculOlamaz(gorevler, kimlik),
    milestonelar: (tanim?.adimlar ?? []).filter((a) => a.gorevler.includes(g.no)).map((a) => a.ad),
    ardillar: Object.values(gorevler).filter((x) => x?.oncul === kimlik).length
  }
}

// bugun: "YYYY-AA-GG". tanim: Milestone tanımı; okunamadıysa null (bağlı adımlar boş kalır).
export function gorevlerSekmesi(veri: unknown, tanim: MilestoneTanimi | null, bugun: string): GorevlerSekmesi {
  const v = veri as Partial<ProjeGorevleriVerisi> | undefined
  const sirali = siraliGorevler(v)
  const gorevler = Object.fromEntries(sirali)
  const hesaplar = gorevTarihHesaplari({ gorevler })
  return {
    durumlar: GOREV_DURUMLARI,
    gruplar: projeIlerlemesi(v).gruplar.map(({ oran: _, ...g }) => ({ ...g, gorevler: sirali.filter(([, x]) => x.grup === g.no).map(([k]) => kartGorevi(gorevler, k, hesaplar[k], tanim, bugun)) }))
  }
}

// Milestone tanımı okunamadıysa null. Adımın görevleri: tanımda bağlı olanlardan projede bulunanlar.
export function milestoneSekmesi(veri: unknown, tanim: MilestoneTanimi | null, bugun: string): MilestoneSekmesi | null {
  if (tanim === null) return null
  const h = milestoneHesabi(tanim, veri as Partial<ProjeGorevleriVerisi> | undefined, bugun)
  const uygulanamaz = new Map(siraliGorevler(veri).map(([, g]) => [g.no, gorevDurumu(g) === 'Uygulanamaz']))
  return {
    fazlar: fazIlerlemeleri(tanim, h).map((f) => ({
      ...f,
      adimlar: h.adimlar.filter((a) => a.faz === f.no).map((a) => ({ ...a, gorevler: a.gorevler.filter((no) => uygulanamaz.has(no)).map((no) => ({ no, uygulanamaz: uygulanamaz.get(no)! })) }))
    })),
    tamamlanan: h.tamamlanan,
    uygulanabilir: h.uygulanabilir,
    yuzde: h.yuzde,
    eslestirilmemis: h.adimlar.filter((a) => a.durum === 'Eşleştirilmemiş').length
  }
}
