import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bilgiBolumleriniOku,
  bolumuOku,
  gecmisGirisleriUret,
  kayitYaz,
  secimleBirlestir,
  SIRA_SORUSU,
  ucYonluBirlestir,
  ustuneBirlestir,
  VARSAYILAN_BILGI_BOLUMLERI,
  VERI_SEMA_SURUMU,
  yeniProjeBilgiVerileri,
  yerineKoy,
  type BilgiDosyasiVerisi
} from '../../../ortak/veri/src/index'

// F2-16e: Silme–değiştirme sorusunda "tut" seçilen öğe ortak dayanaktaki yerine döner. Yol haritasındaki kural tablosunun
// her satırı; bölüm, alan ve tablo satırı için; taraflar (silen/değiştiren) yer değiştirilerek de.

type Liste = { sira: string[]; ogeler: Record<string, unknown> }

// Aynı kuralın üç yerdeki hali: verinin içinde sıra listesi ve öğeleri.
const YERLER: { ad: string; yap: (l: Liste) => unknown; oku: (v: unknown) => Liste; alan: (k: string) => string }[] = [
  {
    ad: 'tablo satırı',
    yap: (l) => ({ satirSirasi: l.sira, satirlar: l.ogeler }),
    oku: (v) => ({ sira: (v as { satirSirasi: string[] }).satirSirasi, ogeler: (v as { satirlar: Record<string, unknown> }).satirlar }),
    alan: (k) => `satirlar.${k}`
  },
  {
    ad: 'alan',
    yap: (l) => ({ bilgiBolumleri: { genel: { ad: 'G', alanSirasi: l.sira, alanlar: l.ogeler } } }),
    oku: (v) => {
      const g = (v as { bilgiBolumleri: { genel: { alanSirasi: string[]; alanlar: Record<string, unknown> } } }).bilgiBolumleri.genel
      return { sira: g.alanSirasi, ogeler: g.alanlar }
    },
    alan: (k) => `bilgiBolumleri.genel.alanlar.${k}`
  },
  {
    // Sıra genel dosyasında; ekranda görünen sıra okunur (dosyada olmayan bölüm atlanır)
    ad: 'bölüm (genel dosyasında)',
    yap: (l) => ({ bolumSirasi: l.sira, bilgiBolumleri: Object.fromEntries(Object.entries(l.ogeler).map(([k, x]) => [k, { ad: k, icerik: x }])) }),
    oku: (v) => {
      const ogeler = (v as { bilgiBolumleri: Record<string, { icerik: unknown }> }).bilgiBolumleri
      return { sira: bilgiBolumleriniOku({ genel: v }).map((b) => b.kimlik), ogeler: Object.fromEntries(Object.entries(ogeler).map(([k, x]) => [k, x.icerik])) }
    },
    alan: (k) => `bilgiBolumleri.${k}`
  }
]

const liste = (sira: string, degisen: Record<string, number> = {}): Liste => ({ sira: [...sira], ogeler: Object.fromEntries([...sira].map((k) => [k, { x: degisen[k] ?? 0 }])) })
const TEMEL = liste('abcd')

