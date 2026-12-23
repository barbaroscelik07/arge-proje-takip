import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  birlestirmeyiHazirla,
  bolumuOku,
  cakismalariBul,
  gorevEkle,
  gorevTarihHesaplari,
  kayitYaz,
  klasorYapisiniKur,
  milestoneHesabi,
  otomatikBirlestir,
  secimleBirlestir,
  ustuneBirlestir,
  VARSAYILAN_MILESTONE_TANIMI,
  VERI_SEMA_SURUMU,
  yeniGorevNumarasi,
  type Kayit,
  type ProjeGorevi,
  type ProjeGorevleriVerisi
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

// F2-16d: Görev numaraları. Yol haritasındaki kural tablosunun her satırı ayrı test edilir.

type Veri = ProjeGorevleriVerisi
const zaman = (dakika: number): string => new Date(Date.UTC(2026, 11, 23, 9, dakika)).toISOString()
const adlar = (v: Veri): Record<string, number> => Object.fromEntries(Object.values(v.gorevler).filter((g) => g.no > 32 || g.ad.startsWith('Yeni')).map((g) => [g.ad, g.no]))
const ekle = (v: Veri, ad: string, sonra?: string): Veri => gorevEkle(v, { ad, grup: 9 }, sonra).veri
const kimligi = (v: Veri, ad: string): string => Object.entries(v.gorevler).find(([, g]) => g.ad === ad)![0]
const sil = (v: Veri, k: string): Veri => {
  const { [k]: _s, ...gorevler } = v.gorevler
  return { ...v, gorevSirasi: v.gorevSirasi.filter((x) => x !== k), gorevler }
}
const degistir = (v: Veri, k: string, d: Partial<ProjeGorevi>): Veri => ({ ...v, gorevler: { ...v.gorevler, [k]: { ...v.gorevler[k], ...d } } })

