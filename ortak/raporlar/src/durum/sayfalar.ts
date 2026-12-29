import type { FazIlerlemesi, OzetIlerlemesi } from '../../../veri/src/index.js'
import { satirSayisi } from './duzen.js'
import { genelOzet, gunYazisi, isoGun, projeDurumu, type DurumRaporuGirdisi, type GenelOzet, type ProjeDurumu, type RaporGorevi, type RaporSiparisi } from './veri.js'

// F4-08, F4-09: Durum Raporu'nun sayfaları (TASARIM.md "Durum Raporu (PDF)"; "DurumOzet" ve "DurumProje" çizimleri).
// Tek bir HTML belgesi üretilir; PDF'i program Electron'un printToPDF'iyle, "yazdirma" ayarlarıyla basar (H4). Belge
// internete çıkmaz, betik içermez; logo ve yazı tipi içine gömülür.

export interface DurumRaporuKaynaklari {
  logoSvg: string // ortak/arayuz/logo/arge_logo.svg
  yaziTipleri: Readonly<Record<string, Uint8Array>> // ortak/arayuz/yazi_tipi/ içindeki woff2 dosyaları: dosya adı → içerik
}

export interface DurumRaporuCiktisi {
  html: string
  yazdirma: {
    preferCSSPageSize: true
    printBackground: true
    displayHeaderFooter: true
    headerTemplate: string
    footerTemplate: string
  }
}

export function durumRaporu(girdi: DurumRaporuGirdisi, kaynaklar: DurumRaporuKaynaklari): DurumRaporuCiktisi {
  const bugun = isoGun(girdi.simdi)
  const ozet = genelOzet(girdi.projeler.map((v) => projeDurumu(v, girdi.tanim, bugun)))
  const an = `${gunYazisi(bugun)} ${String(girdi.simdi.getHours()).padStart(2, '0')}:${String(girdi.simdi.getMinutes()).padStart(2, '0')}`
  const logo = `<img src="data:image/svg+xml;base64,${Buffer.from(kaynaklar.logoSvg, 'utf8').toString('base64')}" alt="ARGE Proje Takip Programı">`
  // Tek projede genel özet çıkmaz.
  const tek = ozet.projeler.length === 1
  const sayfalar = [
    tek ? '' : ozetSayfasi(ozet, `${girdi.kapsam === 'butun' ? 'Bütün projeler' : 'Seçili projeler'} (${ozet.toplam}) · ${an}`, logo),
    tek || girdi.icerik === 'ozet-ve-projeler' ? ozet.projeler.map((p) => projeSayfasi(p, an, logo)).join('') : ''
  ].join('')
  return {
    html: `<!doctype html><html lang="tr"><head><meta charset="utf-8"><title>Durum Raporu</title><style>${yaziTipiCss(kaynaklar.yaziTipleri)}${CSS}</style></head><body>${sayfalar}</body></html>`,
    yazdirma: { preferCSSPageSize: true, printBackground: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: altBilgi(kaynaklar.yaziTipleri) }
  }
}

// ---------------------------------------------------------------- ortak parçalar

const kacir = (m: string): string => m.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const ya = (m: string | null): string => (m === null || m === '' ? '—' : kacir(m))
const tarihYa = (iso: string | null): string => (iso === null ? '—' : gunYazisi(iso))
const yuzdeYa = (y: number | null): string => (y === null ? '—' : `%${y}`)
const bant = (baslik: string, alt: string, logo: string): string => `<header><div><h1>${kacir(baslik)}</h1><p>${kacir(alt)}</p></div>${logo}</header>`
const cubuk = (yuzde: number | null): string => `<div class="cubuk"><i style="width:${yuzde ?? 0}%"></i></div>`

const HARF_ARALIKLARI = { latin: 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD', 'latin-ext': 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF' }

function yaziTipiCss(dosyalar: DurumRaporuKaynaklari['yaziTipleri'], agirliklar = [400, 600, 700]): string {
  return agirliklar.flatMap((agirlik) => (['latin-ext', 'latin'] as const).map((kume) => {
    const ad = `ibm-plex-sans-${kume}-${agirlik}-normal.woff2`
    const icerik = dosyalar[ad]
    if (!icerik) throw new Error(`Yazı tipi dosyası eksik: ${ad}`)
    return `@font-face{font-family:'IBM Plex Sans';font-weight:${agirlik};src:url(data:font/woff2;base64,${Buffer.from(icerik).toString('base64')}) format('woff2');unicode-range:${HARF_ARALIKLARI[kume]}}`
  })).join('')
}

