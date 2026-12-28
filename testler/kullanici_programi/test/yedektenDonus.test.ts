import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekleyenleriListele, bilgiAlaniDegeri, bolumuOku, yedekAl } from '@arge/veri'
import { KOPRU_KANALLARI, type ArgeKopru, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { sonKayitlariUnut, yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { webdav } from '../../veri/test/yardimci/webdav'

// F5-32: Yedekten elle dönüş (docs/YEDEKTEN_DONUS.md; TASARIM.md "Günlük yedek" 6; YOL_HARITASI.md F5-P2 tablosu). Belgedeki adımlar
// uydurma verili klasörde dosya işlemleriyle yapılır; sonra program açılır.
let tmp = ''
let ag = ''
let acik: { k: Kurulum; kok: string }[] = []
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), 'arge-donus-'))
  ag = join(tmp, 'ag')
})
afterEach(async () => {
  webdav.kapat()
  for (const { k, kok } of acik) await kapanistaKaydet(Promise.resolve(k), kok, 3000)
  acik = []
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

async function ac(ad = 'A', yol = ag) {
  sonKayitlariUnut() // program yeni açıldı
  oturumdaYazilanlariUnut()
  const kok = join(tmp, ad)
  const m = new Map<string, (...a: unknown[]) => unknown>()
  const k = await kopruyuKur({ handle: (kanal, f) => void m.set(kanal, f as never) }, Promise.resolve({ durum: 'hazır', agYolu: yol, soruldu: false }), kok, { ozetlerDegisti: () => undefined })
  acik.push({ k, kok })
  const arge = Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([x, kanal]) => [x, async (...a: unknown[]) => structuredClone(await m.get(kanal)!({}, ...structuredClone(a)))])) as unknown as ArgeKopru
  const kart = async (kimlik = 'P-0001'): Promise<ProjeKartiVerisi> => (await arge.projeKarti(kimlik)) as ProjeKartiVerisi
  return {
    k,
    kok,
    arge,
    doz: async (kimlik?: string): Promise<unknown> => bilgiAlaniDegeri((await kart(kimlik)).dosyalar.genel.veri, 'genel', 'doz'),
    dozYaz: async (deger: string, kimlik = 'P-0001', alan = 'doz'): Promise<void> => {
      expect(await arge.bilgiDegistir({ kimlik, dosyalar: (await kart(kimlik)).dosyalar, islem: { tur: 'deger', bolum: 'genel', alan, deger } })).toMatchObject({ durum: 'alındı' })
      await k.otomatik!.hemenKaydet(kimlik, 'genel')
    },
    // Programın açılışta arkada yaptıkları: bekleyenleri gönderme, özetleri yenileme ve denetleme
    acilis: async (): Promise<void> => {
      await k.izleyici.denetle()
      await k.okuyucu!.yenile()
      await k.okuyucu!.acilisDenetimi()
    },
    liste: async (): Promise<unknown[]> => (await arge.ozetler()).map((s) => (s.ozet as { urun_adi: string }).urun_adi),
    kapat: async (): Promise<void> => {
      acik = acik.filter((x) => x.k !== k)
      await kapanistaKaydet(Promise.resolve(k), kok, 3000)
    }
  }
}
const agdakiDoz = async (kimlik = 'P-0001', kok = ag): Promise<unknown> => bilgiAlaniDegeri((await bolumuOku(join(kok, 'projeler', kimlik), 'genel')).esas!.kayit.veri, 'genel', 'doz')
const dosyalar = (klasor: string): Record<string, string> => Object.fromEntries(readdirSync(klasor, { recursive: true, withFileTypes: true }).filter((d) => d.isFile()).map((d) => [join(d.parentPath, d.name).slice(klasor.length + 1), readFileSync(join(d.parentPath, d.name), 'latin1')]).sort())
// Zip'ler Windows'taki "Tümünü ayıkla" gibi, programdan bağımsız bir araçla açılır.
function ayikla(hedef: string, kaynak: string): void {
  mkdirSync(hedef, { recursive: true })
  for (const ad of readdirSync(join(kaynak, 'yedekler')).filter((x) => x.endsWith('.zip')).sort())
    execFileSync(...((process.platform === 'win32' ? ['tar', ['-xf', join(kaynak, 'yedekler', ad), '-C', hedef]] : ['unzip', ['-qo', join(kaynak, 'yedekler', ad), '-d', hedef]]) as [string, string[]]))
}

