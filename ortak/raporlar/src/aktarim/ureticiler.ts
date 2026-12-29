import { adAnahtari } from './malzeme.js'
import { lotlariBirlestir, sktOnerisi } from './durumAlanlari.js'
import { URETICI_BELIRTILMEMIS } from './genel.js'
import type { AktarimMenseiKarti, AktarimProjesi, AktarimSorusu } from './model.js'
import { degerYazisi } from './yardimci.js'
import { ureticiNotlariniTasi } from './yerler.js'

// F3-37: "Aynı üretici mi?" (TASARIM "Excel alanlarının yeri", 25.12.2026 eki). Dosyalarda aynı üretici kısa ve uzun
// adıyla yazılmış olabilir. Benzer her çift için bir soru çıkar; "Evet"te kartlar tek kartta birleşir. Birleştirme
// kartların sırasını değiştirdiği için, dosyanın kendi soruları işlendikten sonra yapılır; farklı bilgilerin soruları da
// cevaba göre burada doğar.

const sozcukler = (ad: string): string[] => adAnahtari(ad).split(/[^\p{L}\d]+/u).filter((x) => x !== '')

// Bir ad ötekinin içinde tam sözcüklerle ve aynı sırada geçiyor mu ("Örnek Lab" ⊂ "Örnek Lab. Ltd.").
function icindeGeciyor(a: string, b: string): boolean {
  const [kisa, uzun] = [sozcukler(a), sozcukler(b)].sort((x, y) => x.length - y.length) as [string[], string[]]
  return kisa.length > 0 && uzun.some((_, i) => kisa.every((s, j) => uzun[i + j] === s))
}

const lotAnahtarlari = (k: AktarimMenseiKarti): string[] => k.lotlar.flatMap((l) => (l.lot === null ? [] : [adAnahtari(l.lot)]))
const ayniAd = (a: string | null, b: string) => a !== null && adAnahtari(a) === adAnahtari(b)

type Cift = { a: AktarimMenseiKarti; b: AktarimMenseiKarti; soru: AktarimSorusu }

function ciftler(p: AktarimProjesi, mevcut: AktarimProjesi | null): Cift[] {
  const kartlar = p.menseiKartlari.filter((k) => k.uretici !== null && k.uretici !== URETICI_BELIRTILMEMIS)
  return kartlar.flatMap((a, i) =>
    kartlar.slice(i + 1).flatMap((b): Cift[] => {
      const [adA, adB] = [a.uretici!, b.uretici!]
      const adlar = icindeGeciyor(adA, adB)
      const ortakLot = a.lotlar.find((l) => l.lot !== null && lotAnahtarlari(b).includes(adAnahtari(l.lot)))?.lot ?? null
      if (!adlar && ortakLot === null) return []
      const uzun = uzunAd([adA, adB])
      const onerilen = programdaki(mevcut, [adA, adB], uzun, ortakLot) ?? adlar ? 'evet' : 'hayir'
      const secenekler = [
        { kimlik: 'evet', ad: 'Evet', aciklama: `Tek menşei kartı açılır: “${uzun}”.` },
        { kimlik: 'hayir', ad: 'Hayır', aciklama: 'İki ayrı menşei kartı açılır.' }
      ]
      return [{
        a, b,
        soru: {
          kod: `ayni-uretici:${[adA, adB].map(adAnahtari).sort().join('|')}`,
          baslik: `Aynı üretici mi? · “${adA}” ve “${adB}”`,
          aciklama: adlar ? 'Bir ad ötekinin içinde geçiyor.' : `İkisinde de aynı lot no var (${ortakLot}).`,
          onerilen,
          kaynak: p.kaynakSayfa,
          secenekler: onerilen === 'evet' ? secenekler : secenekler.reverse()
        }
      }]
    })
  )
}

const uzunAd = (adlar: string[]): string => adlar.reduce((x, y) => (y.length > x.length ? y : x))

// Var olan projeye eklerken önceki aktarımın cevabı önerilir; yoksa aynı dosya yeniden eklenince satırlar yinelenirdi:
// programda iki kart da varsa ayrı, yalnızca uzun adlı kart varsa ve ortak lot ondaysa tek üreticidir. Bilinmiyorsa null.
function programdaki(mevcut: AktarimProjesi | null, adlar: string[], uzun: string, ortakLot: string | null): boolean | null {
  const kartlar = adlar.map((ad) => mevcut?.menseiKartlari.find((k) => ayniAd(k.uretici, ad)))
  if (kartlar.every((k) => k !== undefined)) return false
  const uzunKart = kartlar[adlar.indexOf(uzun)]
  return uzunKart !== undefined && ortakLot !== null && lotAnahtarlari(uzunKart).includes(adAnahtari(ortakLot)) ? true : null
}

const KART_ALANLARI = [['dmf', 'DMF'], ['cep', 'CEP'], ['gelisTarihi', 'Geliş tarihi']] as const
const LOT_ALANLARI = { miktar: 'Miktar', gelisTarihi: 'Geliş tarihi', skt: 'SKT', d10: 'D10', d50: 'D50', d90: 'D90', kaliteDegerlendirmesi: 'Kalite değerlendirmesi' } as const

