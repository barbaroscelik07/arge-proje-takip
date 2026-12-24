import { gorevTarihHesaplari } from './gorevHesaplari'
import { gorevDurumu, oranVeYuzde } from './ilerleme'
import type { MilestoneTanimi } from './milestoneTanimi'
import type { ProjeGorevi, ProjeGorevleriVerisi } from './yeniProje'

// F2-19: Milestone hesabı (TASARIM.md "Görevler, gruplar ve Milestone eşleşmesi", "Hesaplar"; "Ek kararlar" Milestone
// ara durumları). Bağlantılar sistem\ altındaki Milestone tanımından okunur (milestoneTanimKaydiniOku); görevler adımlara
// görev numarasıyla bağlanır.
// - Eşleştirilmemiş: adıma bağlı görev yok (tanımda bağlantı yok ya da bağlı görevler projede yok).
// - Uygulanamaz (U.Y.): bağlı görevlerin hepsi "Uygulanamaz"; PM ilerlemesinin paydasına girmez.
// - Tamamlandı (✔): bağlı uygulanabilir görevlerin hepsi tamamlandı; tarih, bunların en geç gerçekleşen bitişidir.
//   Biri bile tarihsizse adımın tarihi yoktur ("Tarih girilmedi"; TASARIM.md "Görevler, sürükleme …" 4).
// - Devam ediyor: en az bir bağlı uygulanabilir görev "Devam ediyor" ya da "Tamamlandı"; Başlamadı: hiçbiri. F2-17a:
//   "Beklemede" görev, gerçekleşen başlangıcı doluysa Devam ediyor, boşsa Başlamadı gibi hesaba girer.
// - Tamamlanmamış adımın planlanan bitişi, bağlı uygulanabilir görevlerin en geç planlanan bitişidir (F2-17); bugünden
//   önceyse "gecikmeli" işaretlenir (ekranda kırmızı).
// - PM ilerlemesi = tamamlanan Milestone / uygulanabilir Milestone (Uygulanamaz olmayan bütün adımlar).
// - Sıradaki adım: tamamlanmamış uygulanabilir adımlar (Başlamadı, Devam ediyor) içinde planlanan bitişi en erken olan;
//   eşitlikte numarası küçük olan; planlanan bitişi olmayanlar sonra gelir.

export const MILESTONE_DURUMLARI = ['Başlamadı', 'Devam ediyor', 'Tamamlandı', 'Uygulanamaz', 'Eşleştirilmemiş'] as const
export type MilestoneDurumu = (typeof MILESTONE_DURUMLARI)[number]

export interface MilestoneAdimHesabi {
  no: number
  ad: string
  faz: number
  gorevler: number[] // tanımdaki bağlı görev numaraları
  durum: MilestoneDurumu
  tamamlanmaTarihi: string | null // ✔ tarihi: Tamamlandı ise en geç gerçekleşen bitiş; bağlı görevlerden biri tarihsizse null
  planlananBitis: string | null // bağlı uygulanabilir görevlerin en geç planlanan bitişi
  gecikmeli: boolean // tamamlanmadı ve planlanan bitiş bugünden önce
}

export interface MilestoneHesabi {
  adimlar: MilestoneAdimHesabi[]
  tamamlanan: number
  uygulanabilir: number
  oran: number | null // PM ilerlemesi; uygulanabilir adım yoksa null ("—")
  yuzde: number | null
  siradakiAdim: { no: number; ad: string; planlananBitis: string | null } | null
}

const enGec = (tarihler: (string | null | undefined)[]): string | null =>
  tarihler.filter((t): t is string => typeof t === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t)).reduce<string | null>((a, t) => (a === null || t > a ? t : a), null)

// PM ilerlemesinin sayıları: Uygulanamaz olmayan bütün adımlar uygulanabilirdir.
const adimSayilari = (adimlar: MilestoneAdimHesabi[]): { tamamlanan: number; uygulanabilir: number } => ({
  tamamlanan: adimlar.filter((a) => a.durum === 'Tamamlandı').length,
  uygulanabilir: adimlar.filter((a) => a.durum !== 'Uygulanamaz').length
})

export interface SiradakiAdim {
  no: number
  ad: string
  planlananBitis: string | null
  gecikmeli: boolean
}