// Alt bilgi: solda küçük ve soluk gri imza (7 pt, kalın ya da renkli değil), sağda sayfa numarası.
function altBilgi(yaziTipleri: DurumRaporuKaynaklari['yaziTipleri']): string {
  return `<style>${yaziTipiCss(yaziTipleri, [400])}</style><div style="width:100%;box-sizing:border-box;padding:0 40px;display:flex;justify-content:space-between;font-family:'IBM Plex Sans',sans-serif;font-size:7pt;font-weight:400;color:#6B7585"><span>ARGE Proje Takip Programı · Design by Barbaros ÇELİK</span><span>Sayfa <span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`
}

interface Sutun<T> {
  ad: string
  genislik: number // %
  orta?: boolean
  deger: (s: T) => string // HTML
}

function tablo<T>(satirlar: readonly T[], sutunlar: ReadonlyArray<Sutun<T>>, sinif = ''): string {
  const s = (o: boolean | undefined) => (o ? ' class="c"' : '')
  return `<table class="${sinif}"><colgroup>${sutunlar.map((x) => `<col style="width:${x.genislik}%">`).join('')}</colgroup><thead>${sinif === 'uzun' ? `<tr class="bosluk"><td colspan="${sutunlar.length}"></td></tr>` : ''}<tr>${sutunlar.map((x) => `<th${s(x.orta)}>${x.ad}</th>`).join('')}</tr></thead><tbody>${satirlar
    .map((r) => `<tr>${sutunlar.map((x) => `<td${s(x.orta)}><div>${x.deger(r)}</div></td>`).join('')}</tr>`)
    .join('')}</tbody></table>`
}

// ---------------------------------------------------------------- genel özet (F4-08)

function ozetSayfasi(o: GenelOzet, alt: string, logo: string): string {
  const kutu = (deger: string, ad: string) => `<div><b>${deger}</b><span>${ad}</span></div>`
  const enCok = Math.max(1, ...o.durumlar.map((d) => d.sayi))
  return `<section class="ozet">${bant('Durum Raporu', alt, logo)}<div class="ic">
<p class="cumle">${kacir(o.cumle)}</p>
<div class="kutular">${kutu(String(o.toplam), 'Toplam proje')}${kutu(yuzdeYa(o.ortalama), 'Ortalama genel ilerleme')}${kutu(String(o.gecikenProje), 'Geciken görevi olan proje')}${kutu(String(o.bekleyenSiparis), 'Bekleyen sipariş')}</div>
<div class="iki"><div><h2>Duruma göre projeler</h2><div class="durumlar">${o.durumlar.map((d) => `<span>${d.ad}</span><div><i style="width:${(d.sayi / enCok) * 100}%"></i></div><b>${d.sayi}</b>`).join('')}</div></div>
<div><h2>En çok geciken 5 proje</h2>${o.enCokGeciken.length === 0 ? YOK : tablo(o.enCokGeciken, [{ ad: 'Proje', genislik: 50, deger: (g) => kacir(g.ad) }, { ad: 'Görev', genislik: 20, orta: true, deger: (g) => String(g.gorev) }, { ad: 'En uzun gecikme', genislik: 30, orta: true, deger: (g) => `${g.gun} gün` }])}</div></div>
<div><h2>Projeler <small>· önceliğe göre</small></h2>${tablo(o.projeler, PROJE_SUTUNLARI, 'uzun')}</div></div></section>`
}

