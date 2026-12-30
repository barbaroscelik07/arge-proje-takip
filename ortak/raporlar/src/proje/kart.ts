import type ExcelJS from 'exceljs'
import { bilgiBolumleriniOku, dokumanlarSekmesi, DURUM_BOLUMU, DURUM_KUTULARI, etkinMaddeSekmesi, type BilgiBolumuGorunumu, type KartEtkinMadde, type KartMensei, type ProjeGorevleriVerisi } from '../../../veri/src/index.js'
import { isoGun, PROJE_DURUM_SIRASI } from '../durum/veri.js'
import { bilgiHucresi, gorunenYazi, gri, griBag, metinHucresi, sayiHucresi, tarihHucresi, type DuzenlenenHucre, type Hucre } from './deger.js'
import { ayDegeri, BANT_SATIRI, bolumBasligi, BOS, degerYaz, denetimEkle, etiket, listeDenetimi, metinDegeri, miktarDegeri, RENK, satirYuksekligi, sayfaAc, tabloBasligi, tarihDegeri, tarihDenetimi, yazi, type Deger } from './gorunum.js'
import type { HesapPlani } from './hesap.js'
import type { ProjeRaporuVerisi } from './rapor.js'
import { TEDARIK_KIMLIGI, TEDARIK_SUTUNU } from './tedarik.js'

// F4-04: Proje Raporu'nun Proje Kartı sayfası ("RaporKart" çizimi; TASARIM.md "Proje Raporu (Excel)" 1 ve E 8, 21).
// Bölümlerin sütunları birbirinden ayrı olduğu için sayfa dar sütunlardan kurulur, hücreler birleştirilir. Tablo sayfa
// genişliğine sığmazsa sütunları iki tabloya bölünür.

export const KART_SAYFASI = 'Proje Kartı'
export const IZGARA = 50 // sütun
const BIRIM = 20 // px
export const KART_KIMLIK_SUTUNU = IZGARA + 1
const ETIKET = 7 // ızgara sütunu
const ALAN_SAYISI = 3 // bir satırdaki alan
const ALAN_GENISLIKLERI = [10, 10, 9]
const ONCELIKLER = [1, 2, 3, 4, 5]

type Bolum = BilgiBolumuGorunumu
type Tablo = Bolum['tablolar'][number]
interface Alan { ad: string; hucre: Hucre; genis?: boolean; ek?: Hucre } // genis: tek başına bir satır; ek: açıklamanın tarihi
interface LotSatiri { m: KartMensei; s: KartMensei['satirlar'][number] | null; ilk: number }
interface Sutun { ad: string; enAz: number; agirlik: number; gri?: true; yeni?: DuzenlenenHucre; hucre: (satir: number) => Hucre } // gri: Excel'de doldurulmaz; yeni: Excel'de eklenen satırdaki hücresi (yerinde "*")

// Sütun türü → [en az genişlik, fazla yerin paylaşımındaki ağırlığı]
const GENISLIK: Readonly<Record<string, readonly [number, number]>> = {
  metin: [6, 8], uzun_metin: [9, 14], tarih: [5, 1], sayi: [4, 1], sayi_birim: [5, 1], liste: [6, 4], coklu_secim: [6, 6], onay_kutusu: [4, 1], dosya: [6, 6], tedarikten: [9, 8]
}