describe.each(YERLER)('tutulan öğenin yeri · $ad (F2-16e)', ({ yap, oku, alan }) => {
  let tmp: string
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-tut-'))
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))
  let no = 0

  // Silen ve değiştiren iki yazar; soru yalnızca "beklenen" öğeler için; seçim uygulanır. İki yön de denenir.
  async function dene(silen: Liste, degistiren: Liste, secim: Record<string, 'tut' | 'sil'>): Promise<Liste[]> {
    const sonuclar: Liste[] = []
    for (const silenEsas of [true, false]) {
      const klasor = join(tmp, `k${++no}`)
      mkdirSync(klasor)
      const yaz = (n: number, dayanak: string[], dakika: number, veri: unknown): Promise<string> =>
        kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'tedarik', n, dayanak, tarih: `2026-12-22T09:${dakika}:00.000Z`, veri, degisenAlanlar: [] })
      const r1 = await yaz(1, [], 10, yap(TEMEL))
      const s2 = await yaz(2, [r1], 20, yap(silen))
      const d2 = await yaz(2, [r1], 30, yap(degistiren))
      const [esas, dal] = silenEsas ? [s2, d2] : [d2, s2]
      const o = await bolumuOku(klasor, 'tedarik')
      const secimler = Object.fromEntries(Object.entries(secim).map(([k, x]) => [alan(k), (x === 'tut') === silenEsas ? 'dal' : 'esas'] as const))
      const r = await secimleBirlestir(klasor, o, esas, dal, secimler)
      if (r.durum !== 'birleştirildi') throw new Error(r.durum)
      const b = oku(r.kayit.veri)
      expect([...b.sira].sort()).toEqual(Object.keys(b.ogeler).sort()) // hiçbir öğe kaybolmadı ya da fazladan kalmadı
      sonuclar.push(b)
      // "Sil" seçilen öğenin değiştirilmiş içeriği değişiklik geçmişinde
      const g = gecmisGirisleriUret(r.ad, r.kayit, o.kayitlar.get(esas)!.kayit.veri, r.secilmeyenler)
      for (const [k, x] of Object.entries(secim)) if (x === 'sil') expect(JSON.stringify(g.filter((y) => y.alan === alan(k)))).toContain('"x":7')
    }
    return sonuclar
  }
  const siralar = (l: Liste[]): string[] => l.map((x) => x.sira.join(''))

  it('Kural 1 · Bitti: eski komşuları duruyor → ortak dayanaktaki yerine dönüyor, içerik değiştirenin içeriği', async () => {
    for (const k of ['a', 'b', 'c', 'd']) {
      const r = await dene(liste('abcd'.replace(k, '')), liste('abcd', { [k]: 7 }), { [k]: 'tut' })
      expect(siralar(r)).toEqual(['abcd', 'abcd'])
      for (const x of r) expect(x.ogeler[k]).toEqual({ x: 7 })
    }
  })

  it('Kural 1: değiştiren taraf öğeyi ayrıca taşımış olsa da ortak dayanaktaki yerine dönüyor', async () => {
    expect(siralar(await dene(liste('abd'), liste('cabd', { c: 7 }), { c: 'tut' }))).toEqual(['abcd', 'abcd'])
  })

  it('Kural 2: eski komşuları silinmiş ya da taşınmış → kendinden önce gelen ve duran en yakın öğenin altına; öyle bir öğe yoksa başa', async () => {
    expect(siralar(await dene(liste('ad'), liste('acd', { c: 7 }), { c: 'tut' }))).toEqual(['acd', 'acd']) // b iki tarafta da silinmiş
    expect(siralar(await dene(liste('ad'), liste('abcd', { c: 7 }), { c: 'tut' }))).toEqual(['acd', 'acd']) // b'yi silen taraf sildi
    expect(siralar(await dene(liste('adb'), liste('abcd', { c: 7 }), { c: 'tut' }))).toEqual(['adbc', 'adbc']) // b sona taşınmış
    expect(siralar(await dene(liste('d'), liste('abcd', { c: 7 }), { c: 'tut' }))).toEqual(['cd', 'cd']) // önündekilerin hepsi silinmiş
    expect(siralar(await dene(liste('dcb'), liste('abcd', { a: 7 }), { a: 'tut' }))).toEqual(['adcb', 'adcb']) // ilk öğe
  })

  it('Kural 3: "sil" → öğe listede ve içerikte yok, içeriği geçmişte; ötekilerin sırası aynı', async () => {
    const r = await dene(liste('acd'), liste('abcd', { b: 7 }), { b: 'sil' })
    expect(siralar(r)).toEqual(['acd', 'acd'])
    for (const x of r) expect(x.ogeler).not.toHaveProperty('b')
  })

  it('Kural 4: aynı yere yeni öğe eklenmiş (silen, değiştiren ya da ikisi) → hepsi kalıyor, yeni öğe tutulan öğeden sonra', async () => {
    expect(siralar(await dene(liste('ancd'), liste('abcd', { b: 7 }), { b: 'tut' }))).toEqual(['abncd', 'abncd'])
    expect(siralar(await dene(liste('acd'), liste('abmcd', { b: 7 }), { b: 'tut' }))).toEqual(['abmcd', 'abmcd'])
    expect(siralar(await dene(liste('acd'), liste('ambcd', { b: 7 }), { b: 'tut' }))).toEqual(['abmcd', 'abmcd'])
    expect(siralar(await dene(liste('ancd'), liste('abmcd', { b: 7 }), { b: 'tut' }))).toEqual(['abnmcd', 'abnmcd']) // iki yeni öğe ekleme zamanına göre
    expect(siralar(await dene(liste('nbcd'), liste('abcd', { a: 7 }), { a: 'tut' }))).toEqual(['anbcd', 'anbcd']) // başa
  })

  it('Birden fazla öğe: art arda gelenlerin sırası korunuyor; biri tutulup öteki silinebiliyor', async () => {
    const silen = liste('and')
    const degistiren = liste('abcd', { b: 7, c: 7 })
    expect(siralar(await dene(silen, degistiren, { b: 'tut', c: 'tut' }))).toEqual(['abcnd', 'abcnd'])
    expect(siralar(await dene(silen, degistiren, { b: 'sil', c: 'tut' }))).toEqual(['acnd', 'acnd'])
    expect(siralar(await dene(silen, degistiren, { b: 'tut', c: 'sil' }))).toEqual(['abnd', 'abnd'])
  })
})