const YOK = '<p class="yok">Yok</p>'
const PROJE_SUTUNLARI: ReadonlyArray<Sutun<ProjeDurumu>> = [
  { ad: 'Proje', genislik: 18.9, deger: (p) => `<b>${kacir(p.ad)}</b>` },
  { ad: 'Tür', genislik: 9.2, deger: (p) => ya(p.tur) },
  { ad: 'Öncelik', genislik: 6.7, orta: true, deger: (p) => ya(p.oncelik === null ? null : String(p.oncelik)) },
  { ad: 'Durum', genislik: 10.7, deger: (p) => ya(p.durum) },
  { ad: 'Genel ilerleme', genislik: 11.6, deger: (p) => (p.genel.yuzde === null ? '—' : `<div class="oran">${cubuk(p.genel.yuzde)}<span>%${p.genel.yuzde}</span></div>`) },
  { ad: 'Milestone', genislik: 8.2, orta: true, deger: (p) => (p.milestone === null || p.milestone.uygulanabilir === 0 ? '—' : `${p.milestone.tamamlanan}/${p.milestone.uygulanabilir}`) },
  { ad: 'Geciken', genislik: 6.9, orta: true, deger: (p) => (p.gecikenler.length === 0 ? '—' : String(p.gecikenler.length)) },
  { ad: 'Sıradaki adım', genislik: 18, deger: (p) => ya(p.siradakiAdim?.ad ?? null) },
  { ad: 'Hedef bitiş', genislik: 9.8, orta: true, deger: (p) => (p.hedefGecti ? `<b class="gec">${tarihYa(p.hedefBitis)}</b>` : tarihYa(p.hedefBitis)) }
]

// ---------------------------------------------------------------- proje sayfası (F4-09)

const ILK = 5
const GENISLIK = 714 // iç genişlik: A4 (794) − 2 × 40
const HUCRE_BOSLUGU = 12

const GOREV = (genislik: number): Sutun<RaporGorevi>[] => [
  { ad: 'No', genislik: 7, deger: (g) => String(g.no) },
  { ad: 'Görev', genislik, deger: (g) => kacir(g.ad) },
  { ad: 'Sorumlu', genislik: 15, deger: (g) => ya(g.sorumlu) }
]
const GECIKEN: ReadonlyArray<Sutun<RaporGorevi>> = [...GOREV(49), { ad: 'Planlanan bitiş', genislik: 16, deger: (g) => `<b class="gec">${tarihYa(g.planlananBitis)}</b>` }, { ad: 'Gecikme', genislik: 13, deger: (g) => `${g.gecikme} gün` }]
const SIRADAKI: ReadonlyArray<Sutun<RaporGorevi>> = [...GOREV(49), { ad: 'Durum', genislik: 13, deger: (g) => g.durum }, { ad: 'Planlanan bitiş', genislik: 16, deger: (g) => tarihYa(g.planlananBitis) }]
const SIPARIS: ReadonlyArray<Sutun<RaporSiparisi>> = [
  { ad: 'Malzeme / madde', genislik: 44, deger: (s) => kacir(s.ad) },
  { ad: 'Kategori', genislik: 18, deger: (s) => ya(s.kategori) },
  { ad: 'Durum', genislik: 22, deger: (s) => kacir(s.durum) },
  { ad: 'Tahmini geliş', genislik: 16, deger: (s) => tarihYa(s.tahminiGelis) }
]

// Sıkılık: 0 çizimdeki gibi; 1 dar satır; 2 dar satır ve tek satırlık hücre (uzun ad "…" ile kısalır); 3 ayrıca dar bölüm
// arası, yalnızca iki sıra açıklamaya birer satır bile kalmayınca. Son açıklamalara yer kalacak en gevşek hal seçilir.
type Sikilik = 0 | 1 | 2 | 3
const SATIR = [26, 22, 22, 22] as const
const EK_SATIR = 15 // ikinci yazı satırı
const ARALIK = [18, 13, 12, 8] as const
const EN_AZ_ACIKLAMA = 6
const ACIKLAMA_SATIRI = 18
const ACIKLAMA_ARALIGI = 10 // iki açıklama sırasının arası
const SAYFA_YUKSEKLIGI = 1066 // A4 − alt boşluk (14 mm), yuvarlama payıyla

