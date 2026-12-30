import type ExcelJS from 'exceljs'
import { gorevDurumu, gorevlerSekmesi, gunFarki, tedarikSekmesi, type ProjeGorevi, type ProjeGorevleriVerisi } from '../../../veri/src/index.js'
import { KAPANMIS } from '../durum/veri.js'
import { gorevAraligi } from './gorevler.js'
import { formul, yazi, type Deger } from './gorunum.js'
import type { ProjeRaporuVerisi } from './rapor.js'
import { LISTE_SUTUNLARI, siparisListeleri, TEDARIK_KIMLIGI, TEDARIK_SUTUNU } from './tedarik.js'

// F4-04: Gizli "Hesap" sayfası (E 7): Proje Kartı'ndaki gri kutuların ara hesapları. Kurallar programdakiyle aynıdır
// (ilerleme.ts, milestoneHesabi.ts); Excel'de görev ya da sipariş değişince kendiliğinden yenilenir. Yalnızca Excel 2010
// ve sonrasındaki işlevler kullanılır. TEXT ile tarih yazılmaz: biçim harfleri Excel'in diline göre değişir.

export const HESAP_SAYFASI = 'Hesap'
const h = (adres: string): string => `${HESAP_SAYFASI}!${adres}`
export const ILERLEME_HUCRELERI = { genel: h('$B$4'), milestone: h('$B$9') } as const // yüzdeler; hesaplanamıyorsa boş

// Yüzde programdaki gibi yuvarlanır (yarım yukarı); bütün işler bitmeden 100 olmaz. Bölme tam sayılarla yapılır.
const yuzde = (tamam: string, toplam: string): string => `IF(${toplam}=0,"",IF(AND(${tamam}<${toplam},INT((200*${tamam}+${toplam})/(2*${toplam}))=100),99,INT((200*${tamam}+${toplam})/(2*${toplam}))))`
const gun = (x: string): string => `TEXT(DAY(${x}),"00")&"."&TEXT(MONTH(${x}),"00")&"."&YEAR(${x})`
const tarihYazisi = (iso: string): string => iso.split('-').reverse().join('.')

export interface HesapPlani {
  genel: Deger // "%73 · 22 / 30 görev"
  milestone: Deger // "%81 · 13 / 16"
  geciken: Deger // "1 (en uzun 14 gün)"
  siparisDurumu: (urun: string) => Deger // referans ürünün siparişleri, her biri kendi satırında
  yaz: (kitap: ExcelJS.Workbook, durumAdresi: string) => void // durumAdresi: karttaki proje durumu hücresi
}

type Satir = Array<string | number | Deger | null>

