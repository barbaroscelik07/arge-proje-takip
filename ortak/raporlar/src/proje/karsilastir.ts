import { bilgiBolumleriniOku, DURUM_KUTULARI, etkinMaddeSekmesi, siraliGorevler } from '../../../veri/src/index.js'
import { adAnahtari } from '../aktarim/malzeme.js'
import { yerler, yerYazisi, type HucreYeri } from './adlar.js'
import type { HucreTuru } from './deger.js'
import { ayniDeger, degerMetni } from './okumaDegerleri.js'
import { elleDeger, satirKoku, satirYolu, yeniSatirAdi, type OkunanRapor, type OnculBagi, type RaporUyarisi, type SilinenSatir, type YeniDeger, type YeniSatir } from './oku.js'
import type { HucreKaydi } from './program.js'
import { raporHucreleri } from './rapor.js'

// F5-44: Okunan raporun programdaki projeyle karşılaştırılması (E 11, 12, 20, 23). Hiçbir şey yazmaz; önizlemenin
// göstereceği ve programın yazacağı değişiklikleri verir.

export interface RaporDegisimi { yer: HucreYeri; yol: string; tur: HucreTuru; programdaki: unknown; exceldeki: unknown; programdakiYazi: string; exceldekiYazi: string }
export interface RaporKarsilastirmasi {
  degisiklikler: RaporDegisimi[] // yalnızca Excel'de değişmiş: sorulmadan yazılır
  cakismalar: RaporDegisimi[] // ikisinde de değişmiş ve farklı: sorulur, "Excel'deki" seçili gelir
  yeniSatirlar: YeniSatir[]
  // Daha önce aktarılmış olabilecek satır: "Var olanı güncelle" (seçili; degisiklikler) ya da "Yeni satır olarak ekle" (satir).
  belkiAktarilmis: Array<{ satir: YeniSatir; varOlan: { satir: string; yol: string; ad: string }; degisiklikler: RaporDegisimi[] }>
  silinenler: SilinenSatir[] // projede tek soru; "Kalsın" seçili gelir. Yeni açılan projede sorulmaz, yazılmaz
  uyarilar: RaporUyarisi[]
  bolumler: Array<{ ad: string; degisiklikler: OnizlemeSatiri[] }> // "Değişecek bilgiler"; sorulanlar yoktur
}
// Arayüzdeki "Değişecek bilgiler" satırıyla aynı biçimde (RaporAktarimi.tsx, RaporDegisikligi).
export type OnizlemeSatiri = { kimlik: string; satir: string; sutun?: string; programdaki: string; exceldeki: string } | { kimlik: string; satir: string; yeni: Array<{ ad: string; deger: string }> }