interface Fark { nesne: object; alan: string; baslik: string; degerler: unknown[]; onerilen: unknown }

// evetMi: çiftin geçerli cevabı. Sonuç: kartları birleşmiş proje (sorular alanında yalnızca farklı bilgilerin soruları)
// ve çiftlerin soruları. Girdi değişmez.
export function ayniUreticiler(kaynak: AktarimProjesi, evetMi: (soru: AktarimSorusu) => boolean, mevcut: AktarimProjesi | null = null): { proje: AktarimProjesi; ciftSorulari: AktarimSorusu[] } {
  const p: AktarimProjesi = { ...structuredClone(kaynak), sorular: [] }
  const liste = ciftler(p, mevcut)
  const evetler = liste.filter((c) => evetMi(c.soru))
  const farklar: Fark[] = []
  const farkEkle = (nesne: object, alan: string, baslik: string, eski: unknown, yeni: unknown, onerilen: unknown) => {
    const f = farklar.find((x) => x.nesne === nesne && x.alan === alan)
    if (!f) farklar.push({ nesne, alan, baslik, degerler: [eski, yeni], onerilen })
    else if (!f.degerler.some((d) => degerYazisi(d, alan) === degerYazisi(yeni, alan))) f.degerler.push(yeni)
  }

  for (const grup of gruplar(evetler)) {
    const [hedef, ...otekiler] = p.menseiKartlari.filter((k) => grup.has(k)) as [AktarimMenseiKarti, ...AktarimMenseiKarti[]]
    const uretici = uzunAd([hedef, ...otekiler].map((k) => k.uretici!))
    ureticiNotlariniTasi(p.notlar, [hedef, ...otekiler].map((k) => k.uretici!), uretici)
    for (const k of [hedef, ...otekiler]) {
      k.uretici = uretici
      k.lotlar.forEach((l) => (l.uretici = uretici))
    }
    for (const k of otekiler) {
      for (const [alan, ad] of KART_ALANLARI) {
        if (k[alan] === null) continue
        if (hedef[alan] === null) hedef[alan] = k[alan] as never
        else if (degerYazisi(hedef[alan], alan) !== degerYazisi(k[alan], alan)) farkEkle(hedef, alan, `DMF / CEP · ${uretici} · ${ad}`, hedef[alan], k[alan], hedef[alan])
      }
    }
    hedef.lotlar = lotlariBirlestir(hedef.lotlar, otekiler.flatMap((k) => k.lotlar), (lot, alan, oteki, otekiLot) =>
      farkEkle(lot, alan, `Etkin madde · ${uretici} · Lot ${lot.lot} · ${LOT_ALANLARI[alan]}`, lot[alan], oteki, alan === 'skt' ? sktOnerisi(lot, otekiLot) : lot[alan])
    )
    p.menseiKartlari = p.menseiKartlari.filter((k) => !otekiler.includes(k))
  }

  for (const f of farklar) {
    const yol = yolBul(p, f.nesne)
    if (yol === null) continue
    const sirali = [f.onerilen, ...f.degerler.filter((d) => d !== f.onerilen)]
    ;(f.nesne as Record<string, unknown>)[f.alan] = structuredClone(f.onerilen)
    p.sorular.push({
      kod: `uretici-farki:${adAnahtari(f.baslik)}`,
      baslik: f.baslik,
      aciklama: 'Aynı üreticinin iki yazılışında farklı bilgi var.',
      onerilen: degerYazisi(f.onerilen, f.alan),
      kaynak: p.kaynakSayfa,
      secenekler: sirali.map((d) => {
        const ad = degerYazisi(d, f.alan)
        return { kimlik: ad, ad, aciklama: d === f.onerilen ? 'Önerilen' : 'Öteki yazılıştan', degisiklikler: [{ yol: [...yol, f.alan], deger: d }], not: { baslik: f.baslik, metin: ad } }
      })
    })
  }
  return { proje: p, ciftSorulari: liste.map((c) => c.soru) }
}

// Birbirine "Evet" denmiş kartların kümeleri (A = B ve B = C ise üçü birdir).
function gruplar(evetler: Cift[]): Set<AktarimMenseiKarti>[] {
  let sonuc: Set<AktarimMenseiKarti>[] = []
  for (const { a, b } of evetler) {
    const ilgili = sonuc.filter((g) => g.has(a) || g.has(b))
    sonuc = [...sonuc.filter((g) => !ilgili.includes(g)), new Set([a, b, ...ilgili.flatMap((g) => [...g])])]
  }
  return sonuc
}

function yolBul(p: AktarimProjesi, nesne: object): Array<string | number> | null {
  for (const [i, k] of p.menseiKartlari.entries()) {
    if (k === nesne) return ['menseiKartlari', i]
    const j = k.lotlar.findIndex((l) => l === nesne)
    if (j >= 0) return ['menseiKartlari', i, 'lotlar', j]
  }
  return null
}