function projeSayfasi(p: ProjeDurumu, an: string, logo: string): string {
  const geciken = p.gecikenler.slice(0, ILK), siradaki = p.siradakiler.slice(0, ILK), siparis = p.bekleyenler.slice(0, ILK)
  const kunye: Array<[string, string]> = [['Durum', ya(p.durum)], ['Öncelik', ya(p.oncelik === null ? null : String(p.oncelik))], ['Tür', ya(p.tur)], ['Formülasyon', ya(p.formulasyon)], ['Analitik', ya(p.analitik)], ['Hedef bitiş', p.hedefGecti ? `<span class="gec">${tarihYa(p.hedefBitis)}</span>` : tarihYa(p.hedefBitis)]]
  const kunyeGenisligi = (GENISLIK - 5 * 12) / 6

  // Satırdaki en uzun hücrenin satır sayısı (en çok 2 gösterilir).
  const satir = (hucreler: Array<[metin: string | null, yuzde: number]>) => Math.min(2, Math.max(...hucreler.map(([m, y]) => satirSayisi(m ?? '—', (GENISLIK * y) / 100 - HUCRE_BOSLUGU, 11))))
  const gorevSatirlari = (l: RaporGorevi[]) => l.map((g) => satir([[g.ad, 49], [g.sorumlu, 15]]))
  const bolumler = [
    { satirlar: gorevSatirlari(geciken), fazla: p.gecikenler.length > ILK },
    { satirlar: gorevSatirlari(siradaki), fazla: false },
    { satirlar: siparis.map((s) => satir([[s.ad, 44], [s.kategori, 18]])), fazla: p.bekleyenler.length > ILK }
  ]
  // Dolu kutular ikişer yan yana; tek kalan kutu bütün genişliği kullanır. ihtiyac: sıradaki en uzun açıklamanın satır sayısı.
  const siralar = p.aciklamalar.flatMap((_, i, l) => (i % 2 === 0 ? [l.slice(i, i + 2)] : []))
  const ihtiyac = siralar.map((l) => Math.max(...l.map((a) => satirSayisi(a.metin, l.length === 1 ? GENISLIK : (GENISLIK - 20) / 2, 12))))
  const yeterli = ihtiyac.reduce((t, n) => t + Math.min(EN_AZ_ACIKLAMA, n), 0)
  // Açıklamaların yazısına kalan satır sayısı (bütün sıralar birlikte).
  const sigan = (sikilik: Sikilik): number => {
    const tablolar = bolumler.reduce((t, b) => t + 26 + (b.satirlar.length === 0 ? 18 : 26 + b.satirlar.reduce((x, n) => x + SATIR[sikilik] + (sikilik >= 2 ? 0 : (n - 1) * EK_SATIR), 0) + (b.fazla ? 20 : 0)), 0)
    const ust = 36 + Math.max(53, 17 + 27 * Math.min(2, satirSayisi(p.ad, 540, 21))) + 20 // başlık bandı (logo 53) ve iç boşluk
    const kunyeYuksekligi = 16 + 18 * Math.min(2, Math.max(satirSayisi(p.formulasyon ?? '—', kunyeGenisligi, 12.5), satirSayisi(p.analitik ?? '—', kunyeGenisligi, 12.5), satirSayisi(p.tur ?? '—', kunyeGenisligi, 12.5)))
    const kutu = 24 + 21 * satirSayisi(p.ozet, GENISLIK - 28, 13)
    const sabit = ust + kunyeYuksekligi + kutu + 34 + 26 + 50 + ARALIK[sikilik] * 7
    const basliklar = Math.max(1, siralar.length) * (ACIKLAMA_SATIRI + ACIKLAMA_ARALIGI) - ACIKLAMA_ARALIGI
    return Math.floor((SAYFA_YUKSEKLIGI - sabit - tablolar - 26 - basliklar) / ACIKLAMA_SATIRI)
  }
  const sikilik: Sikilik = ([0, 1, 2] as const).find((s) => sigan(s) >= yeterli) ?? (sigan(2) >= siralar.length ? 2 : 3)
  const paylar = paylastir(ihtiyac, sigan(sikilik))

  const oran = (ad: string, i: OzetIlerlemesi | null, birim: string) => `<div><p><b>${ad}</b><span>${i === null || i.yuzde === null ? '—' : `%${i.yuzde} · ${i.tamamlanan} / ${i.uygulanabilir} ${birim}`}</span></p>${cubuk(i?.yuzde ?? null)}</div>`
  const bolum = (baslik: string, sayi: number | null, icerik: string, fazla = '') => `<div><h2>${baslik}${sayi === null ? '' : ` (${sayi})`}</h2>${icerik === '' ? YOK : icerik}${fazla === '' ? '' : `<p class="fazla">${fazla}</p>`}</div>`
  const fazla = (n: number, ad: string) => (n > ILK ? `ve ${n - ILK} ${ad} daha` : '')
  const aciklama = (a: ProjeDurumu['aciklamalar'][number], satir: number) =>
    `<div><p><b>${a.ad}</b> <span>· ${gunYazisi(isoGun(new Date(a.tarih)))}</span></p><p class="metin" style="-webkit-line-clamp:${satir}">${kacir(a.metin)}</p></div>`
  const aciklamalar = siralar.map((l, i) => `<div class="${l.length === 1 ? 'tek' : 'iki'}">${l.map((a) => aciklama(a, paylar[i]!)).join('')}</div>`).join('')

  return `<section class="proje s${Math.min(2, sikilik)}${sikilik === 3 ? ' s3' : ''}">${bant(p.ad, `Durum Raporu · ${an}`, logo)}<div class="ic">
<div class="kunye">${kunye.map(([ad, d]) => `<div><span>${ad}</span><b>${d}</b></div>`).join('')}</div>
<p class="kutu">${kacir(p.ozet)}</p>
<div class="iki oranlar">${oran('Genel ilerleme', p.genel, 'görev')}${oran('Milestone ilerleme', p.milestone, 'adım')}</div>
${bolum('Milestone fazları', null, p.fazlar.length === 0 ? '' : `<div class="fazlar">${p.fazlar.map(faz).join('')}</div>`)}
${bolum('Geciken görevler', p.gecikenler.length, geciken.length === 0 ? '' : tablo(geciken, GECIKEN), fazla(p.gecikenler.length, 'görev'))}
${bolum('Devam eden ve sıradaki görevler', null, siradaki.length === 0 ? '' : tablo(siradaki, SIRADAKI))}
${bolum('Bekleyen siparişler', p.bekleyenler.length, siparis.length === 0 ? '' : tablo(siparis, SIPARIS), fazla(p.bekleyenler.length, 'sipariş'))}
<div class="aciklamalar"><h2>Son açıklamalar</h2>${aciklamalar === '' ? YOK : aciklamalar}</div>
</div></section>`
}

