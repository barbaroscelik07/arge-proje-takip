import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, cakismalariBul, durumAciklamasiOku, farkliAlanlar, gecmisiOku, kayitYaz, klasorYapisiniKur, projeleriOku, VERI_SEMA_SURUMU } from '@arge/veri'
import type { AktarimProjesi } from '../../../ortak/raporlar/src/aktarim/model'
import { onizlemeHazirla } from '../../../ortak/raporlar/src/aktarim/onizleme'
import type { BilgiDosyalari, HucreSonucu, KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { aktarilanYeniProje, aktarimiEkle, aktarimTabani, yeniDeneme, type AktarimDenemesi, type AktarimEklemeSonucu, type AktarimTabani } from '../../../kullanici_programi/src/main/aktarimYazma'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, kapanisiBaslat, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { aktarim, doluAktarim, kart, lot, siparis } from '../../veri/test/yardimci/aktarim'
import { webdav } from '../../veri/test/yardimci/webdav'

// F3-17, F3-18: Aktarılan projenin programın yazma yollarıyla yazılması; yol haritasındaki tablo ve DENETIM.md D13'ün altı
// durumu. Gerçek dosya işlemleriyle, geçici klasörde; ağ hataları taklittir. Veriler uydurmadır.
const KIMLIK = 'P-0001'
const DEGISEN = ['dmf_cep', 'etkin_madde', 'formulasyon', 'genel', 'gorevler', 'grls', 'patent', 'referans', 'tedarik']
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('aktarımın yazılması', { timeout: 60_000 }, () => {
  let tmp: string
  let ag: string
  let saat: number
  const acik: Bilgisayar[] = []

  class Bilgisayar {
    readonly o: VeriOrtami
    readonly oto: OtomatikKayit
    readonly izleyici: ProgramDurumuIzleyici
    constructor(readonly ad: string, agYolu = ag, yerelKok = join(tmp, ad), gecikme = 10_000) {
      this.o = { agYolu, yerelKok, simdi: () => new Date((saat += 1000)) }
      this.izleyici = new ProgramDurumuIzleyici(this.o, 'hazır')
      this.oto = new OtomatikKayit({ ...izlenenKayit(this.o), gecikme, yenidenDeneme: 10_000 }) // zamanlayıcı testte çalışmaz (gecikme verilmezse)
      acik.push(this)
    }
    async taban(p: AktarimProjesi): Promise<AktarimTabani> {
      const t = await aktarimTabani(this.o, this.oto, KIMLIK, p)
      if ('hata' in t) throw new Error(t.hata)
      return t
    }
    // Önizleme (önerilen cevaplarla) ve yazma.
    ekle(t: AktarimTabani, p: AktarimProjesi, d: AktarimDenemesi = yeniDeneme()): Promise<AktarimEklemeSonucu> {
      return aktarimiEkle(this.o, this.oto, t, onizlemeHazirla(p, {}, t.hedef.mevcut).proje, d)
    }
    async yap(...islemler: KartIslemi[]): Promise<void> {
      for (const islem of islemler) {
        const dosyalar: BilgiDosyalari = ((await projeKartiniGetir(this.o, KIMLIK, this.oto)) as ProjeKartiVerisi).dosyalar
        const s = bilgiDegistir(this.oto, { kimlik: KIMLIK, dosyalar, islem }, this.o.simdi!())
        if (s.durum !== 'alındı') throw new Error(s.hata)
        for (const b of Object.keys(dosyalar)) await this.oto.hemenKaydet(KIMLIK, b)
      }
    }
    kapat(sure = 5000): Promise<void> {
      return kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: this.izleyici, otomatik: this.oto, ortam: this.o }), this.o.yerelKok, sure)
    }
    // Programın yeniden açılması (klasörler verilirse onların kopyasıyla); bekleyenler gönderilir.
    async yenidenAc(agYolu = this.o.agYolu, yerelKok = this.o.yerelKok): Promise<Bilgisayar> {
      this.oto.dur()
      sonKayitlariUnut()
      const b = new Bilgisayar(this.ad, agYolu, yerelKok)
      await b.izleyici.denetle()
      const klasor = join(yerelKok, 'bekleyen')
      if (existsSync(klasor)) expect((await bekleyenleriListele(klasor)).bekleyenler).toEqual([])
      return b
    }
  }

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-aktar-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-24T09:00:00.000Z')
  })
  afterEach(async () => {
    webdav.kapat()
    for (const b of acik.splice(0)) b.oto.dur()
    await bekle(50)
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  const proje = (kok = ag): string => join(kok, 'projeler', KIMLIK)
  const bakim = async (acikMi: boolean): Promise<void> => {
    const s = await bolumuOku(join(ag, 'sistem'), BAKIM_BOLUMU)
    const n = (s.esas?.kayit.n ?? 0) + 1
    await kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak: s.esas === null ? [] : [s.esas.ad], tarih: '2026-12-24T08:00:00.000Z', veri: { acik: acikMi }, degisenAlanlar: [] })
  }

  // Projenin her bölümü: tek zincir (dal yok), aktarımın kaydı bir kez; geçmişte her değişiklik tam bir kez.
  async function tekKezYazildi(kok = ag, kayitSayisi = 2): Promise<void> {
    webdav.kapat()
    const g = await gecmisiOku(proje(kok), 2026)
    const beklenen: string[] = []
    for (const b of DEGISEN) {
      const s = await bolumuOku(proje(kok), b)
      expect([b, s.kayitlar.size, cakismalariBul(s).dalUclari]).toEqual([b, kayitSayisi, []])
      for (const x of s.kayitlar.values()) beklenen.push(...x.kayit.degisenAlanlar.map((alan) => `${x.ad}|${alan}`))
    }
    expect(g.map((x) => x.kimlik).sort()).toEqual(beklenen.sort())
  }
  const veri = async (bolum: string, kok = ag): Promise<any> => (await bolumuOku(proje(kok), bolum)).esas!.kayit.veri
  // Aynı dosyalar yeniden aktarılsa değişecek bir şey kalmamış.
  async function hepsiProjede(b: Bilgisayar): Promise<void> {
    expect(await b.ekle(await b.taban(doluAktarim()), doluAktarim())).toEqual({ durum: 'aktarıldı', bolumler: [], cakisma: false })
  }

  describe('yeni proje (F3-17)', () => {
    const olustur = (b: Bilgisayar, d: AktarimDenemesi, okuyucu?: OzetOkuyucu) => aktarilanYeniProje(b.o, doluAktarim(), d, okuyucu && ((x) => okuyucu.ozetEklendi(x)))

    it('Proje oluşuyor, listede hemen görünüyor, kartı açılıyor; yeniden denenirse ne proje ne özet yazılıyor', async () => {
      const A = new Bilgisayar('A')
      const okuyucu = new OzetOkuyucu(A.o, { degisti: () => undefined })
      const d = yeniDeneme()
      const s = await olustur(A, d, okuyucu)
      expect(s).toMatchObject({ durum: 'oluşturuldu', kimlik: KIMLIK })
      expect((await okuyucu.yereldenListe()).map((x) => (x.ozet as { urun_adi: string; etkin_maddeler: string[] }).etkin_maddeler)).toEqual([['Etken X']])
      expect(await projeKartiniGetir(A.o, KIMLIK)).toMatchObject({ okunamayanVar: false, cakismaVar: false, ust: { urunAdi: 'Uydurma Ürün', genelIlerleme: { tamamlanan: 1 } } })
      webdav.kur(ag)
      expect(await olustur(A, d, okuyucu)).toEqual(s)
      expect(webdav.islemler).toEqual([])
      await hepsiProjede(A)
    })

    it('Yarıda kalan aktarım listede görünmüyor; yeniden denemede aynı proje tamamlanıp listeye giriyor', async () => {
      const A = new Bilgisayar('A')
      const okuyucu = new OzetOkuyucu(A.o, { degisti: () => undefined })
      const d = yeniDeneme()
      webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.includes('/tedarik_r1_') ? 'EIO' : null) })
      await expect(olustur(A, d, okuyucu)).rejects.toMatchObject({ code: 'EIO' })
      expect(await okuyucu.yenile()).toEqual([])
      webdav.kur(ag)
      expect(await olustur(A, d, okuyucu)).toMatchObject({ kimlik: KIMLIK })
      expect((await okuyucu.yenile()).map((x) => x.kimlik)).toEqual([KIMLIK])
      expect(readdirSync(join(ag, 'ozetler'))).toHaveLength(1)
    })

    it('(1) Yazılanların yanıtı gelmeden program kesildi: yarım proje görünmüyor; yeniden açılınca aktarım yeni numarayla tek tam proje', async () => {
      const A = new Bilgisayar('A')
      webdav.kur(ag, { yazmaMs: 300 })
      void olustur(A, yeniDeneme()).catch(() => undefined)
      await vi.waitFor(() => expect(readdirSync(proje()).filter((a) => a.endsWith('.dat')).length).toBeGreaterThan(0), { interval: 1 })
      const kopya = join(tmp, 'kopya') // kesilme anı
      cpSync(ag, kopya, { recursive: true })
      expect(readdirSync(proje(kopya)).some((a) => a.startsWith('genel_'))).toBe(false)
      const B = await A.yenidenAc(kopya)
      expect(await olustur(B, yeniDeneme())).toMatchObject({ kimlik: 'P-0002' })
      expect((await projeleriOku(join(kopya, 'projeler'))).filter((p) => p.bolumler.has('genel')).map((p) => p.kimlik)).toEqual(['P-0002'])
    })

    it('(2) Aktarım sürerken program kapatıldı: süren proje bitiyor; kapanıştan sonra yeni proje başlamıyor', async () => {
      const A = new Bilgisayar('A')
      webdav.kur(ag, { yazmaMs: 60 })
      const is = olustur(A, yeniDeneme())
      await bekle(20)
      await A.kapat()
      expect((await bolumuOku(proje(), 'genel')).esas).not.toBeNull()
      expect(await is).toMatchObject({ durum: 'oluşturuldu' })
      expect(await olustur(A, yeniDeneme())).toEqual({ durum: 'geçersiz istek', hata: 'KAPANIS' })
      expect(readdirSync(join(ag, 'projeler'))).toEqual([KIMLIK])
    })

    it('(4) Yerel diske yazılamıyor: proje yine oluşuyor (yalnızca ağa yazılır)', async () => {
      writeFileSync(join(tmp, 'A'), '') // yerel kök bir dosya: altına hiçbir şey yazılamaz
      expect(await olustur(new Bilgisayar('A'), yeniDeneme())).toMatchObject({ durum: 'oluşturuldu', kimlik: KIMLIK })
    })
  })

  describe('var olan proje (F3-18)', () => {
    let A: Bilgisayar
    beforeEach(async () => {
      A = new Bilgisayar('A')
      await yeniProje(A.o, 'Uydurma Ürün')
    })
    const doz = (b: Bilgisayar, deger: string): Promise<void> => b.yap({ tur: 'deger', bolum: 'genel', alan: 'doz', deger })

    it('Tek işlem: değişen bölümler birer kayıt, hepsinin ve geçmişlerinin tarihi aynı; özet güncel; bir daha aktarılınca kayıt yok', async () => {
      const t = await A.taban(doluAktarim())
      expect(await A.ekle(t, doluAktarim())).toEqual({ durum: 'aktarıldı', bolumler: expect.arrayContaining(DEGISEN), cakisma: false })
      await tekKezYazildi()
      const g = await gecmisiOku(proje(), 2026)
      expect(g.length).toBeGreaterThan(30)
      expect(new Set(g.map((x) => x.tarih)).size).toBe(1)
      expect(new Set(g.map((x) => x.bolum))).toEqual(new Set(DEGISEN))
      const ozet = (await bolumuOku(join(ag, 'ozetler'), KIMLIK)).esas!.kayit.veri as { ozet: Record<string, unknown> }
      expect(ozet.ozet).toMatchObject({ etkin_maddeler: ['Etken X'], formulasyon_sorumlusu: 'Kişi F', hedef_bitis_tarihi: '2027-06-30' })
      await hepsiProjede(A)
    })

    it('Değerler ağa yazılmayı beklemeden kartta görünüyor', async () => {
      const t = await A.taban(doluAktarim())
      webdav.kur(ag, { yazmaMs: 100 })
      const is = A.ekle(t, doluAktarim())
      await vi.waitFor(() => expect(A.oto.bekleyenDegisiklikVar()).toBe(true), { interval: 1 })
      expect(await projeKartiniGetir(A.o, KIMLIK, A.oto)).toMatchObject({ ust: { doz: '10 mg', etkinMaddeler: ['Etken X'] } })
      await is
    })

    it.each(DEGISEN)('Yazma yarıda kaldı / ağ koptu (%s): bölüm bilgisayarda bekliyor, bağlantı gelince bir kez yazılıyor', async (bolum) => {
      const t = await A.taban(doluAktarim())
      webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r2_`) ? 'EIO' : null) })
      expect(await A.ekle(t, doluAktarim())).toMatchObject({ durum: 'aktarıldı' })
      webdav.kapat()
      expect((await bolumuOku(proje(), bolum)).kayitlar.size).toBe(1)
      const B = await A.yenidenAc()
      await tekKezYazildi()
      await hepsiProjede(B)
    })

    it.each(DEGISEN)('Ağ hata verdi ama dosya yazılmış (%s): gönderimde bulunuyor, ikinci kez yazılmıyor', async (bolum) => {
      const t = await A.taban(doluAktarim())
      webdav.kur(ag, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes(`/${bolum}_r2_`) ? 'EIO' : null) })
      expect(await A.ekle(t, doluAktarim())).toMatchObject({ durum: 'aktarıldı' })
      const B = await A.yenidenAc()
      await tekKezYazildi()
      await hepsiProjede(B)
    })

    it('Aktarılmış proje yeniden denendi: ağa hiçbir şey yazılmıyor', async () => {
      const t = await A.taban(doluAktarim())
      const d = yeniDeneme()
      const s = await A.ekle(t, doluAktarim(), d)
      webdav.kur(ag)
      expect(await A.ekle(t, doluAktarim(), d)).toEqual(s)
      expect(webdav.islemler).toEqual([])
      await tekKezYazildi()
    })

    it('(5) Bakım açık: hiçbir şey yazılmıyor ve programda kalmıyor; bakım bitince yeniden deneme bir kez yazıyor', async () => {
      const t = await A.taban(doluAktarim())
      const d = yeniDeneme()
      await bakim(true)
      expect(await A.ekle(t, doluAktarim(), d)).toEqual({ durum: 'yazılmadı', hata: 'BAKIM' })
      expect(A.oto.bekleyenDegisiklikVar()).toBe(false)
      await bakim(false)
      expect(await A.ekle(t, doluAktarim(), d)).toMatchObject({ durum: 'aktarıldı' })
      await tekKezYazildi()
    })

    it('(5) Yazılırken bakım açıldı: kalan bölümler programda kalmıyor; yeniden denemede yalnızca onlar yazılıyor, tarihleri aynı', async () => {
      const t = await A.taban(doluAktarim())
      const d = yeniDeneme()
      webdav.kur(ag, { yazmaMs: 15 })
      const is = A.ekle(t, doluAktarim(), d)
      await vi.waitFor(() => expect(readdirSync(proje()).filter((a) => /_r2_/.test(a) && !a.startsWith('gecmis')).length).toBeGreaterThan(2), { interval: 1 })
      await bakim(true)
      expect(await is).toEqual({ durum: 'yazılmadı', hata: 'SAKLANAMADI' })
      const yazilan = readdirSync(proje()).filter((a) => /_r2_/.test(a) && !a.startsWith('gecmis'))
      expect(yazilan.length).toBeLessThan(DEGISEN.length)
      expect(A.oto.bekleyenDegisiklikVar()).toBe(false)
      expect(await A.ekle(t, doluAktarim(), d)).toEqual({ durum: 'yazılmadı', hata: 'BAKIM' })
      await bakim(false)
      expect(await A.ekle(t, doluAktarim(), d)).toMatchObject({ durum: 'aktarıldı' })
      expect(readdirSync(proje())).toEqual(expect.arrayContaining(yazilan))
      expect(new Set(await Promise.all(DEGISEN.map(async (b) => (await bolumuOku(proje(), b)).esas!.kayit.tarih))).size).toBe(1)
      await hepsiProjede(A)
      for (const b of DEGISEN) expect([b, (await bolumuOku(proje(), b)).kayitlar.size]).toEqual([b, 2])
    })

    it.each([0, 15, 40, 90, 160, 260])('(1)(2) Aktarımdan %i ms sonra program kapanıyor, bekleme süresi doluyor ve program kesiliyor: açılınca hepsi bir kez', async (ms) => {
      const t = await A.taban(doluAktarim())
      webdav.kur(ag, { yazmaMs: 25 })
      const is = A.ekle(t, doluAktarim())
      await vi.waitFor(() => expect(A.oto.bekleyenDegisiklikVar()).toBe(true), { interval: 1 })
      await bekle(ms)
      await A.kapat(30)
      const kopya = join(tmp, 'kopya')
      cpSync(ag, join(kopya, 'ag'), { recursive: true })
      cpSync(A.o.yerelKok, join(kopya, 'A'), { recursive: true })
      await is
      webdav.kapat()
      const B = await A.yenidenAc(join(kopya, 'ag'), join(kopya, 'A'))
      await tekKezYazildi(join(kopya, 'ag'))
      await hepsiProjede(B)
    })

    it('(2) Kapanış, aktarım projeyi yeniden okurken başladı: değişiklikler kaybolmuyor, açılınca hepsi bir kez', async () => {
      const t = await A.taban(doluAktarim())
      webdav.kur(ag, { okumaMs: 40 })
      const is = A.ekle(t, doluAktarim())
      await bekle(10)
      expect(A.oto.bekleyenDegisiklikVar()).toBe(false)
      await A.kapat()
      expect(await is).toEqual({ durum: 'yazılmadı', hata: 'SAKLANAMADI' }) // kapanış bekleyen klasörüne yazdı
      webdav.kapat()
      const B = await A.yenidenAc()
      await tekKezYazildi()
      await hepsiProjede(B)
    })

    it('(2) Kapanış başladıktan sonra aktarım başlamıyor, hiçbir şey yazılmıyor', async () => {
      const t = await A.taban(doluAktarim())
      kapanisiBaslat(A.o)
      webdav.kur(ag)
      expect(await A.ekle(t, doluAktarim())).toEqual({ durum: 'yazılmadı', hata: 'KAPANIS' })
      expect(webdav.islemler).toEqual([])
    })

    it('(3) Aktarımdan hemen sonra kullanıcı alanı eski haline döndürüyor ve eklenen satırı siliyor: ikisi de geçerli', async () => {
      await A.ekle(await A.taban(doluAktarim()), doluAktarim())
      const satir = (await veri('tedarik')).satirSirasi[0] as string
      await A.yap({ tur: 'deger', bolum: 'genel', alan: 'doz', deger: null }, { tur: 'satirSil', yer: { tur: 'tedarik' }, satir })
      expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBeNull()
      expect((await veri('tedarik')).satirSirasi).not.toContain(satir)
      expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'proje_kodu')).toBe('KOD-1')
    })

    it('(3) Kullanıcının henüz kaydedilmemiş değişikliği aktarımdan önce ayrı kayıt olarak yazılıyor', async () => {
      const { dosyalar } = (await projeKartiniGetir(A.o, KIMLIK, A.oto)) as ProjeKartiVerisi
      bilgiDegistir(A.oto, { kimlik: KIMLIK, dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '99 mg' } }, A.o.simdi!())
      const t = await A.taban(doluAktarim())
      expect(await A.ekle(t, doluAktarim())).toMatchObject({ durum: 'aktarıldı', cakisma: false })
      const s = await bolumuOku(proje(), 'genel')
      expect([s.kayitlar.size, bilgiAlaniDegeri(s.esas!.kayit.veri, 'genel', 'doz')]).toEqual([3, '99 mg']) // dolu alan değişmedi
    })

    it('(4) Ağ yok ve yerel diske yazılamıyor: aktarım bellekte bekliyor, ikisi de gelince bir kez yazılıyor', async () => {
      const t = await A.taban(doluAktarim())
      const klasor = join(A.o.yerelKok, 'bekleyen')
      rmSync(klasor, { recursive: true, force: true })
      writeFileSync(klasor, '') // klasörün yerinde dosya var: içine yazılamaz
      webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.startsWith('projeler/') ? 'ETIMEDOUT' : null) })
      const s = await A.ekle(t, doluAktarim())
      webdav.kapat()
      rmSync(klasor)
      if (s.durum !== 'aktarıldı') await A.ekle(t, doluAktarim())
      for (let i = 0; i < 3; i++) await A.izleyici.denetle()
      for (const b of DEGISEN) {
        const o = await bolumuOku(proje(), b)
        expect([b, o.kayitlar.size, cakismalariBul(o).dalUclari]).toEqual([b, 2, []])
      }
      await hepsiProjede(A)
    })

    it('Var olan projede alan dolu: kullanıcı seçmedikçe değişmiyor', async () => {
      await doz(A, '20 mg')
      const t = await A.taban(doluAktarim())
      const o = onizlemeHazirla(doluAktarim(), {}, t.hedef.mevcut)
      expect(o.sorular.map((s) => s.baslik)).toEqual(['Genel proje bilgileri · Doz'])
      await A.ekle(t, doluAktarim())
      expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBe('20 mg')
    })

    // gecListe: B'nin kayıtları A'ya geç görünür (şirket ağı: 2–4 sn); A onları görmeden yazar.
    describe.each([false, true])('(6) Önizlemeden sonra başka bilgisayar da yazdı (dosyaları geç görünüyor: %s)', (gec) => {
      async function ikisi(p: AktarimProjesi, ...b: KartIslemi[]): Promise<{ s: AktarimEklemeSonucu; sorular: Awaited<ReturnType<typeof cakismalariGetir>> }> {
        const t = await A.taban(p)
        const B = new Bilgisayar('B')
        await projeKartiniGetir(B.o, KIMLIK, B.oto)
        webdav.kur(ag, { gecListe: gec })
        await B.yap(...b)
        const s = await A.ekle(t, p)
        webdav.gorunsun()
        webdav.kapat()
        return { s, sorular: await cakismalariGetir(A.o, KIMLIK) } // proje açılıyor
      }
      const dalYok = async (): Promise<void> => {
        for (const b of DEGISEN) expect([b, cakismalariBul(await bolumuOku(proje(), b)).dalUclari]).toEqual([b, []])
      }

      it('başka alan ve başka satır: hepsi kalıyor, soru yok', async () => {
        const { s, sorular } = await ikisi(
          doluAktarim(),
          { tur: 'deger', bolum: 'genel', alan: 'oncelik', deger: 1 },
          { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir: 'bbbbbbb1', sutun: 'malzeme', deger: 'B satırı' },
          { tur: 'gorevEkle', ad: 'B görevi', grup: 1 }
        )
        expect([s.durum, sorular]).toEqual(['aktarıldı', []])
        await dalYok()
        const genel = await veri('genel')
        expect([bilgiAlaniDegeri(genel, 'genel', 'oncelik'), bilgiAlaniDegeri(genel, 'genel', 'doz')]).toEqual([1, '10 mg'])
        const t = await veri('tedarik')
        expect(t.satirSirasi).toHaveLength(7)
        expect(t.satirlar.bbbbbbb1.malzeme).toBe('B satırı')
        const eklenen = Object.values((await veri('gorevler')).gorevler as Record<string, { no: number; ad: string }>).filter((g) => g.no > 32)
        expect(eklenen.map((g) => g.no).sort()).toEqual([33, 34])
        expect(eklenen.map((g) => g.ad).sort()).toEqual(['B görevi', 'Şablonda olmayan iş'])
      })

      it('aynı alan: hiçbir değer ezilmiyor, çakışma sorusu çıkıyor; öteki bilgiler yazılmış', async () => {
        const { s, sorular } = await ikisi(doluAktarim(), { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '77 mg' })
        expect(s).toMatchObject({ durum: 'aktarıldı', cakisma: !gec })
        expect(sorular.map((x) => [x.bolum, x.alanlar.map((a) => [a.gorunen.ad, [a.gorunen.esas, a.gorunen.dal].sort()])])).toEqual([['genel', [['Genel Proje Bilgileri · Doz', ['10 mg', '77 mg']]]]])
        const kayitlar = [...(await bolumuOku(proje(), 'genel')).kayitlar.values()].map((x) => bilgiAlaniDegeri(x.kayit.veri, 'genel', 'doz'))
        expect(kayitlar).toEqual(expect.arrayContaining(['10 mg', '77 mg']))
        expect((await veri('tedarik')).satirSirasi).toHaveLength(6)
      })

      // F4-43: yeri olan notlar
      it('notun yazılacağı kutu ve etkin madde metni: iki yazı da duruyor, soru çıkıyor; notlara ikinci kez yazılmıyor', async () => {
        await A.yap({ tur: 'etkinMaddeEkle', ad: 'Etken X' })
        const em = Object.keys((await veri('etkin_madde')).etkinMaddeler)[0]
        const { s, sorular } = await ikisi(doluAktarim(), { tur: 'aciklama', alan: 'patent_aciklamasi', metin: 'B patent yazısı' }, { tur: 'etkinMaddeAlani', etkinMadde: em, alan: 'aciklama', deger: 'B açıklaması' })
        expect(s).toMatchObject({ durum: 'aktarıldı', cakisma: !gec })
        expect(sorular.map((x) => [x.bolum, x.alanlar.map((a) => [a.gorunen.esas, a.gorunen.dal].map((y) => String(y).split('\nSon güncelleme')[0]).sort())]).sort()).toEqual([['etkin_madde', [['B açıklaması', 'Hedef PSD: uydurma kaynak']]], ['genel', [['B patent yazısı', "Excel'den: Uydurma patent bitti"]]]])
        expect(JSON.stringify((await veri('genel')).bilgiBolumleri.genel)).not.toContain('Yeri olan not')
      })

      it('notun yazılacağı kutunun yanındaki kutu, metin ve üretici satırı: hepsi kalıyor, soru yok', async () => {
        const { sorular } = await ikisi(doluAktarim(), { tur: 'aciklama', alan: 'etkin_madde_siparisi_aciklamasi', metin: 'B sipariş yazısı' }, { tur: 'satirEkle', yer: { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' }, satir: 'bbbbbbb1', sutun: 'uretici', deger: 'B üreticisi' })
        expect(sorular).toEqual([])
        await dalYok()
        const genel = await veri('genel')
        expect([durumAciklamasiOku(genel, 'patent').guncel?.metin, durumAciklamasiOku(genel, 'etkinMaddeSiparisi').guncel?.metin]).toEqual(["Excel'den: Uydurma patent bitti", 'B sipariş yazısı'])
        const { satirlar } = (await veri('dmf_cep')).bilgiBolumleri.dmf_cep.tablolar.ureticiler
        expect(Object.values(satirlar as Record<string, any>).map((x) => [x.uretici, x.degerlendirme ?? null]).sort()).toEqual([['B üreticisi', null], ['Üretici A', null], ['Üretici B', 'Teklif Num Geldi'], ['Üretici C', null]])
      })

      it('aynı alana aynı değer: soru yok', async () => {
        const { sorular } = await ikisi(aktarim((p) => ((p.genel.doz = '10 mg'), (p.siparisler = [siparis({ ad: 'Madde M' })]))), { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '10 mg' })
        expect(sorular).toEqual([])
        expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBe('10 mg')
      })
    })

    it('Önizleme açıkken kullanıcı aynı alanı kartta değiştirdi: aktarım onun değerini ezmiyor, soru çıkıyor', async () => {
      const t = await A.taban(doluAktarim())
      await doz(A, '55 mg')
      expect(await A.ekle(t, doluAktarim())).toMatchObject({ durum: 'aktarıldı', cakisma: true })
      expect((await cakismalariGetir(A.o, KIMLIK)).map((s) => s.alanlar.map((a) => a.alan))).toEqual([['bilgiBolumleri.genel.alanlar.doz.deger']])
    })

    // DEN-166, MIM-113: Kullanıcı, aktarım sürerken aynı projeyi değiştiriyor. Proje yazılırken salt okunurdur: değişiklik ya
    // geri çevrilir ya da hiçbir değer kaybolmaz. an: değişikliğin aktarımın başlamasından sonraki zamanı (okumaMs'nin katı).
    const degistir = async (C: Bilgisayar, dosyalar: BilgiDosyalari, islem: KartIslemi): Promise<boolean> => {
      const r = bilgiDegistir(C.oto, { kimlik: KIMLIK, dosyalar, islem }, C.o.simdi!())
      if (r.durum !== 'alındı') expect(r.hata).toBe('AKTARILIYOR')
      return r.durum === 'alındı'
    }
    const dozDegistir = (deger: string): KartIslemi => ({ tur: 'deger', bolum: 'genel', alan: 'doz', deger })
    const kartDosyalari = async (C: Bilgisayar): Promise<BilgiDosyalari> => ((await projeKartiniGetir(C.o, KIMLIK, C.oto)) as ProjeKartiVerisi).dosyalar
    // Alanın bölümün bütün kayıtlarındaki değerleri (öteki dal ve eski kayıtlar da).
    const degerleri = async (alan: string): Promise<unknown[]> => [...(await bolumuOku(proje(), 'genel')).kayitlar.values()].map((x) => bilgiAlaniDegeri(x.kayit.veri, 'genel', alan))
    const sorulan = async (C: Bilgisayar): Promise<unknown[]> => (await cakismalariGetir(C.o, KIMLIK)).flatMap((x) => x.alanlar.map((a) => [a.gorunen.ad, [a.gorunen.esas, a.gorunen.dal].sort()]))
    const DOZ_SORUSU = ['Genel Proje Bilgileri · Doz', ['10 mg', '55 mg']]

    describe.each([
      { okumaMs: 15, gecikme: 2000 },
      { okumaMs: 15, gecikme: 20 } // değişiklik, okuma bitmeden kaydedilmiş olabilir
    ])('Aktarım sürerken kullanıcı kartta değiştiriyor ($okumaMs ms okuma, $gecikme ms kayıt gecikmesi)', ({ okumaMs, gecikme }) => {
      const ANLAR = [0, 1, 4, 25, 80]
      let C: Bilgisayar
      beforeEach(() => (C = new Bilgisayar('A', ag, join(tmp, 'A'), gecikme)))
      async function sirasinda(kat: number, t: AktarimTabani, ...islemler: KartIslemi[]): Promise<{ s: AktarimEklemeSonucu; kabul: boolean[] }> {
        const dosyalar = await kartDosyalari(C)
        webdav.kur(ag, { okumaMs })
        const is = C.ekle(t, doluAktarim())
        await bekle(kat * okumaMs)
        const kabul: boolean[] = []
        for (const islem of islemler) kabul.push(await degistir(C, dosyalar, islem))
        const s = await is
        for (const b of DEGISEN) await C.oto.hemenKaydet(KIMLIK, b)
        webdav.kapat()
        expect(C.oto.bekleyenDegisiklikVar()).toBe(false)
        return { s, kabul }
      }

      it.each(ANLAR)('aynı alan (okumanın %d katı sonra): alınan değer geçerli ya da soruda; dosyadaki de kayıtlarda', async (kat) => {
        const { s, kabul } = await sirasinda(kat, await C.taban(doluAktarim()), dozDegistir('55 mg'))
        expect(s).toMatchObject({ durum: 'aktarıldı' })
        expect(await degerleri('doz')).toContain('10 mg')
        const sorular = await sorulan(C)
        if (sorular.length > 0) expect([sorular, kabul]).toEqual([[DOZ_SORUSU], [true]])
        else expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBe(kabul[0] ? '55 mg' : '10 mg')
      })

      it.each(ANLAR)('önizlemeden sonra kaydedilmiş değer, o sırada başka alan değişiyor (okumanın %d katı sonra): soru çıkıyor', async (kat) => {
        const t = await C.taban(doluAktarim())
        await C.yap(dozDegistir('55 mg'))
        const { s, kabul } = await sirasinda(kat, t, { tur: 'deger', bolum: 'genel', alan: 'proje_kodu', deger: 'KULLANICI' })
        expect(s).toMatchObject({ durum: 'aktarıldı', cakisma: true })
        expect(await sorulan(C)).toContainEqual(DOZ_SORUSU)
        expect((await degerleri('proje_kodu')).includes('KULLANICI')).toBe(kabul[0])
      })

      it.each(ANLAR)('başka alan ve satır (okumanın %d katı sonra): alınanlar aktarımla birlikte geçerli, soru yok', async (kat) => {
        const { s, kabul } = await sirasinda(kat, await C.taban(doluAktarim()), { tur: 'aciklama', alan: 'analitik_aciklamasi', metin: 'analitik notu' }, { tur: 'satirEkle', yer: { tur: 'tedarik' }, satir: 'ccccccc1', sutun: 'malzeme', deger: 'Kullanıcı satırı' })
        expect(s).toMatchObject({ durum: 'aktarıldı', cakisma: false })
        expect(await sorulan(C)).toEqual([])
        const genel = await veri('genel')
        const analitik = bilgiAlaniDegeri(genel, 'durum', 'analitik_aciklamasi') as { metin?: string } | null
        expect([bilgiAlaniDegeri(genel, 'genel', 'doz'), analitik?.metin === 'analitik notu']).toEqual(['10 mg', kabul[0]])
        expect((await veri('tedarik')).satirSirasi.includes('ccccccc1')).toBe(kabul[1])
      })
    })

    describe('Aktarım yazılırken proje bu bilgisayarda salt okunur (MIM-113)', () => {
      let C: Bilgisayar
      let isler: ReturnType<typeof veriIsleyicileri>
      const sorumlu = (yeni: string): Promise<HucreSonucu> => isler.hucreleriDegistir!({ kimlik: KIMLIK, hucreler: [{ alan: 'formulasyon_sorumlusu', gorulen: null, yeni }] }) as Promise<HucreSonucu>
      beforeEach(() => {
        C = new Bilgisayar('A', ag, join(tmp, 'A'))
        isler = veriIsleyicileri(C.o, undefined, undefined, C.oto)
      })
      // Aktarımı başlatır; proje kilitlenince döner.
      async function basla(t: AktarimTabani, d?: AktarimDenemesi): Promise<Promise<AktarimEklemeSonucu>[]> {
        webdav.kur(ag, { okumaMs: 40 })
        const is = C.ekle(t, doluAktarim(), d)
        const kilitli = async (): Promise<boolean> => (await C.oto.projeIsi(KIMLIK, () => true, async () => false))
        await vi.waitFor(async () => expect(await kilitli()).toBe(true), { interval: 1 })
        return [is]
      }

      it('kart, tablo, geri alma, çakışma yanıtı ve ikinci aktarım geri çevriliyor; bitince hepsi yeniden açık', async () => {
        const t = await C.taban(doluAktarim())
        const dosyalar = await kartDosyalari(C)
        const [is] = await basla(t)
        expect(await degistir(C, dosyalar, dozDegistir('55 mg'))).toBe(false)
        expect((await sorumlu('Kişi K')).yazilmayan).toMatchObject([{ hata: 'AKTARILIYOR' }])
        expect(await isler.kartiGeriAl!({ kimlik: KIMLIK, dosyalar })).toEqual({ durum: 'yazılmadı', hata: 'AKTARILIYOR' })
        expect(await isler.cakismaYanitla!({ kimlik: KIMLIK, bolum: 'genel', esas: 'x', dal: 'y', secimler: {} })).toEqual({ durum: 'geçersiz istek', hata: 'AKTARILIYOR' })
        expect(await C.ekle(t, doluAktarim())).toEqual({ durum: 'yazılmadı', hata: 'AKTARILIYOR' })
        expect(bilgiDegistir(C.oto, { kimlik: 'P-0002', dosyalar, islem: dozDegistir('55 mg') }, C.o.simdi!()).durum).toBe('alındı') // başka proje
        C.oto.geriCek('P-0002', 'genel')
        expect(await is).toMatchObject({ durum: 'aktarıldı', cakisma: false })
        webdav.kapat()
        await tekKezYazildi()
        await C.yap(dozDegistir('55 mg'))
        expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBe('55 mg')
      })

      it('Aktarımdan önce tabloda başlamış düzenleme bekleniyor: önce o yazılıyor, aynı alanda soru çıkıyor', async () => {
        const t = await C.taban(doluAktarim())
        webdav.kur(ag, { okumaMs: 120 })
        const duzenleme = sorumlu('Kişi K')
        const is = C.ekle(t, doluAktarim())
        expect(await duzenleme).toEqual({ cakisma: [], yazilmayan: [] })
        expect(await is).toMatchObject({ durum: 'aktarıldı', cakisma: true })
        webdav.kapat()
        expect(await sorulan(C)).toEqual([['Proje Sorumluları · Formülasyon sorumlusu', ['Kişi F', 'Kişi K']]])
      })

      it('Yazılırken bakım açıldı: proje açılıyor; kullanıcının aynı alandaki değişikliği aktarımla birleşmiyor, yeniden denemede soru çıkıyor', async () => {
        const t = await C.taban(doluAktarim())
        const d = yeniDeneme()
        const dosyalar = await kartDosyalari(C)
        const [is] = await basla(t, d)
        await bakim(true)
        expect(await is).toEqual({ durum: 'yazılmadı', hata: 'SAKLANAMADI' })
        expect(C.oto.bekleyenDegisiklikVar()).toBe(false)
        expect(await degistir(C, dosyalar, dozDegistir('55 mg'))).toBe(true)
        await bakim(false)
        expect(await C.ekle(t, doluAktarim(), d)).toMatchObject({ durum: 'aktarıldı' })
        webdav.kapat()
        expect(await degerleri('doz')).toEqual(expect.arrayContaining(['10 mg', '55 mg']))
        const sorular = await sorulan(C)
        if (sorular.length === 0) expect(bilgiAlaniDegeri(await veri('genel'), 'genel', 'doz')).toBe('55 mg')
        else expect(sorular).toEqual([DOZ_SORUSU])
      })

      it('Kullanıcının bekleyen değişikliği yazılamıyorsa aktarım yazılmıyor; o değişiklik tutuluyor, proje açılıyor', async () => {
        const t = await C.taban(doluAktarim())
        expect(await degistir(C, await kartDosyalari(C), dozDegistir('55 mg'))).toBe(true)
        vi.spyOn(C.oto, 'hemenKaydet').mockResolvedValueOnce(undefined)
        expect(await C.ekle(t, doluAktarim())).toEqual({ durum: 'yazılmadı', hata: 'SAKLANAMADI' })
        expect(C.oto.tutulanVeri(KIMLIK, 'genel')).toBeDefined()
        expect(await C.oto.projeIsi(KIMLIK, () => 'kilitli', async () => 'açık')).toBe('açık')
      })

      it('Beklenmeyen hata da projeyi açıyor', async () => {
        await expect(C.oto.saltOkunurken(KIMLIK, () => Promise.reject(new Error('deneme')))).rejects.toThrow('deneme')
        expect(await C.oto.projeIsi(KIMLIK, () => 'kilitli', async () => 'açık')).toBe('açık')
      })
    })

    it.each([null, 'Üretici belirtilmemiş'])('Üreticisi boş kart (dosyada: %s) yeniden aktarılınca ikinci kez açılmıyor', async (uretici) => {
      const p = aktarim((x) => (x.menseiKartlari = [kart({ uretici, dmf: { var: true, belgeNo: 'D1' }, lotlar: [lot({ uretici, lot: 'L1', skt: '2028-01' })] })]))
      await A.ekle(await A.taban(p), p)
      const once = readdirSync(proje())
      for (let i = 0; i < 2; i++) expect(await A.ekle(await A.taban(p), p)).toEqual({ durum: 'aktarıldı', bolumler: [], cakisma: false })
      expect(readdirSync(proje())).toEqual(once)
      const { etkinMadde } = (await projeKartiniGetir(A.o, KIMLIK, A.oto)) as ProjeKartiVerisi
      expect(etkinMadde.etkinMaddeler[0].menseiler.map((m) => [m.uretici, m.satirlar.length])).toEqual([['Üretici belirtilmemiş', 1]])
      expect(etkinMadde.ureticiler).toHaveLength(1)
    })

    it('Bir bölümü okunamayan projeye aktarım yapılmıyor', async () => {
      const dosya = readdirSync(proje()).find((a) => a.startsWith('tedarik_'))!
      writeFileSync(join(proje(), dosya), '{ yarım')
      expect(await aktarimTabani(new Bilgisayar('C').o, A.oto, KIMLIK, aktarim())).toEqual({ hata: 'OKUNAMADI' })
    })

    it('Aktarım yalnızca değişen alanları yazıyor', async () => {
      const once = await veri('genel')
      await A.ekle(await A.taban(aktarim()), aktarim((p) => (p.genel.doz = '10 mg')))
      expect(farkliAlanlar(once, await veri('genel'))).toEqual(['bilgiBolumleri.genel.alanlar.doz.deger'])
      expect(readdirSync(proje()).filter((a) => /_r2_/.test(a) && !a.startsWith('gecmis'))).toHaveLength(1)
    })
  })
})