// Programın bölüm adı ile rapordaki yazılışı; kullanıcı bölümün adını değiştirdiyse onun yazdığı kullanılır.
const BASLIKLAR: Readonly<Record<string, readonly [program: string, rapor: string]>> = {
  genel: ['Genel Proje Bilgileri', 'Genel proje bilgileri'], durum: ['Proje Durumu ve Açıklamalar', 'Proje durumu ve açıklamalar'], dmf_cep: ['DMF / CEP Bilgileri', 'DMF / CEP'],
  referans: ['Referans Ürün Bilgileri', 'Referans ürün'], patent: ['Patent Bilgileri', 'Patent'], grls: ['GRLS ve Alternatif Kaynaklar', 'GRLS ve alternatif kaynaklar'], formulasyon: ['Formülasyon ve Üretim', 'Formülasyon ve üretim']
}
// Bölümün rapordaki adı.
export function bolumAdi(b: Pick<BilgiBolumuGorunumu, 'kimlik' | 'ad'>): string {
  const [program, rapor] = BASLIKLAR[b.kimlik] ?? ['', b.ad]
  return b.ad === program ? rapor : b.ad
}
const GENEL_ALANLAR: ReadonlyArray<readonly [bolum: string, alan: string, ad: string]> = [
  ['genel', 'durum', 'Durum'], ['genel', 'oncelik', 'Öncelik'], ['genel', 'proje_turu', 'Tür'], ['genel', 'proje_kodu', 'Proje kodu'], ['genel', 'doz', 'Doz'], ['genel', 'farmasotik_form', 'Farmasötik form'],
  ['genel', 'baslangic_tarihi', 'Başlangıç'], ['genel', 'hedef_bitis_tarihi', 'Hedef bitiş'], ['genel', 'ana_proje', 'Ana proje'],
  ['sorumlular', 'formulasyon_sorumlusu', 'Formülasyon'], ['sorumlular', 'analitik_sorumlusu', 'Analitik'], ['sorumlular', 'analist', 'Analist']
]

// Başka sayfaların başvurduğu hücreler (tam adresleriyle).
export interface KartAdresleri {
  urunAdi: string
  durum: string
  apiAdi: Map<string, string> // etkin madde kimliği →
  ureticiler: Map<string, string> // DMF / CEP satırı →
  referanslar: Map<string, string> // referans ürün satırı →
}

