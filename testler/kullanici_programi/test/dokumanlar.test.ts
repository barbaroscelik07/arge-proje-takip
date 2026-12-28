import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriListele, bolumuOku, gecmisiOku, gecmisSatirlari, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU, type DokumanlarVerisi } from '@arge/veri'
import type { DokumanHazirlamaIstegi, KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { agAdresiBul, dokumanAc, dokumanDurumlari, dokumanHazirla, dokumanVazgec, secilenDosya, WEBDAV_SINIRI, webdavAdresi, type DokumanAyari } from '../../../kullanici_programi/src/main/dokumanlar'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'

// F2-42: Dokümanların dosya işlemleri; ağ klasörü ve bilgisayar geçici klasörlerdir. Dosyalar uydurmadır.
const KIMLIK = 'P-0001'
let tmp: string
let o: VeriOrtami
let kaynak: string
const klasor = (): string => join(o.agYolu, 'projeler', KIMLIK, 'dokumanlar')
const listele = (): string[] => readdirSync(klasor()).sort()
const istek = (ek: Partial<DokumanHazirlamaIstegi> = {}): DokumanHazirlamaIstegi => ({ kimlik: KIMLIK, kaynak, saklama: 'kopya', ...ek })
const bakimYaz = (acik: boolean, n = 1, dayanak: string[] = []): Promise<string> =>
  kayitYaz(join(o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: '2026-12-23T09:00:00.000Z', veri: { acik }, degisenAlanlar: [] })

beforeEach(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'arge-dokuman-'))
  o = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel'), simdi: () => new Date() }
  mkdirSync(o.agYolu)
  await klasorYapisiniKur(o.agYolu)
  const y = (await veriIsleyicileri(o).yeniProje!('Ürün')) as { kimlik: string }
  expect(y.kimlik).toBe(KIMLIK)
  kaynak = join(tmp, 'Rapor.docx')
  writeFileSync(kaynak, 'içerik')
})
afterEach(() => {
  sonKayitlariUnut()
  rmSync(tmp, { recursive: true, force: true })
})

