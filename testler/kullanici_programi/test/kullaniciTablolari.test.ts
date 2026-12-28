import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, gecmisiOku, gecmisSatirlari, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU, type DosyaBagi } from '@arge/veri'
import type { BilgiDosyalari, GeriAlmaSonucu, KartGorunumu, KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir, cakismaYanitla } from '../../../kullanici_programi/src/main/cakismalar'
import { kartiGeriAl } from '../../../kullanici_programi/src/main/kartGeriAlma'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'

// F3-28, F3-29: Kullanıcının tabloları, sütunları ve dosya / bağlantı alanı, programın kayıt yoluyla. İki bilgisayar (A, B) aynı ortak klasörü kullanır; gerçek
// dosya işlemleriyle, geçici klasörde. Veriler uydurmadır.
const GECIKME = 20
const KIMLIK = 'P-0001'
const B_ = 'formulasyon'
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('kullanıcının tablosu, sütunu ve dosya alanı (iki bilgisayar)', { timeout: 30_000 }, () => {
  let tmp: string
  let tmp_: string // bilgisayarların yerel klasörlerinin yeri (program kesilince kopyada)
  const kopyalar: string[] = []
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
      this.o = { agYolu: ag, yerelKok: join(tmp_, ad), simdi: () => new Date((saat += 60_000)) }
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
    tmp_ = tmp
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-28T09:00:00.000Z')
    A = new Bilgisayar('A')
    B = new Bilgisayar('B')
    await yeniProje(A.o, 'Ürün X')
    await A.oku()
  })
  afterEach(() => [tmp, ...kopyalar.splice(0)].forEach((k) => rmSync(k, { recursive: true, force: true })))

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

  // DEN-192
  it.each([
    ['kullanıcının tablosu', 'tutuldu', B_, true],
    ['kullanıcının tablosu', 'silindi', B_, false],
    ['hazır tablo', 'tutuldu', 'patent', true],
    ['hazır tablo', 'silindi', 'patent', false]
  ])('Bitti: A yeni sütunda bir satıra değer girdi, B o satırı sildi (%s): soruda yeni sütunun değeri var; satır %s', async (_ad, _secim, bolum, tut) => {
    const { k: kendi } = await stabilite()
    const k = bolum === B_ ? kendi : 'patentler'
    const yer = { tur: 'bilgi', bolum, tablo: k } as const
    if (bolum !== B_) A.yap({ tur: 'satirEkle', yer, satir: S[0], sutun: 'patent_no', deger: 'XX 0001' })
    await A.bitene()
    await B.oku()
    const ek = A.yap({ tur: 'sutunEkle', bolum, tablo: k, yeni: { ad: 'Yeni sütun', tur: 'metin' } })
    A.yap({ tur: 'satirDeger', yer, satir: S[0], sutun: ek, deger: 'yeni değer' })
    B.yap({ tur: 'satirSil', yer, satir: S[0] })
    await Promise.all([A.bitene(), B.bitene()])
    const [soru, ...fazla] = await cakismalariGetir(B.o, KIMLIK)
    expect([fazla, soru.alanlar.map((a) => a.alan.split('.').slice(-2))]).toEqual([[], [['satirlar', S[0]]]])
    const { alan, gorunen, sizinTaraf } = soru.alanlar[0]
    const giren = gorunen.esas === '(silindi)' ? 'dal' : 'esas'
    const silen = giren === 'esas' ? 'dal' : 'esas'
    expect([gorunen[giren], gorunen[silen], sizinTaraf]).toEqual([expect.stringContaining('Yeni sütun: yeni değer'), '(silindi)', silen])
    expect(await cakismaYanitla(B.o, { kimlik: KIMLIK, bolum: soru.bolum, esas: soru.esas, dal: soru.dal, secimler: { [alan]: tut ? giren : silen } })).toMatchObject({ durum: 'birleştirildi' })
    for (const x of [A, B]) {
      await x.oku()
      expect(x.hal(k, bolum)[0].at(-1)).toBe('Yeni sütun')
      expect(x.tablo(k, bolum)!.satirlar.find((r) => r.kimlik === S[0])?.[ek]).toBe(tut ? 'yeni değer' : undefined)
    }
    const gecmis = gecmisSatirlari(await gecmisiOku(join(ag, 'projeler', KIMLIK), 2026)).filter((g) => g.tur === 'çakışma çözüldü')
    expect(gecmis.map((g) => [g.onceki.includes('yeni değer'), g.yeni.includes('yeni değer')])).toEqual([[!tut, tut]])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
  })

  it('Sütun silme geri alınırken başkası, o sütunda değeri olan satırı silmişse değer sessizce kaybolmuyor: soru çıkıyor', async () => {
    const { k, sonuc, yer } = await stabilite()
    A.yap({ tur: 'sutunSil', bolum: B_, tablo: k, sutun: sonuc })
    await A.bitene()
    await B.oku()
    B.yap({ tur: 'satirSil', yer, satir: S[1] })
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject({ durum: 'alındı', cakisma: true })
    await A.bitene()
    const [soru] = await cakismalariGetir(A.o, KIMLIK)
    expect(soru.alanlar.map((a) => [a.gorunen.esas, a.gorunen.dal].sort())).toEqual([['(silindi)', 'Ay: 12\nSonuç: Sonuç 2']])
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

  // ---- F3-29: dosya / bağlantı alanı ----

  const dokuman = (ad: string) => ({ ad, saklama: 'kopya', yol: ad, gorev: null, aciklama: null }) as const
  const bag = (alan: string, deger: DosyaBagi | null): KartIslemi => ({ tur: 'deger', bolum: B_, alan, deger })
  // A'da "Talimat" dosya alanı ve listede "Rapor.docx"; B görmüş.
  async function dosyaAlani() {
    const alan = A.yap({ tur: 'alanEkle', bolum: B_, ad: 'Talimat', alanTuru: 'dosya' })
    const dok = A.yap({ tur: 'dokumanEkle', dokuman: dokuman('Rapor.docx') })
    await A.bitene()
    await B.oku()
    return { alan, dok }
  }
  const degeri = (b: Bilgisayar, alan: string): unknown => b.g.bolumler.find((x) => x.kimlik === B_)!.alanlar.find((a) => a.kimlik === alan)!.deger
  const liste = (b: Bilgisayar): unknown[] => b.g.dokumanlar.map((d) => [d.ad, d.yerler]).sort()

  it('Bitti: "Yeni dosya", doküman seçme, internet adresi, "Değiştir", "Kaldır" ve dokümanı listeden kaldırma: her biri tek geri almayla dönüyor', async () => {
    const { alan, dok } = await dosyaAlani()
    const k = A.yap({ tur: 'tabloEkle', bolum: B_, ad: 'Stabilite', sutunlar: [{ ad: 'Belge', tur: 'dosya' }] })
    const sutun = A.tablo(k)!.sutunlar[0].kimlik
    const yer = { tur: 'bilgi', bolum: B_, tablo: k } as const
    const ISLEMLER: KartIslemi[] = [
      { tur: 'dokumanEkle', dokuman: dokuman('Talimat.pdf'), bag: { tur: 'deger', bolum: B_, alan } },
      { tur: 'dokumanEkle', dokuman: dokuman('Belge.pdf'), bag: { tur: 'satirEkle', yer, satir: S[0], sutun } },
      bag(alan, { dokuman: dok }),
      { tur: 'satirDeger', yer, satir: S[0], sutun, deger: { dokuman: dok } },
      { tur: 'dokumanKaldir', dokuman: dok }, // iki alan birden boşalır
      bag(alan, { adres: 'https://ornek.test', ad: '' }),
      bag(alan, null)
    ]
    const haller = [veriler(A)]
    for (const [i, islem] of ISLEMLER.entries()) {
      A.yap(islem)
      haller.push(veriler(A))
      if (i === 3) expect(liste(A)).toEqual([['Belge.pdf', []], ['Rapor.docx', ['Talimat', 'Stabilite']], ['Talimat.pdf', []]])
      if (i === 4) expect([degeri(A, alan), A.hal(k)[1], liste(A)]).toEqual([null, [null], [['Belge.pdf', []], ['Talimat.pdf', []]]])
      if (i % 2 === 0) await A.bitene()
    }
    await A.bitene()
    expect(veriler(await B.oku())).toEqual(veriler(A))
    for (let i = ISLEMLER.length - 1; i >= 0; i--) {
      expect(await A.geriAl()).toMatchObject({ ...alindi, islem: ISLEMLER[i] })
      expect([i, veriler(A)]).toEqual([i, haller[i]])
      if (i % 3 === 0) await A.bitene()
    }
    await A.bitene()
    expect(veriler(await B.oku())).toEqual(haller[0])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
  })

  it('Geçmiş: bağlanan ve listeden kaldırılan doküman, alanda adıyla yazılıyor', async () => {
    const { alan, dok } = await dosyaAlani()
    A.yap(bag(alan, { dokuman: dok }))
    await A.bitene()
    A.yap({ tur: 'dokumanKaldir', dokuman: dok })
    await A.bitene()
    const g = gecmisSatirlari(await gecmisiOku(join(ag, 'projeler', KIMLIK), 2026)).filter((x) => x.alan === 'Talimat' && x.tur === 'değişti')
    expect(g.map((x) => [x.onceki, x.yeni])).toEqual([['', 'Rapor.docx'], ['Rapor.docx', '']])
  })

  it('Bitti: biri dokümanı kaldırırken öteki bağladı: soru yok, bağ "listeden kaldırılmış" olarak duruyor; Ctrl+Z ile doküman bağıyla dönüyor', async () => {
    const { alan, dok } = await dosyaAlani()
    A.yap({ tur: 'dokumanKaldir', dokuman: dok })
    B.yap(bag(alan, { dokuman: dok }))
    await Promise.all([A.bitene(), B.bitene()])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
    for (const x of [A, B]) {
      await x.oku()
      expect([degeri(x, alan), liste(x)]).toEqual([{ dokuman: dok }, []])
    }
    expect(await A.geriAl()).toMatchObject(alindi)
    expect(liste(A)).toEqual([['Rapor.docx', ['Talimat']]])
  })

  it('Doküman bağlı olduğu alanla kaldırıldıktan sonra öteki alanı değiştirmişse geri alma onun değerini ezmiyor: soru', async () => {
    const { alan, dok } = await dosyaAlani()
    A.yap(bag(alan, { dokuman: dok }))
    A.yap({ tur: 'dokumanKaldir', dokuman: dok })
    await A.bitene()
    await B.oku()
    B.yap(bag(alan, { adres: 'https://ornek.test', ad: 'Sayfa' }))
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject({ durum: 'alındı', cakisma: true })
    await A.bitene()
    const [soru] = await cakismalariGetir(A.o, KIMLIK)
    expect([soru.alanlar[0].gorunen.ad, [soru.alanlar[0].gorunen.esas, soru.alanlar[0].gorunen.dal].sort()]).toEqual(['Formülasyon ve Üretim · Talimat', ['Rapor.docx', 'Sayfa (https://ornek.test)']])
    expect((await A.oku()).g.dokumanlar.map((d) => d.ad)).toEqual(['Rapor.docx']) // doküman geri geldi
  })

  // İki dosyaya yazan tek işlem, altı durumda (D13): iki kayıt da kaybolmaz.
  const acilis = async (kok: string): Promise<Bilgisayar> => {
    sonKayitlariUnut() // program yeniden açıldı
    ag = join(kok, 'ag')
    tmp_ = kok
    const x = new Bilgisayar('A')
    await new ProgramDurumuIzleyici(x.o, 'hazır').denetle()
    return x.oku()
  }
  const kapan = (): Promise<unknown> => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: new ProgramDurumuIzleyici(A.o, 'hazır'), otomatik: A.oto, ortam: A.o }), A.o.yerelKok, 5_000)
  const kopya = (): string => {
    const k = mkdtempSync(join(tmpdir(), 'arge-tablo-'))
    kopyalar.push(k)
    cpSync(tmp, k, { recursive: true })
    return k
  }

  it.each([0, 5, 15, 25, 40, 80])('(1)(2) "Yeni dosya"dan ve dokümanı kaldırmadan %d ms sonra kapanış; program kesiliyor → doküman kaydı ve bağ birlikte duruyor', async (ms) => {
    const { alan, dok } = await dosyaAlani()
    A.yap(bag(alan, { dokuman: dok }))
    const alan2 = A.yap({ tur: 'alanEkle', bolum: 'patent', ad: 'Belge', alanTuru: 'dosya' })
    A.yap({ tur: 'dokumanEkle', dokuman: dokuman('Yeni.pdf'), bag: { tur: 'deger', bolum: 'patent', alan: alan2 } })
    A.yap({ tur: 'dokumanKaldir', dokuman: dok })
    const son = veriler(A)
    await bekle(ms)
    await kapan()
    const x = await acilis(kopya())
    expect(veriler(x)).toEqual(son)
    expect(liste(x)).toEqual([['Yeni.pdf', ['Belge']]])
    expect(await cakismalariGetir(x.o, KIMLIK)).toEqual([])
  })

  it('(4)(5) ağ yokken ve bakım açıkken: doküman kaydı ve bağ bekliyor; ağ gelince, bakım bitince ikisi de yazılıyor', async () => {
    const { alan } = await dosyaAlani()
    renameSync(ag, `${ag}_yok`)
    A.yap({ tur: 'dokumanEkle', dokuman: dokuman('Ağ yok.pdf'), bag: { tur: 'deger', bolum: B_, alan } })
    await A.bitene()
    const agsiz = veriler(A)
    renameSync(`${ag}_yok`, ag)
    await new ProgramDurumuIzleyici(A.o, 'hazır').denetle()
    expect(veriler(await B.oku())).toEqual(agsiz)
    expect(liste(B)).toContainEqual(['Ağ yok.pdf', ['Talimat']])

    const bakim = (acik: boolean, n: number, dayanak: string[]): Promise<string> => kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: '2026-12-28T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] })
    await A.oku()
    const once = readdirSync(join(ag, 'projeler', KIMLIK), { recursive: true }).sort()
    const acik = await bakim(true, 1, [])
    A.yap({ tur: 'dokumanEkle', dokuman: dokuman('Bakım.pdf'), bag: { tur: 'deger', bolum: B_, alan } })
    await bekle(6 * GECIKME)
    expect(readdirSync(join(ag, 'projeler', KIMLIK), { recursive: true }).sort()).toEqual(once)
    await bakim(false, 2, [acik])
    await A.bitene()
    expect(veriler(await B.oku())).toEqual(veriler(A))
    expect(liste(B)).toContainEqual(['Bakım.pdf', ['Talimat']])
  })
})