export function hesapPlani(p: ProjeRaporuVerisi): HesapPlani {
  const gorevVerisi = p.veriler['gorevler'] as Partial<ProjeGorevleriVerisi> | undefined
  const kartGorevleri = gorevlerSekmesi(gorevVerisi, null, p.bugun).gruplar.flatMap((g) => g.gorevler)
  const { no, ad, durum, bitis } = gorevAraligi(p)
  const sayim = (d: string) => `COUNTIFS(${ad},"?*",${durum},"${d}")`

  // ---- ilerlemeler ve geciken görev (A, B sütunları)
  const gecikenler = p.kapanmis ? [] : kartGorevleri.filter((g) => g.gecikmeli)
  const enUzun = Math.max(0, ...gecikenler.map((g) => gunFarki(g.planlananBitis.tarih!, p.bugun) ?? 0))
  const m = p.milestone
  const adimlar = p.tanim?.adimlar ?? []
  const ilkSatir = 2
  const sonAdim = ilkSatir + adimlar.length - 1
  const baglar = adimlar.flatMap((a) => a.gorevler.map((g) => ({ adim: a.no, gorev: g })))
  const sonBag = ilkSatir + baglar.length - 1
  const sayilar = (durumAdresi: string): Array<[string, Deger]> => {
    const kapali = `OR(${durumAdresi}="${KAPANMIS[0]}",${durumAdresi}="${KAPANMIS[1]}")`
    return [
      ['Tamamlanan görev', formul(sayim('Tamamlandı'), { value: p.genel.tamamlanan })],
      ['Uygulanabilir görev', formul(`COUNTIF(${ad},"?*")-${sayim('Uygulanamaz')}`, { value: p.genel.uygulanabilir })],
      ['Genel ilerleme (%)', formul(yuzde('B2', 'B3'), { value: p.genel.yuzde })],
      ['Geciken görev', formul(`IF(${kapali},0,COUNTIFS(${ad},"?*",${bitis},"<"&TODAY(),${durum},"<>Tamamlandı",${durum},"<>Uygulanamaz"))`, { value: gecikenler.length })],
      ['En uzun gecikme (gün)', diziFormulu('B6', `MAX(0,IF(ISNUMBER(${bitis}),IF((${ad}<>"")*(${durum}<>"Tamamlandı")*(${durum}<>"Uygulanamaz"),TODAY()-${bitis},0),0))*(B5>0)`, enUzun)],
      ...(m === null ? [] : ([
        ['Tamamlanan Milestone adımı', formul(`SUM(I${ilkSatir}:I${sonAdim})`, { value: m.tamamlanan })],
        ['Uygulanabilir Milestone adımı', formul(`COUNT(D${ilkSatir}:D${sonAdim})-SUM(H${ilkSatir}:H${sonAdim})`, { value: m.uygulanabilir })],
        ['Milestone ilerleme (%)', formul(yuzde('B7', 'B8'), { value: m.yuzde })]
      ] as Array<[string, Deger]>))
    ]
  }

  // ---- Milestone adımları (D–I) ve bağlı görevleri (K–O)
  const gorevler = Object.values((gorevVerisi?.gorevler ?? {}) as Record<string, ProjeGorevi>)
  const say = (g: number, d?: string) => gorevler.filter((x) => x.no === g && (d === undefined || gorevDurumu(x) === d)).length
  const bagSatirlari = baglar.map(({ adim, gorev }, i): Satir => {
    const r = ilkSatir + i
    return [
      adim, gorev,
      formul(`COUNTIFS(${ad},"?*",${no},L${r})`, { value: say(gorev) }),
      formul(`COUNTIFS(${ad},"?*",${no},L${r},${durum},"Uygulanamaz")`, { value: say(gorev, 'Uygulanamaz') }),
      formul(`COUNTIFS(${ad},"?*",${no},L${r},${durum},"Tamamlandı")`, { value: say(gorev, 'Tamamlandı') })
    ]
  })
  const topla = (adim: number, s: number) => bagSatirlari.reduce((t, b) => t + (b[0] === adim ? ((b[s] as Deger).value as ExcelJS.CellFormulaValue).result as number : 0), 0)
  const adimSatirlari = adimlar.map((a, i): Satir => {
    const r = ilkSatir + i
    const toplam = (sutun: string) => (baglar.length === 0 ? '0' : `SUMIF($K$${ilkSatir}:$K$${sonBag},D${r},$${sutun}$${ilkSatir}:$${sutun}$${sonBag})`)
    const [bagli, uygulanamaz, tamam] = [topla(a.no, 2), topla(a.no, 3), topla(a.no, 4)]
    return [
      a.no, a.ad,
      formul(toplam('M'), { value: bagli }),
      formul(`F${r}-${toplam('N')}`, { value: bagli - uygulanamaz }),
      formul(`IF(AND(F${r}>0,G${r}=0),1,0)`, { value: bagli > 0 && bagli === uygulanamaz ? 1 : 0 }),
      formul(`IF(AND(G${r}>0,${toplam('O')}=G${r}),1,0)`, { value: bagli > uygulanamaz && tamam === bagli - uygulanamaz ? 1 : 0 })
    ]
  })

  // ---- referans ürünlerin siparişleri (Q–U)
  const bul = (sutun: string, r: number) => {
    const x = `INDEX(${TEDARIK_SUTUNU[sutun]},MATCH(Q${r},${TEDARIK_KIMLIGI},0))`
    return `IFERROR(IF(${x}="","",${x}),"")`
  }
  const siparisler = tedarikSekmesi(p.veriler).satirlar.filter((s) => s.referans_urun != null)
  const siparisYazilari = siparisler.map((s) => {
    const ek = s.gelis_tarihi ? ` · ${tarihYazisi(s.gelis_tarihi)}` : s.tahmini_gelis ? ` · tahmini ${tarihYazisi(s.tahmini_gelis)}` : ''
    return `${s.durum.metin.trim() === '' ? 'Durum girilmedi' : s.durum.metin}${ek}`
  })
  const siparisSatirlari = siparisler.map((s, i): Satir => {
    const r = ilkSatir + i
    return [
      `ted:${s.kimlik}`,
      formul(bul('durum', r), { value: s.durum.metin }),
      formul(bul('gelis_tarihi', r), tarih(s.gelis_tarihi)),
      formul(bul('tahmini_gelis', r), tarih(s.tahmini_gelis)),
      formul(`IF(COUNTIF(${TEDARIK_KIMLIGI},Q${r})=0,"",IF(R${r}="","Durum girilmedi",R${r})&IFERROR(IF(S${r}<>""," · "&${gun(`S${r}`)},IF(T${r}<>""," · tahmini "&${gun(`T${r}`)},"")),""))`, { value: siparisYazilari[i]! })
    ]
  })

  return {
    genel: formul(`IF(${h('$B$3')}=0,"—","%"&${h('$B$4')}&" · "&${h('$B$2')}&" / "&${h('$B$3')}&" görev")`, { value: p.genel.yuzde === null ? '—' : `%${p.genel.yuzde} · ${p.genel.tamamlanan} / ${p.genel.uygulanabilir} görev` }),
    milestone: m === null ? { value: '—' } : formul(`IF(${h('$B$8')}=0,"—","%"&${h('$B$9')}&" · "&${h('$B$7')}&" / "&${h('$B$8')})`, { value: m.yuzde === null ? '—' : `%${m.yuzde} · ${m.tamamlanan} / ${m.uygulanabilir}` }),
    geciken: formul(`IF(${h('$B$5')}=0,"0",${h('$B$5')}&" (en uzun "&${h('$B$6')}&" gün)")`, { value: gecikenler.length === 0 ? '0' : `${gecikenler.length} (en uzun ${enUzun} gün)` }),
    siparisDurumu: (urun) => {
      const sira = siparisler.flatMap((s, i) => (s.referans_urun === urun ? [i] : []))
      if (sira.length === 0) return { value: null }
      const [ilk, ...oteki] = sira.map((i) => h(`$U$${ilkSatir + i}`))
      return formul(`${ilk}${oteki.map((x) => `&IF(${x}="","",CHAR(10)&${x})`).join('')}`, { value: sira.map((i) => siparisYazilari[i]!).join('\n') })
    },
    yaz: (kitap, durumAdresi) => {
      const ws = kitap.addWorksheet(HESAP_SAYFASI, { state: 'hidden' })
      const tablo = (sutun: number, basliklar: string[], satirlar: Satir[]) =>
        [basliklar, ...satirlar].forEach((satir, i) => satir.forEach((d, j) => {
          const c = ws.getCell(1 + i, sutun + j)
          const { value, numFmt } = typeof d === 'object' && d !== null ? d : { value: d, numFmt: undefined }
          c.value = value
          if (numFmt !== undefined) c.numFmt = numFmt
          c.font = yazi({ kalin: i === 0 })
        }))
      tablo(1, ['Hesap', 'Değer'], sayilar(durumAdresi))
      if (adimlar.length > 0) {
        tablo(4, ['Adım', 'Milestone', 'Bağlı görev', 'Uygulanabilir', 'Uygulanamaz (1)', 'Tamamlandı (1)'], adimSatirlari)
        tablo(11, ['Adım', 'Görev no', 'Projede var', 'Uygulanamaz', 'Tamamlandı'], bagSatirlari)
      }
      if (siparisler.length > 0) tablo(17, ['Sipariş', 'Durum', 'Geliş tarihi', 'Tahmini geliş', 'Yazı'], siparisSatirlari)
      // F4-50: Tedarik'teki açılır listelerin seçenekleri
      const { kategoriler, durumlar } = siparisListeleri(p.veriler)
      tablo(LISTE_SUTUNLARI.kategori.no, ['Kategoriler'], kategoriler.map((x) => [x]))
      tablo(LISTE_SUTUNLARI.durum.no, ['Sipariş durumları'], durumlar.map((x) => [x]))
    }
  }
}

const tarih = (iso: string | null): Deger => (iso ? { value: new Date(`${iso}T00:00:00Z`), numFmt: 'dd.mm.yyyy' } : { value: '' })
// Dizi formülü (Ctrl+Shift+Enter): IF, aralığın her hücresine ayrı bakar. Boş bitişi olan satır böylece hata vermez.
const diziFormulu = (hucre: string, formula: string, result: number): Deger => ({ value: { formula, result, shareType: 'array', ref: hucre } as unknown as ExcelJS.CellFormulaValue })