// veriler: projenin programdaki bölümleri; proje programda yoksa ya da rapor başka ortak klasördense null (yeni proje:
// rapor.veriler üzerine bu değişiklikler yazılır).
export function raporuKarsilastir(rapor: OkunanRapor, veriler: Record<string, unknown> | null): RaporKarsilastirmasi {
  const simdiki = veriler ?? rapor.veriler
  const hucreler = raporHucreleri(simdiki).filter((k): k is HucreKaydi & { tur: HucreTuru } => k.tur !== 'gri' && !k.satir.startsWith('baslik:'))
  const programda = new Map(hucreler.map((k) => [k.yol, k]))
  const nolar = new Map(siraliGorevler(simdiki['gorevler']).map(([k, g]) => [g.no, k]))
  const oku = (k: HucreKaydi): unknown => (k.yol.endsWith('/oncul') && k.ilk !== null ? { gorev: nolar.get(k.ilk as number) } : elleDeger(k))
  const onculYazisi = (v: unknown): string => {
    if (v === null || v === undefined) return ''
    const b = v as OnculBagi
    if ('gorev' in b) return String([...nolar].find(([, k]) => k === b.gorev)?.[0] ?? '')
    const y = rapor.yeniSatirlar.find((x) => x.kod === b.yeni)
    return y === undefined ? '' : `${y.no ?? ''} ${yeniSatirAdi(y)} (yeni)`.trim()
  }
  const yazi = (yol: string, tur: HucreTuru, v: unknown): string => (yol.endsWith('oncul') ? onculYazisi(v) : degerMetni(tur, v))
  const uyarilar = [...rapor.uyarilar]
  const [degisiklikler, cakismalar]: [RaporDegisimi[], RaporDegisimi[]] = [[], []]

  // Öncül olarak yazılan görev programda bu arada silinmişse bağ kurulmaz.
  const onculSilinmis = (v: unknown): boolean => typeof v === 'object' && v !== null && 'gorev' in v && ![...nolar.values()].includes((v as { gorev: string }).gorev)
  const onculUyarisi = (yer: string): void => { uyarilar.push({ tur: 'silinmis', metin: `${yer}: Öncül olarak yazılan görev programda silinmiş, alınmadı.` }) }

  for (const d of rapor.degisenler) {
    if (d.yol.endsWith('/oncul') && onculSilinmis(d.deger)) { onculUyarisi(yerYazisi(d.yer)); continue }
    const k = programda.get(d.yol)
    if (!yeriVar(simdiki, d.yol) || (k !== undefined && k.tur !== d.tur)) {
      uyarilar.push({ tur: 'silinmis', metin: `${yerYazisi(d.yer)}: Programda ${k === undefined ? 'silinmiş' : 'türü değişmiş'}, Excel'deki ${degerMetniTirnakli(yazi(d.yol, d.tur, d.deger))} alınmadı.` })
      continue
    }
    const programdaki = k === undefined ? null : oku(k)
    if (ayniDeger(d.deger, programdaki)) continue
    // Öncülden hesaplanan başlangıçta programdaki yazı hesaplanan tarihtir.
    const degisim: RaporDegisimi = { yer: d.yer, yol: d.yol, tur: d.tur, programdaki, exceldeki: d.deger, programdakiYazi: yazi(d.yol, d.tur, k?.hesap ? k.ilk : programdaki), exceldekiYazi: yazi(d.yol, d.tur, d.deger) }
    ;(ayniDeger(programdaki, d.ilk) ? degisiklikler : cakismalar).push(degisim)
  }

  const yeniler = rapor.yeniSatirlar.map((y) => {
    if (!y.degerler.some((d) => d.alan === 'oncul' && onculSilinmis(d.deger))) return y
    onculUyarisi(`${yeniSatirAdi(y)} (yeni) · Öncül görev no`)
    return { ...y, degerler: y.degerler.filter((d) => d.alan !== 'oncul') }
  })
  const { yeniSatirlar, belkiAktarilmis } = veriler === null ? { yeniSatirlar: yeniler, belkiAktarilmis: [] } : oncekiAktarim({ ...rapor, yeniSatirlar: yeniler }, simdiki, hucreler, oku, yazi)
  const silinenler = rapor.silinenler.filter((s) => yeriVar(simdiki, s.yol))

  const bolumler: RaporKarsilastirmasi['bolumler'] = []
  const ekle = (ad: string, satir: OnizlemeSatiri): void => { const b = bolumler.find((x) => x.ad === ad); if (b) b.degisiklikler.push(satir); else bolumler.push({ ad, degisiklikler: [satir] }) }
  for (const d of degisiklikler) ekle(d.yer.bolum, { kimlik: d.yol, satir: d.yer.satir, ...(d.yer.sutun === undefined ? {} : { sutun: d.yer.sutun }), programdaki: d.programdakiYazi, exceldeki: d.exceldekiYazi })
  for (const y of yeniSatirlar) ekle(y.bolum, { kimlik: y.kod, satir: yeniSatirAdi(y), yeni: [...(y.grup === undefined ? [] : [{ ad: 'Grup', deger: y.grup.ad }]), ...(y.uretici ? [{ ad: 'Üretici', deger: y.uretici }] : []), ...y.degerler.map((d) => ({ ad: d.ad, deger: yazi(d.alan, d.tur, d.deger) })).filter((d) => d.deger !== y.ad)] })
  return { degisiklikler, cakismalar, yeniSatirlar, belkiAktarilmis, silinenler, uyarilar, bolumler }
}