describe('projeye kopyalama (F2-42)', () => {
  it('Bitti: aynı adda dosya varsa yeni kopya numara alıyor, var olan dosya değişmiyor; kopya kaynakla aynı', async () => {
    writeFileSync(kaynak, Buffer.alloc(2.5 * 1024 * 1024, 7)) // birkaç parça
    writeFileSync(join(klasor(), 'Rapor.docx'), 'eski')
    expect(await dokumanHazirla(o, istek())).toEqual({ durum: 'hazır', dosya: { ad: 'Rapor (2).docx', saklama: 'kopya', yol: 'Rapor (2).docx' } })
    expect(await dokumanHazirla(o, istek())).toMatchObject({ dosya: { ad: 'Rapor (3).docx' } })
    expect(readFileSync(join(klasor(), 'Rapor.docx'), 'utf8')).toBe('eski')
    expect(readFileSync(join(klasor(), 'Rapor (2).docx')).equals(readFileSync(kaynak))).toBe(true)
  })

  it('Bitti: iki bilgisayar aynı adlı dosyayı aynı anda kopyalıyor → ikisi de duruyor, biri numara alıyor', async () => {
    const digeri = join(tmp, 'b')
    mkdirSync(digeri)
    writeFileSync(join(digeri, 'Rapor.docx'), 'öteki bilgisayarın dosyası')
    const B = { ...o, yerelKok: join(tmp, 'yerel_b') }
    for (let i = 0; i < 20; i++) {
      const [a, b] = await Promise.all([dokumanHazirla(o, istek()), dokumanHazirla(B, istek({ kaynak: join(digeri, 'Rapor.docx') }))])
      if (a.durum !== 'hazır' || b.durum !== 'hazır') throw new Error('hazır değil')
      expect(a.dosya.yol).not.toBe(b.dosya.yol)
      expect(readFileSync(join(klasor(), a.dosya.yol), 'utf8')).toBe('içerik')
      expect(readFileSync(join(klasor(), b.dosya.yol), 'utf8')).toBe('öteki bilgisayarın dosyası')
    }
    expect(listele()).toHaveLength(40)
  })

  it('Bitti: kopyalama yarıda kesilince (ağ koptu, disk doldu, dosya türü kabul edilmedi) yarım dosya siliniyor, uyarı dönüyor', async () => {
    writeFileSync(kaynak, Buffer.alloc(3 * 1024 * 1024, 7))
    let parca = 0
    const kesilen = (hata: string): DokumanAyari => ({
      parcaYaz: async (d, p) => {
        if (++parca % 2 === 0) throw Object.assign(new Error(hata), { code: hata })
        await d.writeFile(p)
      }
    })
    for (const hata of ['EIO', 'ENOSPC', 'EACCES']) {
      expect(await dokumanHazirla(o, istek(), kesilen(hata))).toEqual({ durum: 'kopyalanamadı', hata })
      expect(listele()).toEqual([])
    }
  })

  it('Bitti: kopyanın boyutu kaynakla aynı değilse listeye girmiyor', async () => {
    const eksikYazan: DokumanAyari = { parcaYaz: (d, p) => d.writeFile(p.subarray(0, 2)) }
    expect(await dokumanHazirla(o, istek(), eksikYazan)).toEqual({ durum: 'kopyalanamadı', hata: 'BOYUT_FARKLI' })
    expect(listele()).toEqual([])
  })

  it('"Vazgeç" kopyalamayı durduruyor, yarım dosya siliniyor', async () => {
    writeFileSync(kaynak, Buffer.alloc(3 * 1024 * 1024, 7))
    const ayar: DokumanAyari = {
      parcaYaz: async (d, p) => {
        await d.writeFile(p)
        dokumanVazgec(o)
      }
    }
    expect(await dokumanHazirla(o, istek(), ayar)).toEqual({ durum: 'vazgeçildi' })
    expect(listele()).toEqual([])
    expect(await dokumanHazirla(o, istek())).toMatchObject({ durum: 'hazır' }) // sonraki kopyalama etkilenmiyor
  })

  // RET 1 (DEN-138): "Vazgeç" isteğin başından yanıt dönene kadar geçerlidir.
  it('"Vazgeç" istekten hemen sonra, ön denetimler sürerken: dosya hiç oluşmuyor; bağlantıda da "vazgeçildi"', async () => {
    writeFileSync(kaynak, Buffer.alloc(5 * 1024 * 1024, 7))
    const parcaYaz = vi.fn(async () => undefined)
    for (const ek of [{}, { saklama: 'bağlantı', kaynak: '\\\\sunucu\\arge\\Rapor.docx' }] as const) {
      const suren = dokumanHazirla(o, istek(ek), { parcaYaz })
      dokumanVazgec(o)
      expect(await suren).toEqual({ durum: 'vazgeçildi' })
    }
    expect(parcaYaz).not.toHaveBeenCalled()
    expect(listele()).toEqual([])
  })

  it('"Vazgeç" herhangi bir anda: ya "vazgeçildi" dönüyor ve klasörde dosya kalmıyor ya da yanıt önce dönmüş oluyor', async () => {
    writeFileSync(kaynak, Buffer.alloc(3 * 1024 * 1024, 7))
    let vazgecilen = 0
    for (let ms = 0; ms < 40; ms++) {
      let bitti = false
      const suren = dokumanHazirla(o, istek()).then((s) => ((bitti = true), s))
      await new Promise((r) => setTimeout(r, ms / 2))
      const once = bitti
      dokumanVazgec(o)
      const s = await suren
      if (!once) {
        expect(s).toEqual({ durum: 'vazgeçildi' })
        vazgecilen++
      } else if (s.durum === 'hazır') rmSync(join(klasor(), s.dosya.yol))
      expect(listele()).toEqual([])
    }
    expect(vazgecilen).toBeGreaterThan(0)
  })

  it('"Vazgeç" son boyut denetimi sırasında: kopya siliniyor', async () => {
    // Son parça yazıldı; "Vazgeç" dosya kapanırken gelir (kapanıştan sonra yalnızca boyut denetimi kalır).
    const ayar: DokumanAyari = {
      parcaYaz: async (d, p) => {
        await d.writeFile(p)
        const kapat = d.close.bind(d)
        d.close = async () => {
          await kapat()
          queueMicrotask(() => dokumanVazgec(o))
        }
      }
    }
    expect(await dokumanHazirla(o, istek(), ayar)).toEqual({ durum: 'vazgeçildi' })
    expect(listele()).toEqual([])
  })

  it('Bitti: bakım açıkken ve ağ yokken eklenmiyor, uyarı dönüyor; hiçbir dosya oluşmuyor', async () => {
    const b = await bakimYaz(true)
    expect(await dokumanHazirla(o, istek())).toEqual({ durum: 'bakım modu' })
    expect(await dokumanHazirla(o, istek({ saklama: 'bağlantı', kaynak: '\\\\sunucu\\arge\\Rapor.docx' }))).toEqual({ durum: 'bakım modu' })
    await bakimYaz(false, 2, [b])
    expect(listele()).toEqual([])
    renameSync(o.agYolu, `${o.agYolu}_x`)
    expect(await dokumanHazirla(o, istek())).toMatchObject({ durum: 'ağ yok' })
    expect(existsSync(o.agYolu)).toBe(false)
  })

  it('kaynak okunamıyorsa kopyalanmıyor; çalıştırılabilir dosya, klasör ve geçersiz proje kabul edilmiyor', async () => {
    expect(await dokumanHazirla(o, istek({ kaynak: join(tmp, 'yok.docx') }))).toEqual({ durum: 'kopyalanamadı', hata: 'ENOENT' })
    for (const saklama of ['kopya', 'bağlantı'] as const) expect(await dokumanHazirla(o, istek({ kaynak: '\\\\s\\p\\Kur.EXE', saklama }))).toEqual({ durum: 'eklenemez', neden: 'CALISTIRILABILIR' })
    for (const ek of [{ kimlik: '../sistem' }, { kaynak: '' }, { saklama: 'x' as 'kopya' }]) expect(await dokumanHazirla(o, istek(ek))).toEqual({ durum: 'eklenemez', neden: 'GECERSIZ_ISTEK' })
    expect(await dokumanHazirla(o, istek({ kaynak: tmp }))).toMatchObject({ durum: expect.stringMatching(/eklenemez|kopyalanamadı/) })
    expect(listele()).toEqual([])
  })
})

