import { ONCELIKLER, PROJE_DURUMLARI, type FiltreSecenegi } from '@arge/arayuz'
import type { FiltreSecenekleri, ProjeFiltresi } from '../../kopru'
import { BELIRLENMEDI, type ProjeSatiri } from './projelerListesi'

// F4-26: Projeler tablosunun filtresi (TASARIM.md "Projeler listesinde tür ve filtre" 6, 7). Bir menüde seçilenlerden biri
// yeter; seçim yapılan menülerin hepsi sağlanmalıdır.
export const OLCUTLER = ['Tür', 'Durum', 'Öncelik', 'Formülasyon', 'Analitik'] as const
export type Olcut = (typeof OLCUTLER)[number]
export type Filtre = Readonly<Record<Olcut, readonly string[]>>
export const BOS_SECENEKLER: FiltreSecenekleri = { turler: [], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }
export const BOS_FILTRE: Filtre = { Tür: [], Durum: [], Öncelik: [], Formülasyon: [], Analitik: [] }
export const secimVar = (f: Filtre): boolean => OLCUTLER.some((o) => f[o].length > 0)

// Bilgisayarda saklanan seçim; bilinmeyen menüler atlanır.
export const saklananFiltre = (s: ProjeFiltresi | undefined): Filtre => ({ ...BOS_FILTRE, ...Object.fromEntries(OLCUTLER.map((o) => [o, s?.[o] ?? []])) })

// Bilgisi boş projelerin menüdeki satırı; anahtarı boş metindir (aynı adı taşıyan bir türle karışmaz).
const BOS = ''
const BOS_ADI: Partial<Record<Olcut, string>> = { Tür: 'Türü yok', Öncelik: BELIRLENMEDI, Formülasyon: 'Belirlenmemiş', Analitik: 'Belirlenmemiş' }

// Geçerli özeti olmayan projenin bilgileri bilinmez (null): hiçbir seçime uymaz ve sayılmaz.
const DEGERI: Record<Olcut, (s: ProjeSatiri) => string | null> = {
  Tür: (s) => s.tur,
  Durum: (s) => s.durum,
  Öncelik: (s) => (s.oncelik === null ? BOS : String(s.oncelik)),
  Formülasyon: (s) => s.formulasyon,
  Analitik: (s) => s.analitik
}
const degeri = (o: Olcut, s: ProjeSatiri): string | null => (s.ozetVar ? DEGERI[o](s) : null)

// haric: bu menünün seçimi sayılmaz (menüdeki sayılar için).
export function filtrele(satirlar: readonly ProjeSatiri[], filtre: Filtre, haric?: Olcut): ProjeSatiri[] {
  const secililer = OLCUTLER.filter((o) => o !== haric && filtre[o].length > 0)
  return satirlar.filter((s) => secililer.every((o) => (filtre[o] as readonly (string | null)[]).includes(degeri(o, s))))
}

const tekil = (d: string[]): string[] => [...new Set(d)]
const alfabetik = (d: string[]): string[] => tekil(d).sort((a, b) => a.localeCompare(b, 'tr-TR'))
const yazilmislar = (o: Olcut, satirlar: readonly ProjeSatiri[]): string[] => satirlar.map((s) => degeri(o, s) ?? BOS).filter((d) => d !== BOS)

// F4-25: Listedeki türler, ardından projelerde kullanılan ötekiler.
export const turListesi = (satirlar: readonly ProjeSatiri[], s: FiltreSecenekleri): string[] => tekil([...s.turler, ...alfabetik(yazilmislar('Tür', satirlar))])

// Menülerin satırları. tumu: listedeki bütün projeler (seçenekler bunlardan çıkar); aranan: arama kutusuna uyanlar (sayılır).
export function filtreMenuleri(tumu: readonly ProjeSatiri[], aranan: readonly ProjeSatiri[], filtre: Filtre, s: FiltreSecenekleri): Record<Olcut, FiltreSecenegi[]> {
  const degerler: Record<Olcut, string[]> = {
    Tür: turListesi(tumu, s),
    Durum: Object.keys(PROJE_DURUMLARI),
    Öncelik: ONCELIKLER.map(String),
    Formülasyon: alfabetik([...s.roller.formulasyon_sorumlusu, ...yazilmislar('Formülasyon', tumu)]),
    Analitik: alfabetik([...s.roller.analitik_sorumlusu, ...yazilmislar('Analitik', tumu)])
  }
  const menu = (o: Olcut): FiltreSecenegi[] => {
    const sayilar = new Map<string | null, number>()
    for (const p of filtrele(aranan, filtre, o)) sayilar.set(degeri(o, p), (sayilar.get(degeri(o, p)) ?? 0) + 1)
    const bosAdi = BOS_ADI[o]
    return [...degerler[o].map((d) => ({ kimlik: d, ad: d })), ...(bosAdi === undefined ? [] : [{ kimlik: BOS, ad: bosAdi }])].map((x) => ({ ...x, sayi: sayilar.get(x.kimlik) ?? 0 }))
  }
  return Object.fromEntries(OLCUTLER.map((o) => [o, menu(o)])) as Record<Olcut, FiltreSecenegi[]>
}