// Yedek günü: P-0001 "1 mg", P-0002 "10 mg", P-0001'in bir dokümanı. Yedekten sonra A, P-0001'i "2 mg", P-0002'yi "20 mg" yaptı.
async function yedekVeSonrasi(parcaSiniri?: number): Promise<void> {
  mkdirSync(ag)
  await yeniProje({ agYolu: ag, yerelKok: join(tmp, 'kuran') }, 'Ürün Bir')
  await yeniProje({ agYolu: ag, yerelKok: join(tmp, 'kuran') }, 'Ürün İki')
  const a = await ac()
  await a.dozYaz('1 mg')
  await a.dozYaz('10 mg', 'P-0002')
  await a.acilis()
  writeFileSync(join(ag, 'projeler', 'P-0001', 'dokumanlar', 'rapor.pdf'), 'uydurma')
  expect(await yedekAl(ag, { simdi: new Date(), parcaSiniri })).toMatchObject({ durum: 'tamamlandı' })
  await a.dozYaz('2 mg')
  await a.dozYaz('20 mg', 'P-0002')
  await a.acilis()
  expect([await a.doz(), await a.doz('P-0002')]).toEqual(['2 mg', '20 mg'])
  await a.kapat()
}
// Belge, A: bütün klasör
function butunKlasorAyniYere(): void {
  renameSync(ag, `${ag}_eski`)
  ayikla(ag, `${ag}_eski`)
  for (const p of readdirSync(join(`${ag}_eski`, 'projeler'))) cpSync(join(`${ag}_eski`, 'projeler', p, 'dokumanlar'), join(ag, 'projeler', p, 'dokumanlar'), { recursive: true })
}
// Belge, B: tek proje
function tekProje(kimlik = 'P-0001'): void {
  ayikla(join(tmp, 'ayiklanan'), ag)
  renameSync(join(ag, 'projeler', kimlik), join(tmp, 'eski_proje'))
  cpSync(join(tmp, 'ayiklanan', 'projeler', kimlik), join(ag, 'projeler', kimlik), { recursive: true })
  cpSync(join(tmp, 'eski_proje', 'dokumanlar'), join(ag, 'projeler', kimlik, 'dokumanlar'), { recursive: true })
}

