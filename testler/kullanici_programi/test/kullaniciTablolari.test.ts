import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { gecmisiOku, gecmisSatirlari, klasorYapisiniKur } from '@arge/veri'
import type { BilgiDosyalari, GeriAlmaSonucu, KartGorunumu, KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { kartiGeriAl } from '../../../kullanici_programi/src/main/kartGeriAlma'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'

// F3-28: Kullanıcının tabloları ve sütunları, programın kayıt yoluyla. İki bilgisayar (A, B) aynı ortak klasörü kullanır; gerçek
// dosya işlemleriyle, geçici klasörde. Veriler uydurmadır.
const GECIKME = 20
const KIMLIK = 'P-0001'
const B_ = 'formulasyon'
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('kullanıcının tablosu ve sütunu (iki bilgisayar)', { timeout: 30_000 }, () => {
  let tmp: string
  let ag: string
  let saat: number
  let A: Bilgisayar
  let B: Bilgisayar

  class Bilgisayar {
    readonly o: VeriOrtami
    readonly oto: OtomatikKayit
    dosyalar: BilgiDosyalari = {}
    g!: KartGorunumu
    constructor(ad: string) {
      this.o = { agYolu: ag, yerelKok: join(tmp, ad), simdi: () => new Date((saat += 60_000)) }
      this.oto = new OtomatikKayit({ ...izlenenKayit(this.o), gecikme: GECIKME, yenidenDeneme: GECIKME })
    }
    // Kart açılır ya da yenilenir.
    async oku(): Promise<this> {
      const k = (await projeKartiniGetir(this.o, KIMLIK, this.oto)) as ProjeKartiVerisi
      this.dosyalar = structuredClone(k.dosyalar) // köprüden geçen kopya
      this.g = k
      return this
    }
    yap(islem: KartIslemi): string {
      const s = bilgiDegistir(this.oto, { kimlik: KIMLIK, dosyalar: structuredClone(this.dosyalar), islem }, this.o.simdi!())
      if (s.durum !== 'alındı') throw new Error(s.hata)
      this.dosyalar = s.dosyalar
      this.g = s.gorunum
      return s.eklenen ?? ''
    }
    async geriAl(): Promise<GeriAlmaSonucu> {
      const s = await kartiGeriAl(this.o, this.oto, { kimlik: KIMLIK, dosyalar: structuredClone(this.dosyalar) }, this.o.simdi!())
      if (s.durum === 'alındı') {
        this.dosyalar = s.dosyalar
        this.g = s.gorunum
      }
      return s
    }
    async bitene(): Promise<void> {
      for (let i = 0; i < 300 && this.oto.bekleyenDegisiklikVar(); i++) await bekle(10)
      await bekle(GECIKME)
    }
    tablo(k: string, bolum = B_) {
      return this.g.bolumler.find((b) => b.kimlik === bolum)?.tablolar.find((t) => t.kimlik === k)
    }
    // Sütun adları ve satırların o sıradaki değerleri
    hal(k: string, bolum = B_): unknown[][] {
      const t = this.tablo(k, bolum)
      return t === undefined ? [] : [t.sutunlar.map((s) => s.ad), ...t.satirlar.map((r) => t.sutunlar.map((s) => r[s.kimlik] ?? null))]
    }
  }
  const alindi = { durum: 'alındı', cakisma: false }
  const veriler = (b: Bilgisayar) => Object.fromEntries(Object.entries(b.dosyalar).map(([d, x]) => [d, x.veri]))
  const S = ['aaaaaaa1', 'aaaaaaa2']

  // A'da "Stabilite" tablosu (Ay, Sonuç) ve iki satır; B görmüş.
  async function stabilite() {
    const k = A.yap({ tur: 'tabloEkle', bolum: B_, ad: 'Stabilite', sutunlar: [{ ad: 'Ay', tur: 'sayi' }, { ad: 'Sonuç', tur: 'metin' }] })
    const [ay, sonuc] = A.tablo(k)!.sutunlar.map((s) => s.kimlik)
    const yer = { tur: 'bilgi', bolum: B_, tablo: k } as const
    for (const [i, satir] of S.entries()) {
      A.yap({ tur: 'satirEkle', yer, satir, sutun: ay, deger: 6 * (i + 1) })
      A.yap({ tur: 'satirDeger', yer, satir, sutun: sonuc, deger: `Sonuç ${i + 1}` })
    }
    await A.bitene()
    await B.oku()
    return { k, ay, sonuc, yer }
  }

  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-tablo-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-28T09:00:00.000Z')
    A = new Bilgisayar('A')
    B = new Bilgisayar('B')
    await yeniProje(A.o, 'Ürün X')
    await A.oku()
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Bitti: her tablo ve sütun işlemi kaydediliyor, tek geri almayla dönüyor; silinen sütun ve tablonun bütün değerleri yerinde', async () => {
    const { k, ay, sonuc } = await stabilite()
    const ISLEMLER: KartIslemi[] = [
      { tur: 'tabloEkle', bolum: B_, ad: 'İkinci', sutunlar: [{ ad: 'Birim', tur: 'sayi_birim', secenekler: ['mg'] }] },
      { tur: 'tabloAdi', bolum: B_, tablo: k, ad: 'Stabilite 2' },
      { tur: 'tabloTasi', bolum: B_, tablo: k, yon: 'asagi' },
      { tur: 'sutunEkle', bolum: B_, tablo: k, yeni: { ad: 'Durum', tur: 'liste', secenekler: ['Uygun'] } },
      { tur: 'sutunEkle', bolum: 'patent', tablo: 'patentler', yeni: { ad: 'Ülke', tur: 'metin' } },
      { tur: 'sutunAdi', bolum: B_, tablo: k, sutun: ay, ad: 'Süre' },
      { tur: 'sutunTasi', bolum: B_, tablo: k, sutun: ay, yon: 'asagi' },
      { tur: 'sutunSil', bolum: B_, tablo: k, sutun: sonuc },
      { tur: 'tabloSil', bolum: B_, tablo: k }
    ]
    const haller = [veriler(A)]
    for (const [i, islem] of ISLEMLER.entries()) {
      A.yap(islem)
      haller.push(veriler(A))
      expect([islem.tur, haller[i + 1]]).not.toEqual([islem.tur, haller[i]])
      if (i % 3 === 0) await A.bitene() // bir kısmı kaydedildikten, bir kısmı kaydı beklerken geri alınır
    }
    await A.bitene()
    expect(veriler(await new Bilgisayar('A').oku())).toEqual(veriler(A)) // program kapatılıp açılınca
    expect(veriler(await B.oku())).toEqual(veriler(A))
    for (let i = ISLEMLER.length - 1; i >= 0; i--) {
      expect(await A.geriAl()).toMatchObject({ ...alindi, islem: ISLEMLER[i] })
      expect([ISLEMLER[i].tur, veriler(A)]).toEqual([ISLEMLER[i].tur, haller[i]])
      if (i % 4 === 0) await A.bitene()
    }
    await A.bitene()
    await B.oku()
    expect(B.hal(k)).toEqual([['Ay', 'Sonuç'], [6, 'Sonuç 1'], [12, 'Sonuç 2']])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
  })

  it('Bitti: iki kişi aynı anda birer sütun ekledi; biri ad değiştirirken öteki değer girdi: soru yok, hepsi kalıyor', async () => {
    const { k, sonuc, yer } = await stabilite()
    const a = A.yap({ tur: 'sutunEkle', bolum: B_, tablo: k, yeni: { ad: 'A sütunu', tur: 'metin' } })
    A.yap({ tur: 'satirDeger', yer, satir: S[0], sutun: a, deger: 'a' })
    A.yap({ tur: 'sutunAdi', bolum: B_, tablo: k, sutun: sonuc, ad: 'Bulgu' })
    const b = B.yap({ tur: 'sutunEkle', bolum: B_, tablo: k, yeni: { ad: 'B sütunu', tur: 'metin' } })
    B.yap({ tur: 'satirDeger', yer, satir: S[1], sutun: b, deger: 'b' })
    B.yap({ tur: 'satirDeger', yer, satir: S[1], sutun: sonuc, deger: 'B değeri' })
    await Promise.all([A.bitene(), B.bitene()])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
    for (const x of [A, B]) {
      await x.oku()
      const [adlar, s1, s2] = x.hal(k)
      expect([...(adlar as string[])].sort()).toEqual(['A sütunu', 'Ay', 'B sütunu', 'Bulgu'])
      expect([s1.includes('a'), s2.includes('b'), s2.includes('B değeri')]).toEqual([true, true, true])
    }
  })

  it.each([
    ['tutuldu', true],
    ['silindi', false]
  ])('Bitti: biri sütunu sildi, öteki değer girdi: soru sütunun adı ve değerleriyle; sütun %s', async (_ad, tut) => {
    const { k, sonuc, yer } = await stabilite()
    A.yap({ tur: 'sutunSil', bolum: B_, tablo: k, sutun: sonuc })
    B.yap({ tur: 'satirDeger', yer, satir: S[1], sutun: sonuc, deger: 'B değeri' })
    await Promise.all([A.bitene(), B.bitene()])
    const [soru, ...fazla] = await cakismalariGetir(B.o, KIMLIK)
    expect([fazla, soru.alanlar.length]).toEqual([[], 1])
    const { alan, gorunen, sizinTaraf } = soru.alanlar[0]
    expect(gorunen.ad).toBe('Formülasyon ve Üretim · Stabilite · Sütun')
    const giren = gorunen.esas === '(silindi)' ? 'dal' : 'esas'
    const silen = giren === 'esas' ? 'dal' : 'esas'
    expect([gorunen[giren], gorunen[silen]]).toEqual(['Sütun adı: Sonuç\n6: Sonuç 1\n12: B değeri', '(silindi)'])
    expect(sizinTaraf).toBe(giren) // değeri bu bilgisayar girdi
    expect(await cakismaYanitla(B.o, { kimlik: KIMLIK, bolum: soru.bolum, esas: soru.esas, dal: soru.dal, secimler: { [alan]: tut ? giren : silen } })).toMatchObject({ durum: 'birleştirildi' })
    for (const x of [A, B]) {
      await x.oku()
      expect(x.hal(k)).toEqual(tut ? [['Ay', 'Sonuç'], [6, 'Sonuç 1'], [12, 'B değeri']] : [['Ay'], [6], [12]])
      expect(JSON.stringify(x.dosyalar[B_].veri)).not.toContain('"hucreler"')
    }
    const gecmis = gecmisSatirlari(await gecmisiOku(join(ag, 'projeler', KIMLIK), 2026)).filter((g) => g.tur === 'çakışma çözüldü')
    expect(gecmis.map((g) => [g.alan, g.onceki.includes('B değeri'), g.yeni.includes('B değeri')])).toEqual([['Sütun', !tut, tut]])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
  })

  it('Sütun sorusunda "sizin" yalnızca sütuna değer giren bilgisayardadır; aynı tabloda başka hücreyi değiştirmek yetmiyor', async () => {
    const { k, ay, sonuc, yer } = await stabilite()
    B.yap({ tur: 'satirDeger', yer, satir: S[0], sutun: ay, deger: 9 })
    await B.bitene()
    const C = await new Bilgisayar('C').oku()
    C.yap({ tur: 'satirDeger', yer, satir: S[1], sutun: sonuc, deger: 'C değeri' })
    await C.bitene()
    A.yap({ tur: 'sutunSil', bolum: B_, tablo: k, sutun: sonuc }) // ötekilerin değişikliğini görmeden
    await A.bitene()
    const taraf = async (b: Bilgisayar) => {
      const { gorunen, sizinTaraf } = (await cakismalariGetir(b.o, KIMLIK))[0].alanlar[0]
      return sizinTaraf === null ? null : gorunen[sizinTaraf] === '(silindi)' ? 'silen' : 'giren'
    }
    expect([await taraf(A), await taraf(B), await taraf(C)]).toEqual(['silen', null, 'giren'])
  })

  it('Sütun ekleme geri alınırken başkası o sütuna değer girmişse sütun sessizce silinmiyor: soru çıkıyor', async () => {
    const { k, yer } = await stabilite()
    const ek = A.yap({ tur: 'sutunEkle', bolum: B_, tablo: k, yeni: { ad: 'Ek', tur: 'metin' } })
    await A.bitene()
    await B.oku()
    B.yap({ tur: 'satirDeger', yer, satir: S[0], sutun: ek, deger: 'B değeri' })
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject({ durum: 'alındı', cakisma: true })
    expect(A.hal(k)[0]).toEqual(['Ay', 'Sonuç', 'Ek'])
    await A.bitene()
    expect((await cakismalariGetir(A.o, KIMLIK)).map((s) => s.alanlar.map((a) => a.gorunen.ad))).toEqual([['Formülasyon ve Üretim · Stabilite · Sütun']])
  })

  it('Silinen sütun, başkasının araya giren değişikliğinden sonra da değerleriyle geri geliyor', async () => {
    const { k, ay, sonuc, yer } = await stabilite()
    A.yap({ tur: 'sutunSil', bolum: B_, tablo: k, sutun: sonuc })
    await A.bitene()
    await B.oku()
    B.yap({ tur: 'satirDeger', yer, satir: S[1], sutun: ay, deger: 18 })
    B.yap({ tur: 'satirEkle', yer, satir: 'aaaaaaa3', sutun: ay, deger: 24 })
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject(alindi)
    expect(A.hal(k)).toEqual([['Ay', 'Sonuç'], [6, 'Sonuç 1'], [18, 'Sonuç 2'], [24, null]])
  })

  it('Bitti: eski sürümün projesi açılınca ağdaki hiçbir dosya değişmiyor, yeni dosya yazılmıyor', async () => {
    A.yap({ tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'patent', tablo: 'patentler' }, satir: S[0], sutun: 'patent_no', deger: 'XX 0001' })
    await A.bitene()
    const proje = join(ag, 'projeler', KIMLIK)
    const dosyalar = (): Record<string, string> => Object.fromEntries(readdirSync(proje, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => [join(d.parentPath, d.name), readFileSync(join(d.parentPath, d.name), 'utf8')]))
    const once = dosyalar()
    await B.oku()
    expect(await cakismalariGetir(B.o, KIMLIK)).toEqual([])
    await B.bitene()
    expect(dosyalar()).toEqual(once)
    expect(B.hal('patentler', 'patent')[1]).toEqual([null, 'XX 0001', null, null, null])
  })
})
