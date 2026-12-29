import {
  durumAciklamasiOku, DURUM_KUTULARI, DURUM_KUTUSU_ADLARI, etkinMaddeSekmesi, fazIlerlemeleri, gorevDurumu, gorevTarihHesaplari, gunFarki, milestoneHesabi, ozetAlanlari, siparisBekliyor, siradakiAdimlar, tedarikSekmesi,
  type DurumAciklamasi, type DurumKutusu, type FazIlerlemesi, type MilestoneTanimi, type OzetIlerlemesi, type ProjeGorevi
} from '../../../veri/src/index.js'

// F4-07: Durum Raporu'nun verisi ve hazır özet cümleleri (TASARIM.md "Durum Raporu (PDF)"). İlerleme, Milestone ve tarih
// hesapları ortak/veri'dedir; burada yalnızca rapora özgü kurallar vardır (gecikme, ortalama, sıralama, cümleler).

export interface DurumRaporuGirdisi {
  projeler: ReadonlyArray<Record<string, unknown>> // her proje: bölüm → verisi (genel, gorevler, etkin_madde, tedarik, …)
  tanim: MilestoneTanimi | null // okunamadıysa null: Milestone bilgileri "—"
  simdi: Date
  kapsam: 'secili' | 'butun'
  icerik: 'ozet-ve-projeler' | 'yalnizca-ozet' // tek projede dikkate alınmaz
}

export interface RaporGorevi {
  no: number
  ad: string
  sorumlu: string | null
  durum: string
  planlananBitis: string | null
  gecikme: number // gün; gecikmemişse 0
}

export interface RaporSiparisi {
  ad: string
  kategori: string | null
  durum: string
  tahminiGelis: string | null
}

export interface ProjeDurumu {
  ad: string
  tur: string | null
  oncelik: number | null // 1–5; belirlenmemişse null
  durum: string | null
  formulasyon: string | null
  analitik: string | null
  hedefBitis: string | null
  hedefGecti: boolean // kırmızı yazılır
  genel: OzetIlerlemesi
  milestone: OzetIlerlemesi | null
  fazlar: FazIlerlemesi[]
  siradakiAdim: { ad: string; planlananBitis: string | null } | null
  gecikenler: RaporGorevi[] // en uzun gecikmeden başlar
  siradakiler: RaporGorevi[] // devam eden ve sıradaki görevler; gecikenler yinelenmez
  bekleyenler: RaporSiparisi[]
  aciklamalar: Array<{ ad: string } & DurumAciklamasi> // yalnızca dolu kutular, programdaki sırayla
  ozet: string
}

const metin = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v.trim() : null)
const tarih = (v: unknown): string | null => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null)
export const isoGun = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const gunYazisi = (iso: string): string => iso.slice(0, 10).split('-').reverse().join('.')

// Boş değer sona gider.
const sirala = <T extends string | number>(a: T | null, b: T | null): number => (a === b ? 0 : a === null ? 1 : b === null ? -1 : a < b ? -1 : 1)

export const KAPANMIS: readonly string[] = ['Tamamlandı', 'İptal edildi'] // bu durumlardaki projede gecikme sayılmaz
const GOREV_SIRASI = ['Devam ediyor', 'Beklemede', 'Başlamadı']

