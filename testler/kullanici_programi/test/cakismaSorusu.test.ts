import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, gecmisiOku, gecmisSatirlari, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU } from '@arge/veri'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut, yazilanKayitlarKlasoru } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import type { CakismaSorusu, KaydetSonucu } from '../../../kullanici_programi/src/kopru'

// F2-25: Çakışma sorusu. Üç bilgisayar aynı ortak klasörü kullanır (ayrı yerel klasörler). Gerçek dosya işlemleriyle.

const adi = (s: KaydetSonucu): string => (s as { ad: string }).ad
// Sorunun ilk alanında "sizin" (soldaki) değerin tarafının kayıt ucu; tarafsızsa null.
const sizinAdi = (s: CakismaSorusu, i = 0): string | null => (s.alanlar[i].sizinTaraf === null ? null : s.alanlar[i].sizinTaraf === 'esas' ? s.esas : s.dal)

describe('çakışma sorusu (F2-25; üç bilgisayar)', () => {
  let tmp: string
  let ag: string
  let klasor: string
  let A: VeriOrtami
  let B: VeriOrtami
  let C: VeriOrtami
  let saat: number
  let esas: string

  const bilgisayar = (ad: string): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, ad), simdi: () => new Date((saat += 60_000)) })
  const kaydet = (o: VeriOrtami, dayanak: string, veri: unknown): Promise<KaydetSonucu> => izlenenKayit(o).kaydet({ kimlik: 'P-0001', bolum: 'tedarik', dayanak, veri })
  const dosyalar = (): string[] => readdirSync(klasor).sort()
  const yenidenAcildi = (): void => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
  }

  beforeEach(async () => {
    yenidenAcildi()
    tmp = mkdtempSync(join(tmpdir(), 'arge-cak-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-22T09:00:00.000Z')
    A = bilgisayar('A')
    B = bilgisayar('B')
    C = bilgisayar('C')
    await yeniProje(A)
    klasor = join(ag, 'projeler', 'P-0001')
    esas = adi(await kaydet(A, (await bolumuOku(klasor, 'tedarik')).esas!.ad, { a: 'A0', b: 'B0' }))
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  // A ve B aynı kayda dayanarak aynı alanı farklı değiştirir.
  async function ikiYazar(veriA: unknown, veriB: unknown): Promise<{ xa: string; xb: string }> {
    const xa = adi(await kaydet(A, esas, veriA))
    const xb = adi(await kaydet(B, esas, veriB))
    return { xa, xb }
  }

  it('Bitti: iki yazar aynı alanı değiştirince soru çıkıyor; değeri yazan bilgisayarda "Sizin değeriniz" doğru değerde, üçüncü bilgisayarda tarafsız etiketler ve kayıt tarihleri', async () => {
    const { xa, xb } = await ikiYazar({ a: 'A-A', b: 'B0' }, { a: 'A-B', b: 'B0' })
    const sa = await cakismalariGetir(A, 'P-0001')
    expect(sa).toHaveLength(1)
    expect(sa[0]).toMatchObject({ kimlik: 'P-0001', bolum: 'tedarik' })
    expect(sa[0].alanlar.map((x) => x.alan)).toEqual(['a'])
    expect([sa[0].esas, sa[0].dal].sort()).toEqual([xa, xb].sort())
    expect(sizinAdi(sa[0])).toBe(xa)
    const sizinDegeri = (s: CakismaSorusu): unknown => (s.alanlar[0].sizinTaraf === 'esas' ? s.alanlar[0].esasDeger : s.alanlar[0].dalDeger)
    expect(sizinDegeri(sa[0])).toBe('A-A')
    const sb = await cakismalariGetir(B, 'P-0001')
    expect(sizinAdi(sb[0])).toBe(xb)
    expect(sizinDegeri(sb[0])).toBe('A-B')
    const sc = await cakismalariGetir(C, 'P-0001')
    expect(sc[0].alanlar[0].sizinTaraf).toBeNull()
    const s = await bolumuOku(klasor, 'tedarik')
    expect(sc[0].zamanlar).toEqual({ esas: s.kayitlar.get(sc[0].esas)!.kayit.tarih, dal: s.kayitlar.get(sc[0].dal)!.kayit.tarih })
    expect(sc[0].zamanlar.esas).not.toBe(sc[0].zamanlar.dal)
    // Köprüden de aynı soru
    expect(await veriIsleyicileri(A).cakismalar!('P-0001')).toEqual(sa)
  })

  it('F2-25a: soru alanın görünen adını ve değerlerini taşıyor; bağlı ad öteki dosyadan okunuyor', async () => {
    const referans = (await bolumuOku(klasor, 'referans')).esas!
    const veri = structuredClone(referans.kayit.veri) as { bilgiBolumleri: Record<string, { tablolar: Record<string, { satirlar: unknown; satirSirasi: string[] }> }> }
    Object.assign(veri.bilgiBolumleri.referans.tablolar.referans_urunler, { satirlar: { c0000001: { referans_urun: 'Ürün X' } }, satirSirasi: ['c0000001'] })
    await izlenenKayit(A).kaydet({ kimlik: 'P-0001', bolum: 'referans', dayanak: referans.ad, veri })
    const satir = (kategori: string, gelis: string): unknown => ({ satirSirasi: ['e0000001'], satirlar: { e0000001: { malzeme: 'eski ad', referans_urun: 'c0000001', kategori, gelis_tarihi: gelis } } })
    esas = adi(await kaydet(A, esas, satir('referans_urun', '2026-12-01')))
    await ikiYazar(satir('kolon', '2026-12-02'), satir('reaktif', '2026-12-03'))
    const [s] = await cakismalariGetir(A, 'P-0001')
    const sizin = s.alanlar[0].sizinTaraf!
    expect(s.alanlar.map((x) => [x.gorunen.ad, x.gorunen[sizin]]).sort()).toEqual([['Tedarik · Ürün X · Geliş tarihi', '02.12.2026'], ['Tedarik · Ürün X · Kategori', 'Kolon']])
  })

  it('Bitti: program yeniden açılınca dalı yazan bilgisayar kendi dalını hâlâ biliyor; yerel bilgi silinince tarafsız', async () => {
    const { xa } = await ikiYazar({ a: 'A-A', b: 'B0' }, { a: 'A-B', b: 'B0' })
    yenidenAcildi()
    expect(sizinAdi((await cakismalariGetir(A, 'P-0001'))[0])).toBe(xa)
    expect(readdirSync(yazilanKayitlarKlasoru(A.yerelKok, 'P-0001'))).toContain(xa) // yalnızca yerelde
    expect(JSON.stringify(readdirSync(klasor))).not.toMatch(/yazilan/)
    rmSync(join(A.yerelKok, 'yerel_kopya', 'yazilan_kayitlar'), { recursive: true })
    expect((await cakismalariGetir(A, 'P-0001'))[0].alanlar[0].sizinTaraf).toBeNull()
  })

  it('Bekleyen kaydı sonradan gönderilen bilgisayar da kendi dalını biliyor (ağdaki adıyla)', async () => {
    renameSync(ag, `${ag}_x`)
    const bekleyen = await kaydet(A, esas, { a: 'A-A', b: 'B0' })
    expect(bekleyen.durum).toBe('bekliyor')
    renameSync(`${ag}_x`, ag)
    const xb = adi(await kaydet(B, esas, { a: 'A-B', b: 'B0' }))
    await new ProgramDurumuIzleyici(A, 'hazır').denetle() // A'nın bekleyen kaydı gönderildi
    yenidenAcildi()
    const sa = await cakismalariGetir(A, 'P-0001')
    expect(sizinAdi(sa[0])).not.toBeNull()
    expect(sizinAdi(sa[0])).not.toBe(xb)
    expect(sizinAdi((await cakismalariGetir(B, 'P-0001'))[0])).toBe(xb)
  })

  it('Bitti: seçim yapılmadan hiçbir değer kaybolmuyor; seçimden sonra çakışma kalmıyor ve seçilmeyen değer geçmişte', async () => {
    const { xa, xb } = await ikiYazar({ a: 'A-A', b: 'B0' }, { a: 'A-B', b: 'B0' })
    const once = dosyalar()
    const [sa] = await cakismalariGetir(A, 'P-0001')
    await cakismalariGetir(C, 'P-0001')
    expect(dosyalar()).toEqual(once) // soru sorulurken hiçbir şey yazılmadı (geçmiş bölümleri zaten tekti)
    const s0 = await bolumuOku(klasor, 'tedarik')
    expect(s0.kayitlar.get(xa)!.kayit.veri).toEqual({ a: 'A-A', b: 'B0' })
    expect(s0.kayitlar.get(xb)!.kayit.veri).toEqual({ a: 'A-B', b: 'B0' })
    // Bayat yanıt (esas değişmiş gibi) ve eksik seçim yazılmıyor
    expect(await cakismaYanitla(A, { kimlik: 'P-0001', bolum: 'tedarik', esas: sa.dal, dal: sa.esas, secimler: { a: 'esas' } })).toEqual({ durum: 'soru değişti' })
    expect(await cakismaYanitla(A, { kimlik: 'P-0001', bolum: 'tedarik', esas: sa.esas, dal: sa.dal, secimler: {} })).toEqual({ durum: 'soru değişti' })
    expect(await cakismaYanitla(A, { kimlik: 'P-0001', bolum: 'tedarik', esas: sa.esas, dal: sa.dal, secimler: { a: 'x' as 'esas' } })).toMatchObject({ durum: 'geçersiz istek' })
    expect(dosyalar()).toEqual(once)
    // A, diğer değeri (B'ninkini) seçti
    const digerTaraf = sa.alanlar[0].sizinTaraf === 'esas' ? 'dal' : 'esas'
    const r = await cakismaYanitla(A, { kimlik: 'P-0001', bolum: 'tedarik', esas: sa.esas, dal: sa.dal, secimler: { a: digerTaraf } })
    expect(r.durum).toBe('birleştirildi')
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ dayanak: [sa.esas, sa.dal], veri: { a: 'A-B', b: 'B0' } })
    const g = await gecmisiOku(klasor, 2026)
    expect(g.find((x) => x.kayit === s.esas!.ad && x.secilmeyen)).toMatchObject({ alan: 'a', yeni: 'A-A', onceki: 'A0' })
    // F2-43a: Geçmiş sekmesinde yanıt tek satır; iki tarafın kendi değişiklikleri birer kez
    expect(gecmisSatirlari(g).map((x) => [x.tur, x.onceki, x.yeni]).sort()).toEqual([['değişti', '', 'A0'], ['değişti', '', 'B0'], ['değişti', 'A0', 'A-A'], ['değişti', 'A0', 'A-B'], ['çakışma çözüldü', 'A-A', 'A-B']])
    expect(await cakismalariGetir(C, 'P-0001')).toEqual([])
    expect(await cakismalariGetir(B, 'P-0001')).toEqual([])
  })

  it('Birden fazla alan: hepsi tek soruda; seçimlerin hepsi verilmeden yazılmıyor', async () => {
    await ikiYazar({ a: 'A-A', b: 'B-A' }, { a: 'A-B', b: 'B-B' })
    const [s] = await cakismalariGetir(C, 'P-0001')
    expect(s.alanlar.map((x) => [x.alan, x.esasDeger === 'A-A' || x.esasDeger === 'B-A' ? 'A' : 'B'])).toHaveLength(2)
    const once = dosyalar()
    expect(await cakismaYanitla(C, { kimlik: 'P-0001', bolum: 'tedarik', esas: s.esas, dal: s.dal, secimler: { a: 'esas' } })).toEqual({ durum: 'soru değişti' })
    expect(dosyalar()).toEqual(once)
    expect((await cakismaYanitla(C, { kimlik: 'P-0001', bolum: 'tedarik', esas: s.esas, dal: s.dal, secimler: { a: 'esas', b: 'dal' } })).durum).toBe('birleştirildi')
    const v = (await bolumuOku(klasor, 'tedarik')).esas!.kayit.veri as { a: string; b: string }
    expect(v).toEqual({ a: s.alanlar.find((x) => x.alan === 'a')!.esasDeger, b: s.alanlar.find((x) => x.alan === 'b')!.dalDeger })
  })

  it('Farklı alanlar, içeriği aynı iki dal (DEN-108) ve geçmiş bölümleri soru sormadan birleşiyor', async () => {
    // Farklı alanlar
    await ikiYazar({ a: 'A-A', b: 'B0' }, { a: 'A0', b: 'B-B' })
    expect(await cakismalariGetir(C, 'P-0001')).toEqual([])
    let s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit.veri).toEqual({ a: 'A-A', b: 'B-B' })
    // İçeriği aynı iki dal (ağ yazma sırasında koptuğu için aynı kayıt iki kez oluştu)
    const e = s.esas!
    const kopya = { ...e.kayit, dayanak: [e.ad], n: e.kayit.n + 1, veri: { a: 'X', b: 'B-B' }, degisenAlanlar: ['a'] }
    await kayitYaz(klasor, kopya)
    await kayitYaz(klasor, kopya)
    expect(cakismalariBul(await bolumuOku(klasor, 'tedarik')).dalUclari).toHaveLength(1)
    expect(await cakismalariGetir(A, 'P-0001')).toEqual([])
    s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit.veri).toEqual({ a: 'X', b: 'B-B' })
    // Geçmiş bölümünde iki dal
    const g = await bolumuOku(klasor, 'gecmis_2026')
    const giris = (k: string) => ({ kimlik: `${k}|a`, tarih: '2026-12-22T12:00:00.000Z', bolum: 'tedarik', kayit: k, alan: 'a', yeni: k })
    for (const k of ['g1', 'g2']) await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'gecmis_2026', n: g.esas!.kayit.n + 1, dayanak: [g.esas!.ad], tarih: '2026-12-22T12:00:00.000Z', veri: { girisler: [...(g.esas!.kayit.veri as { girisler: unknown[] }).girisler, giris(k)] }, degisenAlanlar: ['girisler'] })
    expect(await cakismalariGetir(B, 'P-0001')).toEqual([])
    const g2 = await bolumuOku(klasor, 'gecmis_2026')
    expect(cakismalariBul(g2).dalUclari).toEqual([])
    expect((await gecmisiOku(klasor, 2026)).filter((x) => x.kayit === 'g1' || x.kayit === 'g2')).toHaveLength(2)
  })

  it('Ağ yokken soru dönmüyor (birleşik kayıt yazılamaz); geçersiz proje kimliği boş liste', async () => {
    await ikiYazar({ a: 'A-A', b: 'B0' }, { a: 'A-B', b: 'B0' })
    renameSync(ag, `${ag}_x`)
    expect(await cakismalariGetir(A, 'P-0001')).toEqual([])
    renameSync(`${ag}_x`, ag)
    expect(await cakismalariGetir(A, '../x')).toEqual([])
    expect(await cakismaYanitla(A, { kimlik: '../x', bolum: 'tedarik', esas: 'a', dal: 'b', secimler: {} })).toEqual({ durum: 'geçersiz istek', hata: 'GECERSIZ_PROJE' })
  })

  it('MIM-48 · Bitti: karma dalda (bu bilgisayar başka alanı, başka bilgisayar sorulan alanı yazmış) tarafsız etiketler (DEN-111 örneği)', async () => {
    const D = bilgisayar('D')
    const ra = adi(await kaydet(A, esas, { a: 'A0', b: 'B-A' })) // A bilgisayarı B alanını yazdı
    const rc = adi(await kaydet(C, ra, { a: 'A-C', b: 'B-A' })) // C onun üzerine A alanını yazdı
    const rd = adi(await kaydet(D, esas, { a: 'A-D', b: 'B0' })) // D ayrı dalda A alanını yazdı
    for (const yeniden of [false, true]) {
      if (yeniden) yenidenAcildi()
      const [sa] = await cakismalariGetir(A, 'P-0001')
      expect([sa.esas, sa.dal].sort()).toEqual([rc, rd].sort())
      expect(sa.alanlar.map((x) => [x.alan, x.sizinTaraf])).toEqual([['a', null]]) // A'da tarafsız
      const [sc] = await cakismalariGetir(C, 'P-0001')
      expect(sizinAdi(sc)).toBe(rc) // C kendi değerini görüyor
      const [sd] = await cakismalariGetir(D, 'P-0001')
      expect(sizinAdi(sd)).toBe(rd)
    }
    // Alan başına: aynı soruda bir alanın değerini bu bilgisayar yazdı, ötekini yazmadı
    const rc2 = adi(await kaydet(C, rc, { a: 'A-C', b: 'B-C' })) // C şimdi B alanını da yazdı
    const rd2 = adi(await kaydet(D, rd, { a: 'A-D', b: 'B-D' })) // D de B alanını yazdı
    const [sa2] = await cakismalariGetir(A, 'P-0001')
    expect([sa2.esas, sa2.dal].sort()).toEqual([rc2, rd2].sort())
    expect(sa2.alanlar.map((x) => [x.alan, x.sizinTaraf])).toEqual([
      ['a', null],
      ['b', null]
    ])
    const [sc2] = await cakismalariGetir(C, 'P-0001')
    const cTarafi = sc2.esas === rc2 ? 'esas' : 'dal'
    expect(sc2.alanlar.map((x) => [x.alan, x.sizinTaraf])).toEqual([
      ['a', cTarafi],
      ['b', cTarafi]
    ])
  })

  it('MIM-48: aynı soruda bu bilgisayar bir alanın değerini yazdı, öteki alanın değerini başka bilgisayar yazdı: etiket alan başına', async () => {
    const ra = adi(await kaydet(A, esas, { a: 'A-A', b: 'B0' })) // A, A alanını yazdı
    const rc = adi(await kaydet(C, ra, { a: 'A-A', b: 'B-C' })) // C, aynı dalda B alanını yazdı
    await kaydet(B, esas, { a: 'A-B', b: 'B-B' }) // B ayrı dalda ikisini de yazdı
    const [sa] = await cakismalariGetir(A, 'P-0001')
    const aTarafi = sa.esas === rc ? 'esas' : 'dal'
    expect(sa.alanlar.map((x) => [x.alan, x.sizinTaraf])).toEqual([
      ['a', aTarafi], // değeri A yazdı
      ['b', null] // değeri C yazdı
    ])
  })

  it('MIM-50 (3): A ve C\'nin otomatik birleşmesinden sonra D, A\'nın yazdığı alanı değiştirirse A\'da "Sizin değeriniz" (DEN-112 örneği)', async () => {
    const D = bilgisayar('D')
    const ra = adi(await kaydet(A, esas, { a: 'A-A', b: 'B0' })) // A, A alanını yazdı
    adi(await kaydet(C, esas, { a: 'A0', b: 'B-C' })) // C ayrı dalda B alanını yazdı
    expect(await cakismalariGetir(C, 'P-0001')).toEqual([]) // sorusuz birleşti
    const m = (await bolumuOku(klasor, 'tedarik')).esas!
    expect(m.kayit.dayanak).toHaveLength(2)
    expect(m.kayit.veri).toEqual({ a: 'A-A', b: 'B-C' })
    const rd = adi(await kaydet(D, esas, { a: 'A-D', b: 'B0' })) // D eski kayda dayanarak A alanını değiştirdi
    for (const yeniden of [false, true]) {
      if (yeniden) yenidenAcildi()
      const [sa] = await cakismalariGetir(A, 'P-0001')
      expect(sa.alanlar.map((x) => x.alan)).toEqual(['a'])
      expect(sizinAdi(sa)).toBe(m.ad) // birleşik kayıttaki değeri A yazdı
      expect(sa.alanlar[0].sizinTaraf === 'esas' ? sa.alanlar[0].esasDeger : sa.alanlar[0].dalDeger).toBe('A-A')
      expect((await cakismalariGetir(C, 'P-0001'))[0].alanlar[0].sizinTaraf).toBeNull() // C'nin değeri değil
      expect(sizinAdi((await cakismalariGetir(D, 'P-0001'))[0])).toBe(rd)
    }
    expect(ra).not.toBe(m.ad)
  })
})
