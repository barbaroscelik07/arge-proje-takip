import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { kayitYaz, klasorYapisiniKur, sonSablonuOku, VARSAYILAN_SABLON_V1, varsayilanSablonuKur, VERI_SEMA_SURUMU, type Sablon } from '@arge/veri'
import type { AktarimDurumu, AktarimKutusu, AktarimOnizlemeProjesi, AktarimSatiri, OzetSatiri } from '../../../kullanici_programi/src/kopru'
import { AktarimOturumu } from '../../../kullanici_programi/src/main/aktarimOturumu'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { baskaDosya, durumDosyasi, duzenle, timelineDosyasi } from './yardimci/excel'

// F3-19, F3-20: Aktarım ekranının ana süreçteki oturumu, gerçek (uydurma içerikli) Excel dosyalarıyla.
describe('aktarım oturumu', { timeout: 60_000 }, () => {
  let tmp: string
  let o: VeriOrtami
  let oto: OtomatikKayit
  let ozetler: OzetSatiri[]
  let x: AktarimOturumu
  const yol = (...p: string[]): string => join(tmp, 'excel', ...p)
  const ozet = (kimlik: string, urun_adi: string): OzetSatiri => ({ kimlik, ozet: { urun_adi }, cakismaVar: false, bozukDosyaVar: false })
  const satir = (d: AktarimDurumu, ad: string): AktarimSatiri => d.satirlar.find((s) => s.ad === ad)!
  const kisa = (d: AktarimDurumu): unknown[] => d.satirlar.map((s) => [s.ad, s.timeline?.ad ?? null, s.durum?.ad ?? null, s.sonuc, s.islem])
  const ekle = (kutu: AktarimKutusu, ...yollar: string[]): Promise<AktarimDurumu> => x.dosyaEkle(kutu, yollar)
  const onizle = async (): Promise<AktarimOnizlemeProjesi[]> => {
    const s = await x.onizle()
    if (!('projeler' in s)) throw new Error(JSON.stringify(s))
    return s.projeler
  }

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-oturum-'))
    o = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel') }
    mkdirSync(o.agYolu)
    mkdirSync(yol(), { recursive: true })
    await klasorYapisiniKur(o.agYolu)
    oto = new OtomatikKayit(izlenenKayit(o))
    ozetler = []
    x = new AktarimOturumu(o, oto, async () => ozetler)
  })
  afterEach(() => {
    webdav.kapat()
    oto.dur()
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  describe('Dosyalar (F3-19)', () => {
    it('Aynı ürünün iki dosyası eşleşiyor; tek kalanlar ayrı satır; ad dosyada yoksa dosya adından önerilip işaretleniyor', async () => {
      let d = await ekle('timeline', await timelineDosyasi(yol('Yeni Urun Detay Takip Alfa.xlsx'), 'ALFA 10 mg'), await timelineDosyasi(yol('Yeni Urun Detay Takip Beta.xlsx')), await timelineDosyasi(yol('Yeni Urun Detay Takip Gama.xlsx'), 'Gama'))
      expect(d.dosyaSayisi).toEqual({ timeline: 3, durum: 0 })
      d = await ekle('durum', await durumDosyasi(yol('durum alfa.xlsx'), ['alfa 10 MG']), await durumDosyasi(yol('Beta durum.xlsx')), await durumDosyasi(yol('Delta durum.xlsx'), ['Delta']))
      expect(d.dosyaSayisi).toEqual({ timeline: 3, durum: 3 })
      expect(kisa(d)).toEqual([
        ['ALFA 10 mg', 'Yeni Urun Detay Takip Alfa.xlsx', 'durum alfa.xlsx', 'hazir', 'yeni'],
        ['Beta', 'Yeni Urun Detay Takip Beta.xlsx', 'Beta durum.xlsx', 'adiKontrol', 'yeni'],
        ['Gama', 'Yeni Urun Detay Takip Gama.xlsx', null, 'yalnizcaTimeline', 'yeni'],
        ['Delta', null, 'Delta durum.xlsx', 'yalnizcaDurum', 'yeni']
      ])
      expect(satir(d, 'Beta').sonucAciklamasi).toBe('Dosyada ürün adı yok; dosya adından önerildi.')
      expect(satir(d, 'Gama').islemler).toEqual(['yeni', 'atla']) // programda proje yok
      expect(d.eslesmemis).toEqual({ timeline: [satir(d, 'Gama').timeline], durum: [satir(d, 'Delta').durum] })
      expect([d.onizlenebilir, d.cevapVar, d.taninmayan, d.uyarilar]).toEqual([true, false, [], []])
    })

    it('Timeline\'da ad yoksa durum dosyasının ilk hücresi, dosya adından önce gelir', async () => {
      await ekle('timeline', await timelineDosyasi(yol('Takip Alfa.xlsx')))
      const d = await ekle('durum', await durumDosyasi(yol('Alfa.xlsx'), ['Alfa 5 mg']))
      expect(kisa(d)).toEqual([['Alfa 5 mg', 'Takip Alfa.xlsx', 'Alfa.xlsx', 'adiKontrol', 'yeni']]) // adlar birebir aynı değil
      expect(d.satirlar[0].sonucAciklamasi).toBeUndefined()
    })

    it('Hiçbir yerde ad yoksa dosyanın adı kullanılıyor', async () => {
      expect(kisa(await ekle('timeline', await timelineDosyasi(yol('Yeni Urun Takip.xlsx'))))).toEqual([['Yeni Urun Takip', 'Yeni Urun Takip.xlsx', null, 'adiKontrol', 'yeni']])
    })

    it('Yanlış kutu: doğru tarafa alınıyor ve uyarı çıkıyor; tanınmayan, bozuk, eski .xls ve Excel olmayan dosya aktarılmıyor', async () => {
      writeFileSync(yol('Bozuk.xlsx'), 'bu bir Excel dosyası değil')
      writeFileSync(yol('Eski.xls'), Buffer.from('d0cf11e0a1b11ae1', 'hex'))
      writeFileSync(yol('Not.pdf'), 'x')
      let d = await ekle('timeline', await durumDosyasi(yol('Alfa durum.xlsx'), ['Alfa']), await baskaDosya(yol('Bütçe.xlsx')), yol('Bozuk.xlsx'), yol('Eski.xls'), yol('Not.pdf'))
      d = await ekle('durum', await timelineDosyasi(yol('Alfa takip.xlsx'), 'Alfa'))
      expect(kisa(d)).toEqual([['Alfa', 'Alfa takip.xlsx', 'Alfa durum.xlsx', 'hazir', 'yeni']])
      expect(d.uyarilar).toEqual([
        '“Alfa durum.xlsx” Timeline kutusuna bırakıldı, ama durum düzeninde. Durum dosyalarına alındı.',
        '“Alfa takip.xlsx” Durum kutusuna bırakıldı, ama Timeline düzeninde. Timeline dosyalarına alındı.'
      ])
      expect(d.taninmayan).toEqual([{ ad: 'Bütçe.xlsx', neden: 'duzen' }, { ad: 'Bozuk.xlsx', neden: 'acilamadi' }, { ad: 'Eski.xls', neden: 'acilamadi' }, { ad: 'Not.pdf', neden: 'duzen' }])
      expect(d.dosyaSayisi).toEqual({ timeline: 1, durum: 1 })
      expect((await x.degistir({ tur: 'uyarilariKapat' })).uyarilar).toEqual([])
    })

    it('Aynı dosya iki kez eklenmiyor; açılamayan dosya düzeltilip yeniden bırakılınca alınıyor', async () => {
      const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
      writeFileSync(yol('Beta.xlsx'), 'bozuk')
      await ekle('timeline', t, t, yol('Beta.xlsx'))
      const d = await ekle('durum', t, await durumDosyasi(yol('Beta.xlsx'), ['Beta']))
      expect(kisa(d)).toEqual([['Alfa', 'Alfa.xlsx', null, 'yalnizcaTimeline', 'yeni'], ['Beta', null, 'Beta.xlsx', 'yalnizcaDurum', 'yeni']])
      expect([d.taninmayan, d.uyarilar]).toEqual([[], []])
    })

    it('Klasör: alt klasörlerdeki Excel dosyaları alınıyor; başka dosyalar ve Excel\'in geçici dosyaları sayılmıyor', async () => {
      await timelineDosyasi(yol('proje', 'Alfa.xlsx'), 'Alfa')
      await timelineDosyasi(yol('proje', 'alt', 'Beta.xlsx'), 'Beta')
      writeFileSync(yol('proje', '~$Alfa.xlsx'), 'geçici')
      writeFileSync(yol('proje', 'Not.docx'), 'x')
      const d = await ekle('timeline', yol('proje'))
      expect(d.satirlar.map((s) => s.ad).sort()).toEqual(['Alfa', 'Beta'])
      expect(d.taninmayan).toEqual([])
    })

    it('Klasörde Excel dosyası yoksa bildiriliyor (BT-063); okunamayan alt klasör ötekileri etkilemiyor ve adıyla görünüyor', async () => {
      mkdirSync(yol('bos', 'alt'), { recursive: true })
      writeFileSync(yol('bos', 'Not.docx'), 'x')
      writeFileSync(yol('bos', 'alt', '~$Alfa.xlsx'), 'geçici')
      let d = await ekle('timeline', yol('bos'))
      expect([d.uyarilar, d.satirlar, d.taninmayan]).toEqual([['Klasörde Excel dosyası yok.'], [], []])
      expect((await x.degistir({ tur: 'uyarilariKapat' })).uyarilar).toEqual([])
      await timelineDosyasi(yol('dolu', 'Alfa.xlsx'), 'Alfa')
      mkdirSync(yol('dolu', 'kapali'))
      const asil = AktarimOturumu.prototype as unknown as { klasordekiler: (y: string) => Promise<unknown> }
      const gercek = asil.klasordekiler
      const s = vi.spyOn(asil, 'klasordekiler').mockImplementation(function (this: unknown, y: string) {
        if (y.endsWith('kapali')) rmSync(y, { recursive: true, force: true }) // listelendikten sonra okunamaz oluyor
        return gercek.call(this, y)
      })
      d = await ekle('timeline', yol('dolu'))
      s.mockRestore()
      expect(d.satirlar.map((r) => r.ad)).toEqual(['Alfa'])
      expect([d.uyarilar, d.taninmayan]).toEqual([[], [{ ad: 'kapali', neden: 'acilamadi' }]])
    })

    it('Yanlış kutu: 3 dosyaya kadar tek tek, daha çoksa tek cümle (BT-063)', async () => {
      const D = await Promise.all(['A', 'B', 'C', 'D'].map((a) => durumDosyasi(yol(`${a}.xlsx`), [a])))
      expect((await ekle('timeline', ...D.slice(0, 3))).uyarilar).toHaveLength(3)
      const d = await ekle('timeline', D[3], await timelineDosyasi(yol('T.xlsx'), 'Alfa'))
      expect(d.uyarilar).toEqual(['4 dosya Timeline kutusuna bırakıldı, ama durum düzeninde. Durum dosyalarına alındı.'])
    })

    it('Birden çok sayfalı durum dosyası: her sayfa bir proje; boş sayfa yok sayılıyor, başka düzendeki dolu sayfa bildiriliyor', async () => {
      const y = await durumDosyasi(yol('Durumlar.xlsx'), ['Alfa', 'Beta'])
      await duzenle(y, (k) => {
        k.addWorksheet('Boş')
        k.addWorksheet('Notlar').getCell('B3').value = 'uydurma not'
      })
      const d = await ekle('durum', y)
      expect(kisa(d)).toEqual([['Alfa', null, 'Durumlar.xlsx · Ürün A', 'yalnizcaDurum', 'yeni'], ['Beta', null, 'Durumlar.xlsx · Ürün B', 'yalnizcaDurum', 'yeni']])
      expect([d.dosyaSayisi.durum, d.taninmayan]).toEqual([1, [{ ad: 'Durumlar.xlsx · Notlar', neden: 'duzen' }]])
    })

    it('Ad düzeltme: işaret kalkıyor, "Programda var" yeni ada göre; yeni dosya düzeltilmiş ada göre eşleşiyor, ad korunuyor', async () => {
      ozetler = [ozet('P-0001', 'Gama')]
      let d = await ekle('timeline', await timelineDosyasi(yol('Takip Alfa.xlsx')))
      const k = d.satirlar[0].kimlik
      d = await x.degistir({ tur: 'ad', satir: k, ad: ' GAMA ' })
      expect(kisa(d)[0]).toEqual(['GAMA', 'Takip Alfa.xlsx', null, 'programdaVar', 'atla'])
      d = await x.degistir({ tur: 'ad', satir: k, ad: 'Omega 20 mg' })
      expect(kisa(d)[0]).toEqual(['Omega 20 mg', 'Takip Alfa.xlsx', null, 'yalnizcaTimeline', 'yeni'])
      d = await ekle('durum', await durumDosyasi(yol('O.xlsx'), ['omega 20mg']))
      expect(kisa(d)).toEqual([['Omega 20 mg', 'Takip Alfa.xlsx', 'O.xlsx', 'hazir', 'yeni']])
      expect(d.satirlar[0].kimlik).toBe(k)
      expect((await x.degistir({ tur: 'ad', satir: k, ad: '  ' })).satirlar[0].ad).toBe('Omega 20 mg')
    })

    it('Eşleştirme: "Dosya yok" ayırıyor, dosya kendi satırına geçiyor; ayrılanlar kendiliğinden yeniden eşleşmiyor; listeden seçilince birleşiyor', async () => {
      await ekle('timeline', await timelineDosyasi(yol('A takip.xlsx'), 'Alfa'))
      let d = await ekle('durum', await durumDosyasi(yol('A durum.xlsx'), ['Alfa']))
      const k = d.satirlar[0].kimlik
      d = await x.degistir({ tur: 'dosya', satir: k, taraf: 'durum', dosya: null })
      expect(kisa(d).map((s) => (s as unknown[]).slice(0, 3))).toEqual([['Alfa', 'A takip.xlsx', null], ['Alfa', null, 'A durum.xlsx']])
      d = await ekle('durum', await durumDosyasi(yol('B durum.xlsx'), ['Beta']))
      expect(d.satirlar).toHaveLength(3)
      d = await x.degistir({ tur: 'dosya', satir: k, taraf: 'durum', dosya: satir(d, 'Beta').durum!.kimlik })
      expect(kisa(d).map((s) => (s as unknown[]).slice(0, 4))).toEqual([['Alfa', 'A takip.xlsx', 'B durum.xlsx', 'hazir'], ['Alfa', null, 'A durum.xlsx', 'yalnizcaDurum']])
      // Dosya değiştirilince eskisi kendi satırına geçer
      d = await x.degistir({ tur: 'dosya', satir: k, taraf: 'durum', dosya: d.satirlar[1].durum!.kimlik })
      expect(kisa(d).map((s) => (s as unknown[]).slice(0, 3))).toEqual([['Alfa', 'A takip.xlsx', 'A durum.xlsx'], ['Beta', null, 'B durum.xlsx']])
      // Satırın tek dosyası ayrılamaz
      expect(await x.degistir({ tur: 'dosya', satir: satir(d, 'Beta').kimlik, taraf: 'durum', dosya: null })).toEqual({ ...d, sira: expect.any(Number) })
    })

    it('Yapılacak işlem: aynı adlı tek proje seçili geliyor; adaş ya da farklı adda kullanıcı seçiyor; bir proje iki satırda seçilemiyor', async () => {
      ozetler = [ozet('P-0001', 'Alfa'), ozet('P-0002', 'Beta'), ozet('P-0003', 'beta'), ozet('P-0004', '')]
      let d = await ekle('timeline', await timelineDosyasi(yol('A.xlsx'), 'ALFA'), await timelineDosyasi(yol('B.xlsx'), 'Beta'), await timelineDosyasi(yol('C.xlsx'), 'Gama'))
      expect(kisa(d).map((s) => (s as unknown[]).slice(3))).toEqual([['programdaVar', 'atla'], ['programdaVar', 'atla'], ['yalnizcaTimeline', 'yeni']])
      expect(d.projeler).toEqual([{ kimlik: 'P-0001', ad: 'Alfa · P-0001' }, { kimlik: 'P-0002', ad: 'Beta · P-0002' }, { kimlik: 'P-0003', ad: 'beta · P-0003' }, { kimlik: 'P-0004', ad: 'P-0004' }])
      const [a, b, c] = d.satirlar.map((s) => s.kimlik)
      for (const s of [a, b, c]) d = await x.degistir({ tur: 'islem', satir: s, islem: 'ekle' })
      expect(d.satirlar.map((s) => s.proje)).toEqual(['P-0001', null, null])
      expect(d.onizlenebilir).toBe(false)
      d = await x.degistir({ tur: 'proje', satir: b, proje: 'P-0002' })
      d = await x.degistir({ tur: 'proje', satir: c, proje: 'P-0001' })
      expect(d.satirlar.map((s) => s.projeUyarisi)).toEqual(['Bu proje başka satırda seçili.', undefined, 'Bu proje başka satırda seçili.'])
      expect(d.onizlenebilir).toBe(false)
      d = await x.degistir({ tur: 'proje', satir: c, proje: 'P-0004' })
      expect(d.onizlenebilir).toBe(true)
      for (const s of [a, b, c]) d = await x.degistir({ tur: 'islem', satir: s, islem: 'atla' })
      expect(d.onizlenebilir).toBe(false) // aktarılacak proje yok
    })
  })

  describe('Önizleme (F3-20)', () => {
    const klasorHali = (): Record<string, string> => Object.fromEntries((readdirSync(o.agYolu, { recursive: true }) as string[]).filter((a) => a.endsWith('.dat')).map((a) => [a, readFileSync(join(o.agYolu, a), 'utf8')]))
    const birlikte = async (): Promise<void> => {
      await ekle('timeline', await timelineDosyasi(yol('A.xlsx'), 'Alfa', { fazlalik: true }))
      await ekle('durum', await durumDosyasi(yol('A durum.xlsx'), ['Alfa'], { fazlalik: true }))
    }

    it('Ağa hiçbir şey yazılmıyor; Excel dosyaları değişmiyor (yeni ve var olan proje, cevap, kategori)', async () => {
      await yeniProje(o, 'Beta')
      ozetler = [ozet('P-0001', 'Beta')]
      await birlikte()
      const d = await ekle('timeline', await timelineDosyasi(yol('B.xlsx'), 'Beta'))
      await x.degistir({ tur: 'islem', satir: satir(d, 'Beta').kimlik, islem: 'ekle' })
      const once = klasorHali()
      const excel = readFileSync(yol('A.xlsx'))
      webdav.kur(o.agYolu)
      const p = await onizle()
      expect(p.map((y) => [y.ad, y.okunamadi, y.sorular.length > 0])).toEqual([['Alfa', false, true], ['Beta', false, true]])
      for (const y of p) {
        for (const q of y.sorular) await x.cevapla(y.kimlik, { tur: 'yanit', soru: q.kimlik, yanit: { secenek: q.secenekler.at(-1)!.kimlik, yazi: 'Üretici Z' } })
        await x.cevapla(y.kimlik, { tur: 'kategori', anahtar: y.tedarik[0].anahtar, kategori: 'Kolon' })
        await x.cevapla(y.kimlik, { tur: 'yenidenOku' })
      }
      expect(webdav.islemler.filter((i) => i.islem === 'writeFile' || i.islem === 'mkdir')).toEqual([])
      webdav.kapat()
      expect(klasorHali()).toEqual(once)
      expect(readFileSync(yol('A.xlsx')).equals(excel)).toBe(true)
      expect(oto.bekleyenDegisiklikVar()).toBe(false)
    })

    it('Cevap ve kategori son hale işleniyor; önerilene dönülünce cevap silinmiş sayılıyor', async () => {
      await birlikte()
      let [p] = await onizle()
      expect(p).toMatchObject({ bakildi: false, cevaplandi: false })
      const q = p.sorular[0]
      expect(q.yanit).toEqual({ secenek: q.onerilen, yazi: '' })
      const oteki = q.secenekler.find((s) => s.kimlik !== q.onerilen && s.yazi === undefined)!
      p = (await x.cevapla(p.kimlik, { tur: 'yanit', soru: q.kimlik, yanit: { secenek: oteki.kimlik, yazi: '' } }))!
      expect([p.cevaplandi, p.sorular[0].yanit.secenek, (await x.durum()).cevapVar]).toEqual([true, oteki.kimlik, true])
      p = (await x.cevapla(p.kimlik, { tur: 'yanit', soru: q.kimlik, yanit: { secenek: q.onerilen, yazi: '' } }))!
      expect(p.cevaplandi).toBe(false)
      const bos = p.tedarik.findIndex((t) => t.kategori === null)
      expect(bos).toBeGreaterThanOrEqual(0)
      p = (await x.cevapla(p.kimlik, { tur: 'kategori', anahtar: p.tedarik[bos].anahtar, kategori: 'Reaktif' }))!
      expect([p.cevaplandi, p.tedarik[bos].kategori, p.kategoriler.includes('Reaktif')]).toEqual([true, 'Reaktif', true])
      expect(p.bolumler.find((b) => b.ad === 'Tedarik')!.satirlar).toHaveLength(p.tedarik.length)
      expect(p.yeriOlmayan.length).toBeGreaterThan(0)
    })

    it('Yazı isteyen soru: yazılan üretici adı bilgilere geçiyor, yazı boşken seçenek açık kalıyor', async () => {
      await birlikte()
      let [p] = await onizle()
      const q = p.sorular.find((s) => s.secenekler.some((y) => /retici/.test(y.yazi?.ad ?? '')))!
      const yazili = q.secenekler.find((y) => y.yazi !== undefined)!.kimlik
      const cevapla = async (yazi: string): Promise<void> => void (p = (await x.cevapla(p.kimlik, { tur: 'yanit', soru: q.kimlik, yanit: { secenek: yazili, yazi } }))!)
      const ureticiler = (): string[] => p.bolumler.find((b) => b.ad === 'DMF / CEP')!.satirlar.map((s) => s[0])
      await cevapla('')
      expect(p.sorular.find((s) => s.kimlik === q.kimlik)!.yanit).toEqual({ secenek: yazili, yazi: '' })
      expect(ureticiler()).toContain('Üretici belirtilmemiş')
      await cevapla('Üretici Z')
      expect(ureticiler()).toContain('Üretici Z')
      expect(ureticiler()).not.toContain('Üretici belirtilmemiş')
    })

    it('Dosyalar\'a dönülünce cevaplar duruyor; dosyası, adı, işlemi ya da projesi değişen satırınkiler siliniyor', async () => {
      ozetler = [ozet('P-0001', 'Beta'), ozet('P-0002', 'Gama')]
      await yeniProje(o, 'Beta')
      await yeniProje(o, 'Gama')
      await birlikte()
      const k = (await x.durum()).satirlar[0].kimlik
      const cevapVer = async (): Promise<void> => {
        const [p] = await onizle()
        await x.cevapla(k, { tur: 'bakildi' })
        await x.cevapla(k, { tur: 'kategori', anahtar: p.tedarik[0].anahtar, kategori: 'Kolon' })
      }
      await cevapVer()
      const [p] = await onizle()
      expect([p.cevaplandi, p.bakildi, p.tedarik[0].kategori]).toEqual([true, true, 'Kolon'])
      for (const d of [
        { tur: 'ad', satir: k, ad: 'Alfa 2' },
        { tur: 'islem', satir: k, islem: 'ekle' },
        { tur: 'proje', satir: k, proje: 'P-0001' },
        { tur: 'proje', satir: k, proje: 'P-0002' },
        { tur: 'dosya', satir: k, taraf: 'durum', dosya: null }
      ] as const) {
        const s = await x.degistir(d)
        expect([d.tur, s.cevapVar]).toEqual([d.tur, false])
        if (s.onizlenebilir) {
          await x.degistir({ tur: 'islem', satir: s.satirlar.at(-1)!.kimlik, islem: s.satirlar.at(-1)!.islem })
          await cevapVer()
          expect((await x.durum()).cevapVar).toBe(true)
        }
      }
    })

    it('Var olan proje: adı dosyadaki adla değişmiyor, dolu alan soruluyor; okunamazsa işaretleniyor, yeniden denenince geliyor', async () => {
      await yeniProje(o, 'Beta 5 mg')
      ozetler = [ozet('P-0001', 'Beta 5 mg')]
      const d = await ekle('timeline', await timelineDosyasi(yol('B.xlsx'), 'Beta'))
      const k = d.satirlar[0].kimlik
      await x.degistir({ tur: 'islem', satir: k, islem: 'ekle' })
      await x.degistir({ tur: 'proje', satir: k, proje: 'P-0001' })
      const klasor = join(o.agYolu, 'projeler', 'P-0001')
      cpSync(klasor, join(tmp, 'yedek'), { recursive: true })
      rmSync(klasor, { recursive: true })
      rmSync(o.yerelKok, { recursive: true, force: true })
      let [p] = await onizle()
      expect(p).toMatchObject({ okunamadi: true, sorular: [], bolumler: [] })
      cpSync(join(tmp, 'yedek'), klasor, { recursive: true })
      p = (await x.cevapla(k, { tur: 'yenidenOku' }))!
      expect([p.okunamadi, p.ad]).toEqual([false, 'Beta 5 mg'])
      expect(p.sorular.map((s) => s.baslik)).not.toContain('Genel proje bilgileri · Ürün adı')
      expect(p.bolumler[0].alanlar[0]).toEqual({ ad: 'Ürün adı', deger: 'Beta 5 mg' })
      expect(p.yeriOlmayan).toContainEqual({ ad: 'Ürün Adı', deger: 'Beta' })
    })

    it('Önizleme hazırlanırken satırlar değişmiyor (DEN-172)', async () => {
      await birlikte()
      const k = (await x.durum()).satirlar[0].kimlik
      const is = onizle()
      const d = await x.degistir({ tur: 'ad', satir: k, ad: 'Başka ad' })
      expect(d.satirlar[0].ad).toBe('Alfa')
      const [p] = await is
      expect(p.ad).toBe('Alfa')
      expect((await x.cevapla(k, { tur: 'kategori', anahtar: p.tedarik[0].anahtar, kategori: 'Kolon' }))!.tedarik[0].kategori).toBe('Kolon')
      expect((await x.degistir({ tur: 'ad', satir: k, ad: 'Başka ad' })).satirlar[0].ad).toBe('Başka ad') // yeniden açık
    })

    it('Önizlemedeyken başka bilgisayarda aynı adlı proje açıldı: satır "Atla" olmuyor, cevaplar duruyor; ad değişince yeniden kendiliğinden belirleniyor', async () => {
      await birlikte()
      const [p] = await onizle()
      const kategori = (ad: string) => x.cevapla(p.kimlik, { tur: 'kategori', anahtar: p.tedarik[0].anahtar, kategori: ad })
      await kategori('Kolon')
      ozetler = [ozet('P-0001', 'Alfa')]
      expect(await kategori('Reaktif')).not.toBeNull()
      const d = await x.durum()
      expect([d.satirlar[0].islem, d.satirlar[0].sonuc, d.cevapVar]).toEqual(['yeni', 'programdaVar', true])
      expect((await onizle())[0].tedarik[0].kategori).toBe('Reaktif')
      await x.degistir({ tur: 'ad', satir: p.kimlik, ad: 'Alfa 2' })
      expect((await x.degistir({ tur: 'ad', satir: p.kimlik, ad: 'Alfa' })).satirlar[0].islem).toBe('atla')
    })

    it('Art arda gelen cevaplar geliş sırasıyla işleniyor (proje listesi geç okunsa da)', async () => {
      await birlikte()
      const [p] = await onizle()
      const q = p.sorular.find((s) => s.secenekler.some((y) => /retici/.test(y.yazi?.ad ?? '')))!
      const secenek = q.secenekler.find((y) => y.yazi !== undefined)!.kimlik
      const gecikmeler = [60, 5, 30]
      const bekleyen = new AktarimOturumu(o, oto, async () => (await new Promise((r) => setTimeout(r, gecikmeler.shift() ?? 0)), ozetler))
      Object.assign(x, { ozetler: (bekleyen as unknown as { ozetler: unknown }).ozetler })
      const yanitlar = await Promise.all(['Ü', 'Ür', 'Üre'].map((yazi) => x.cevapla(p.kimlik, { tur: 'yanit', soru: q.kimlik, yanit: { secenek, yazi } })))
      expect(yanitlar[2]!.sorular.find((s) => s.kimlik === q.kimlik)!.yanit.yazi).toBe('Üre')
      expect((await onizle())[0].sorular.find((s) => s.kimlik === q.kimlik)!.yanit.yazi).toBe('Üre')
    })

    it('Seçili proje programdan kalktı: önizleme açılmıyor, cevap kabul edilmiyor; Dosyalar\'ın yeni hali dönüyor', async () => {
      await yeniProje(o, 'Beta')
      ozetler = [ozet('P-0001', 'Beta'), ozet('P-0002', 'Gama')]
      const d = await ekle('timeline', await timelineDosyasi(yol('B.xlsx'), 'Beta'))
      await x.degistir({ tur: 'islem', satir: d.satirlar[0].kimlik, islem: 'ekle' })
      const [p] = await onizle()
      ozetler = [ozet('P-0002', 'Gama')]
      expect(await x.cevapla(p.kimlik, { tur: 'kategori', anahtar: p.tedarik[0].anahtar, kategori: 'Kolon' })).toBeNull()
      const s = await x.onizle()
      expect('durum' in s && [s.durum.onizlenebilir, s.durum.satirlar[0].proje]).toEqual([false, null])
    })

    it('Görevler ortak klasördeki en son şablonla eşleniyor; şablon okunamazsa önizleme açılmıyor', async () => {
      await varsayilanSablonuKur(o.agYolu)
      const v2 = structuredClone(VARSAYILAN_SABLON_V1) as Sablon
      v2.surum = 2
      const [no, adi] = [String(v2.gorevler[4].no), v2.gorevler[4].ad]
      v2.gorevler[4].ad = 'Yeni adlı görev' // şablonda artık bu adla görev yok
      const sablonlar = join(o.agYolu, 'sistem', 'sablonlar')
      await birlikte()
      const adlar = async (): Promise<string[][]> => (await onizle())[0].bolumler.find((b) => b.ad === 'Görevler')!.satirlar.map((s) => s.slice(0, 2))
      expect(await adlar()).toContainEqual([no, adi])
      await kayitYaz(sablonlar, { sema: VERI_SEMA_SURUMU, bolum: 'sablon_v2', n: 1, dayanak: [], tarih: '2026-12-25T09:00:00.000Z', veri: v2, degisenAlanlar: [] })
      expect((await sonSablonuOku(o.agYolu))!.surum).toBe(2)
      expect(await adlar()).not.toContainEqual([no, adi])
      writeFileSync(join(sablonlar, 'sablon_v3_r1_deadbeef.dat'), '{bozuk')
      expect(await x.onizle()).toEqual({ hata: 'SABLON_OKUNAMADI' })
    })
  })
})
