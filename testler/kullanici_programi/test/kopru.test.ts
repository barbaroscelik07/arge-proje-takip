import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { bekleyenleriGonder, bilgiAlaniDegeri, bolumuOku, kayitYaz, klasorYapisiniKur, milestoneHesabi, milestoneTanimiKur, milestoneTanimKaydiniOku, projeIlerlemesi, VERI_SEMA_SURUMU, type BilgiDosyasiVerisi, type ProjeAyrintisi, type ProjeGorevleriVerisi } from '@arge/veri'
import { KOPRU_KANALLARI, OLAY_KANALLARI, type ArgeKopru, type KartIslemi, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { kaydet, kanallariKaydet, veriIsleyicileri, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { kisiListesiYaz } from './yardimci/kisiler'

// F2-21: Ana süreç ile arayüz arasındaki köprü. Electron'un ipcMain ve ipcRenderer'ı taklit edilir: preload'un açtığı
// işlevler, ana süreçte kaydedilen karşılıkları çağırır (gerçek dosya işlemleriyle, geçici klasörde).

const { anaSurec, invoke, exposeInMainWorld } = vi.hoisted(() => {
  const anaSurec = new Map<string, (olay: unknown, ...a: unknown[]) => unknown>()
  return {
    anaSurec,
    invoke: vi.fn((kanal: string, _sayfa: unknown, ...a: unknown[]) => Promise.resolve(anaSurec.get(kanal)!({ sender: 'arayüz' }, ...a))),
    exposeInMainWorld: vi.fn()
  }
})
vi.mock('electron', () => ({ contextBridge: { exposeInMainWorld }, ipcRenderer: { invoke, sendSync: () => 1, on: vi.fn(), removeListener: vi.fn() }, webUtils: { getPathForFile: vi.fn() } }))

const programKlasoru = join(__dirname, '../../../kullanici_programi')

// Preload'u çalıştırır ve arayüze açtığı nesneyi döndürür.
async function preloadYukle(): Promise<ArgeKopru> {
  vi.resetModules()
  exposeInMainWorld.mockClear()
  await import('../../../kullanici_programi/src/preload/index')
  expect(exposeInMainWorld).toHaveBeenCalledTimes(1)
  expect(exposeInMainWorld.mock.calls[0][0]).toBe('arge')
  return exposeInMainWorld.mock.calls[0][1] as ArgeKopru
}

describe('köprü (F2-21)', () => {
  let tmp: string
  let ortam: VeriOrtami
  let arge: ArgeKopru

  beforeEach(async () => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-kopru-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel'), simdi: () => new Date('2026-12-22T09:00:00.000Z') }
    anaSurec.clear()
    invoke.mockClear()
    kanallariKaydet({ handle: (k, f) => anaSurec.set(k, f) }, veriIsleyicileri(ortam))
    anaSurec.set(KOPRU_KANALLARI.baglantiDurumu, () => 'hazır')
    arge = await preloadYukle()
  })

  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Bitti: arayüz tarafından çağrılan işlevler ana süreçte çalışıyor (yeni proje, okuma, kayıt, özet)', async () => {
    const y = await arge.yeniProje('Ürün')
    expect(y).toMatchObject({ durum: 'oluşturuldu', kimlik: 'P-0001' })
    expect(invoke).toHaveBeenCalledWith(KOPRU_KANALLARI.yeniProje, 1, 'Ürün')
    expect(existsSync(join(ortam.agYolu, 'projeler', 'P-0001'))).toBe(true) // dosyayı ana süreç yazdı

    const p = await arge.projeOku('P-0001')
    expect(invoke).toHaveBeenCalledWith(KOPRU_KANALLARI.projeOku, 1, 'P-0001')
    expect(Object.keys(p.bolumler).sort()).toEqual(['dmf_cep', 'dokumanlar', 'etkin_madde', 'formulasyon', 'genel', 'gorevler', 'grls', 'patent', 'referans', 'tedarik'])
    expect(p).toMatchObject({ yereldenOkundu: false, okunamayanBolumler: [] })
    const genel = p.bolumler.genel

    // Kayıt ana süreçteki kaydetme işleviyle (köprüde doğrudan kaydetme yok; ekran otomatik kaydı kullanır: MIM-55)
    const veri = structuredClone(genel.esas!.veri) as BilgiDosyasiVerisi
    veri.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Ürün X'
    const k = await kaydet(ortam, { kimlik: 'P-0001', bolum: 'genel', dayanak: genel.esas!.ad, veri })
    expect(k.durum).toBe('yazıldı')
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', 'P-0001'), 'genel')
    expect(s.esas!.kayit).toMatchObject({ n: 2, dayanak: [genel.esas!.ad], tarih: '2026-12-22T09:00:00.000Z', degisenAlanlar: ['bilgiBolumleri.genel.alanlar.urun_adi.deger'] })
    // Özet ana süreçte yeniden üretildi
    const ozet = await bolumuOku(join(ortam.agYolu, 'ozetler'), 'P-0001')
    expect((ozet.esas!.kayit.veri as { ozet: { urun_adi: string } }).ozet.urun_adi).toBe('Ürün X')
    expect(await arge.baglantiDurumu()).toBe('hazır')
  })

  it('Bitti: arayüzde Node.js erişimi kapalı; arayüze yalnızca köprü işlevleri açılıyor', () => {
    expect(Object.keys(arge).sort()).toEqual([...Object.keys(KOPRU_KANALLARI), ...Object.keys(OLAY_KANALLARI), 'dosyaYolu', 'yenidenYukle'].sort())
    expect(Object.values(arge).every((f) => typeof f === 'function')).toBe(true)
    // Preload yalnızca electron'un köprü parçalarını ve köprü tanımını kullanıyor; köprü tanımı veri katmanından yalnızca tür alıyor
    const preload = readFileSync(join(programKlasoru, 'src/preload/index.ts'), 'utf8')
    expect([...preload.matchAll(/from '([^']+)'/g)].map((m) => m[1])).toEqual(['electron', '../kopru'])
    const kopru = readFileSync(join(programKlasoru, 'src/kopru.ts'), 'utf8')
    expect([...kopru.matchAll(/^import (.*) from '([^']+)'/gm)].map((m) => [m[1].startsWith('type '), m[2]])).toEqual([[true, '@arge/veri']])
    // Arayüz kodu Node.js'e ve veri katmanına doğrudan erişmiyor
    const arayuz = join(programKlasoru, 'src/renderer/src')
    for (const ad of readdirSync(arayuz)) {
      const metin = readFileSync(join(arayuz, ad), 'utf8')
      expect(metin).not.toMatch(/from '(node:|fs|path|electron|@arge\/veri)/)
    }
  })

  it('MIM-55: köprüde doğrudan kaydetme yolu yok (kanal, preload ve ana süreç karşılığı)', () => {
    expect('kaydet' in arge).toBe(false)
    expect(Object.values(KOPRU_KANALLARI)).not.toContain('arge:kaydet')
    expect([...anaSurec.keys()]).not.toContain('arge:kaydet')
    expect(Object.keys(veriIsleyicileri(ortam))).not.toContain('kaydet')
  })

  it('Arayüzden gelen kimlik ve bölüm denetleniyor: P-<no> olmayan kimlik ve proje bölümü olmayan ad kabul edilmiyor', async () => {
    await arge.yeniProje('Ürün')
    expect((await arge.projeOku('../sistem')).hata).toBe('GECERSIZ_PROJE')
    expect(await kaydet(ortam, { kimlik: 'P-0001', bolum: '../../sistem/bakim', dayanak: null, veri: {} })).toEqual({ durum: 'geçersiz istek', hata: 'GECERSIZ_BOLUM' })
    expect(await kaydet(ortam, { kimlik: '..', bolum: 'genel', dayanak: null, veri: {} })).toEqual({ durum: 'geçersiz istek', hata: 'GECERSIZ_PROJE' })
    expect(await kaydet(ortam, { kimlik: 'P-0001', bolum: 'genel', dayanak: 'genel_r9_deadbeef.dat', veri: {} })).toEqual({ durum: 'geçersiz istek', hata: 'DAYANAK_BULUNAMADI' })
  })

  it('F2-28: ürün adı projenin ilk kaydında ve özette; boş ad kabul edilmiyor, hiçbir şey yazılmıyor', async () => {
    for (const ad of ['', '   ', undefined]) expect(await arge.yeniProje(ad as string)).toEqual({ durum: 'geçersiz istek', hata: 'URUN_ADI_BOS' })
    expect(readdirSync(join(ortam.agYolu, 'projeler'))).toEqual([])
    const y = (await arge.yeniProje(' Rupatadin 10 mg Tablet ')) as { kimlik: string }
    const s = await bolumuOku(join(ortam.agYolu, 'projeler', y.kimlik), 'genel')
    expect(s.kayitlar.size).toBe(1)
    expect(s.esas!.kayit.n).toBe(1)
    expect(bilgiAlaniDegeri(s.esas!.kayit.veri, 'genel', 'urun_adi')).toBe('Rupatadin 10 mg Tablet')
    const ozet = await bolumuOku(join(ortam.agYolu, 'ozetler'), y.kimlik)
    expect((ozet.esas!.kayit.veri as { ozet: { urun_adi: string } }).ozet.urun_adi).toBe('Rupatadin 10 mg Tablet')
  })

  it('F2-28: numara kaynağı okunamıyorsa ("okunamadı") proje oluşmuyor', async () => {
    rmSync(join(ortam.agYolu, 'cop_kutusu'), { recursive: true })
    writeFileSync(join(ortam.agYolu, 'cop_kutusu'), 'klasör değil')
    expect(await arge.yeniProje('Ürün')).toMatchObject({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'cop_kutusu' }] })
    expect(readdirSync(join(ortam.agYolu, 'projeler'))).toEqual([])
  })

  it('F2-28: yeni proje, süren yenileme bitmemiş olsa da dönmeden önce yerel özet listesinde', async () => {
    const okuyucu = new OzetOkuyucu(ortam)
    const isleyiciler = veriIsleyicileri(ortam, okuyucu)
    void okuyucu.yenile()
    const y = (await isleyiciler.yeniProje!('Ürün Z')) as { kimlik: string }
    expect(await okuyucu.yereldenListe()).toMatchObject([{ kimlik: y.kimlik, ozet: { urun_adi: 'Ürün Z' } }])
  })

  it('F2-27: seçilen projenin özeti ve filtre seçenekleri ana süreçte hazırlanıyor; ağ yokken yerel kopyadan', async () => {
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    await milestoneTanimiKur(ortam.agYolu)
    const p = await arge.projeOku(kimlik)
    const g = p.bolumler.gorevler.esas!
    const gorevler = structuredClone(g.veri) as ProjeGorevleriVerisi
    gorevler.gorevler['1'].durum = 'Tamamlandı'
    gorevler.gorevler['2'].planlanan_bitis = '2026-12-21'
    await kaydet(ortam, { kimlik, bolum: 'gorevler', dayanak: g.ad, veri: gorevler })
    const a = (await arge.projeAyrintisi(kimlik)) as ProjeAyrintisi
    const h = milestoneHesabi((await milestoneTanimKaydiniOku(ortam.agYolu))!.tanim, gorevler, '2026-12-22')
    expect(a.fazlar![0]).toMatchObject({ tamamlanan: 1, uygulanabilir: 4 })
    expect(a.siradakiAdimlar).toHaveLength(3)
    expect(a.siradakiAdimlar![0]).toEqual({ ...h.siradakiAdim, gecikmeli: true })
    expect(await arge.projeAyrintisi('../sistem')).toEqual({ hata: 'GECERSIZ_PROJE' })
    expect(await arge.filtreSecenekleri()).toEqual({ turler: ['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif'], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }) // liste kaydı yok (F2-55)
    await kisiListesiYaz(ortam.agYolu)
    expect(await arge.filtreSecenekleri()).toEqual({ turler: ['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif'], kisiler: ['Işıl Deneme', 'Ege Deneme', 'İnci Örnek', 'Kaya Analist'], roller: { formulasyon_sorumlusu: ['Işıl Deneme', 'Ege Deneme'], analitik_sorumlusu: ['İnci Örnek'], analist: ['Kaya Analist'] } }) // F2-51: her kişi yalnızca kendi rolünde
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`) // ağ koptu
    expect(await arge.projeAyrintisi(kimlik)).toMatchObject({ etkinMaddeler: [], fazlar: null, siradakiAdimlar: null })
    expect((await arge.filtreSecenekleri()).kisiler).toEqual([])
  })

  it('F2-33: proje kartının üst bölümü ana süreçte F2-18 ve F2-19 işlevleriyle hazırlanıyor; okunamayan proje hata', async () => {
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    const g = (await arge.projeOku(kimlik)).bolumler.gorevler.esas!
    const gorevler = structuredClone(g.veri) as ProjeGorevleriVerisi
    gorevler.gorevler['1'].durum = 'Tamamlandı'
    gorevler.gorevler['3'].durum = 'Uygulanamaz'
    await kaydet(ortam, { kimlik, bolum: 'gorevler', dayanak: g.ad, veri: gorevler })
    const { ust } = (await arge.projeKarti(kimlik)) as ProjeKartiVerisi // tanım kaydı yok: varsayılan tanım (BT-042)
    await milestoneTanimiKur(ortam.agYolu)
    expect(((await arge.projeKarti(kimlik)) as ProjeKartiVerisi).ust).toEqual(ust)
    const tanimDosyasi = join(ortam.agYolu, 'sistem', readdirSync(join(ortam.agYolu, 'sistem')).find((a) => a.startsWith('milestone_'))!)
    const icerik = readFileSync(tanimDosyasi, 'utf8')
    writeFileSync(tanimDosyasi, '{') // kayıt var ama okunamıyor: varsayılan kullanılmaz
    expect(await arge.projeKarti(kimlik)).toMatchObject({ milestone: null, ust: { urunAdi: 'Ürün', pmIlerlemesi: null, siradakiAdim: null } })
    writeFileSync(tanimDosyasi, icerik)
    const h = milestoneHesabi((await milestoneTanimKaydiniOku(ortam.agYolu))!.tanim, gorevler, '2026-12-22')
    const { tamamlanan, uygulanabilir, uygulanamaz, yuzde } = projeIlerlemesi(gorevler)
    expect(ust.genelIlerleme).toEqual({ tamamlanan, uygulanabilir, uygulanamaz, yuzde })
    expect(ust.pmIlerlemesi).toEqual({ tamamlanan: h.tamamlanan, uygulanabilir: h.uygulanabilir, yuzde: h.yuzde, eslestirilmemis: 0 })
    expect(ust.siradakiAdim).toEqual(h.siradakiAdim)
    expect(await arge.projeKarti('../sistem')).toEqual({ hata: 'GECERSIZ_PROJE' })
  })

  it('F2-34: Bilgiler sekmesinde değişen değer otomatik kayıtla yazılıyor; kaydı beklerken yeniden okunan kartta da görünüyor; ürün adı boş bırakılamıyor', async () => {
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    const kart = (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    expect(kart.bolumler.map((b) => b.ad)).toHaveLength(8)
    expect(Object.keys(kart.dosyalar).sort()).toEqual(['dmf_cep', 'dokumanlar', 'etkin_madde', 'formulasyon', 'genel', 'gorevler', 'grls', 'patent', 'referans', 'tedarik'])
    const klasor = join(ortam.agYolu, 'projeler', kimlik)
    const kayitSayisi = async (bolum: string): Promise<number> => (await bolumuOku(klasor, bolum)).kayitlar.size
    const doz = (k: ProjeKartiVerisi): unknown => k.bolumler[0].alanlar.find((a) => a.kimlik === 'doz')!.deger

    expect(await arge.bilgiDegistir({ kimlik, dosyalar: kart.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'urun_adi', deger: null } })).toEqual({ durum: 'yazılmadı', hata: 'GECERSIZ_DEGER' })
    const s = await arge.bilgiDegistir({ kimlik, dosyalar: kart.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '10 mg' } })
    if (s.durum !== 'alındı') throw new Error(s.hata)
    expect(s.ust).toMatchObject({ urunAdi: 'Ürün', doz: '10 mg' })
    expect(await kayitSayisi('genel')).toBe(1) // kayıt yaklaşık 2 sn sonra
    const arada = (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    expect([doz(arada), arada.ust.doz]).toEqual(['10 mg', '10 mg'])
    const s2 = await arge.bilgiDegistir({ kimlik, dosyalar: arada.dosyalar, islem: { tur: 'deger', bolum: 'formulasyon', alan: 'uretim_yontemi', deger: 'Kuru granülasyon' } })
    expect(s2.durum).toBe('alındı')
    await vi.waitFor(async () => expect([await kayitSayisi('genel'), await kayitSayisi('formulasyon')]).toEqual([2, 2]), { timeout: 10_000, interval: 100 })
    const g = (await bolumuOku(klasor, 'genel')).esas!.kayit
    expect(g.degisenAlanlar).toEqual(['bilgiBolumleri.genel.alanlar.doz.deger'])
    expect(g.dayanak).toEqual([kart.dosyalar.genel.dayanak])
    expect(await kayitSayisi('patent')).toBe(1)
    const sonra = (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    expect(doz(sonra)).toBe('10 mg')
    expect(sonra.dosyalar.genel.dayanak).not.toBe(kart.dosyalar.genel.dayanak)
  }, 20_000)

  it('F2-39: değişen görev kaydediliyor; üst bölümdeki ilerlemeler ve Milestone sekmesi kayıt beklenmeden güncelleniyor', async () => {
    await milestoneTanimiKur(ortam.agYolu)
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    const kart = (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    expect(kart.gorevler.gruplar).toHaveLength(9)
    const s = await arge.bilgiDegistir({ kimlik, dosyalar: kart.dosyalar, islem: { tur: 'gorevAlani', gorev: '1', alan: 'gerceklesen_bitis', deger: '2026-12-01' } })
    if (s.durum !== 'alındı') throw new Error(s.hata)
    expect(s.ust.genelIlerleme).toEqual({ tamamlanan: 1, uygulanabilir: 32, uygulanamaz: 0, yuzde: 3 })
    expect(s.ust.pmIlerlemesi).toMatchObject({ tamamlanan: s.gorunum.milestone!.tamamlanan, uygulanabilir: 16 })
    const klasor = join(ortam.agYolu, 'projeler', kimlik)
    await vi.waitFor(async () => expect((await bolumuOku(klasor, 'gorevler')).kayitlar.size).toBe(2), { timeout: 10_000, interval: 100 })
    expect((await bolumuOku(klasor, 'gorevler')).esas!.kayit.degisenAlanlar.sort()).toEqual(['gorevler.1.durum', 'gorevler.1.gerceklesen_bitis'])
    expect(((await arge.projeKarti(kimlik)) as ProjeKartiVerisi).gorevler.gruplar[0].gorevler[0]).toMatchObject({ durum: 'Tamamlandı', gerceklesenBitis: '2026-12-01' })
  }, 20_000)

  it('Bitti (F2-41b): sürüklenen bölüm, alan, tablo satırı, sipariş, lot ve görev yeni sırasında; yeniden okununca korunuyor, görev numaraları aynı', async () => {
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    const oku = async (): Promise<ProjeKartiVerisi> => (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    const ilk = await oku()
    let { dosyalar } = ilk
    const yap = async (islem: KartIslemi): Promise<string> => {
      const s = await arge.bilgiDegistir({ kimlik, dosyalar, islem })
      if (s.durum !== 'alındı') throw new Error(s.hata)
      dosyalar = s.dosyalar
      return s.eklenen ?? ''
    }
    const patentler = { tur: 'bilgi', bolum: 'patent', tablo: ilk.bolumler.find((b) => b.kimlik === 'patent')!.tablolar[0].kimlik } as const
    const em = await yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' })
    const mensei = await yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: null })
    const lot = { tur: 'lot', etkinMadde: em, mensei } as const
    const satirlar = ['a0000001', 'a0000002', 'a0000003']
    for (const satir of satirlar) {
      await yap({ tur: 'satirEkle', yer: patentler, satir, sutun: ilk.bolumler.find((b) => b.kimlik === 'patent')!.tablolar[0].sutunlar[0].kimlik, deger: satir })
      await yap({ tur: 'satirEkle', yer: { tur: 'tedarik' }, satir, sutun: 'malzeme', deger: satir })
      await yap({ tur: 'satirEkle', yer: lot, satir, sutun: 'lot', deger: satir })
    }
    for (const yer of [patentler, { tur: 'tedarik' }, lot] as const) await yap({ tur: 'satirTasi', yer, satir: 'a0000003', yon: 0 })
    await yap({ tur: 'bolumTasi', bolum: 'durum', yon: 1 })
    await yap({ tur: 'alanTasi', bolum: 'genel', alan: 'doz', yon: 0 })
    await yap({ tur: 'gorevTasi', gorev: '32', yon: 0 })
    const klasor = join(ortam.agYolu, 'projeler', kimlik)
    const sayilar = (): Promise<number[]> => Promise.all(['genel', 'patent', 'etkin_madde', 'tedarik', 'gorevler'].map(async (b) => (await bolumuOku(klasor, b)).kayitlar.size))
    await vi.waitFor(async () => expect((await sayilar()).every((n) => n >= 2)).toBe(true), { timeout: 10_000, interval: 100 })
    const k = await oku()
    const sira = ['a0000003', 'a0000001', 'a0000002']
    expect(k.bolumler.map((b) => b.kimlik).slice(0, 3)).toEqual(['genel', 'durum', ilk.bolumler[1].kimlik])
    expect(k.bolumler[0].alanlar[0].kimlik).toBe('doz')
    expect(k.bolumler.find((b) => b.kimlik === 'patent')!.tablolar[0].satirlar.map((x) => x.kimlik)).toEqual(sira)
    expect(k.tedarik.satirlar.map((x) => x.kimlik)).toEqual(sira)
    expect(k.etkinMadde.etkinMaddeler[0].menseiler[0].satirlar.map((x) => x.kimlik)).toEqual(sira)
    expect(k.gorevler.gruplar[6].gorevler.map((x) => [x.kimlik, x.no])).toEqual([32, 13, 14, 15, 17].map((n) => [String(n), n]))
  }, 30_000)

  it('F2-35: eklenen, adlandırılan, taşınan ve silinen bölüm kaydediliyor ve yalnızca o projede görünüyor; silinen bilgi geçmişte', async () => {
    const [a, b] = [(await arge.yeniProje('A')) as { kimlik: string }, (await arge.yeniProje('B')) as { kimlik: string }]
    const oku = async (kimlik: string): Promise<ProjeKartiVerisi> => (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    const once = (await oku(b.kimlik)).bolumler
    let { dosyalar } = await oku(a.kimlik)
    const yap = async (islem: KartIslemi): Promise<string | undefined> => {
      const s = await arge.bilgiDegistir({ kimlik: a.kimlik, dosyalar, islem })
      if (s.durum !== 'alındı') throw new Error(s.hata)
      dosyalar = s.dosyalar
      return s.eklenen
    }
    await yap({ tur: 'deger', bolum: 'formulasyon', alan: 'uretim_yontemi', deger: 'Kuru granülasyon' })
    const yeni = (await yap({ tur: 'bolumEkle', ad: 'Stabilite' }))!
    await yap({ tur: 'bolumTasi', bolum: yeni, yon: 'yukari' })
    await yap({ tur: 'bolumAdi', bolum: 'patent', ad: 'Patentler' })
    await yap({ tur: 'bolumSil', bolum: 'grls' })
    const klasor = join(ortam.agYolu, 'projeler', a.kimlik)
    const kayitlar = async (): Promise<number[]> => Promise.all(['genel', 'patent', 'grls', 'formulasyon'].map(async (x) => (await bolumuOku(klasor, x)).kayitlar.size))
    await vi.waitFor(async () => expect(await kayitlar()).toEqual([2, 2, 2, 2]), { timeout: 10_000, interval: 100 })
    const { dosyalar: _, ...son } = await oku(a.kimlik)
    expect(son.bolumler.map((x) => x.ad)).toEqual(['Genel Proje Bilgileri', 'Proje Sorumluları', 'Referans Ürün Bilgileri', 'Patentler', 'DMF / CEP Bilgileri', 'Formülasyon ve Üretim', 'Stabilite', 'Proje Durumu ve Açıklamalar'])
    expect((await oku(b.kimlik)).bolumler).toEqual(once)
    dosyalar = (await oku(a.kimlik)).dosyalar
    await yap({ tur: 'bolumSil', bolum: 'formulasyon' })
    await vi.waitFor(async () => expect((await kayitlar())[3]).toBe(3), { timeout: 10_000, interval: 100 })
    await vi.waitFor(async () => {
      const girisler = ((await bolumuOku(klasor, 'gecmis_2026')).esas!.kayit.veri as { girisler: { bolum: string; alan: string; onceki?: unknown }[] }).girisler
      expect(JSON.stringify(girisler.find((g) => g.bolum === 'formulasyon' && g.alan === 'bilgiBolumleri.formulasyon')?.onceki)).toContain('Kuru granülasyon')
    }, { timeout: 5000 })
  }, 30_000)

  it('F2-35a: eklenen alan ve değeri kaydediliyor ve yalnızca o projede görünüyor; silinen dolu alan geçmişte duruyor', async () => {
    const [a, b] = [(await arge.yeniProje('A')) as { kimlik: string }, (await arge.yeniProje('B')) as { kimlik: string }]
    const oku = async (kimlik: string): Promise<ProjeKartiVerisi> => (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    const once = (await oku(b.kimlik)).bolumler
    const klasor = join(ortam.agYolu, 'projeler', a.kimlik)
    const yap = async (dosyalar: ProjeKartiVerisi['dosyalar'], islem: KartIslemi): Promise<{ dosyalar: ProjeKartiVerisi['dosyalar']; eklenen?: string }> => {
      const s = await arge.bilgiDegistir({ kimlik: a.kimlik, dosyalar, islem })
      if (s.durum !== 'alındı') throw new Error(s.hata)
      return s
    }
    const kayit = (n: number): Promise<void> => vi.waitFor(async () => expect((await bolumuOku(klasor, 'formulasyon')).esas!.kayit.n).toBe(n), { timeout: 10_000, interval: 100 })
    const e = await yap((await oku(a.kimlik)).dosyalar, { tur: 'alanEkle', bolum: 'formulasyon', ad: 'Tablet sertliği', alanTuru: 'sayi_birim', secenekler: ['N', 'kp'] })
    await yap(e.dosyalar, { tur: 'deger', bolum: 'formulasyon', alan: e.eklenen!, deger: { sayi: 95, birim: 'N' } })
    await kayit(2)
    const son = await oku(a.kimlik)
    expect(son.bolumler.find((x) => x.kimlik === 'formulasyon')!.alanlar.at(-1)).toMatchObject({ ad: 'Tablet sertliği', sablondan: false, birimler: ['N', 'kp'], deger: { sayi: 95, birim: 'N' }, dolu: true, korunan: false })
    expect((await oku(b.kimlik)).bolumler).toEqual(once)
    await yap(son.dosyalar, { tur: 'alanSil', bolum: 'formulasyon', alan: e.eklenen! })
    await kayit(3)
    await vi.waitFor(async () => {
      const girisler = ((await bolumuOku(klasor, 'gecmis_2026')).esas!.kayit.veri as { girisler: { alan: string; onceki?: unknown; yeni?: unknown }[] }).girisler
      expect(girisler.find((g) => g.alan === `bilgiBolumleri.formulasyon.alanlar.${e.eklenen}` && g.yeni === undefined)?.onceki).toMatchObject({ ad: 'Tablet sertliği', deger: { sayi: 95, birim: 'N' } })
    }, { timeout: 5000 })
  }, 30_000)

  it('F2-36 – F2-38: tablo satırı, açıklama, etkin madde ve sipariş kaydediliyor; iki dosyayı değiştiren işlemde iki dosya da yazılıyor; ürün silinince siparişler kalıyor', async () => {
    const { kimlik } = (await arge.yeniProje('Ürün')) as { kimlik: string }
    const oku = async (): Promise<ProjeKartiVerisi> => (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
    let { dosyalar } = await oku()
    const yap = async (islem: KartIslemi): Promise<string | undefined> => {
      const s = await arge.bilgiDegistir({ kimlik, dosyalar, islem })
      if (s.durum !== 'alındı') throw new Error(s.hata)
      dosyalar = s.dosyalar
      return s.eklenen
    }
    const yer = { tur: 'tedarik' } as const
    await yap({ tur: 'satirEkle', yer, satir: 'e0000001', sutun: 'kategori', deger: 'referans_urun' })
    const urun = (await yap({ tur: 'yeniReferansUrun', satir: 'e0000001', ad: 'Ürün X', doz_form: null, aciklama: null }))!
    await yap({ tur: 'satirDeger', yer, satir: 'e0000001', sutun: 'gelis_tarihi', deger: '2026-12-20' })
    const em = (await yap({ tur: 'etkinMaddeEkle', ad: 'Madde A' }))!
    await yap({ tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: 'Çin' })
    await yap({ tur: 'aciklama', alan: 'analitik_aciklamasi', metin: 'Açıklama' })
    const klasor = join(ortam.agYolu, 'projeler', kimlik)
    const kayitlar = async (): Promise<number[]> => Promise.all(['tedarik', 'referans', 'etkin_madde', 'genel'].map(async (x) => (await bolumuOku(klasor, x)).kayitlar.size))
    await vi.waitFor(async () => expect(await kayitlar()).toEqual([2, 2, 2, 2]), { timeout: 10_000, interval: 100 })
    const kart = await oku()
    expect(kart.ust.etkinMaddeler).toEqual(['Madde A'])
    expect(kart.etkinMadde.etkinMaddeler[0].menseiler[0]).toMatchObject({ uretici: 'Üretici A', ulke: 'Çin' })
    expect(kart.tedarik.satirlar[0]).toMatchObject({ malzeme: 'Ürün X', referans_urun: urun })
    const urunler = (k: ProjeKartiVerisi) => k.bolumler.find((x) => x.kimlik === 'referans')!.tablolar[0].satirlar
    expect(urunler(kart)[0]).toMatchObject({ referans_urun: 'Ürün X', bagli: 1, siparisler: [{ durum: 'Temin edildi', gelis_tarihi: '2026-12-20' }] })
    expect(kart.bolumler.flatMap((x) => x.alanlar).find((a) => a.kimlik === 'analitik_aciklamasi')!.deger).toMatchObject({ metin: 'Açıklama' })
    dosyalar = kart.dosyalar
    await yap({ tur: 'satirSil', yer: { tur: 'bilgi', bolum: 'referans', tablo: 'referans_urunler' }, satir: urun })
    await vi.waitFor(async () => expect((await kayitlar()).slice(0, 2)).toEqual([2, 3]), { timeout: 10_000, interval: 100 }) // ad zaten yazılıydı: tedarik değişmedi
    expect((await oku()).tedarik.satirlar[0]).toMatchObject({ malzeme: 'Ürün X', referans_urun: null })
  }, 30_000)

  it('Ağ klasörüne ulaşılamıyorsa proje yerel kopyadan okunuyor, kayıt bekletiliyor', async () => {
    await arge.yeniProje('Ürün')
    const ilk = await arge.projeOku('P-0001') // yerel kopya oluştu
    const ag = ortam.agYolu
    rmSync(ag, { recursive: true, force: true }) // ağ koptu
    const p = await arge.projeOku('P-0001')
    expect(p.yereldenOkundu).toBe(true)
    expect(p.bolumler.genel.esas!.ad).toBe(ilk.bolumler.genel.esas!.ad)
    const k = await kaydet(ortam, { kimlik: 'P-0001', bolum: 'tedarik', dayanak: ilk.bolumler.tedarik.esas!.ad, veri: { not: 1 } })
    expect(k.durum).toBe('bekliyor')
    expect(readdirSync(join(ortam.yerelKok, 'bekleyen')).some((a) => a.startsWith('bekleyen_'))).toBe(true)
  })

  it('Bakım açıkken kayıt ve yeni proje hiçbir şey yazmıyor', async () => {
    await arge.yeniProje('Ürün')
    const p = await arge.projeOku('P-0001')
    await kayitYaz(join(ortam.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: 'bakim', n: 1, dayanak: [], tarih: '2026-12-22T08:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    const once = readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()
    expect(await kaydet(ortam, { kimlik: 'P-0001', bolum: 'genel', dayanak: p.bolumler.genel.esas!.ad, veri: {} })).toEqual({ durum: 'bakım modu' })
    expect(await arge.yeniProje('Ürün')).toEqual({ durum: 'bakım modu' })
    expect(readdirSync(join(ortam.agYolu, 'projeler', 'P-0001')).sort()).toEqual(once)
    expect(readdirSync(join(ortam.agYolu, 'projeler'))).toEqual(['P-0001'])
  })

  it('RET 1 (D10): bölüm daha yeni şemalıysa kayıt eski şemayla hiçbir yere yazılmıyor, "güncelleme gerekiyor" dönüyor', async () => {
    await arge.yeniProje('Ürün')
    const p = await arge.projeOku('P-0001')
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    const yeni = await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU + 1, bolum: 'tedarik', n: 2, dayanak: [p.bolumler.tedarik.esas!.ad], tarih: '2026-12-22T08:00:00.000Z', veri: { gelecek: true }, degisenAlanlar: [] })
    const once = readdirSync(klasor).sort()
    for (const dayanak of [p.bolumler.tedarik.esas!.ad, yeni]) {
      expect(await kaydet(ortam, { kimlik: 'P-0001', bolum: 'tedarik', dayanak, veri: { x: 1 } })).toEqual({ durum: 'güncelleme gerekiyor', bolum: 'tedarik', bolumSemasi: VERI_SEMA_SURUMU + 1, programSemasi: VERI_SEMA_SURUMU })
    }
    expect(readdirSync(klasor).sort()).toEqual(once)
    expect(existsSync(join(ortam.yerelKok, 'bekleyen')) ? readdirSync(join(ortam.yerelKok, 'bekleyen')) : []).toEqual([])
    expect((await bolumuOku(klasor, 'tedarik')).esas!.ad).toBe(yeni)
    // Ağa ulaşılamıyorken de (yerel kopyada yeni şemalı kayıt varsa) bekleyen\ klasörüne yazılmıyor
    await arge.projeOku('P-0001') // yerel kopya yeni kaydı aldı
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
    expect((await kaydet(ortam, { kimlik: 'P-0001', bolum: 'tedarik', dayanak: yeni, veri: { x: 2 } })).durum).toBe('güncelleme gerekiyor')
    expect(existsSync(join(ortam.yerelKok, 'bekleyen')) ? readdirSync(join(ortam.yerelKok, 'bekleyen')) : []).toEqual([])
  })

  it('RET 1 (D6): bekleyen kayıt arkada gönderildikten sonra eski bekleyen ada dayanan kayıt ağdaki adla yazılıyor', async () => {
    await arge.yeniProje('Ürün')
    const p = await arge.projeOku('P-0001')
    const klasor = join(ortam.agYolu, 'projeler', 'P-0001')
    renameSync(ortam.agYolu, `${ortam.agYolu}_x`) // ağ koptu
    const b = await kaydet(ortam, { kimlik: 'P-0001', bolum: 'tedarik', dayanak: p.bolumler.tedarik.esas!.ad, veri: { adim: 1 } })
    expect(b.durum).toBe('bekliyor')
    const eskiAd = (b as { ad: string }).ad
    renameSync(`${ortam.agYolu}_x`, ortam.agYolu) // ağ geldi; bekleyen kayıt arkada gönderildi
    const g = await bekleyenleriGonder(ortam.agYolu, join(ortam.yerelKok, 'bekleyen'))
    const veriKayitlari = g.gonderilenler.filter((x) => x.agAdi.startsWith('tedarik_')) // F2-24: geçmiş kaydı da gönderildi
    expect(veriKayitlari).toHaveLength(1)
    const agAdi = veriKayitlari[0].agAdi
    // Arayüz hâlâ eski bekleyen adı biliyor
    const k = await kaydet(ortam, { kimlik: 'P-0001', bolum: 'tedarik', dayanak: eskiAd, veri: { adim: 2 } })
    expect(k.durum).toBe('yazıldı')
    const s = await bolumuOku(klasor, 'tedarik')
    expect(s.esas!.kayit).toMatchObject({ n: 3, dayanak: [agAdi], veri: { adim: 2 }, degisenAlanlar: ['adim'] })
  })
})