const degerMetniTirnakli = (s: string): string => (s === '' ? 'boş değer' : `"${s}"`)

// ---------------------------------------------------------------- programdaki yeri

const KAPLAR: ReadonlySet<string> = new Set(['bilgiBolumleri', 'alanlar', 'tablolar', 'satirlar', 'etkinMaddeler', 'menseiler', 'gorevler'])
// Hücrenin satırı, alanı ya da sütunu programda duruyor mu. Hiç yazılmamış açıklama kutusunun kaydı yoktur ama yeri vardır.
export function yeriVar(veriler: Record<string, unknown>, yol: string): boolean {
  const p = yol.split('/')
  let x = veriler[p[0]!] as Record<string, any> | undefined
  if (x === undefined) return false
  for (let i = 1; i < p.length - 1; i++) {
    if (!KAPLAR.has(p[i]!)) continue
    const kap = x?.[p[i]!] as Record<string, any> | undefined
    const kimlik = p[++i]!
    if (kap === undefined || kap === null || !Object.hasOwn(kap, kimlik)) return p[i - 1] === 'alanlar' && ((Object.values(DURUM_KUTULARI) as string[]).includes(kimlik) || kimlik === 'proje_turu')
    if (p[i - 1] === 'tablolar' && p[i + 3] !== undefined && kap[kimlik].sutunlar?.[p[i + 3]!] === undefined) return false
    x = kap[kimlik]
  }
  return true
}

// ---------------------------------------------------------------- aynı dosyanın yeniden aktarılması (E 23)

interface ProgramSatiri { satir: string; yol: string; tablo: string; ad: string; uretici: string; degerler: Map<string, HucreKaydi & { tur: HucreTuru }> }

function oncekiAktarim(
  rapor: OkunanRapor, veriler: Record<string, unknown>, hucreler: ReadonlyArray<HucreKaydi & { tur: HucreTuru }>, oku: (k: HucreKaydi) => unknown, yazi: (yol: string, tur: HucreTuru, v: unknown) => string
): Pick<RaporKarsilastirmasi, 'yeniSatirlar' | 'belkiAktarilmis'> {
  const bosta = new Set(raporaSonradanEklenenler(rapor, veriler, hucreler))
  const yeni = new Set(rapor.yeniSatirlar)
  const ayniYer = (y: YeniSatir, s: ProgramSatiri): boolean => s.tablo === (y.tablo === 'lot' ? `lot/${y.etkinMadde!}` : y.tablo)
  const adlar = new Map(siraliGorevler(veriler['gorevler']).map(([k, g]) => [k, adAnahtari(g.ad)]))
  // Dosyadaki yeni göreve bağlı öncül, programdaki aynı adlı görevle karşılaştırılır.
  const ayni = (d: YeniDeger, s: ProgramSatiri): boolean => {
    const k = s.degerler.get(d.alan)
    const v = k === undefined ? null : oku(k)
    if (d.alan === 'oncul' && v !== null && 'yeni' in (d.deger as object)) return adlar.get((v as { gorev: string }).gorev) === adAnahtari(rapor.yeniSatirlar.find((y) => y.kod === (d.deger as { yeni: string }).yeni)!.ad)
    return ayniDeger(d.deger, v)
  }
  // Görevde ve tabloda ad; etkin madde siparişinde (malzemesi yerinden bellidir) üretici.
  const ayniAd = (y: YeniSatir, s: ProgramSatiri): boolean => (y.tablo === 'lot' ? adAnahtari(y.uretici ?? '') === adAnahtari(s.uretici) : adAnahtari(y.ad) === adAnahtari(s.ad))
  for (const y of yeni) {
    const s = [...bosta].find((x) => ayniYer(y, x) && ayniAd(y, x) && y.degerler.every((d) => ayni(d, x)))
    if (s === undefined) continue
    bosta.delete(s)
    yeni.delete(y)
  }
  const belkiAktarilmis: RaporKarsilastirmasi['belkiAktarilmis'] = []
  const yer = yerler(veriler)
  for (const y of yeni) {
    const s = [...bosta].find((x) => ayniYer(y, x) && ayniAd(y, x) && (y.tablo === 'lot' || y.ad !== ''))
    if (s === undefined) continue
    bosta.delete(s)
    yeni.delete(y)
    belkiAktarilmis.push({
      satir: y, varOlan: { satir: s.satir, yol: s.yol, ad: s.ad },
      degisiklikler: y.degerler.filter((d) => !ayni(d, s)).map((d) => {
        const k = s.degerler.get(d.alan)
        const yol = `${s.yol}/${d.alan}`
        const programdaki = k === undefined ? null : oku(k)
        return { yer: yer({ satir: s.satir, yol, baslik: d.ad }), yol, tur: d.tur, programdaki, exceldeki: d.deger, programdakiYazi: yazi(yol, d.tur, k?.hesap ? k.ilk : programdaki), exceldekiYazi: yazi(yol, d.tur, d.deger) }
      })
    })
  }
  return { yeniSatirlar: rapor.yeniSatirlar.filter((y) => yeni.has(y)), belkiAktarilmis }
}

