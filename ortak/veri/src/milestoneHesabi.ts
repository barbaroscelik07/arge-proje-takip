import { gorevTarihHesaplari } from './gorevHesaplari'
import { gorevDurumu, oranVeYuzde } from './ilerleme'
import type { MilestoneTanimi } from './milestoneTanimi'
import type { ProjeGorevi, ProjeGorevleriVerisi } from './yeniProje'

// F2-19: Milestone hesabı (TASARIM.md "Görevler, gruplar ve Milestone eşleşmesi", "Hesaplar"; "Ek kararlar" Milestone
// ara durumları). Bağlantılar sistem\ altındaki Milestone tanımından okunur (milestoneTanimiOku); görevler adımlara
// görev numarasıyla bağlanır.
// - Eşleştirilmemiş: adıma bağlı görev yok (tanımda bağlantı yok ya da bağlı görevler projede yok).
// - Uygulanamaz (U.Y.): bağlı görevlerin hepsi "Uygulanamaz"; PM ilerlemesinin paydasına girmez.
// - Tamamlandı (✔): bağlı uygulanabilir görevlerin hepsi tamamlandı; tarih, bunların en geç gerçekleşen bitişidir.
// - Devam ediyor: en az bir bağlı uygulanabilir görev "Devam ediyor" ya da "Tamamlandı"; Başlamadı: hiçbiri.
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
  tamamlanmaTarihi: string | null // ✔ tarihi: Tamamlandı ise en geç gerçekleşen bitiş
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
      return { ...ortak, durum: 'Tamamlandı', tamamlanmaTarihi: enGec(uygulanabilir.map(([, g]) => g.gerceklesen_bitis)), planlananBitis, gecikmeli: false }
    }
    const basladi = uygulanabilir.some(([, g]) => gorevDurumu(g) === 'Devam ediyor' || gorevDurumu(g) === 'Tamamlandı')
    return { ...ortak, durum: basladi ? 'Devam ediyor' : 'Başlamadı', tamamlanmaTarihi: null, planlananBitis, gecikmeli: planlananBitis !== null && planlananBitis < bugun }
  })

  const uygulanabilir = adimlar.filter((a) => a.durum !== 'Uygulanamaz').length
  const tamamlanan = adimlar.filter((a) => a.durum === 'Tamamlandı').length
  const bekleyen = adimlar
    .filter((a) => a.durum === 'Başlamadı' || a.durum === 'Devam ediyor')
    .sort((a, b) => {
      if (a.planlananBitis !== b.planlananBitis) {
        if (a.planlananBitis === null) return 1
        if (b.planlananBitis === null) return -1
        return a.planlananBitis < b.planlananBitis ? -1 : 1
      }
      return a.no - b.no
    })
  const sira = bekleyen[0]
  return {
    adimlar,
    tamamlanan,
    uygulanabilir,
    ...oranVeYuzde(tamamlanan, uygulanabilir),
    siradakiAdim: sira === undefined ? null : { no: sira.no, ad: sira.ad, planlananBitis: sira.planlananBitis }
  }
}