describe('görev numaraları (F2-16d)', () => {
  let tmp: string
  let klasor: string
  let r1: string
  let temel: Veri
  let no = 0

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-gorev-no-'))
    const kok = join(tmp, 'ag')
    mkdirSync(kok)
    await klasorYapisiniKur(kok)
    const p = await projeOlustur(kok)
    klasor = p.klasor
    r1 = p.kayitlar.gorevler
    temel = (await oku()).esas!.kayit.veri as Veri
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  const oku = () => bolumuOku(klasor, 'gorevler')
  const yaz = (n: number, dayanak: string[], dakika: number, veri: Veri): Promise<string> =>
    kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'gorevler', n, dayanak, tarih: zaman(dakika), veri, degisenAlanlar: [] })
  async function birlestir(esas: string, dal: string, secimler?: Record<string, 'esas' | 'dal'>, tarih = new Date(zaman(30))): Promise<{ ad: string; veri: Veri; kayit: Kayit }> {
    const s = await oku()
    const r = secimler === undefined ? await otomatikBirlestir(klasor, s, esas, dal, { tarih }) : await secimleBirlestir(klasor, s, esas, dal, secimler, { tarih })
    if (r.durum !== 'birleştirildi') throw new Error(`${r.durum} ${JSON.stringify('cakismalar' in r ? r.cakismalar.map((c) => c.alan) : '')}`)
    return { ad: r.ad, veri: r.kayit.veri as Veri, kayit: r.kayit }
  }
  const tekil = (v: Veri): void => {
    const nolar = Object.values(v.gorevler).map((g) => g.no)
    expect(new Set(nolar).size).toBe(nolar.length)
    expect([...v.gorevSirasi].sort()).toEqual(Object.keys(v.gorevler).sort())
    for (let i = 1; i <= 32; i++) if (v.gorevler[String(i)] !== undefined) expect(v.gorevler[String(i)]).toMatchObject({ no: i, ad: temel.gorevler[String(i)].ad }) // şablon görevleri aynı
  }

  it('Kural 1: tek taraf görev ekledi → en büyük numaranın bir fazlası, en az 33; girdi değişmiyor', () => {
    const once = structuredClone(temel)
    let v = ekle(temel, 'Yeni 1')
    expect(temel).toEqual(once)
    v = ekle(v, 'Yeni 2')
    expect(adlar(v)).toEqual({ 'Yeni 1': 33, 'Yeni 2': 34 })
    expect(v.gorevSirasi.slice(-2)).toEqual([kimligi(v, 'Yeni 1'), kimligi(v, 'Yeni 2')])
    expect(yeniGorevNumarasi({ gorevSirasi: [], gorevler: {} })).toBe(33)
    expect(yeniGorevNumarasi(degistir(v, kimligi(v, 'Yeni 1'), { no: 50 }))).toBe(51)
    tekil(v)
  })

  it('Satır çoğaltma: kopya asıl görevin hemen altında, yeni numarayla; asıl görev değişmiyor', () => {
    const { veri, kimlik } = gorevEkle(degistir(temel, '6', { durum: 'Devam ediyor', sure: 5 }), { ...temel.gorevler['6'], durum: 'Devam ediyor', sure: 5 }, '6')
    expect(veri.gorevler[kimlik]).toEqual({ ...temel.gorevler['6'], durum: 'Devam ediyor', sure: 5, no: 33 })
    expect(veri.gorevler['6'].no).toBe(6)
    expect(veri.gorevSirasi.indexOf(kimlik)).toBe(veri.gorevSirasi.indexOf('6') + 1)
    expect(() => gorevEkle(temel, { ad: 'x', grup: 1 }, 'yok')).toThrow('Görev bulunamadı')
  })

  it('Kural 2: şablonun son görevi (32) silindi, yeni görev eklendi → 33; silinen görevin Milestone bağlantısı devralınmıyor', () => {
    const bagliAdim = VARSAYILAN_MILESTONE_TANIMI.adimlar.find((a) => a.gorevler.includes(32))!
    const v = ekle(sil(temel, '32'), 'Yeni')
    expect(adlar(v)).toEqual({ Yeni: 33 })
    const bitmis = degistir(v, kimligi(v, 'Yeni'), { durum: 'Tamamlandı' })
    expect(milestoneHesabi(VARSAYILAN_MILESTONE_TANIMI, bitmis, '2026-12-23').adimlar.find((a) => a.no === bagliAdim.no)!.durum).toBe('Eşleştirilmemiş')
    // Bütün şablon görevleri silinse de en az 33
    expect(adlar(ekle(Object.keys(temel.gorevler).reduce(sil, temel), 'Yeni'))).toEqual({ Yeni: 33 })
  })

  it('Kural 3 · Bitti: iki yazar aynı anda görev ekledi → numaralar tekil, soru yok; önce eklenen numarasını koruyor; şablon görevleri ve Milestone bağlantıları aynı (taraflar yer değiştirince de)', async () => {
    const x = await yaz(2, [r1], 5, degistir(ekle(temel, 'Yeni sonra'), '1', { durum: 'Tamamlandı' }))
    const y = await yaz(2, [r1], 1, degistir(ekle(ekle(temel, 'Yeni önce'), 'Yeni önce 2'), '2', { durum: 'Tamamlandı' }))
    const sonuclar: Veri[] = []
    for (const [e, d] of [[x, y], [y, x]]) {
      const r = await birlestir(e, d)
      tekil(r.veri)
      expect(adlar(r.veri)).toEqual({ 'Yeni önce': 33, 'Yeni önce 2': 34, 'Yeni sonra': 35 })
      const m = milestoneHesabi(VARSAYILAN_MILESTONE_TANIMI, r.veri, '2026-12-23')
      expect(m.adimlar.filter((a) => a.durum === 'Tamamlandı').map((a) => a.no)).toEqual([1, 2])
      expect(m.adimlar.filter((a) => a.durum === 'Eşleştirilmemiş')).toEqual([])
      sonuclar.push(r.veri)
      rmSync(join(klasor, r.ad))
    }
    expect(sonuclar[0].gorevler).toEqual(sonuclar[1].gorevler)
  })

  it('Kural 3: boş numara, arada silinmiş görevin numarası da olabilir; aynı anda eklenenlerde (zaman eşit) kimlik belirler', async () => {
    let t = ekle(ekle(ekle(temel, 'Yeni a'), 'Yeni b'), 'Yeni c') // 33, 34, 35
    t = sil(t, kimligi(t, 'Yeni c'))
    const r2 = await yaz(2, [r1], 1, t)
    const x = await yaz(3, [r2], 5, ekle(t, 'Yeni x')) // 35
    const y = await yaz(3, [r2], 5, ekle(t, 'Yeni y')) // 35
    const r = await birlestir(x, y)
    tekil(r.veri)
    const ilk = [kimligi(r.veri, 'Yeni x'), kimligi(r.veri, 'Yeni y')].sort()[0]
    expect(r.veri.gorevler[ilk].no).toBe(35)
    expect(Object.values(adlar(r.veri)).sort()).toEqual([33, 34, 35, 36])
  })

  it('Kural 4: numarası değişen görevi öncül gösteren görevler aynı görevi göstermeye devam ediyor; tarihleri aynı', async () => {
    let s = ekle(temel, 'Yeni sonra')
    const k = kimligi(s, 'Yeni sonra')
    s = degistir(degistir(s, k, { planlanan_baslangic: '2027-01-01', sure: 10 }), '7', { oncul: k, sure: 3 })
    const x = await yaz(2, [r1], 5, s)
    const y = await yaz(2, [r1], 1, ekle(temel, 'Yeni önce'))
    const r = await birlestir(x, y)
    expect(r.veri.gorevler[k].no).toBe(34)
    expect(r.veri.gorevler['7'].oncul).toBe(k)
    expect(gorevTarihHesaplari(r.veri)['7']).toEqual(gorevTarihHesaplari(s)['7'])
    expect(gorevTarihHesaplari(r.veri)['7'].planlananBaslangic).toBe('2027-01-11')
  })

  it('Kural 5: üç kişinin görevleri hangi sırayla birleşirse birleşsin aynı numaralar; ayrı ayrı birleştiren iki bilgisayarın kayıtları da soru sormadan birleşiyor', async () => {
    const uclar = [
      await yaz(2, [r1], 3, ekle(ekle(temel, 'Yeni A1'), 'Yeni A2')),
      await yaz(2, [r1], 1, ekle(temel, 'Yeni B1')),
      await yaz(2, [r1], 2, ekle(ekle(temel, 'Yeni C1'), 'Yeni C2'))
    ]
    const beklenen = { 'Yeni B1': 33, 'Yeni C2': 34, 'Yeni C1': 35, 'Yeni A1': 36, 'Yeni A2': 37 }
    const sonlar: string[] = []
    for (const [i, j, k] of [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]]) {
      const ara = await birlestir(uclar[i], uclar[j], undefined, new Date('2020-01-01T00:00:00Z')) // birleştiren bilgisayarın saati geri kalmış
      const son = await birlestir(ara.ad, uclar[k])
      tekil(son.veri)
      const { 'Yeni A1': a1, 'Yeni A2': a2, ...oteki } = adlar(son.veri)
      const { 'Yeni A1': b1, 'Yeni A2': b2, ...bOteki } = beklenen
      expect(oteki).toEqual(bOteki)
      expect([a1, a2].sort()).toEqual([b1, b2])
      sonlar.push(son.ad)
    }
    // İki bilgisayar farklı sırayla birleştirdi: birleşik kayıtlar da birleşiyor (soru yok), numaralar aynı kalıyor
    const [m1, m2] = [await birlestir(sonlar[0], sonlar[5]), await birlestir(sonlar[5], sonlar[0])]
    expect(adlar(m1.veri)).toEqual(adlar(m2.veri))
    tekil(m1.veri)
  })

  it('Kural 5 (DEN-124): iki birleştirme aynı görevi farklı numaralamışsa soru yok; iki yönde de tekil ve aynı numaralar', async () => {
    const [a, b, c] = [
      await yaz(2, [r1], 1, ekle(temel, 'Yeni A')),
      await yaz(2, [r1], 2, ekle(temel, 'Yeni B')),
      await yaz(2, [r1], 3, ekle(temel, 'Yeni C'))
    ]
    const birinci = await birlestir((await birlestir(a, c)).ad, (await birlestir(b, c)).ad)
    expect(adlar(birinci.veri)).toEqual({ 'Yeni A': 33, 'Yeni C': 34, 'Yeni B': 35 })
    const ikinci = await birlestir((await birlestir(a, b)).ad, c)
    expect(adlar(ikinci.veri)).toEqual({ 'Yeni A': 33, 'Yeni B': 34, 'Yeni C': 35 })
    // B ve C'nin numarası iki sonuçta farklı
    const s = await oku()
    const sonuclar: Veri[] = []
    for (const [e, d] of [[birinci.ad, ikinci.ad], [ikinci.ad, birinci.ad]]) {
      const h = birlestirmeyiHazirla(s, e, d, null)
      expect(h.durum === 'soru gerekiyor' ? h.cakismalar.map((x) => x.alan) : []).toEqual([])
      if (h.durum !== 'hazır') throw new Error(h.durum)
      tekil(h.kayit.veri as Veri)
      sonuclar.push(h.kayit.veri as Veri)
    }
    expect(sonuclar[0].gorevler).toEqual(sonuclar[1].gorevler)
  })

  it('Rastgele 150 deneme: iki bilgisayar aynı dalları farklı sırayla birleştirip birbirinin kayıtlarını görüyor → soru yok, numaralar tekil ve iki bilgisayarda aynı', async () => {
    let t = 16
    const rastgele = (n: number): number => {
      t = (Math.imul(t, 1103515245) + 12345) & 0x7fffffff
      return (t >> 8) % n
    }
    for (let d = 0; d < 150; d++) {
      const klasorD = join(tmp, `r${++no}`)
      mkdirSync(klasorD)
      const yazD = (n: number, dayanak: string[], dakika: number, veri: unknown): Promise<string> =>
        kayitYaz(klasorD, { sema: VERI_SEMA_SURUMU, bolum: 'gorevler', n, dayanak, tarih: zaman(dakika), veri, degisenAlanlar: [] })
      let t0 = temel
      for (let i = 0; i < rastgele(3); i++) t0 = ekle(t0, `T${i}`)
      const kok = await yazD(1, [], 0, t0)
      const uclar: string[] = []
      const dakikalar = [1, 2, 3, 4].sort(() => rastgele(3) - 1) // her dal ayrı zamanda (zamanlar eşitse satır sırası sorulabilir; F2-16a)
      for (let u = 0; u < 2 + rastgele(3); u++) {
        let v = t0
        for (let i = 0; i < 1 + rastgele(3); i++) v = ekle(v, `U${u}${i}`)
        if (rastgele(4) === 0) v = sil(v, kimligi(v, `U${u}0`))
        uclar.push(await yazD(2, [kok], dakikalar[u], v))
      }
      const katla = async (sira: string[]): Promise<string> => {
        let ad = sira[0]
        for (const x of sira.slice(1)) {
          const r = await otomatikBirlestir(klasorD, await bolumuOku(klasorD, 'gorevler'), ad, x, { tarih: new Date(zaman(30)) })
          if (r.durum !== 'birleştirildi') throw new Error(`${d}: ${r.durum} ${JSON.stringify('cakismalar' in r ? r.cakismalar.map((c) => [c.alan, c.ortakBilinmiyor, (c.esasDeger as string[]).slice(-8), (c.dalDeger as string[]).slice(-8)]) : '')}`)
          ad = r.ad
        }
        return ad
      }
      const p = await katla(uclar)
      const q = await katla([...uclar].reverse())
      const [m1, m2] = [await katla([p, q]), await katla([q, p])]
      const s = await bolumuOku(klasorD, 'gorevler')
      const [v1, v2] = [m1, m2].map((ad) => s.kayitlar.get(ad)!.kayit.veri as Veri)
      expect(v1.gorevler).toEqual(v2.gorevler)
      tekil(v1)
      for (const g of Object.values(t0.gorevler)) expect(Object.values(v1.gorevler)).toContainEqual(g) // ortak dayanaktaki görevlerin numarası aynı
      rmSync(klasorD, { recursive: true })
    }
  }, 60_000)

  it('Silinip tutulan görev (F2-16e) ile aynı numarayı almış yeni görev: tutulan numarasını koruyor, yeni görev bir sonrakini alıyor', async () => {
    const t = ekle(temel, 'Yeni eski')
    const k = kimligi(t, 'Yeni eski')
    const r2 = await yaz(2, [r1], 1, t)
    const x = await yaz(3, [r2], 2, ekle(sil(t, k), 'Yeni yeni')) // 33 yeniden verildi
    const y = await yaz(3, [r2], 3, degistir(t, k, { durum: 'Devam ediyor' }))
    const alan = `gorevler.${k}`
    const tut = await birlestir(x, y, { [alan]: 'dal' })
    expect(adlar(tut.veri)).toEqual({ 'Yeni eski': 33, 'Yeni yeni': 34 })
    tekil(tut.veri)
    const silindi = await birlestir(x, y, { [alan]: 'esas' })
    expect(adlar(silindi.veri)).toEqual({ 'Yeni yeni': 33 })
  })

  it('Aynı kullanıcı eski ekrandan ikinci görevi ekliyor (ustuneBirlestir): kaydedilmiş görev numarasını koruyor', () => {
    const v = ustuneBirlestir(temel, ekle(temel, 'Yeni zz ilk'), ekle(temel, 'Yeni aa ikinci')) as Veri
    expect(adlar(v)).toEqual({ 'Yeni zz ilk': 33, 'Yeni aa ikinci': 34 })
    tekil(v)
  })

  it('Birleştirmeden sonra eski numarayı gösteren ekrandan yapılan değişiklik yeni numarayı geri almıyor', () => {
    const ekran = ekle(temel, 'Yeni')
    const k = kimligi(ekran, 'Yeni')
    const v = ustuneBirlestir(ekran, degistir(ekran, k, { no: 34 }), degistir(ekran, k, { durum: 'Devam ediyor' })) as Veri
    expect(v.gorevler[k]).toMatchObject({ no: 34, durum: 'Devam ediyor' })
  })

  it('Birleştirme var olan kayıtları değiştirmiyor; çakışma kalmıyor', async () => {
    const x = await yaz(2, [r1], 5, ekle(temel, 'Yeni x'))
    const y = await yaz(2, [r1], 1, ekle(temel, 'Yeni y'))
    const once = (await oku()).kayitlar
    await birlestir(x, y)
    const s = await oku()
    for (const [ad, o] of once) expect(s.kayitlar.get(ad)).toEqual(o)
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(readdirSync(klasor).filter((a) => a.startsWith('gorevler_'))).toHaveLength(4)
  })
})