export function projeDurumu(veriler: Record<string, unknown>, tanim: MilestoneTanimi | null, bugun: string): ProjeDurumu {
  const o = ozetAlanlari(veriler, tanim)
  const durum = metin(o.durum)
  const kapanmis = durum !== null && KAPANMIS.includes(durum)
  const hedefBitis = tarih(o.hedef_bitis_tarihi)

  const gorevler = ((veriler['gorevler'] as { gorevler?: unknown } | undefined)?.gorevler ?? {}) as Record<string, ProjeGorevi>
  const hesaplar = gorevTarihHesaplari({ gorevler })
  const acik = Object.entries(gorevler).flatMap(([k, g]): RaporGorevi[] => {
    const d = gorevDurumu(g)
    if (d === 'Tamamlandı' || d === 'Uygulanamaz') return []
    const planlananBitis = hesaplar[k]?.planlananBitis ?? null
    const gecikme = kapanmis || planlananBitis === null ? 0 : Math.max(0, gunFarki(planlananBitis, bugun) ?? 0)
    return [{ no: g.no, ad: g.ad, sorumlu: metin(g.sorumlu), durum: d, planlananBitis, gecikme }]
  })
  const gecikenler = acik.filter((g) => g.gecikme > 0).sort((a, b) => b.gecikme - a.gecikme || a.no - b.no)
  const siradakiler = acik
    .filter((g) => g.gecikme === 0)
    .sort((a, b) => GOREV_SIRASI.indexOf(a.durum) - GOREV_SIRASI.indexOf(b.durum) || sirala(a.planlananBitis, b.planlananBitis) || a.no - b.no)

  const milestone = tanim && milestoneHesabi(tanim, { gorevler }, bugun)
  const adim = milestone && durum !== 'İptal edildi' ? siradakiAdimlar(milestone.adimlar)[0] : undefined
  const p: Omit<ProjeDurumu, 'ozet'> = {
    ad: metin(o.urun_adi) ?? '—',
    tur: metin(o.proje_turu),
    oncelik: typeof o.oncelik === 'number' ? o.oncelik : null,
    durum,
    formulasyon: metin(o.formulasyon_sorumlusu),
    analitik: metin(o.analitik_sorumlusu),
    hedefBitis,
    hedefGecti: !kapanmis && hedefBitis !== null && hedefBitis < bugun,
    genel: o.genel_ilerleme,
    milestone: o.pm_ilerlemesi,
    fazlar: tanim && milestone ? fazIlerlemeleri(tanim, milestone) : [],
    siradakiAdim: adim ? { ad: adim.ad, planlananBitis: adim.planlananBitis } : null,
    gecikenler,
    siradakiler,
    bekleyenler: bekleyenSiparisler(veriler),
    aciklamalar: (Object.keys(DURUM_KUTULARI) as DurumKutusu[]).flatMap((k) => {
      const a = durumAciklamasiOku(veriler['genel'], k).guncel
      return a === null || a.metin.trim() === '' ? [] : [{ ad: DURUM_KUTUSU_ADLARI[k], metin: a.metin.trim(), tarih: a.tarih }]
    })
  }
  return { ...p, ozet: projeCumlesi(p) }
}

// F4-04a: Bekleyen sipariş kuralı programla ortaktır (siparisBekliyor; F3-20b).
function bekleyenSiparisler(veriler: Record<string, unknown>): RaporSiparisi[] {
  const etkin = etkinMaddeSekmesi(veriler).etkinMaddeler.flatMap((em) =>
    em.menseiler.flatMap((m) => m.satirlar.filter(siparisBekliyor).map((s) => ({ ad: em.ad || '—', kategori: 'Etkin madde' as string | null, durum: s.durum.metin, tahminiGelis: tarih(s.tahmini_gelis) })))
  )
  const tedarik = tedarikSekmesi(veriler).satirlar.filter(siparisBekliyor).map((s) => ({ ad: metin(s.malzeme) ?? '—', kategori: s.kategoriAdi, durum: s.durum.metin, tahminiGelis: tarih(s.tahmini_gelis) }))
  return [...etkin, ...tedarik].sort((a, b) => sirala(a.tahminiGelis, b.tahminiGelis))
}

// ---------------------------------------------------------------- hazır cümleler (yapay zekâ yok; H5)