describe('ağdaki dosyaya bağlantı (F2-42)', () => {
  const surucu: DokumanAyari = {
    gercekYol: async (y) => {
      if (y.startsWith('Z:\\')) return y.replace('Z:', '\\\\sunucu\\arge')
      if (y.startsWith('C:\\')) return y
      throw Object.assign(new Error('yok'), { code: 'ENOENT' })
    },
    dosyaMi: async (y) => !y.includes('silinmis')
  }

  it('Bitti: bilgisayardaki dosyaya bağlantı kabul edilmiyor; harfli ağ sürücüsünde tam ağ adresi saklanıyor, adres bulunamazsa bağlantı kurulmuyor', async () => {
    const bag = (yol: string) => dokumanHazirla(o, istek({ kaynak: yol, saklama: 'bağlantı' }), surucu)
    expect(await bag('C:\\Belgeler\\Rapor.docx')).toEqual({ durum: 'eklenemez', neden: 'YEREL_DOSYA' })
    expect(await bag('Z:\\Proje\\Rapor.docx')).toEqual({ durum: 'hazır', dosya: { ad: 'Rapor.docx', saklama: 'bağlantı', yol: '\\\\sunucu\\arge\\Proje\\Rapor.docx' } })
    expect(await bag('\\\\sunucu\\arge\\Rapor.docx')).toMatchObject({ dosya: { yol: '\\\\sunucu\\arge\\Rapor.docx' } })
    for (const yol of ['Y:\\Rapor.docx', 'Z:\\silinmis.docx']) expect(await bag(yol)).toEqual({ durum: 'eklenemez', neden: 'ADRES_BULUNAMADI' })
    expect(listele()).toEqual([]) // bağlantıda kopya oluşmaz
    expect(await secilenDosya('C:\\Belgeler\\Rapor.docx', o.agYolu, surucu)).toEqual({ yol: 'C:\\Belgeler\\Rapor.docx', ad: 'Rapor.docx', agda: false, eklenemez: false })
    expect(await secilenDosya('Z:\\Kur.exe', o.agYolu, surucu)).toMatchObject({ agda: true, eklenemez: true })
  })

  // Gerçek harfli ağ sürücüsü yalnızca Windows'ta denenebilir; sürücü bağlanamazsa (ör. yetki yok) deneme atlanır.
  it.skipIf(process.platform !== 'win32')('Windows: harfli ağ sürücüsündeki dosyanın tam ağ adresi bulunuyor; bilgisayardaki dosya yerel sayılıyor', async (t) => {
    expect(await agAdresiBul(kaynak)).toEqual({ neden: 'YEREL_DOSYA' })
    const surucuAdi = 'Q:'
    try {
      execFileSync('net', ['use', surucuAdi, `\\\\localhost\\${kaynak[0]}$`], { stdio: 'ignore', timeout: 15_000 })
    } catch {
      return t.skip()
    }
    try {
      expect(await agAdresiBul(`${surucuAdi}${kaynak.slice(2)}`)).toEqual({ yol: expect.stringMatching(/^\\\\localhost\\[A-Za-z]\$\\.*Rapor\.docx$/i) })
    } finally {
      execFileSync('net', ['use', surucuAdi, '/delete', '/y'], { stdio: 'ignore', timeout: 15_000 })
    }
  }, 40_000)
})

