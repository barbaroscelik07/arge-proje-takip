import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bekleyenleriListele, bolumuOku, cakismalariBul, kayitYaz, klasorYapisiniKur, projeleriOku, sonSablonuOku, VARSAYILAN_SABLON_V1, varsayilanSablonuKur, VERI_SEMA_SURUMU, type Sablon } from '@arge/veri'
import type { AktarimProjesi } from '../../../ortak/raporlar/src/aktarim/model'
import { onizlemeHazirla } from '../../../ortak/raporlar/src/aktarim/onizleme'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import type { AktarilacakProje } from '../../../kullanici_programi/src/main/aktarimIsi'
import { aktarimTabani } from '../../../kullanici_programi/src/main/aktarimYazma'
import { kapanisDenetimi, kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { aktarim, doluAktarim, gorev, siparis } from '../../veri/test/yardimci/aktarim'
import { webdav } from '../../veri/test/yardimci/webdav'

// F3-21: Projelerin sırayla aktarılması, "Durdur", "Yeniden dene", kendiliğinden durma ve kapanış; programın kendi
// kurulumuyla (kopruyuKur). Yazma yollarının kendi testleri: aktarimYazma.test.ts. Veriler uydurmadır.
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('aktarım işi (F3-21)', { timeout: 60_000 }, () => {
  let tmp: string
  let ag: string
  let k: Kurulum
  const ac = async (yerel = 'yerel'): Promise<Kurulum> => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    return (k = await kopruyuKur({ handle: () => undefined }, Promise.resolve({ durum: 'hazır', agYolu: ag, soruldu: false }), join(tmp, yerel), { ozetlerDegisti: () => undefined }))
  }
  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-is-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    await ac()
  })
  afterEach(async () => {
    webdav.kapat()
    await kapanistaKaydet(Promise.resolve(k), join(tmp, 'yerel'), 10_000)
    await bekle(50)
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  const baska = (): VeriOrtami => ({ agYolu: ag, yerelKok: join(tmp, 'baska') })
  const urun = (ad: string, duzenle: (p: AktarimProjesi) => void = () => undefined): AktarimProjesi =>
    aktarim((p) => {
      p.genel.urunAdi = ad
      p.gorevler = [gorev({ no: 1, ad: 'Uydurma görev', durum: 'Devam ediyor' }), gorev({ no: 2, ad: 'Uydurma görev 2' })]
      p.siparisler = [siparis({ ad: `${ad} malzemesi` })]
      duzenle(p)
    })
  const yeni = (ad: string, duzenle?: (p: AktarimProjesi) => void): AktarilacakProje => ({ kimlik: `s-${ad}`, ad, proje: urun(ad, duzenle), taban: null, sablon: VARSAYILAN_SABLON_V1, gelen: { gorev: 2, tedarik: 1 } })
  const varOlana = async (kimlik: string, proje: AktarimProjesi): Promise<AktarilacakProje> => {
    const taban = await aktarimTabani(k.ortam!, k.otomatik!, kimlik, proje)
    if ('hata' in taban) throw new Error(taban.hata)
    return { kimlik: `s-${kimlik}`, ad: kimlik, proje: onizlemeHazirla(proje, {}, taban.hedef.mevcut).proje, taban, sablon: VARSAYILAN_SABLON_V1, gelen: { gorev: proje.gorevler.length, tedarik: proje.siparisler.length } }
  }
  const hal = () => k.izleyici.durum().aktarim!
  const satirlar = (): string[][] => hal().satirlar.map((s) => [s.ad, s.durum, s.ayrinti])
  const durumlar = (): string[] => hal().satirlar.map((s) => s.durum)
  const olunca = (f: () => void): Promise<void> => vi.waitFor(f, { timeout: 30_000, interval: 2 })
  const bitti = (): Promise<void> => olunca(() => expect(hal().suruyor).toBe(false))
  // Ağdaki projeler: başka bir bilgisayarın gördüğü adlar.
  const projeler = async (): Promise<unknown[]> =>
    (await projeleriOku(join(ag, 'projeler'))).filter((p) => p.bolumler.has('genel')).map((p) => (p.bolumler.get('genel')!.esas!.kayit.veri as { bilgiBolumleri: { genel: { alanlar: { urun_adi: { deger: unknown } } } } }).bilgiBolumleri.genel.alanlar.urun_adi.deger)
  const bakim = async (acik: boolean): Promise<void> => {
    const s = await bolumuOku(join(ag, 'sistem'), BAKIM_BOLUMU)
    await kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: (s.esas?.kayit.n ?? 0) + 1, dayanak: s.esas === null ? [] : [s.esas.ad], tarih: new Date().toISOString(), veri: { acik }, degisenAlanlar: [] })
  }
  const AYRINTI = '2 görev, 1 tedarik satırı'

  it('Bitti: bir projedeki hata ötekileri durdurmuyor; yeniden denemede çift proje oluşmuyor; aktarılmış proje yeniden yazılmıyor', async () => {
    webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && /P-0002\/(tedarik|genel)_r1_/.test(yol) ? 'EIO' : null) })
    expect(k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C')])).toBe(true)
    await bitti()
    expect(satirlar()).toEqual([['A', 'aktarildi', AYRINTI], ['B', 'aktarilamadi', 'Yazılamadı.'], ['C', 'aktarildi', AYRINTI]])
    expect(await projeler()).toEqual(['A', 'C'])
    k.aktarim!.yenidenDene('s-B') // sorun sürüyor
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarilamadi', 'aktarildi'])
    webdav.kur(ag)
    k.aktarim!.yenidenDene()
    await bitti()
    expect(hal().satirlar.map((s) => [s.durum, s.proje])).toEqual([['aktarildi', 'P-0001'], ['aktarildi', 'P-0002'], ['aktarildi', 'P-0003']])
    expect(webdav.islemler.filter((x) => x.islem === 'writeFile' && /P-000[13]/.test(x.yol))).toEqual([])
    expect(readdirSync(join(ag, 'projeler'))).toEqual(['P-0001', 'P-0002', 'P-0003'])
    expect(await projeler()).toEqual(['A', 'B', 'C'])
    // Hepsi aktarıldı: bir daha denense de hiçbir şey yazılmıyor
    webdav.kur(ag)
    k.aktarim!.yenidenDene()
    k.aktarim!.yenidenDene('s-A')
    await bekle(50)
    expect(webdav.islemler).toEqual([])
  })

  it('Projeler sırayla yazılıyor: aynı anda tek proje; yeni proje listede hemen görünüyor', async () => {
    webdav.kur(ag, { yazmaMs: 20 })
    k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C')])
    const gorulen = new Set<string>()
    while (hal().suruyor) {
      gorulen.add(durumlar().join())
      await bekle(1)
    }
    expect([...gorulen].filter((d) => d.split('aktariliyor').length > 2)).toEqual([])
    expect([...gorulen].slice(-3)).toEqual(['aktariliyor,bekliyor,bekliyor', 'aktarildi,aktariliyor,bekliyor', 'aktarildi,aktarildi,aktariliyor'])
    const klasorler = webdav.islemler.filter((x) => x.islem === 'writeFile' && x.yol.startsWith('projeler/')).map((x) => x.yol.split('/')[1])
    expect(klasorler).toEqual([...klasorler].sort())
    expect((await k.okuyucu!.yereldenListe()).map((x) => x.kimlik)).toEqual(['P-0001', 'P-0002', 'P-0003'])
  })

  it('Klasör listesi yeni dosyaları göstermese de aktarılan proje hemen açılıyor: kartı boş değil', async () => {
    webdav.kur(ag, { gecListe: true })
    k.aktarim!.baslat([yeni('A', (p) => (p.genel.doz = '5 mg'))])
    await bitti()
    const kart = (await projeKartiniGetir(k.ortam!, hal().satirlar[0].proje!, k.otomatik!)) as ProjeKartiVerisi
    expect(kart).toMatchObject({ okunamayanVar: false, ust: { urunAdi: 'A', doz: '5 mg' } })
    expect(kart.tedarik.satirlar).toHaveLength(1)
  })

  it('Aktarım sürerken "Yeniden dene": proje "Bekliyor" oluyor ve sıranın sonuna geçiyor', async () => {
    let bozuk = true
    webdav.kur(ag, { yazmaMs: 30, hata: (i, yol) => (bozuk && i === 'writeFile' && yol.includes('P-0001/tedarik_r1_') ? 'EIO' : null) })
    k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C')])
    await olunca(() => expect(durumlar()).toEqual(['aktarilamadi', 'aktariliyor', 'bekliyor']))
    bozuk = false
    k.aktarim!.yenidenDene('s-A')
    expect(satirlar()[0]).toEqual(['A', 'bekliyor', ''])
    await olunca(() => expect(durumlar()).toEqual(['bekliyor', 'aktarildi', 'aktariliyor'])) // C, A'dan önce
    await bitti()
    expect(hal().satirlar.map((s) => [s.durum, s.proje])).toEqual([['aktarildi', 'P-0001'], ['aktarildi', 'P-0002'], ['aktarildi', 'P-0003']])
  })

  it('"Durdur": yazılmakta olan proje bitiyor, kalanlar "Aktarılmadı"; "Kalanları aktar" aktarılamayanı da kapsıyor', async () => {
    let bozuk = true
    webdav.kur(ag, { yazmaMs: 30, hata: (i, yol) => (bozuk && i === 'writeFile' && yol.includes('P-0001/tedarik_r1_') ? 'EIO' : null) })
    k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C'), yeni('D')])
    await olunca(() => expect(durumlar()[1]).toBe('aktariliyor'))
    k.aktarim!.durdur()
    expect(hal()).toMatchObject({ suruyor: true, durduruluyor: true })
    k.aktarim!.yenidenDene() // durdurulurken yeni proje başlamaz
    await bitti()
    expect(hal().durduruluyor).toBe(false)
    expect(durumlar()).toEqual(['aktarilamadi', 'aktarildi', 'aktarilmadi', 'aktarilmadi'])
    expect(readdirSync(join(ag, 'projeler'))).toEqual(['P-0001', 'P-0002'])
    bozuk = false
    k.aktarim!.yenidenDene()
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarildi', 'aktarildi', 'aktarildi'])
    expect(await projeler()).toEqual(['A', 'B', 'C', 'D'])
  })

  it('Bağlantı koparsa aktarım o projede duruyor; bağlantı gelince "Kalanları aktar" sürdürüyor, çift proje yok', async () => {
    let kopuk = false
    webdav.kur(ag, { hata: (i, yol) => ((kopuk ||= i === 'writeFile' && yol.includes('P-0002/tedarik_r1_')) ? 'ENETUNREACH' : null) })
    k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C'), yeni('D')])
    await bitti()
    expect(satirlar()).toEqual([['A', 'aktarildi', AYRINTI], ['B', 'aktarilamadi', 'Ortak klasöre ulaşılamıyor.'], ['C', 'aktarilmadi', ''], ['D', 'aktarilmadi', '']])
    webdav.kur(ag)
    k.aktarim!.yenidenDene()
    await bitti()
    expect(await projeler()).toEqual(['A', 'B', 'C', 'D'])
    expect(readdirSync(join(ag, 'projeler'))).toHaveLength(4)
  })

  it('Var olan projede de bağlantı yokken hiçbir şey yazılmıyor, yerel klasörde de beklemiyor', async () => {
    await yeniProje(baska(), 'Var olan')
    const p = await varOlana('P-0001', doluAktarim())
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    k.aktarim!.baslat([p, yeni('B')])
    await bitti()
    expect(satirlar()).toEqual([['P-0001', 'aktarilamadi', 'Ortak klasöre ulaşılamıyor.'], ['B', 'aktarilmadi', '']])
    expect((await bekleyenleriListele(join(tmp, 'yerel', 'bekleyen')).catch(() => ({ bekleyenler: [] }))).bekleyenler).toEqual([])
    expect(k.otomatik!.bekleyenDegisiklikVar()).toBe(false)
  })

  it('(5) Aktarım sırasında bakım açılırsa o projede duruyor; bakım bitince "Kalanları aktar" sürdürüyor', async () => {
    await yeniProje(baska(), 'Var olan')
    const p = await varOlana('P-0001', doluAktarim())
    k.aktarim!.baslat([yeni('A'), p, yeni('B')])
    await bakim(true)
    await bitti()
    const ilk = durumlar()
    expect(ilk.at(-1)).toBe('aktarilmadi')
    expect(satirlar().filter((s) => s[1] === 'aktarilamadi').map((s) => s[2])).toEqual(['Bakım çalışması var.'])
    await bakim(false)
    k.aktarim!.yenidenDene()
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarildi', 'aktarildi'])
    expect(await projeler()).toEqual(expect.arrayContaining(['A', 'B']))
    expect(readdirSync(join(ag, 'projeler'))).toHaveLength(3)
  })

  it('Sistem klasörü okunamıyorsa (hiçbir şey yazılamaz) bağlantı sorunu sayılıyor', async () => {
    webdav.kur(ag, { hata: (i, yol) => (i === 'readdir' && yol === 'sistem' ? 'EIO' : null) })
    k.aktarim!.baslat([yeni('A'), yeni('B')])
    await bitti()
    expect(satirlar()).toEqual([['A', 'aktarilamadi', 'Ortak klasöre ulaşılamıyor.'], ['B', 'aktarilmadi', '']])
  })

  it('Var olan proje: okunamayan proje ötekileri durdurmuyor; "Yeni bilgi yoktu."; çakışan aktarımda soru çıkacağı yazıyor', async () => {
    for (const ad of ['Bir', 'İki', 'Üç']) await yeniProje(baska(), ad)
    const [bir, iki, uc] = [await varOlana('P-0001', doluAktarim()), await varOlana('P-0002', aktarim((p) => (p.genel.urunAdi = 'İki'))), await varOlana('P-0003', doluAktarim())]
    // Önizlemeden sonra başka bilgisayar aynı alanı değiştirdi
    const s = await bolumuOku(join(ag, 'projeler', 'P-0003'), 'genel')
    const veri = structuredClone(s.esas!.kayit.veri) as { bilgiBolumleri: { genel: { alanlar: Record<string, { deger: unknown }> } } }
    veri.bilgiBolumleri.genel.alanlar.doz.deger = '99 mg'
    await kayitYaz(join(ag, 'projeler', 'P-0003'), { ...s.esas!.kayit, n: 2, dayanak: [s.esas!.ad], veri, degisenAlanlar: ['bilgiBolumleri.genel.alanlar.doz.deger'] })
    webdav.kur(ag, { hata: (i, yol) => (i === 'readdir' && yol === 'projeler/P-0001' ? 'EIO' : null) })
    rmSync(join(tmp, 'yerel', 'yerel_kopya', 'projeler', 'P-0001'), { recursive: true, force: true })
    k.aktarim!.baslat([bir, iki, uc])
    await bitti()
    const n = doluAktarim()
    expect(satirlar()).toEqual([
      ['P-0001', 'aktarilamadi', 'Programdaki proje okunamadı.'],
      ['P-0002', 'aktarildi', 'Yeni bilgi yoktu.'],
      ['P-0003', 'aktarildi', `${n.gorevler.length} görev, ${n.siparisler.length} tedarik satırı · Projeyi açınca bir çakışma sorusu çıkacak.`]
    ])
    expect(cakismalariBul(await bolumuOku(join(ag, 'projeler', 'P-0003'), 'genel')).dalUclari).toHaveLength(1)
    webdav.kur(ag)
    k.aktarim!.yenidenDene('s-P-0001')
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarildi', 'aktarildi'])
  })

  it('Şablon önizlemeden sonra değişse de önizlemede gösterilen şablonla yazılıyor', async () => {
    await varsayilanSablonuKur(ag)
    const eski = (await sonSablonuOku(ag))!
    const p = { ...yeni('A'), sablon: eski }
    const yeniSablon: Sablon = { ...structuredClone(eski), surum: eski.surum + 1, gorevler: [...eski.gorevler].reverse().map((g, i) => ({ ...g, no: i + 1 })) }
    webdav.kur(ag, { hata: (i, yol) => (i === 'readFile' && /sablon/i.test(yol) ? 'EIO' : null) }) // okunmuyor bile
    expect(yeniSablon.gorevler[0].ad).not.toBe(eski.gorevler[0].ad)
    k.aktarim!.baslat([p])
    await bitti()
    expect(durumlar()).toEqual(['aktarildi'])
    webdav.kapat()
    const v = (await bolumuOku(join(ag, 'projeler', 'P-0001'), 'gorevler')).esas!.kayit.veri as { sablonSurumu: number; gorevler: Record<string, unknown> }
    expect(v.sablonSurumu).toBe(eski.surum)
    expect(v.gorevler['1']).toMatchObject({ ad: eski.gorevler.find((g) => g.no === 1)!.ad, durum: 'Devam ediyor' })
  })

  it('Sonuç kapatılmadan yeni aktarım başlamıyor; sürerken kapatılamıyor', async () => {
    webdav.kur(ag, { yazmaMs: 20 })
    k.aktarim!.baslat([yeni('A')])
    k.aktarim!.bitir()
    expect(hal().satirlar).toHaveLength(1)
    await bitti()
    expect(k.aktarim!.baslat([yeni('B')])).toBe(false)
    k.aktarim!.bitir()
    expect(k.izleyici.durum().aktarim).toBeNull()
    expect(k.aktarim!.baslat([])).toBe(false)
    expect(k.aktarim!.baslat([yeni('B')])).toBe(true)
    await bitti()
    expect(await projeler()).toEqual(['A', 'B'])
  })

  it('(4) Yerel diske yazılamıyorsa yeni projeler yine aktarılıyor', async () => {
    writeFileSync(join(tmp, 'dolu'), '')
    await ac('dolu')
    k.aktarim!.baslat([yeni('A'), yeni('B')])
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarildi'])
    expect(await projeler()).toEqual(['A', 'B'])
  })

  it('(6) Başka bilgisayar aynı anda proje açıyor, listeler geç güncelleniyor: numaralar çakışmıyor, hepsi tam', async () => {
    webdav.kur(ag, { yazmaMs: 10, gecListe: 300 })
    k.aktarim!.baslat([yeni('A'), yeni('B'), yeni('C')])
    for (const ad of ['X', 'Y']) await yeniProje(baska(), ad)
    await bitti()
    expect(durumlar()).toEqual(['aktarildi', 'aktarildi', 'aktarildi'])
    webdav.kapat()
    expect((await projeler()).sort()).toEqual(['A', 'B', 'C', 'X', 'Y'])
  })

  describe('program kapatılırken', () => {
    const pencere = () => {
      let cikis = 0
      const iste = kapanisDenetimi(() => kapanistaKaydet(Promise.resolve(k), join(tmp, 'yerel'), 100, 5000), () => cikis++, () => k.kapanisSorusu!.sor())
      return { iste: () => iste({ preventDefault: () => undefined }), cikis: () => cikis }
    }
    const soruluyor = (): boolean => k.izleyici.durum().kapanisSoruluyor === true

    it('Bitti: yazılmakta olan proje bekleme süresinden uzun sürse de bitiyor, kalanlar aktarılmıyor; yarım proje kalmıyor (1, 2)', async () => {
      await yeniProje(baska(), 'Var olan')
      const p = await varOlana('P-0001', doluAktarim())
      webdav.kur(ag, { yazmaMs: 150 }) // kapanışın kendi bekleme süresi 100 ms
      const { iste, cikis } = pencere()
      k.aktarim!.baslat([p, yeni('B'), yeni('C')])
      await olunca(() => expect(k.izleyici.durum().aktarilanProjeler).toEqual(['P-0001']))
      iste()
      iste() // soru açıkken yeniden çarpı
      expect(soruluyor()).toBe(true)
      expect(k.izleyici.durum().kaydediliyor).toBe(false)
      k.kapanisSorusu!.yanitla(true)
      await olunca(() => expect(k.izleyici.durum().kaydediliyor).toBe(true))
      expect(soruluyor()).toBe(false)
      await olunca(() => expect(cikis()).toBe(1))
      expect(durumlar()).toEqual(['aktarildi', 'aktarilmadi', 'aktarilmadi'])
      webdav.kapat()
      expect(readdirSync(join(ag, 'projeler'))).toEqual(['P-0001'])
      expect((await bekleyenleriListele(join(tmp, 'yerel', 'bekleyen')).catch(() => ({ bekleyenler: [] }))).bekleyenler).toEqual([])
      await ac()
      expect((await varOlana('P-0001', doluAktarim())).taban!.hedef.mevcut.genel.doz).toBe('10 mg')
      k.aktarim!.baslat([await varOlana('P-0001', doluAktarim())])
      await bitti()
      expect(satirlar()[0].slice(1)).toEqual(['aktarildi', 'Yeni bilgi yoktu.'])
    })

    it('"Vazgeç": program açık kalıyor, aktarım sürüyor; aktarım yokken sorulmadan kapanıyor', async () => {
      webdav.kur(ag, { yazmaMs: 30 })
      const { iste, cikis } = pencere()
      k.aktarim!.baslat([yeni('A'), yeni('B')])
      iste()
      k.kapanisSorusu!.yanitla(false)
      expect(soruluyor()).toBe(false)
      await bitti()
      expect(durumlar()).toEqual(['aktarildi', 'aktarildi'])
      expect(cikis()).toBe(0)
      iste()
      expect(soruluyor()).toBe(false)
      await olunca(() => expect(cikis()).toBe(1))
    })

    it('Soru açıkken aktarım biterse soru kalkıyor, program kendiliğinden kapanmıyor', async () => {
      webdav.kur(ag, { yazmaMs: 30 })
      const { iste, cikis } = pencere()
      k.aktarim!.baslat([yeni('A')])
      iste()
      expect(soruluyor()).toBe(true)
      await bitti()
      await bekle(50)
      expect([soruluyor(), cikis(), k.izleyici.durum().kaydediliyor]).toEqual([false, 0, false])
    })

    it('Yazma hiç bitmezse kapanış takılmıyor', async () => {
      webdav.kur(ag, { yazmaMs: 1500 })
      k.aktarim!.baslat([yeni('A'), yeni('B')])
      await olunca(() => expect(durumlar()[0]).toBe('aktariliyor'))
      const basi = performance.now()
      await kapanistaKaydet(Promise.resolve(k), join(tmp, 'yerel'), 50, 50, 100)
      expect(performance.now() - basi).toBeLessThan(1000)
      expect(durumlar()[1]).toBe('aktarilmadi')
      await bitti()
      expect(durumlar()[1]).toBe('aktarilmadi')
    })
  })
})