describe('yedekten elle dönüş (F5-32)', { timeout: 60_000 }, () => {
  it.each([['tek zip', undefined], ['birden çok parça', 6000]])('Bitti: yedek yeni, boş klasöre açıldı (%s): aynı ve yeni bilgisayarda bütün projeler yedek günündeki haliyle; yazmaya devam ediliyor', async (_ad, parcaSiniri) => {
    await yedekVeSonrasi(parcaSiniri)
    const zipler = readdirSync(join(ag, 'yedekler')).filter((x) => x.endsWith('.zip'))
    expect(parcaSiniri === undefined ? zipler.length === 1 : zipler.length > 1).toBe(true)
    butunKlasorAyniYere()
    expect(readdirSync(ag)).toEqual(expect.arrayContaining(['ozetler', 'projeler', 'sistem']))
    for (const ad of ['A', 'yeni bilgisayar']) {
      const a = await ac(ad)
      await a.acilis()
      expect([ad, await a.liste(), await a.doz(), await a.doz('P-0002')]).toEqual([ad, ['Ürün Bir', 'Ürün İki'], '1 mg', '10 mg'])
      expect([await a.arge.cakismalar('P-0001'), a.k.izleyici.durum()]).toMatchObject([[], { bekleyenProjeler: [], bozukDosyaOlanProjeler: [], ayrilanSayisi: 0 }])
      await a.kapat()
    }
    expect([existsSync(join(tmp, 'A', 'onceki_klasorler')), existsSync(join(ag, 'projeler', 'P-0001', 'dokumanlar', 'rapor.pdf'))]).toEqual([false, true])
    const a = await ac()
    await a.dozYaz('3 mg')
    await a.kapat()
    expect([await agdakiDoz(), await agdakiDoz('P-0002')]).toEqual(['3 mg', '10 mg'])
  })

  it('Bitti: yedek başka bir yola açıldı, program o klasöre bağlandı: aynı ortak klasör sayılıyor, projeler yedek günündeki haliyle', async () => {
    await yedekVeSonrasi()
    const yeniYol = join(tmp, 'yeni_yol')
    ayikla(yeniYol, ag)
    rmSync(ag, { recursive: true })
    const a = await ac('A', yeniYol)
    await a.acilis()
    expect([await a.liste(), await a.doz(), a.k.izleyici.durum().ayrilanSayisi]).toEqual([['Ürün Bir', 'Ürün İki'], '1 mg', 0])
  })

  it('Bitti: tek proje geri kondu: öteki proje ve sistem aynı; liste yeni haliyle; özet yenilenince günlük yedek yine alınıyor (DEN-195)', async () => {
    await yedekVeSonrasi()
    const once = dosyalar(ag)
    tekProje()
    // Özet, geri konan kayıtlardan daha yenisini gösteriyor: yedek henüz alınmıyor
    expect(await yedekAl(ag, { simdi: new Date() })).toEqual({ durum: 'alınamadı', hata: 'EKSIK_LISTE' })
    const a = await ac()
    await a.acilis()
    expect([await a.doz(), await a.doz('P-0002'), await a.liste()]).toEqual(['1 mg', '20 mg', ['Ürün Bir', 'Ürün İki']])
    expect(await yedekAl(ag, { simdi: new Date() })).toMatchObject({ durum: 'tamamlandı' })
    await a.kapat()
    const oteki = (d: Record<string, string>): unknown => Object.entries(d).filter(([y]) => /P-0002|^sistem/.test(y))
    expect(oteki(dosyalar(ag))).toEqual(oteki(once))
  })

  it('Bitti: bilgisayardaki kopya geri konandan yeni: ekran ortak klasördekini gösteriyor, kopya ağa yazılmıyor', async () => {
    await yedekVeSonrasi()
    tekProje()
    const konan = dosyalar(join(ag, 'projeler', 'P-0001'))
    const a = await ac()
    const kart = (await a.arge.projeKarti('P-0001')) as ProjeKartiVerisi
    expect(bilgiAlaniDegeri(kart.dosyalar.genel.veri, 'genel', 'doz')).toBe('1 mg')
    await a.acilis()
    await a.kapat()
    expect(dosyalar(join(ag, 'projeler', 'P-0001'))).toEqual(konan)
  })

  // Yedekten sonra, geri dönüşten önce ağ yokken yapılıp bekleyen değişiklik
  async function bekleyenle(alan: string, deger: string): Promise<void> {
    await yedekVeSonrasi()
    const b = await ac()
    await b.doz()
    webdav.kur(ag, { hata: () => 'ENETUNREACH' })
    await b.dozYaz(deger, 'P-0001', alan)
    await b.kapat()
    webdav.kapat()
    expect((await bekleyenleriListele(join(tmp, 'A', 'bekleyen'))).bekleyenler.length).toBeGreaterThan(0)
  }

  it.each([['bütün klasör', butunKlasorAyniYere], ['tek proje', tekProje]])('Bitti: geri dönüşten önceki bekleyen değişiklik (%s): kaybolmuyor, farklı değer soruluyor; seçilen değer kalıyor', async (_ad, don) => {
    await bekleyenle('doz', '9 mg')
    don()
    const a = await ac()
    await a.acilis()
    const sorular = await a.arge.cakismalar('P-0001')
    expect(sorular.map((s) => [s.bolum, s.alanlar.map((x) => [x.gorunen.ad, [x.gorunen.esas, x.gorunen.dal].sort()])])).toEqual([['genel', [['Genel Proje Bilgileri · Doz', ['1 mg', '9 mg']]]]])
    const { bolum, esas, dal, alanlar } = sorular[0]
    const yedekteki = alanlar[0].gorunen.esas === '1 mg' ? 'esas' : 'dal'
    expect(await a.arge.cakismaYanitla({ kimlik: 'P-0001', bolum, esas, dal, secimler: { [alanlar[0].alan]: yedekteki } })).toMatchObject({ durum: 'birleştirildi' })
    expect([await a.doz(), await agdakiDoz(), await a.arge.cakismalar('P-0001')]).toEqual(['1 mg', '1 mg', []])
  })

  it('Bitti: bekleyen değişiklik başka alandaysa: soruluyor; o bölümde yedekten sonra değişmiş öteki alanlar da soruluyor, hiçbiri sessizce değişmiyor', async () => {
    await bekleyenle('farmasotik_form', 'Tablet')
    butunKlasorAyniYere()
    const a = await ac()
    await a.acilis()
    const sorular = await a.arge.cakismalar('P-0001')
    expect(sorular.map((s) => s.alanlar.map((x) => [x.gorunen.ad, [x.gorunen.esas, x.gorunen.dal].sort()]))).toEqual([
      [
        ['Genel Proje Bilgileri · Doz', ['1 mg', '2 mg']],
        ['Genel Proje Bilgileri · Farmasötik form', ['', 'Tablet']]
      ]
    ])
  })
})