describe('dosyanın durumu ve açılması (F2-42)', () => {
  it('Bitti: dosya yerinde yoksa "bulunamadı"; ağa ulaşılamıyorsa bu sonuç verilmiyor', async () => {
    writeFileSync(join(klasor(), 'Var.docx'), 'x')
    const liste = [
      { kimlik: 'a', saklama: 'kopya', yol: 'Var.docx' },
      { kimlik: 'b', saklama: 'kopya', yol: 'Yok.docx' },
      { kimlik: 'c', saklama: 'kopya', yol: '..\\..\\x.docx' }
    ] as const
    expect(await dokumanDurumlari(o, KIMLIK, liste)).toEqual({ a: 'var', b: 'bulunamadı', c: 'bulunamadı' })
    rmSync(klasor(), { recursive: true }) // klasör elle silinmiş, ağ var
    expect(await dokumanDurumlari(o, KIMLIK, liste.slice(0, 1))).toEqual({ a: 'bulunamadı' })
    renameSync(o.agYolu, `${o.agYolu}_x`) // ağ koptu
    expect(await dokumanDurumlari(o, KIMLIK, liste.slice(0, 2))).toEqual({ a: 'bilinmiyor', b: 'bilinmiyor' })
  })

  it('varsayılan programla açılıyor; çalıştırılabilir dosya, bulunamayan dosya ve klasör dışına çıkan ad açılmıyor', async () => {
    writeFileSync(join(klasor(), 'Var.docx'), 'x')
    writeFileSync(join(klasor(), 'Kur.exe'), 'x')
    const ac = vi.fn(async () => '')
    const dene = (yol: string) => dokumanAc(o, KIMLIK, { saklama: 'kopya', yol }, { ac, tarayicidaAc: async () => expect.unreachable() })
    expect(await dene('Var.docx')).toEqual({ durum: 'açıldı' })
    expect(ac.mock.calls).toEqual([[join(klasor(), 'Var.docx')]])
    expect(await dene('Kur.exe')).toEqual({ durum: 'açılamaz' })
    expect(await dene('Yok.docx')).toEqual({ durum: 'bulunamadı' })
    expect(await dene('../../x.docx')).toEqual({ durum: 'bulunamadı' })
    expect(ac).toHaveBeenCalledTimes(1)
    ac.mockResolvedValueOnce('program yok')
    expect(await dene('Var.docx')).toEqual({ durum: 'açılamadı' })
    renameSync(o.agYolu, `${o.agYolu}_x`)
    expect(await dene('Var.docx')).toEqual({ durum: 'ağ yok' })
  })
})