// Kalan satırları açıklama sıralarına paylaştırır: her sıra en az bir satır alır, hiçbiri ihtiyacından çoğunu almaz.
function paylastir(ihtiyac: readonly number[], satir: number): number[] {
  const paylar = ihtiyac.map(() => 1)
  for (let kalan = satir - paylar.length; kalan > 0; kalan--) {
    const acik = paylar.flatMap((n, i) => (n < ihtiyac[i]! ? [i] : []))
    if (acik.length === 0) break
    paylar[acik.reduce((a, b) => (paylar[b]! < paylar[a]! ? b : a))]!++
  }
  return paylar
}

// Fazın rengi ve yazısı programdaki Milestone şeridi gibidir: hepsi tamam grafit, bir kısmı camgöbeği, hiçbiri gri.
function faz(f: FazIlerlemesi): string {
  const bitti = f.uygulanabilir > 0 && f.tamamlanan === f.uygulanabilir
  const yazi = f.uygulanabilir === 0 ? 'U.Y.' : bitti ? '✔ Tamamlandı' : `%${f.yuzde ?? 0} · ${f.tamamlanan} / ${f.uygulanabilir}`
  return `<div class="${bitti ? 'bitti' : f.tamamlanan > 0 ? 'suren' : 'bos'}"><b>${f.no} · ${kacir(f.ad)}</b><span>${yazi}</span></div>`
}

