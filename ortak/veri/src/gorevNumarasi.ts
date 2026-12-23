import { randomBytes } from 'node:crypto'
import type { ProjeGorevi, ProjeGorevleriVerisi } from './yeniProje'

// F2-16d: Görev numaraları (KARARLAR.md 22.12.2026 08:16 ve 23:40).
// - Yeni görevin numarası, projedeki en büyük görev numarasının bir fazlasıdır, en az 33'tür: silinen bir şablon
//   görevinin numarası (ve o numaraya bağlı Milestone) yeni göreve geçmez. Satır çoğaltma da gorevEkle ile yapılır.
// - Görevin kimliği rastgeledir ve numarası değildir (şablondan gelen görevin kimliği numarasıdır). Öncül görev kimlikle
//   tutulduğu için numara değişse de aynı görevi gösterir.
// - İki taraf aynı anda görev ekleyip aynı numarayı aldıysa birleştirmede önce eklenen numarasını korur, sonra eklenen
//   bir sonraki boş numarayı alır (gorevNumaralariniAyir; birlestirme.ts); soru sorulmaz.
export const SABLON_GOREV_SAYISI = 32

const nesneMi = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

// Verideki numaralı görevler (kimlik → numara). Görevler bölümünün verisi değilse null.
export function gorevNumaralari(veri: unknown): Map<string, number> | null {
  if (!nesneMi(veri) || !nesneMi(veri.gorevler) || !Array.isArray(veri.gorevSirasi)) return null
  return new Map(Object.entries(veri.gorevler).flatMap(([k, g]) => (nesneMi(g) && typeof g.no === 'number' ? [[k, g.no] as const] : [])))
}

export function yeniGorevNumarasi(veri: unknown): number {
  return Math.max(SABLON_GOREV_SAYISI, ...(gorevNumaralari(veri)?.values() ?? [])) + 1
}

// Görev ekler (girdi değişmez; diske yazma çağıranın işidir). sonra: görevin hemen altına ekleneceği görevin kimliği
// (satır çoğaltma); verilmezse sona, yani grubunun sonuna eklenir.
export function gorevEkle(veri: ProjeGorevleriVerisi, gorev: Omit<ProjeGorevi, 'no'>, sonra?: string): { veri: ProjeGorevleriVerisi; kimlik: string } {
  if (sonra !== undefined && !veri.gorevSirasi.includes(sonra)) throw new Error(`Görev bulunamadı: ${sonra}`)
  const yeni = structuredClone(veri)
  let kimlik: string
  do kimlik = randomBytes(4).toString('hex')
  while (Object.hasOwn(yeni.gorevler, kimlik))
  yeni.gorevler[kimlik] = { ...structuredClone(gorev), no: yeniGorevNumarasi(veri) }
  yeni.gorevSirasi.splice(sonra === undefined ? yeni.gorevSirasi.length : yeni.gorevSirasi.indexOf(sonra) + 1, 0, kimlik)
  return { veri: yeni, kimlik }
}

// Birleştirmenin görevler hakkında bildiği. Hepsi iki tarafa göre simetriktir (esas ile dal yer değiştirse de aynı):
// bütün bilgisayarlarda aynı numaralar çıkar.
export interface GorevEklemeBilgisi {
  ortaktaVar: (kimlik: string) => boolean // görev ortak dayanakta da vardı (bu birleştirmede eklenmedi)
  zaman: (kimlik: string) => string // eklendiği kaydın tarihi (bilinmiyorsa '')
  ilkNo: (kimlik: string) => number | undefined // eklendiği kayıttaki numarası (bilinmiyorsa undefined)
}

// Birleşik veride aynı numarayı taşıyan görevleri ayırır; aynı numara yoksa veri olduğu gibi döner. Öncelik: şablon
// görevleri (hiçbir durumda değişmez), ortak dayanakta olanlar, sonra ekleme zamanı (eşitse kimlik). Numarası dolu olan
// görev, eklenirken aldığı numaradan sonraki ilk boş numarayı alır. Daha önceki bir birleştirmede numarası değişmiş yeni
// görevler de yeniden yerleştirilir: üç kişinin görevleri hangi sırayla birleşirse birleşsin aynı numaralar çıksın diye.
export function gorevNumaralariniAyir(veri: unknown, bilgi: GorevEklemeBilgisi): unknown {
  const numaralar = gorevNumaralari(veri)
  if (numaralar === null || new Set(numaralar.values()).size === numaralar.size) return veri
  const kucuk = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0)
  const zamanSirasi = (a: string, b: string): number => kucuk(bilgi.zaman(a), bilgi.zaman(b)) || kucuk(a, b)
  const sablondan = (k: string): boolean => k === String(numaralar.get(k))
  const dolu = new Set([...numaralar].filter(([k]) => sablondan(k)).map(([, no]) => no))
  const eklenen = [...numaralar.keys()].filter((k) => !sablondan(k)).sort(zamanSirasi)
  const yerlesecek: string[] = []
  const yerinde = (k: string): void => {
    const no = numaralar.get(k)!
    if (dolu.has(no)) yerlesecek.push(k)
    else dolu.add(no)
  }
  const ilkNo = (k: string): number => bilgi.ilkNo(k) ?? numaralar.get(k)!
  eklenen.filter(bilgi.ortaktaVar).forEach(yerinde)
  for (const k of eklenen.filter((x) => !bilgi.ortaktaVar(x))) {
    if (ilkNo(k) === numaralar.get(k)) yerinde(k)
    else yerlesecek.push(k)
  }
  const { gorevler } = veri as ProjeGorevleriVerisi
  const yeni: Record<string, ProjeGorevi> = { ...gorevler }
  for (const k of yerlesecek.sort(zamanSirasi)) {
    let no = Math.max(SABLON_GOREV_SAYISI, ilkNo(k)) + 1
    while (dolu.has(no)) no++
    dolu.add(no)
    yeni[k] = { ...gorevler[k], no }
  }
  return { ...(veri as ProjeGorevleriVerisi), gorevler: yeni }
}