// Sunucu ve klasör adları uydurmadır.
describe('WebDAV klasöründeki büyük dosya (F3-31a)', () => {
  it.each([
    ['\\\\ornek\\DavWWWRoot\\Ar Ge\\Ölçüm (2) %5 #1.zip', { adres: 'http://ornek/Ar%20Ge/%C3%96l%C3%A7%C3%BCm%20(2)%20%255%20%231.zip' }],
    ['\\\\ornek.test@SSL\\davwwwroot\\a\\b.zip', { adres: 'https://ornek.test/a/b.zip' }],
    ['\\\\ornek@8080\\DavWWWRoot\\b.zip', { adres: 'http://ornek:8080/b.zip' }],
    ['\\\\ornek@SSL@8443\\ortak\\b.zip', { adres: 'https://ornek:8443/ortak/b.zip' }],
    ['\\\\ornek\\ortak\\b.zip', 'webdav değil'],
    ['\\\\ornek@x@y\\DavWWWRoot\\b.zip', 'hesaplanamadı'],
    ['\\\\or nek\\DavWWWRoot\\b.zip', 'hesaplanamadı'],
    ['Z:\\b.zip', 'hesaplanamadı'],
    ['', 'hesaplanamadı']
  ])('Bitti: adres ağ yolundan hesaplanıyor: %s', (yol, sonuc) => {
    expect(webdavAdresi(yol)).toEqual(sonuc)
  })

  const KOK = '\\\\ornek\\DavWWWRoot\\ARGE'
  // Geçici klasördeki dosya, ortak klasörün WebDAV'daki yerindeymiş gibi
  const webdavda = (boyut: number, kok = KOK): DokumanAyari => ({ boyut: async () => boyut, gercekYol: async (y) => `${kok}\\${basename(y)}` })
  const deneme = async (ayar: DokumanAyari, acHatasi = '', tarayiciHatasi = false) => {
    writeFileSync(join(klasor(), 'Ölçüm.zip'), 'x')
    const [ac, tarayicidaAc] = [vi.fn(async () => acHatasi), vi.fn(async () => (tarayiciHatasi ? Promise.reject(new Error('yok')) : undefined))]
    const s = await dokumanAc(o, KIMLIK, { saklama: 'kopya', yol: 'Ölçüm.zip' }, { ac, tarayicidaAc }, ayar)
    return [s.durum, ac.mock.calls.length, ...(tarayicidaAc.mock.calls as unknown[][]).flat()]
  }

  it('Bitti: sınırın üstündeki dosya tarayıcıya veriliyor, sınırdaki ve altındaki olağan yolla açılıyor', async () => {
    expect(await deneme(webdavda(WEBDAV_SINIRI + 1))).toEqual(['açıldı', 0, 'http://ornek/ARGE/%C3%96l%C3%A7%C3%BCm.zip'])
    expect(await deneme(webdavda(WEBDAV_SINIRI))).toEqual(['açıldı', 1])
    expect(await deneme(webdavda(WEBDAV_SINIRI), 'açılamadı')).toEqual(['açılamadı', 1])
    expect(await deneme(webdavda(WEBDAV_SINIRI + 1), '', true)).toEqual(['büyük dosya', 0, expect.any(String)])
  })

  it('Bitti: adres hesaplanamıyorsa olağan yolla deneniyor, açılamazsa 50 MB nedeni bildiriliyor; öteki ağ klasöründe her boyut olağan yolla', async () => {
    const adressiz: DokumanAyari = { boyut: async () => WEBDAV_SINIRI + 1, gercekYol: () => Promise.reject(new Error('yok')) }
    expect(await deneme(adressiz)).toEqual(['açıldı', 1])
    expect(await deneme(adressiz, 'açılamadı')).toEqual(['büyük dosya', 1])
    expect(await deneme(webdavda(WEBDAV_SINIRI + 1, '\\\\ornek\\ortak'), 'açılamadı')).toEqual(['açılamadı', 1])
    expect(await deneme({ ...webdavda(0), boyut: () => Promise.reject(new Error('okunamadı')) })).toEqual(['açıldı', 1])
  })

  it('Seçilen dosya: sınırın üstündeyse ve konacağı yer WebDAV ise bildiriliyor (kopya ve bağlantı ayrı)', async () => {
    const buyuk = async (yol: string, agYolu: string, boyut = WEBDAV_SINIRI + 1) => (await secilenDosya(yol, agYolu, { boyut: async () => boyut, dosyaMi: async () => true, gercekYol: async (y) => (y.startsWith('Z:') ? y.replace('Z:', KOK) : y) })).buyuk
    expect(await buyuk('C:\\a.zip', '\\\\ornek\\DavWWWRoot')).toEqual({ kopya: true })
    expect(await buyuk('Z:\\a.zip', 'Z:\\takip')).toEqual({ kopya: true, bağlantı: true })
    expect(await buyuk('Z:\\a.zip', '\\\\ornek\\ortak')).toEqual({ bağlantı: true })
    expect(await buyuk('\\\\ornek\\ortak\\a.zip', KOK)).toEqual({ kopya: true })
    expect(await buyuk('C:\\a.zip', KOK, WEBDAV_SINIRI)).toBeUndefined()
  })
})