function projeCumlesi(p: Omit<ProjeDurumu, 'ozet'>): string {
  const { siradakiAdim: adim, milestone } = p
  const bitti = milestone !== null && milestone.uygulanabilir > 0 && milestone.tamamlanan === milestone.uygulanabilir
  return [
    p.genel.yuzde === null ? null : `Genel ilerleme %${p.genel.yuzde}.`,
    p.gecikenler.length === 0 ? 'Geciken görev yok.' : `Geciken ${p.gecikenler.length} görev var, en uzun gecikme ${p.gecikenler[0]!.gecikme} gün.`,
    bitti ? 'Bütün Milestone adımları tamamlandı.' : adim ? `Sıradaki Milestone adımı: ${adim.ad}${adim.planlananBitis === null ? '' : ` (plan ${gunYazisi(adim.planlananBitis)})`}.` : null
  ].filter((x) => x !== null).join(' ')
}

export interface GenelOzet {
  cumle: string
  toplam: number
  ortalama: number | null // %; hesaplanacak proje yoksa null
  gecikenProje: number
  bekleyenSiparis: number
  durumlar: Array<{ ad: string; sayi: number }>
  enCokGeciken: Array<{ ad: string; gorev: number; gun: number }>
  projeler: ProjeDurumu[] // önceliğe, sonra ada göre; önceliği belirlenmemiş olanlar sonda
}

export const PROJE_DURUM_SIRASI = ['Devam ediyor', 'Tamamlandı', 'Başlamadı', 'Beklemede', 'Yarım kaldı', 'İptal edildi']

export function genelOzet(durumlar: readonly ProjeDurumu[]): GenelOzet {
  const projeler = [...durumlar].sort((a, b) => sirala(a.oncelik, b.oncelik) || a.ad.localeCompare(b.ad, 'tr-TR'))
  const say = (durum: string | null) => projeler.filter((p) => p.durum === durum).length
  const geciken = projeler
    .filter((p) => p.gecikenler.length > 0)
    .map((p) => ({ ad: p.ad, gorev: p.gecikenler.length, gun: p.gecikenler[0]!.gecikme }))
    .sort((a, b) => b.gun - a.gun || b.gorev - a.gorev)

  const yuzdeler = projeler.flatMap((p) => (p.durum === 'İptal edildi' || p.genel.yuzde === null ? [] : [p.genel.yuzde]))
  const ortalama = yuzdeler.length === 0 ? null : Math.round(yuzdeler.reduce((t, y) => t + y, 0) / yuzdeler.length)

  // Listede olmayan durum (veri dışarıdan bozulmuşsa) "Durum girilmemiş"e girer; toplam hep proje sayısıdır.
  const sayilar = PROJE_DURUM_SIRASI.map((ad) => ({ ad, sayi: say(ad) })).sort((a, b) => b.sayi - a.sayi)
  const girilmemis = projeler.length - sayilar.reduce((t, d) => t + d.sayi, 0)

  const sayim = [[say('Devam ediyor'), 'devam ediyor'], [say('Tamamlandı'), 'tamamlandı']].filter(([n]) => n !== 0).map(([n, ad]) => `${n} ${ad}`).join(', ')
  const cumle = [
    `${projeler.length} proje${sayim === '' ? '' : `: ${sayim}`}.`,
    geciken.length === 0 ? 'Geciken görev yok.' : `Geciken görevi olan ${geciken.length} proje var, en uzun gecikme ${geciken[0]!.gun} gün (${geciken[0]!.ad}).`
  ].join(' ')

  return {
    cumle,
    toplam: projeler.length,
    ortalama: ortalama === 100 && yuzdeler.some((y) => y < 100) ? 99 : ortalama,
    gecikenProje: geciken.length,
    bekleyenSiparis: projeler.reduce((t, p) => t + (p.durum === 'İptal edildi' ? 0 : p.bekleyenler.length), 0),
    durumlar: girilmemis > 0 ? [...sayilar, { ad: 'Durum girilmemiş', sayi: girilmemis }] : sayilar,
    enCokGeciken: geciken.slice(0, 5),
    projeler
  }
}