export function kartSayfasi(kitap: ExcelJS.Workbook, p: ProjeRaporuVerisi, hesap: HesapPlani): KartAdresleri {
  const { ws, adHucresi } = sayfaAc(kitap, { ad: KART_SAYFASI, yon: 'portrait', sutunlar: Array<number>(IZGARA).fill(BIRIM), basliklar: [1, BANT_SATIRI], kimlikSutunu: KART_KIMLIK_SUTUNU }, { ...p, ad: { value: p.ad } })
  const bolumler = bilgiBolumleriniOku(p.veriler)
  const dokumanlar = p.veriler['dokumanlar']
  const bolum = (k: string): Bolum | undefined => bolumler.find((b) => b.kimlik === k)
  const tam = (h: ExcelJS.Cell): string => `'${KART_SAYFASI}'!$${h.address.replace(/\d+$/, '')}$${h.row}`
  const adresler: KartAdresleri = { urunAdi: tam(adHucresi), durum: '""', apiAdi: new Map(), ureticiler: new Map(), referanslar: new Map() }
  let r = BANT_SATIRI + 1
  ws.getCell(1, KART_KIMLIK_SUTUNU).value = 'bant'
  p.program.ekle(KART_SAYFASI, 'bant', Number(adHucresi.col), 'Ürün adı', metinHucresi(p.ad, 'genel/bilgiBolumleri/genel/alanlar/urun_adi/deger'))

  // ---------------------------------------------------------------- yazıcılar

  let satirKimligi = ''
  const kimlik = (k: string): void => { ws.getCell(r, KART_KIMLIK_SUTUNU).value = satirKimligi = k }
  const birlestir = (c: number, genislik: number): ExcelJS.Cell => {
    ws.mergeCells(r, c, r, c + genislik - 1)
    return ws.getCell(r, c)
  }
  const hucreYaz = (c: number, genislik: number, h: Hucre, ad: string): ExcelJS.Cell => {
    if ('gri' in h) p.program.gri(KART_SAYFASI, satirKimligi, c, ad, h.deger)
    else p.program.ekle(KART_SAYFASI, satirKimligi, c, ad, h)
    const hucre = birlestir(c, genislik)
    if (!('gri' in h) && h.tur === 'tarih') denetimEkle(ws, hucre.address, tarihDenetimi()) // E 5
    const internet = !('gri' in h) && h.tur === 'adres' && h.ilk !== null
    degerYaz(hucre, h.deger, { gri: 'gri' in h, ...(internet ? { renk: RENK.baglanti } : {}) })
    return hucre
  }
  const bosluk = (): void => { ws.getRow(r++).height = 8 }
  const baslik = (ad: string): void => {
    bosluk()
    bolumBasligi(birlestir(1, IZGARA), ad)
    ws.getRow(r++).height = 20
  }
  const altBaslik = (ad: string): void => {
    etiket(birlestir(1, IZGARA), ad)
    ws.getRow(r++).height = 18
  }

  // Etiket ve değer çiftleri: satırda üç alan; uzun metin ve açıklama kutusu tek başına bir satır. Satırdaki son değer
  // sağdaki boş yeri de kaplar. Dönen: alanların değer hücreleri.
  const alanlar = (onek: string, liste: readonly Alan[]): ExcelJS.Cell[] => {
    const satirlar: Alan[][] = []
    for (const a of liste) {
      const son = satirlar.at(-1)
      if (a.genis || son === undefined || son[0]!.genis || son.length === ALAN_SAYISI) satirlar.push([a])
      else son.push(a)
    }
    return satirlar.flatMap((satir, n) => {
      kimlik(`${onek}:${n + 1}`)
      const yukseklik: Array<readonly [string, number]> = []
      let c = 1
      const hucreler = satir.map((a, i) => {
        etiket(birlestir(c, ETIKET), a.ad)
        const sonAlan = i === satir.length - 1
        const genislik = (sonAlan ? IZGARA - c + 1 - ETIKET : ALAN_GENISLIKLERI[i]!) - (a.ek ? 6 : 0)
        yukseklik.push([a.ad, ETIKET * BIRIM], [gorunenYazi(a.hucre.deger), genislik * BIRIM])
        const h = hucreYaz(c + ETIKET, genislik, a.hucre, a.ad)
        if (a.ek) hucreYaz(c + ETIKET + genislik, 6, a.ek, `${a.ad} tarihi`)
        c += ETIKET + genislik
        return h
      })
      ws.getRow(r++).height = satirYuksekligi(yukseklik)
      return hucreler
    })
  }

  // Tablo: başlık ve satırlar. Satır yoksa ilk hücrede "Kayıt yok" yazar; o satır boş bir kayıttır, üzerine yazılabilir.
  // Dönen: satır başına ilk sütunun hücresi.
  const tablo = (onek: string, sutunlar: readonly Sutun[], kimlikler: readonly string[]): ExcelJS.Cell[] => {
    const parcalar = bol(sutunlar)
    let ilkler: ExcelJS.Cell[] = []
    parcalar.forEach((parca, n) => {
      const ek = n === 0 ? '' : `#${n + 1}`
      const genislikler = yay(parca)
      const satir = (hucre: (s: Sutun, i: number, c: number, g: number) => string, k: string): void => {
        kimlik(k)
        let c = 1
        const yukseklik = parca.map((s, i): readonly [string, number] => {
          const g = genislikler[i]!
          const metin = hucre(s, i, c, g)
          c += g
          return [metin, g * BIRIM]
        })
        ws.getRow(r++).height = satirYuksekligi(yukseklik)
      }
      satir((s, _, c, g) => {
        tabloBasligi(birlestir(c, g), s.ad)
        if (s.yeni) p.program.ekle(KART_SAYFASI, satirKimligi, c, s.ad, s.yeni)
        return `${s.ad}  `
      }, `baslik:${onek}${ek}`)
      if (kimlikler.length === 0) {
        satir((s, i, c, g) => {
          const hucre = birlestir(c, g)
          if (s.yeni?.tur === 'tarih') denetimEkle(ws, hucre.address, tarihDenetimi())
          degerYaz(hucre, i === 0 ? { value: 'Kayıt yok' } : (s.yeni?.deger ?? BOS), { renk: RENK.soluk, gri: s.gri === true })
          return ''
        }, `bos:${onek}${ek}`)
        return
      }
      const buIlkler: ExcelJS.Cell[] = []
      kimlikler.forEach((k, satirNo) => {
        satir((s, i, c, g) => {
          const h = n > 0 && i === 0 ? griBag(ilkler[satirNo]!.address, sutunlar[0]!.hucre(satirNo).deger) : s.hucre(satirNo)
          const hucre = hucreYaz(c, g, h, s.ad)
          if (i === 0) buIlkler.push(hucre)
          return gorunenYazi(h.deger)
        }, `${k}${ek}`)
      })
      if (n === 0) ilkler = buIlkler
    })
    return ilkler
  }

  // ---------------------------------------------------------------- Bilgiler bölümleri

  const alan = (b: Bolum, a: Bolum['alanlar'][number], ad = a.ad): Alan => {
    const yol = `${b.dosya}/bilgiBolumleri/${b.kimlik}/alanlar/${a.kimlik}/deger`
    if (a.tur !== 'aciklama') return { ad, hucre: bilgiHucresi(a.tur, a.deger, yol, dokumanlar), genis: a.tur === 'uzun_metin' }
    const d = (a.deger ?? {}) as { metin?: unknown; tarih?: unknown }
    const t = new Date(String(d.tarih))
    const gun = tarihHucresi(Number.isNaN(t.getTime()) ? null : isoGun(t), `${yol}/tarih`)
    return { ad, genis: true, hucre: metinHucresi(d.metin, `${yol}/metin`), ek: { ...gun, deger: { ...gun.deger, numFmt: '"("dd.mm.yyyy")"' } } }
  }

  const tabloYaz = (b: Bolum, t: Tablo): void => {
    if (!t.sablondan || b.tablolar.length > 1 || b.alanlar.length > 0) altBaslik(t.ad)
    const yer = (satir: number | null, sutun: string) => `${b.dosya}/bilgiBolumleri/${b.kimlik}/tablolar/${t.kimlik}/satirlar/${satir === null ? '*' : t.satirlar[satir]!.kimlik}/${sutun}`
    const sutunlar = t.sutunlar.flatMap((s): Sutun[] => {
      if (s.tur === 'var_yok_belge') return belgeSutunlari(s, t, yer)
      const [enAz, agirlik] = GENISLIK[s.tur] ?? GENISLIK['metin']!
      if (s.tur === 'tedarikten') return [{ ad: s.ad, enAz, agirlik, gri: true, hucre: (i) => gri(hesap.siparisDurumu(t.satirlar[i]!.kimlik)) }]
      const yeni = bilgiHucresi(s.tur, null, yer(null, s.kimlik), dokumanlar)
      return [{ ad: s.ad, enAz, agirlik, ...('gri' in yeni ? {} : { yeni }), hucre: (i) => bilgiHucresi(s.tur, t.satirlar[i]![s.kimlik], yer(i, s.kimlik), dokumanlar) }]
    })
    const ilkler = tablo(`${b.kimlik}/${t.kimlik}`, sutunlar, t.satirlar.map((s) => `bilgi:${b.kimlik}/${t.kimlik}/${s.kimlik}`))
    const bagli = b.kimlik === 'dmf_cep' && t.kimlik === 'ureticiler' ? adresler.ureticiler : b.kimlik === 'referans' && t.kimlik === 'referans_urunler' ? adresler.referanslar : null
    if (bagli) ilkler.forEach((h, i) => bagli.set(t.satirlar[i]!.kimlik, tam(h)))
  }

  // Boş açıklama kutusu yer kaplamaz (MIM-131). Kutu adıyla değil kimliğiyle tanınır: kullanıcının aynı adlı alanı olabilir.
  const kutular: ReadonlySet<string> = new Set(Object.values(DURUM_KUTULARI))
  const gorunur = (b: Bolum) => (a: Bolum['alanlar'][number]): boolean =>
    b.kimlik !== DURUM_BOLUMU || !kutular.has(a.kimlik) || doluMu((a.deger as { metin?: unknown } | null)?.metin)

  const bolumYaz = (b: Bolum | undefined): void => {
    if (b === undefined) return
    const gorunenler = b.alanlar.filter(gorunur(b))
    if (gorunenler.length < b.alanlar.length && gorunenler.length === 0 && b.tablolar.length === 0) return
    baslik(bolumAdi(b))
    alanlar(`alan:${b.kimlik}`, gorunenler.map((a) => alan(b, a)))
    for (const t of b.tablolar) tabloYaz(b, t)
  }

  // ---------------------------------------------------------------- sayfa

  // Genel bilgiler: Genel Proje Bilgileri ve Proje Sorumluları birlikte; kullanıcının ekledikleri sonda.
  {
    const genel = bolum('genel')
    baslik(genel === undefined ? BASLIKLAR['genel']![1] : bolumAdi(genel))
    const hazir = GENEL_ALANLAR.flatMap(([b, k, ad]) => {
      const x = bolum(b)
      const a = x?.alanlar.find((y) => y.kimlik === k)
      return x === undefined || a === undefined ? [] : [{ kimlik: k, ...alan(x, a, ad) }]
    })
    const hucreler = alanlar('alan:genel', [...hazir, { ad: 'Genel ilerleme', hucre: gri(hesap.genel) }, { ad: 'Milestone ilerleme', hucre: gri(hesap.milestone) }, { ad: 'Geciken görev', hucre: gri(hesap.geciken) }])
    const durum = hazir.findIndex((a) => a.kimlik === 'durum')
    if (durum >= 0) {
      adresler.durum = tam(hucreler[durum]!)
      denetimEkle(ws, hucreler[durum]!.address, listeDenetimi('Durum', PROJE_DURUM_SIRASI))
    }
    const oncelik = hazir.findIndex((a) => a.kimlik === 'oncelik')
    if (oncelik >= 0) denetimEkle(ws, hucreler[oncelik]!.address, listeDenetimi('Öncelik', ONCELIKLER))
    const bilinen = new Set(['urun_adi', ...GENEL_ALANLAR.map(([, k]) => k)])
    for (const b of [genel, bolum('sorumlular')]) {
      if (b === undefined) continue
      alanlar(`alan:${b.kimlik}/ek`, b.alanlar.filter((a) => !bilinen.has(a.kimlik)).map((a) => alan(b, a)))
      for (const t of b.tablolar) tabloYaz(b, t)
    }
  }
  bolumYaz(bolum('durum'))
  const ureticiHucreleri = etkinMaddeler()
  for (const k of ['dmf_cep', 'referans', 'patent', 'grls', 'formulasyon']) bolumYaz(bolum(k))
  for (const b of bolumler) if (!(b.kimlik in BASLIKLAR) && b.kimlik !== 'sorumlular') bolumYaz(b)
  dokumanTablosu()

  // DMF / CEP tablosu lot tablosundan sonra yazıldığı için üretici adları en son bağlanır.
  for (const { hucre, bag } of ureticiHucreleri) {
    const adres = adresler.ureticiler.get(bag)
    if (adres !== undefined) hucre.value = griBag(adres.slice(adres.indexOf('!') + 1), { value: hucre.value }).deger.value
  }

  bosluk()
  const not = birlestir(1, IZGARA)
  not.value = 'Bu dosya Excel\'de düzenlenip programa geri aktarılabilir. Gri hücreler kendiliğinden hesaplanır, üzerine yazmayın.'
  not.font = yazi({ renk: RENK.soluk })
  not.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true }
  ws.getRow(r).height = 18
  return adresler

  // ---------------------------------------------------------------- etkin madde ve dokümanlar

  function etkinMaddeler(): Array<{ hucre: ExcelJS.Cell; bag: string }> {
    const { etkinMaddeler: liste } = etkinMaddeSekmesi(p.veriler)
    if (liste.length === 0) {
      baslik('Etkin madde')
      altBaslik('Kayıt yok')
    }
    return liste.flatMap((em, i) => {
      baslik(liste.length === 1 ? 'Etkin madde' : `Etkin madde ${i + 1}`)
      const adlar: string[] = []
      const hucreler = alanlar(`em:${em.kimlik}`, em.alanlar.flatMap((a): Alan[] => {
        const yol = `etkin_madde/etkinMaddeler/${em.kimlik}/alanlar/${a.kimlik}/deger`
        if (a.tur === 'hedef_psd') {
          const d = (a.deger ?? {}) as Record<string, unknown>
          return ['d10', 'd50', 'd90'].map((k) => { adlar.push(k); return { ad: `Hedef ${k.toUpperCase()} (µm)`, hucre: metinHucresi(d[k], `${yol}/${k}`) } })
        }
        adlar.push(a.kimlik)
        return [{ ad: a.kimlik === 'api_formu' ? 'API formu' : a.ad, hucre: bilgiHucresi(a.tur, a.deger, yol, dokumanlar), genis: (a.tur as string) === 'uzun_metin' }]
      }))
      const api = adlar.indexOf('api_adi')
      if (api >= 0) adresler.apiAdi.set(em.kimlik, tam(hucreler[api]!))
      const baglar = lotTablosu(em)
      // Kartın iki uzun metni bölümün sonunda (MIM-131); boş olan yer kaplamaz.
      alanlar(`em:${em.kimlik}/metin`, em.metinler.filter((m) => doluMu(m.deger)).map((m) => ({ ad: m.ad, genis: true, hucre: metinHucresi(m.deger, `etkin_madde/etkinMaddeler/${em.kimlik}/${m.kimlik}`) })))
      return baglar
    })
  }

  // Lot tablosu (E 21): sipariş ve lot bilgisi Tedarik sayfasında düzenlenir, burada gizli kimlikle bulunur; böylece
  // Tedarik sıralansa da doğru satır gelir. Ülke menşeinin ilk satırında düzenlenir, ötekilerde gridir.
  function lotTablosu(em: KartEtkinMadde): Array<{ hucre: ExcelJS.Cell; bag: string }> {
    // ilk: menşeinin kaçıncı satırı. Siparişi olmayan menşei tek satırdır.
    const satirlar = em.menseiler.flatMap((m): LotSatiri[] => (m.satirlar.length === 0 ? [{ m, s: null, ilk: 0 }] : m.satirlar.map((s, i) => ({ m, s, ilk: i }))))
    const ilkSatir = r + 1
    const yol = (i: number, k: string) => `etkin_madde/etkinMaddeler/${em.kimlik}/menseiler/${satirlar[i]!.m.kimlik}${satirlar[i]!.s === null ? '' : `/satirlar/${satirlar[i]!.s!.kimlik}`}/${k}`
    const kendi = `$${ws.getColumn(KART_KIMLIK_SUTUNU).letter}`
    const tedarikten = (sutun: string, deger: (s: NonNullable<LotSatiri['s']>) => Deger) => (i: number): Hucre => {
      const { s } = satirlar[i]!
      return s === null ? gri(BOS) : griBag(`INDEX(${TEDARIK_SUTUNU[sutun]},MATCH(${kendi}${ilkSatir + i},${TEDARIK_KIMLIGI},0))`, deger(s))
    }
    const lotun = (k: 'd10' | 'd50' | 'd90') => (i: number): Hucre => (satirlar[i]!.s === null ? gri(BOS) : sayiHucresi(satirlar[i]!.s![k], yol(i, k)))
    const ulke = (i: number): Hucre => {
      const { m, ilk } = satirlar[i]!
      return ilk === 0 ? metinHucresi(m.ulke, `etkin_madde/etkinMaddeler/${em.kimlik}/menseiler/${m.kimlik}/ulke`) : griBag(`${ws.getColumn(1 + 7).letter}${ilkSatir + i - ilk}`, metinDegeri(m.ulke))
    }
    const sutun = (ad: string, enAz: number, hucre: (i: number) => Hucre): Sutun => ({ ad, enAz, agirlik: 0, hucre })
    const ilkler = tablo(`lotlar/${em.kimlik}`, [
      sutun('Üretici (menşei)', 7, (i) => gri(metinDegeri(satirlar[i]!.m.uretici))),
      sutun('Ülke', 4, ulke),
      sutun('Lot', 5, tedarikten('lot', (s) => metinDegeri(s.lot))),
      sutun('Durum', 5, tedarikten('durum', (s) => metinDegeri(s.durum.metin))),
      sutun('Gelen miktar', 4, tedarikten('gelen_miktar', (s) => miktarDegeri(s.miktar.gelen))),
      sutun('Geliş tarihi', 5, tedarikten('gelis_tarihi', (s) => tarihDegeri(s.gelis_tarihi))),
      sutun('SKT', 4, tedarikten('skt', (s) => ayDegeri(s.skt))),
      sutun('D10', 3, lotun('d10')), sutun('D50', 3, lotun('d50')), sutun('D90', 3, lotun('d90')),
      sutun('Kalite değerlendirmesi', 7, (i) => (satirlar[i]!.s === null ? gri(BOS) : metinHucresi(satirlar[i]!.s!.kalite_degerlendirmesi, yol(i, 'kalite_degerlendirmesi'))))
    ], satirlar.map(({ m, s }) => (s === null ? `mensei:${em.kimlik}/${m.kimlik}` : `lot:${em.kimlik}/${m.kimlik}/${s.kimlik}`)))
    return satirlar.flatMap(({ m }, i) => (m.bag === null ? [] : [{ hucre: ilkler[i]!, bag: m.bag }]))
  }

  // Dokümanların yalnızca bilgileri (E 18, 21); ağ adresi yazılmaz.
  function dokumanTablosu(): void {
    const liste = dokumanlarSekmesi(p.veriler)
    const gorevler = ((p.veriler['gorevler'] as Partial<ProjeGorevleriVerisi> | undefined)?.gorevler ?? {}) as ProjeGorevleriVerisi['gorevler']
    baslik('Dokümanlar')
    const sutun = (ad: string, enAz: number, hucre: (d: (typeof liste)[number]) => Deger): Sutun => ({ ad, enAz, agirlik: 0, gri: true, hucre: (i) => gri(hucre(liste[i]!)) })
    tablo('dokumanlar', [
      sutun('Doküman', 18, (d) => metinDegeri(d.ad)),
      sutun('Görev', 13, (d) => metinDegeri(d.gorev === null ? 'Proje geneli' : `${gorevler[d.gorev]!.no} · ${gorevler[d.gorev]!.ad}`)),
      sutun('Açıklama', 13, (d) => metinDegeri(d.aciklama)),
      sutun('Eklenme tarihi', 6, (d) => tarihDegeri(isoGun(new Date(d.eklenmeTarihi))))
    ], liste.map((d) => `dok:${d.kimlik}`))
  }
}