// Programda olup raporda bulunmayan satırlar: rapor alındıktan sonra eklenmişlerdir.
function raporaSonradanEklenenler(rapor: OkunanRapor, veriler: Record<string, unknown>, hucreler: ReadonlyArray<HucreKaydi & { tur: HucreTuru }>): ProgramSatiri[] {
  const raporda = new Set(rapor.satirlar)
  const ureticiler = new Map<string, string>(etkinMaddeSekmesi(veriler).etkinMaddeler.flatMap((em) => em.menseiler.map((m) => [`${em.kimlik}/${m.kimlik}`, m.uretici] as const)))
  const ilkSutunlar = new Map<string, string | undefined>(bilgiBolumleriniOku(veriler).flatMap((b) => b.tablolar.map((t) => [`${b.kimlik}/${t.kimlik}`, t.sutunlar[0]?.kimlik] as const)))
  const satirlar = new Map<string, ProgramSatiri>()
  for (const k of hucreler) {
    const satir = satirKoku(k.satir)
    const [tur, yer = ''] = [satir.slice(0, satir.indexOf(':')), satir.slice(satir.indexOf(':') + 1)]
    if (!['gorev', 'ted', 'lot', 'bilgi'].includes(tur) || raporda.has(satir)) continue
    const yol = satirYolu(k.yol)
    const [em, mensei] = yer.split('/')
    const s: ProgramSatiri = satirlar.get(satir) ?? { satir, yol, tablo: tur === 'gorev' ? 'gorevler' : tur === 'ted' ? 'tedarik' : tur === 'lot' ? `lot/${em!}` : yer.split('/').slice(0, 2).join('/'), ad: '', uretici: tur === 'lot' ? (ureticiler.get(`${em!}/${mensei!}`) ?? '') : '', degerler: new Map() }
    const alan = k.yol.slice(yol.length + 1)
    s.degerler.set(alan, k)
    if (typeof k.ilk === 'string' && alan === (tur === 'gorev' ? 'ad' : tur === 'ted' ? 'malzeme' : tur === 'bilgi' ? ilkSutunlar.get(s.tablo) : '')) s.ad = k.ilk
    satirlar.set(satir, s)
  }
  return [...satirlar.values()]
}