// Tamamlanmamış uygulanabilir adımlar, sıradaki adım kuralının sırasıyla (ilki "sıradaki adım"dır).
export function siradakiAdimlar(adimlar: MilestoneAdimHesabi[]): SiradakiAdim[] {
  return adimlar
    .filter((a) => a.durum === 'Başlamadı' || a.durum === 'Devam ediyor')
    .sort((a, b) => {
      if (a.planlananBitis !== b.planlananBitis) {
        if (a.planlananBitis === null) return 1
        if (b.planlananBitis === null) return -1
        return a.planlananBitis < b.planlananBitis ? -1 : 1
      }
      return a.no - b.no
    })
    .map(({ no, ad, planlananBitis, gecikmeli }) => ({ no, ad, planlananBitis, gecikmeli }))
}

export interface FazIlerlemesi {
  no: number
  ad: string
  tamamlanan: number
  uygulanabilir: number
  yuzde: number | null // uygulanabilir adım yoksa null ("—")
}

// F2-27: Faz başına PM ilerlemesi (sayılar bütün projedekiyle aynı kuralla).
export function fazIlerlemeleri(tanim: MilestoneTanimi, hesap: Pick<MilestoneHesabi, 'adimlar'>): FazIlerlemesi[] {
  return tanim.fazlar.map(({ no, ad }) => {
    const { tamamlanan, uygulanabilir } = adimSayilari(hesap.adimlar.filter((a) => a.faz === no))
    return { no, ad, tamamlanan, uygulanabilir, yuzde: oranVeYuzde(tamamlanan, uygulanabilir).yuzde }
  })
}

function basladiMi(g: ProjeGorevi): boolean {
  const d = gorevDurumu(g)
  return d === 'Devam ediyor' || d === 'Tamamlandı' || (d === 'Beklemede' && enGec([g.gerceklesen_baslangic]) !== null)
}

// bugun: "YYYY-AA-GG" (gecikme denetimi için).
export function milestoneHesabi(tanim: MilestoneTanimi, gorevVerisi: Partial<ProjeGorevleriVerisi> | null | undefined, bugun: string): MilestoneHesabi {
  const gorevler = (gorevVerisi?.gorevler ?? {}) as Record<string, ProjeGorevi>
  const tarihler = gorevTarihHesaplari({ gorevler })
  const kayitlar = Object.entries(gorevler).filter(([, g]) => typeof g?.no === 'number')

  const adimlar = tanim.adimlar.map((adim): MilestoneAdimHesabi => {
    const bagli = kayitlar.filter(([, g]) => adim.gorevler.includes(g.no))
    const uygulanabilir = bagli.filter(([, g]) => gorevDurumu(g) !== 'Uygulanamaz')
    const ortak = { no: adim.no, ad: adim.ad, faz: adim.faz, gorevler: [...adim.gorevler] }
    if (bagli.length === 0) return { ...ortak, durum: 'Eşleştirilmemiş', tamamlanmaTarihi: null, planlananBitis: null, gecikmeli: false }
    if (uygulanabilir.length === 0) return { ...ortak, durum: 'Uygulanamaz', tamamlanmaTarihi: null, planlananBitis: null, gecikmeli: false }
    const planlananBitis = enGec(uygulanabilir.map(([k]) => tarihler[k]?.planlananBitis))
    if (uygulanabilir.every(([, g]) => gorevDurumu(g) === 'Tamamlandı')) {
      const bitisler = uygulanabilir.map(([, g]) => enGec([g.gerceklesen_bitis]))
      return { ...ortak, durum: 'Tamamlandı', tamamlanmaTarihi: bitisler.includes(null) ? null : enGec(bitisler), planlananBitis, gecikmeli: false }
    }
    const basladi = uygulanabilir.some(([, g]) => basladiMi(g))
    return { ...ortak, durum: basladi ? 'Devam ediyor' : 'Başlamadı', tamamlanmaTarihi: null, planlananBitis, gecikmeli: planlananBitis !== null && planlananBitis < bugun }
  })

  const { tamamlanan, uygulanabilir } = adimSayilari(adimlar)
  const sira = siradakiAdimlar(adimlar)[0]
  return {
    adimlar,
    tamamlanan,
    uygulanabilir,
    ...oranVeYuzde(tamamlanan, uygulanabilir),
    siradakiAdim: sira === undefined ? null : { no: sira.no, ad: sira.ad, planlananBitis: sira.planlananBitis }
  }
}