// DMF: Var / Yok, belge no ve versiyon; CEP'te versiyon yoktur. "Yok" iken saklı belge bilgisi programdaki gibi görünmez.
function belgeSutunlari(s: Tablo['sutunlar'][number], t: Tablo, yer: (satir: number | null, sutun: string) => string): Sutun[] {
  const parca = (ad: string, k: 'durum' | 'belge_no' | 'versiyon', enAz: number, agirlik: number): Sutun => ({
    ad, enAz, agirlik,
    yeni: metinHucresi(null, `${yer(null, s.kimlik)}/${k}`),
    hucre: (i) => {
      const b = (t.satirlar[i]![s.kimlik] ?? {}) as Partial<Record<string, unknown>>
      return metinHucresi(k === 'durum' || b['durum'] === 'Var' ? b[k] : null, `${yer(i, s.kimlik)}/${k}`)
    }
  })
  return [parca(s.ad, 'durum', 3, 0), parca(`${s.ad} belge no`, 'belge_no', 8, 4), ...(s.kimlik === 'cep' ? [] : [parca(`${s.ad} versiyon`, 'versiyon', 5, 1)])]
}

const doluMu = (v: unknown): boolean => typeof v === 'string' && v.trim() !== ''

// Sütunların genişliği (ızgara sütunu): en az genişlikler, kalan yer ağırlığa göre paylaşılır.
function yay(sutunlar: readonly Sutun[]): number[] {
  const genislikler = sutunlar.map((s) => s.enAz)
  let kalan = IZGARA - genislikler.reduce((t, g) => t + g, 0)
  const agirlik = (s: Sutun) => s.agirlik || 0.001
  while (kalan-- > 0) {
    // Ağırlığına göre en geride kalan sütun bir birim genişler.
    const i = sutunlar.reduce((en, s, j) => ((genislikler[j]! - s.enAz + 1) / agirlik(s) < (genislikler[en]! - sutunlar[en]!.enAz + 1) / agirlik(sutunlar[en]!) ? j : en), 0)
    genislikler[i]!++
  }
  return genislikler
}

// Sayfaya sığmayan tablo bölünür; her parçanın ilk sütunu tablonun ilk sütunudur.
function bol(sutunlar: readonly Sutun[]): Sutun[][] {
  const parcalar: Sutun[][] = [[]]
  for (const s of sutunlar) {
    const son = parcalar.at(-1)!
    if (son.length > 0 && son.reduce((t, x) => t + x.enAz, 0) + s.enAz > IZGARA) parcalar.push([sutunlar[0]!, s])
    else son.push(s)
  }
  return parcalar
}
