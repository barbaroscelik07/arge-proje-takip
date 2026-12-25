import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, cakismalariBul, gecmisiOku, klasorYapisiniKur } from '@arge/veri'
import type { BilgiDosyalari, GeriAlmaSonucu, KartGorunumu, KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { kartiGeriAl } from '../../../kullanici_programi/src/main/kartGeriAlma'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, kapanisiBaslat, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'

// F2-41c: Proje kartında Ctrl+Z'nin ana süreç tarafı. İki bilgisayar (A, B) aynı ortak klasörü kullanır; gerçek dosya
// işlemleriyle, geçici klasörde.
const GECIKME = 20
const KIMLIK = 'P-0001'
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('proje kartında geri alma (F2-41c; iki bilgisayar)', { timeout: 30_000 }, () => {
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
    alan(bolum: string, alan: string): unknown {
      return this.g.bolumler.find((b) => b.kimlik === bolum)?.alanlar.find((a) => a.kimlik === alan)?.deger
    }
  }
  const doz = (deger: string | null): KartIslemi => ({ tur: 'deger', bolum: 'genel', alan: 'doz', deger })
  const alindi = { durum: 'alındı', cakisma: false }
  const veriler = (b: Bilgisayar) => Object.fromEntries(Object.entries(b.dosyalar).map(([d, x]) => [d, x.veri]))

  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-geri-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-23T09:00:00.000Z')
    A = new Bilgisayar('A')
    B = new Bilgisayar('B')
    await yeniProje(A.o, 'Ürün X')
    await A.oku()
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Bitti: her sekmede bir değişiklik ve bir silme geri alınıyor; geri gelen satır, bölüm, görev ve doküman eski yerinde', async () => {
    // Her sekmede silinecek ve değişecek kayıtlar
    const em = A.yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
    A.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: null })
    const mensei = A.g.etkinMadde.etkinMaddeler[0].menseiler[0].kimlik
    for (const satir of ['aaaaaaa1', 'aaaaaaa2', 'aaaaaaa3']) {
      A.yap({ tur: 'satirEkle', yer: { tur: 'tedarik' }, satir, sutun: 'malzeme', deger: satir })
      A.yap({ tur: 'satirEkle', yer: { tur: 'lot', etkinMadde: em, mensei }, satir, sutun: 'lot', deger: satir })
    }
    const [g1, g2] = A.g.gorevler.gruplar[0].gorevler
    const kopya = A.yap({ tur: 'dokumanEkle', dokuman: { ad: 'Rapor.docx', saklama: 'kopya', yol: 'Rapor.docx', gorev: g1.kimlik, aciklama: null } })
    const ISLEMLER: KartIslemi[] = [
      doz('10 mg'),
      { tur: 'bolumTasi', bolum: 'patent', yon: 'yukari' },
      { tur: 'bolumSil', bolum: 'patent' },
      { tur: 'alanEkle', bolum: 'formulasyon', ad: 'Sertlik', alanTuru: 'metin' },
      { tur: 'aciklama', alan: 'formulasyon_aciklamasi', metin: 'Açıklama' },
      { tur: 'etkinMaddeAlani', etkinMadde: em, alan: 'api_formu', deger: 'Tuz' },
      { tur: 'satirSil', yer: { tur: 'lot', etkinMadde: em, mensei }, satir: 'aaaaaaa2' },
      { tur: 'menseiSil', etkinMadde: em, mensei },
      { tur: 'gorevAlani', gorev: g1.kimlik, alan: 'durum', deger: 'Devam ediyor' },
      { tur: 'gorevSil', gorev: g2.kimlik },
      { tur: 'satirDeger', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1', sutun: 'siparis_tarihi', deger: '2026-12-01' },
      { tur: 'satirSil', yer: { tur: 'tedarik' }, satir: 'aaaaaaa2' },
      { tur: 'satirCogalt', yer: { tur: 'tedarik' }, satir: 'aaaaaaa1' },
      { tur: 'dokumanAlani', dokuman: kopya, alan: 'aciklama', deger: 'Not' },
      { tur: 'dokumanKaldir', dokuman: kopya }
    ]
    const haller = [veriler(A)]
    for (const [i, islem] of ISLEMLER.entries()) {
      A.yap(islem)
      haller.push(veriler(A))
      expect([islem.tur, haller[i + 1]]).not.toEqual([islem.tur, haller[i]])
      if (i % 4 === 0) await A.bitene() // bir kısmı kaydedildikten, bir kısmı kaydı beklerken geri alınır
    }
    expect(A.g.dokumanlar).toEqual([])
    for (let i = ISLEMLER.length - 1; i >= 0; i--) {
      expect(await A.geriAl()).toMatchObject({ ...alindi, islem: ISLEMLER[i] })
      expect([ISLEMLER[i].tur, veriler(A)]).toEqual([ISLEMLER[i].tur, haller[i]])
      if (i % 5 === 0) await A.bitene()
    }
    await A.bitene()
    await A.oku() // dosyalarda da eski hali
    expect(veriler(A)).toEqual(haller[0])
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([])
  })

  it('Bir işlemin birden çok dosyadaki değişikliği tek geri almayla dönüyor: silinen üreticinin menşei kartındaki bağı', async () => {
    const em = A.yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
    A.yap({ tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' }, satir: 'bbbbbbb1', sutun: 'uretici', deger: 'Üretici A' })
    A.yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { satir: 'bbbbbbb1' }, ulke: null })
    A.yap({ tur: 'satirDeger', yer: { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' }, satir: 'bbbbbbb1', sutun: 'uretici', deger: 'Üretici A Ltd.' })
    const once = veriler(A)
    A.yap({ tur: 'satirSil', yer: { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' }, satir: 'bbbbbbb1' })
    expect(veriler(A).etkin_madde).not.toEqual(once.etkin_madde)
    expect(await A.geriAl()).toMatchObject(alindi)
    expect(veriler(A)).toEqual(once)
  })

  it('Tek geri alma durumu ve gerçekleşen bitişi birlikte getiriyor; silinen öncülün bağı ve hesabı geri geliyor', async () => {
    const [g1, g2] = A.g.gorevler.gruplar[0].gorevler.map((g) => g.kimlik)
    const gorev = (k: string) => A.g.gorevler.gruplar[0].gorevler.find((g) => g.kimlik === k)
    A.yap({ tur: 'gorevAlani', gorev: g1, alan: 'gerceklesen_bitis', deger: '2026-12-10' })
    A.yap({ tur: 'gorevAlani', gorev: g1, alan: 'durum', deger: 'Devam ediyor' })
    expect(gorev(g1)).toMatchObject({ durum: 'Devam ediyor', gerceklesenBitis: null })
    await A.geriAl()
    expect(gorev(g1)).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-12-10' })
    A.yap({ tur: 'gorevAlani', gorev: g1, alan: 'planlanan_bitis', deger: '2026-12-31' })
    A.yap({ tur: 'gorevAlani', gorev: g2, alan: 'oncul', deger: g1 })
    const hesap = gorev(g2)!.planlananBaslangic
    expect(hesap.hesaplandi).toBe(true)
    A.yap({ tur: 'gorevSil', gorev: g1 })
    expect(gorev(g2)).toMatchObject({ oncul: null, planlananBaslangic: { hesaplandi: false } })
    await A.geriAl()
    expect(gorev(g2)).toMatchObject({ oncul: g1, planlananBaslangic: hesap })
  })

  it('F3-20c: bağlı plan değişikliği tek geri almayla dönüyor: süre ile bitiş ve kayan ardıl', async () => {
    const [g1, g2] = A.g.gorevler.gruplar[0].gorevler.map((g) => g.kimlik)
    const yaz = (gorev: string, alan: 'planlanan_baslangic' | 'planlanan_bitis' | 'sure' | 'oncul', deger: unknown): void => void A.yap({ tur: 'gorevAlani', gorev, alan, deger })
    yaz(g1, 'planlanan_baslangic', '2026-10-01')
    yaz(g2, 'sure', 3)
    yaz(g2, 'planlanan_bitis', '2026-12-31')
    yaz(g2, 'oncul', g1)
    const once = veriler(A)
    yaz(g1, 'planlanan_bitis', '2026-10-10') // g1'in süresi dolar, g2 kayar
    expect((veriler(A).gorevler as { gorevler: Record<string, unknown> }).gorevler).toMatchObject({ [g1]: { sure: 10, planlanan_bitis: '2026-10-10' }, [g2]: { sure: 3, planlanan_bitis: null } })
    expect(await A.geriAl()).toMatchObject(alindi)
    expect(veriler(A)).toEqual(once)
  })

  it('Geri alma yeni bir kayıttır; iki değişiklik de geçmişte durur. Geri almanın kendisi geri alınmaz; işlem kalmayınca bir şey yazılmaz', async () => {
    A.yap(doz('10 mg'))
    await A.bitene()
    const once = await bolumuOku(join(ag, 'projeler', KIMLIK), 'genel')
    await A.geriAl()
    await A.bitene()
    const s = await bolumuOku(join(ag, 'projeler', KIMLIK), 'genel')
    expect(s.kayitlar.size).toBe(once.kayitlar.size + 1)
    for (const [ad, k] of once.kayitlar) expect(s.kayitlar.get(ad)).toEqual(k)
    expect((await gecmisiOku(join(ag, 'projeler', KIMLIK), 2026)).filter((g) => g.alan.includes('.doz.')).map((g) => g.yeni)).toEqual(['10 mg', null])
    expect(await A.geriAl()).toEqual({ durum: 'yok' })
    expect(A.oto.bekleyenDegisiklikVar()).toBe(false)
  })

  it('Alan zaten eski değerindeyse bir önceki işleme geçiliyor', async () => {
    A.yap({ tur: 'deger', bolum: 'genel', alan: 'farmasotik_form', deger: 'tablet' })
    A.yap(doz('10 mg'))
    await A.bitene()
    await B.oku()
    B.yap(doz(null))
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject({ ...alindi, islem: { alan: 'farmasotik_form' } })
    expect(A.alan('genel', 'farmasotik_form')).toBeNull()
  })

  it('Başkasının değiştirdiği öteki alanlar ve eklediği satırlar kalıyor; ekran henüz yenilenmemişse de', async () => {
    const yer = { tur: 'tedarik' } as const
    for (const satir of ['aaaaaaa1', 'aaaaaaa2']) A.yap({ tur: 'satirEkle', yer, satir, sutun: 'malzeme', deger: satir })
    A.yap(doz('10 mg'))
    A.yap({ tur: 'satirSil', yer, satir: 'aaaaaaa1' })
    await A.bitene()
    await B.oku()
    B.yap({ tur: 'satirEkle', yer, satir: 'aaaaaaa3', sutun: 'malzeme', deger: 'B ekledi' })
    B.yap({ tur: 'deger', bolum: 'genel', alan: 'oncelik', deger: 2 })
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject(alindi)
    expect(A.g.tedarik.satirlar.map((s) => s.kimlik)).toEqual(['aaaaaaa1', 'aaaaaaa2', 'aaaaaaa3'])
    B.yap({ tur: 'deger', bolum: 'genel', alan: 'oncelik', deger: 3 })
    await B.bitene()
    expect(await A.geriAl()).toMatchObject(alindi) // A, B'nin son değişikliğini görmeden
    await A.bitene()
    expect(await cakismalariGetir(A.o, KIMLIK)).toEqual([]) // farklı alanlar sorusuz birleşir
    await A.oku()
    expect([A.alan('genel', 'doz'), A.alan('genel', 'oncelik')]).toEqual([null, 3])
  })

  it.each([true, false])('Bitti: başkasının sonradan yaptığı değişiklik ezilmiyor; çakışma sorusu çıkıyor (değişiklik ekranda görüldü: %s)', async (goruldu) => {
    A.yap(doz('10 mg'))
    await A.bitene()
    await B.oku()
    B.yap(doz('20 mg'))
    await B.bitene()
    if (goruldu) await A.oku()
    A.yap({ tur: 'deger', bolum: 'genel', alan: 'oncelik', deger: 1 })
    expect(await A.geriAl()).toMatchObject({ ...alindi, islem: { alan: 'oncelik' } })
    A.yap({ tur: 'deger', bolum: 'sorumlular', alan: 'analist', deger: 'Kişi A' }) // aynı dosyada bekleyen başka değişiklik
    A.yap({ tur: 'deger', bolum: 'sorumlular', alan: 'analist', deger: 'Kişi B' })
    await A.geriAl()
    await A.geriAl()
    expect(await A.geriAl()).toMatchObject({ durum: 'alındı', cakisma: goruldu, islem: { alan: 'doz' } })
    if (goruldu) expect(A.alan('genel', 'doz')).toBe('20 mg') // ekranda başkasının değeri duruyor
    await A.bitene()
    const sorular = await cakismalariGetir(A.o, KIMLIK)
    expect(sorular.map((s) => s.alanlar.map((a) => a.alan))).toEqual([['bilgiBolumleri.genel.alanlar.doz.deger']])
    expect([sorular[0].alanlar[0].esasDeger, sorular[0].alanlar[0].dalDeger].sort()).toEqual(['20 mg', null])
  })

  it('Başkasının değiştirdiği satırın eklenmesi geri alınırsa satır sessizce silinmiyor', async () => {
    const yer = { tur: 'tedarik' } as const
    A.yap({ tur: 'satirEkle', yer, satir: 'aaaaaaa1', sutun: 'malzeme', deger: 'Laktoz' })
    await A.bitene()
    await B.oku()
    B.yap({ tur: 'satirDeger', yer, satir: 'aaaaaaa1', sutun: 'lot', deger: 'L-1' })
    await B.bitene()
    await A.oku()
    expect(await A.geriAl()).toMatchObject({ durum: 'alındı', cakisma: true })
    expect(A.g.tedarik.satirlar).toHaveLength(1)
    expect(cakismalariBul(await bolumuOku(join(ag, 'projeler', KIMLIK), 'tedarik')).dalUclari).toHaveLength(1)
  })

  it('Kapanış başladıysa geri alma yapılmıyor', async () => {
    A.yap(doz('10 mg'))
    kapanisiBaslat(A.o)
    expect(await A.geriAl()).toEqual({ durum: 'yazılmadı', hata: 'KAPANIS' })
  })
})