// Ölçüler onaylı çizimdendir. Sayfa altındaki 14 mm alt bilginindir. Genel özetin devam sayfalarındaki 12 mm (45 px) üst
// boşluk, yinelenen tablo başlığının boş ilk satırıdır (.bosluk; ilk sayfada tablo o kadar yukarı alınır). Adlı @page ile
// yapılmaz: Electron 33'teki Chromium 130 art arda gelen adlı sayfaların kenar boşluğunu birer atlayarak uyguluyor.
const CSS = `
@page{size:A4;margin:0 0 14mm}
*{box-sizing:border-box}
body{margin:0;font-family:'IBM Plex Sans',sans-serif;color:#0F1B2D;background:#FFFFFF;-webkit-print-color-adjust:exact}
h1,h2,p{margin:0}
b{font-weight:600}
header{display:flex;align-items:center;gap:18px;padding:16px 40px;background:#1F2933;color:#FFFFFF;border-bottom:4px solid #22B8CF}
header div{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
header h1{font-size:21px;line-height:27px;font-weight:700;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
header p{font-size:12px;color:#C9D2DD}
header img{width:118px;height:auto}
.ic{padding:20px 40px 0;display:flex;flex-direction:column;gap:18px}
h2{font-size:13.5px;line-height:18px;font-weight:700;margin-bottom:8px;break-after:avoid}
h2 small{font-size:inherit;font-weight:400;color:#5B6576}
.iki{display:grid;grid-template-columns:1fr 1fr;gap:28px}
.yok{font-size:12px;line-height:18px;color:#5B6576}
.gec{color:#B42318}
table{border-collapse:collapse;width:100%;table-layout:fixed}
thead{display:table-header-group}
tr{break-inside:avoid}
.uzun{margin-top:-45px}
.uzun .bosluk td{height:45px;padding:0;border:0}
.uzun th,.uzun td{padding-left:4px;padding-right:4px}
th{font-size:10.5px;line-height:14px;font-weight:600;text-align:left;padding:6px;background:#334155;color:#FFFFFF}
td{font-size:11px;line-height:15px;padding:5px 6px;border-bottom:1px solid #E2E7EF;vertical-align:middle;overflow-wrap:anywhere}
.c{text-align:center}
.cubuk{flex:1;height:8px;background:#E7EBF2;border-radius:4px;overflow:hidden}
.cubuk i{display:block;height:100%;background:#0E7490;border-radius:4px}
.cumle{font-size:13.5px;line-height:1.55}
.kutular{display:flex;gap:10px}
.kutular div{flex:1;padding:12px 14px;border:1px solid #E2E7EF;border-radius:10px;display:flex;flex-direction:column;gap:2px}
.kutular b{font-size:24px;line-height:31px;font-weight:700}
.kutular span{font-size:11.5px;color:#5B6576}
.durumlar{display:grid;grid-template-columns:104px 1fr 22px;align-items:center;gap:7px 10px;font-size:12px}
.durumlar div{height:12px}
.durumlar i{display:block;height:100%;background:#0E7490;border-radius:0 4px 4px 0}
.durumlar b{text-align:right}
.ozet .iki{break-inside:avoid}
.oran{display:flex;align-items:center;gap:6px}
.oran .cubuk{height:6px}
.oran span{width:32px;text-align:right}
.proje{break-before:page;height:${SAYFA_YUKSEKLIGI}px;overflow:hidden;break-inside:avoid}
.proje:first-child{break-before:auto}
.kunye{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:12px}
.kunye div{display:flex;flex-direction:column;gap:1px}
.kunye span{font-size:10.5px;color:#5B6576}
.kunye b{font-size:12.5px;line-height:18px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.kunye .gec{font-size:inherit;color:#B42318}
.kutu{padding:12px 14px;background:#E8F6F9;border-radius:8px;font-size:13px;line-height:21px}
.oranlar p{display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px}
.fazlar{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
.fazlar div{height:50px;padding:0 16px 0 20px;display:flex;flex-direction:column;justify-content:center;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,0 100%,12px 50%)}
.fazlar div:first-child{padding-left:12px;clip-path:polygon(0 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,0 100%)}
.fazlar b{font-size:11px;font-weight:700;line-height:1.2}
.fazlar span{font-size:10.5px}
.bitti{background:#1F2933;color:#FFFFFF}.suren{background:#22B8CF}.bos{background:#E2E7EF}
.proje td>div{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.fazla{font-size:11px;line-height:16px;padding-top:4px;color:#5B6576}
.s1 .ic{gap:${ARALIK[1]}px}.s2 .ic{gap:${ARALIK[2]}px}.s3 .ic{gap:${ARALIK[3]}px}
.s1 td,.s2 td{padding-top:3px;padding-bottom:3px}
.s2 td>div{-webkit-line-clamp:1}
.aciklamalar .iki,.aciklamalar .tek{gap:20px;font-size:12px;line-height:18px}
.aciklamalar>div+div{margin-top:${ACIKLAMA_ARALIGI}px}
.aciklamalar span{color:#5B6576}
.metin{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;overflow-wrap:anywhere}
`