describe('tutulan öğenin yeri: öteki durumlar (F2-16e)', () => {
  const satir = YERLER[0]

  it('Sıra sorusuyla birlikte: iki sıra da tutulan satırı yerinde taşıyor', () => {
    const s = ucYonluBirlestir(satir.yap(TEMEL), satir.yap(liste('dac')), satir.yap(liste('cabd', { b: 7 })))
    expect(s.cakismalar.map((c) => c.alan)).toEqual(['satirlar.b', 'satirSirasi'])
    expect(s.cakismalar[1]).toMatchObject({ esasDeger: [...'dabc'], dalDeger: [...'cabd'], soru: SIRA_SORUSU })
  })

  it('Aynı kullanıcının eski ekrandan değişikliği (ustuneBirlestir): sildiği satırı sonra değiştirirse satır yerinde; değiştirdiğini sonra silerse satır yok', () => {
    const v = (l: Liste): unknown => satir.yap(l)
    expect(ustuneBirlestir(v(TEMEL), v(liste('acd')), v(liste('abcd', { b: 7 })))).toEqual(v(liste('abcd', { b: 7 })))
    expect(ustuneBirlestir(v(TEMEL), v(liste('abcd', { b: 7 })), v(liste('acd')))).toEqual(v(liste('acd')))
  })

  it('Bölüm başka dosyada: silinince kimliği sırada kalıyor, okuma atlıyor; tutulunca yerinde. Silinmişken öteki bölümler taşındıysa önceki komşusunun altında (yerineKoy)', () => {
    const veriler = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)
    const sira = veriler.genel.bolumSirasi!
    const oku = (v: Partial<Record<string, unknown>>): string[] => bilgiBolumleriniOku(v).map((b) => b.kimlik)
    const silinmis: BilgiDosyasiVerisi = { ...veriler.patent, bilgiBolumleri: {} }
    expect(oku({ ...veriler, patent: silinmis })).toEqual(sira.filter((k) => k !== 'patent'))
    const degisen = structuredClone(veriler.patent)
    degisen.bilgiBolumleri.patent.ad = 'Patentler'
    const tut = ustuneBirlestir(veriler.patent, silinmis, degisen)
    expect(oku({ ...veriler, patent: tut })).toEqual(sira)
    // Patent silinmişken kullanıcı görünen bölümleri taşıdı: "referans" (patent'in önceki komşusu) sona
    const gorunen = [...sira.filter((k) => k !== 'patent' && k !== 'referans'), 'referans']
    const genel = { ...veriler.genel, bolumSirasi: yerineKoy(sira, gorunen, sira) }
    expect(oku({ ...veriler, genel, patent: silinmis })).toEqual(gorunen)
    expect(oku({ ...veriler, genel, patent: tut })).toEqual([...gorunen, 'patent'])
  })

  it('Rastgele 3000 deneme: hiçbir satır kaybolmuyor; askıdaki satır ya başta ya da önceki komşusunun hemen arkasında; taraflar değişince de aynı yerde', () => {
    let t = 20261223
    const rastgele = (n: number): number => {
      t = (Math.imul(t, 1103515245) + 12345) & 0x7fffffff
      return (t >> 8) % n
    }
    const O = [...'abcdef']
    const temel = satir.yap(liste('abcdef'))
    const taraf = (ek: string): Liste => {
      let sira = O.filter(() => rastgele(4) > 0)
      if (rastgele(2) === 0 && sira.length > 1) sira.splice(rastgele(sira.length), 0, ...sira.splice(rastgele(sira.length), 1)) // taşıma
      const degisen = Object.fromEntries(sira.filter(() => rastgele(3) === 0).map((k) => [k, 7]))
      for (const k of ek) if (rastgele(2) === 0) sira = [...sira.slice(0, rastgele(sira.length + 1)), k, ...sira.slice(rastgele(sira.length + 1))].filter((x, i, l) => l.indexOf(x) === i)
      const l = liste(sira.join(''), degisen)
      return l
    }
    let askidaSayisi = 0
    for (let i = 0; i < 3000; i++) {
      const [e, d] = [taraf('mn'), taraf('pq')]
      const s = ucYonluBirlestir(temel, satir.yap(e), satir.yap(d))
      const askida = s.cakismalar.filter((c) => c.tur !== 'sira').map((c) => c.yol[1]).filter((k) => !(k in e.ogeler) || !(k in d.ogeler))
      const ters = ucYonluBirlestir(temel, satir.yap(d), satir.yap(e))
      const siralar = s.cakismalar.find((c) => c.tur === 'sira')
      const listeler = siralar === undefined ? [satir.oku(s.birlesik).sira] : [siralar.esasDeger as string[], siralar.dalDeger as string[]]
      const beklenen = [...new Set([...O.filter((k) => (k in e.ogeler && k in d.ogeler) || askida.includes(k)), ...[...e.sira, ...d.sira].filter((k) => !O.includes(k))])].sort()
      for (const l of listeler) {
        expect([...l].sort()).toEqual(beklenen)
        for (const k of askida) {
          askidaSayisi++
          const onceki = O.slice(0, O.indexOf(k)).reverse().find((x) => l.includes(x))
          expect(l.indexOf(k)).toBe(onceki === undefined ? 0 : l.indexOf(onceki) + 1)
        }
      }
      if (siralar === undefined) expect(satir.oku(ters.birlesik).sira.filter((k) => O.includes(k))).toEqual(listeler[0].filter((k) => O.includes(k)))
    }
    expect(askidaSayisi).toBeGreaterThan(500)
  })
})