describe('liste kaydı (F2-42; D13)', () => {
  // Ekranın yaptığı gibi: dosya hazırlanır, sonra listeye kaydedilir.
  function program(gecikme = 20) {
    const izleyici = new ProgramDurumuIzleyici(o, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(o, izleyici), gecikme, yenidenDeneme: 50 })
    const i = veriIsleyicileri(o, undefined, izleyici, oto)
    const kart = async (): Promise<ProjeKartiVerisi> => (await i.projeKarti!(KIMLIK)) as ProjeKartiVerisi
    const yap = async (islem: KartIslemi) => (await i.bilgiDegistir!({ kimlik: KIMLIK, dosyalar: (await kart()).dosyalar, islem })) as { durum: string; eklenen?: string }
    const ekle = async (gorev: string | null = null) => {
      const h = await dokumanHazirla(o, istek())
      if (h.durum !== 'hazır') throw new Error(h.durum)
      return yap({ tur: 'dokumanEkle', dokuman: { ...h.dosya, gorev, aciklama: null } })
    }
    return { izleyici, oto, kart, yap, ekle, kapat: () => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: oto, ortam: o }), o.yerelKok, 3000) }
  }
  const proje = (): string => join(o.agYolu, 'projeler', KIMLIK)
  const agdaki = async (): Promise<string[]> => Object.values(((await bolumuOku(proje(), 'dokumanlar')).esas!.kayit.veri as DokumanlarVerisi).dokumanlar).map((d) => d.ad)
  const bekle = (kosul: () => Promise<void>): Promise<void> => vi.waitFor(kosul, { timeout: 5000, interval: 30 })

  it('Bitti: listeden kaldırınca yalnızca kayıt çıkıyor, dosya duruyor; ekleme ve kaldırma geçmişte birer kez', async () => {
    const p = program()
    const { eklenen } = await p.ekle('17')
    await bekle(async () => expect(await agdaki()).toEqual(['Rapor.docx']))
    expect((await p.kart()).dokumanlar).toMatchObject([{ kimlik: eklenen, ad: 'Rapor.docx', gorev: '17' }])
    await p.yap({ tur: 'dokumanKaldir', dokuman: eklenen! })
    await bekle(async () => expect(await agdaki()).toEqual([]))
    expect(listele()).toEqual(['Rapor.docx'])
    const yil = new Date().getFullYear()
    await bekle(async () => expect(gecmisSatirlari(await gecmisiOku(proje(), yil)).map((s) => [s.tur, s.sekme, s.alan, s.onceki, s.yeni])).toEqual([['eklendi', 'Dokümanlar', 'Doküman', '', 'Rapor.docx'], ['silindi', 'Dokümanlar', 'Doküman', 'Rapor.docx', '']]))
  })

  it('(1)(2) kopyalama sürerken program kapanıyor: kopyalama duruyor, yarım dosya siliniyor, listeye girmiyor', async () => {
    const p = program()
    writeFileSync(kaynak, Buffer.alloc(5 * 1024 * 1024, 7))
    let basladi = false
    const suren = dokumanHazirla(o, istek(), {
      parcaYaz: async (d, parca) => {
        basladi = true
        await new Promise((r) => setTimeout(r, 40))
        await d.writeFile(parca)
      }
    })
    await bekle(async () => expect(basladi).toBe(true))
    await p.kapat() // kapanış kopyalamanın durmasını bekler
    expect(listele()).toEqual([])
    expect(await suren).toEqual({ durum: 'vazgeçildi' })
    expect(await dokumanHazirla(o, istek())).toEqual({ durum: 'vazgeçildi' }) // kapanış başladı: yeni kopyalama yok
    expect(await agdaki()).toEqual([])
  })

  it('(1) kopya bitti, listeye eklendi, kaydı yazılmadan program kapandı: kayıt geçmişiyle bekliyor, açılınca ağa geçiyor', async () => {
    const p = program(60_000)
    await p.ekle()
    await p.kapat()
    const { bekleyenler } = await bekleyenleriListele(join(o.yerelKok, 'bekleyen'))
    expect(bekleyenler.map((b) => [b.kayit.bolum, b.ekler?.length])).toEqual([['dokumanlar', 1]])
    sonKayitlariUnut() // program yeniden açıldı
    await new ProgramDurumuIzleyici(o, 'hazır').denetle()
    expect(await agdaki()).toEqual(['Rapor.docx'])
  })

  it('(5) kopya bittikten sonra bakım açıldı: kayıt ağa yazılmıyor, bakım bitince yazılıyor', async () => {
    const p = program()
    const h = await dokumanHazirla(o, istek())
    if (h.durum !== 'hazır') throw new Error(h.durum)
    const b = await bakimYaz(true)
    await p.yap({ tur: 'dokumanEkle', dokuman: { ...h.dosya, gorev: null, aciklama: null } })
    await new Promise((r) => setTimeout(r, 200))
    expect(await agdaki()).toEqual([])
    expect((await p.kart()).dokumanlar).toHaveLength(1) // ekranda duruyor
    await bakimYaz(false, 2, [b])
    await bekle(async () => expect(await agdaki()).toEqual(['Rapor.docx']))
  })

  it('(6) iki bilgisayar birbirinin kaydını görmeden doküman ekliyor: ikisi de listede, soru yok', async () => {
    const A = program()
    const kart = await A.kart()
    const B: VeriOrtami = { ...o, yerelKok: join(tmp, 'yerel_b') }
    const otoB = new OtomatikKayit({ ...izlenenKayit(B), gecikme: 20 })
    const iB = veriIsleyicileri(B, undefined, undefined, otoB)
    await A.ekle()
    const h = await dokumanHazirla(B, istek())
    if (h.durum !== 'hazır') throw new Error(h.durum)
    await iB.bilgiDegistir!({ kimlik: KIMLIK, dosyalar: kart.dosyalar, islem: { tur: 'dokumanEkle', dokuman: { ...h.dosya, gorev: null, aciklama: null } } })
    await bekle(async () => expect((await bolumuOku(proje(), 'dokumanlar')).kayitlar.size).toBe(3))
    expect(await iB.cakismalar!(KIMLIK)).toEqual([])
    expect((await agdaki()).sort()).toEqual(['Rapor (2).docx', 'Rapor.docx'])
    expect(statSync(join(klasor(), 'Rapor (2).docx')).size).toBeGreaterThan(0)
  })
})
