import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('./yardimci/webdav')).webdavTaklidi(await asil()))
import {
  bekleyenleriGonder,
  bolumuOku,
  bolumuYereldenOku,
  cakismalariBul,
  gecmisiOku,
  gecmiseYaz,
  guncelOzetiOku,
  kaydiBeklet,
  kayitYaz,
  klasoruYereldenOku,
  ozetiGuncelle,
  ozetiOku,
  ozetleriOku,
  projeleriOku,
  projeyiOku,
  silinecekKayitlar,
  VERI_SEMA_SURUMU,
  yedekAl,
  yerelKopyayiEsitle,
  type BolumOkumaSonucu,
  type Kayit
} from '../../../ortak/veri/src/index'
import { webdav } from './yardimci/webdav'

// F5-33: Listede görünen dosya okunurken silinmiş (TASARIM.md "Otomatik temizlik" 6). Temizlenen iki klasörü (projeler\ ve ozetler\)
// okuyan her yol, eski kayıtlar okuma sırasında silinirken çalıştırılır; sonuç, silme bittikten sonra okunanla aynı olmalıdır.
const KIMLIK = 'P-0001'
const TARIH = new Date(2026, 11, 28, 12)
let kok = ''
let yerel = ''
beforeEach(() => {
  kok = mkdtempSync(join(tmpdir(), 'arge-silinmis-'))
  yerel = mkdtempSync(join(tmpdir(), 'arge-yerel-'))
})
afterEach(() => {
  webdav.kapat()
  for (const k of [kok, yerel]) rmSync(k, { recursive: true, force: true })
})
const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: TARIH.toISOString(), veri, degisenAlanlar: [] })
const giris = (n: number) => ({ kimlik: `k${n}`, tarih: TARIH.toISOString(), bolum: 'genel', kayit: 'x', alan: 'a', yeni: n })
const proje = (): string => join(kok, 'projeler', KIMLIK)
const ozetler = (): string => join(kok, 'ozetler')
const uretici = (p: { bolumler: Map<string, BolumOkumaSonucu> }): unknown => ({ n: p.bolumler.get('genel')?.esas?.kayit.n ?? null })

// genel (15 kayıt), gecmis_2026 (15) ve özet (15): temizlik her birinde r1–r4'ü siler. Döner: klasör → silinecekler
async function kur(): Promise<Map<string, string[]>> {
  const { mkdir } = await import('node:fs/promises')
  for (const k of [proje(), ozetler(), join(kok, 'yedekler'), join(kok, 'sistem')]) await mkdir(k, { recursive: true })
  const zincir = async (klasor: string, bolum: string, veri: (n: number, onceki: string | null) => unknown): Promise<string[]> => {
    const adlar: string[] = []
    for (let n = 1; n <= 15; n++) adlar.push(await kayitYaz(klasor, kayit(bolum, n, n === 1 ? [] : [adlar.at(-1)!], veri(n, null))))
    return adlar.slice(0, 4)
  }
  const genel = await zincir(proje(), 'genel', (n) => ({ n }))
  const gecmis = await zincir(proje(), 'gecmis_2026', (n) => ({ girisler: Array.from({ length: n }, (_, i) => giris(i)) }))
  const ozet = await zincir(ozetler(), KIMLIK, (n) => ({ ozet: { n }, kaynaklar: {} }))
  await ozetiGuncelle(ozetler(), proje(), KIMLIK, uretici)
  return new Map([[proje(), [...genel, ...gecmis]], [ozetler(), ozet]])
}
type Zaman = 'liste yeni' | 'liste eski' | 'siliniyor'
// Eski kayıtlar, klasörün ilk dosyası okunurken silinir. "liste eski": ağ listesi silinenleri göstermeyi sürdürür.
// "siliniyor" (F5-34): Windows, silinmekte olan dosyayı kısa süre açtırmaz (EPERM); dosya o sırada listede de görünür.
function okunurkenSil(silinecek: Map<string, string[]>, zaman: Zaman): void {
  webdav.kur(kok, {
    hata: (islem, yol) => {
      if (islem !== 'readFile') return null
      for (const [klasor, adlar] of silinecek) {
        if (!join(kok, yol).startsWith(klasor)) continue
        if (zaman === 'siliniyor') {
          if (!adlar.includes(yol.split('/').at(-1)!) || !existsSync(join(kok, yol))) return null
          setTimeout(() => rmSync(join(kok, yol), { force: true }), 60)
          return 'EPERM'
        }
        for (const ad of adlar) rmSync(join(klasor, ad), { force: true })
        if (zaman === 'liste eski') webdav.hayaletler.set(klasor, adlar)
      }
      return null
    }
  })
}
const sade = (s: BolumOkumaSonucu): unknown => ({ esas: s.esas, kayitlar: [...s.kayitlar.keys()].sort(), bozuklar: s.bozuklar, bozukDosyaVar: s.bozukDosyaVar, cakisma: cakismalariBul(s) })
const sadeProje = (p: Awaited<ReturnType<typeof projeyiOku>>): unknown => ({ ...p, bolumler: [...p.bolumler.values()].map(sade) })
const yerelProje = (): string => join(yerel, 'projeler', KIMLIK)

const YOLLAR: [string, () => Promise<unknown>][] = [
  ['bolumuOku', async () => sade(await bolumuOku(proje(), 'genel'))],
  ['bolumuOku (listesi önceden alınmış)', async () => sade(await bolumuOku(proje(), 'genel', await (await import('node:fs/promises')).readdir(proje())))],
  ['projeyiOku', async () => sadeProje(await projeyiOku(proje(), KIMLIK))],
  ['projeleriOku', async () => (await projeleriOku(join(kok, 'projeler'))).map(sadeProje)],
  ['bolumuYereldenOku', async () => sade(await bolumuYereldenOku(proje(), yerelProje(), 'genel'))],
  ['klasoruYereldenOku', async () => [...(await klasoruYereldenOku(proje(), yerelProje())).values()].map(sade)],
  ['yerelKopyayiEsitle (özet listesi)', async () => (await yerelKopyayiEsitle(ozetler(), join(yerel, 'ozetler')), readdirSync(join(yerel, 'ozetler')).sort())],
  ['gecmisiOku', () => gecmisiOku(proje(), 2026)],
  ['gecmiseYaz (yazmadan önceki okuma)', async () => ((await gecmiseYaz(proje(), [giris(99)], { tarih: TARIH } as never)), gecmisiOku(proje(), 2026))],
  ['ozetiOku', () => ozetiOku(ozetler(), KIMLIK)],
  ['ozetleriOku', () => ozetleriOku(ozetler())],
  ['ozetiGuncelle', async () => ({ ...(await ozetiGuncelle(ozetler(), proje(), KIMLIK, uretici)) })],
  ['guncelOzetiOku', () => guncelOzetiOku(ozetler(), proje(), KIMLIK, uretici)],
  ['yedekAl', async () => {
    const s = await yedekAl(kok, { simdi: TARIH })
    return s.durum === 'tamamlandı' ? { durum: s.durum, dosyaSayisi: s.dosyaSayisi } : s
  }]
]

describe('listede görünen dosya okunurken silinmiş (F5-33)', { timeout: 60_000 }, () => {
  for (const zaman of ['liste yeni', 'liste eski', 'siliniyor'] as const) {
    it.each(YOLLAR.filter(([ad]) => !(zaman === 'liste eski' && ad === 'yedekAl')))(`Bitti (${zaman}): %s: hata yok, bozuk dosya yok, son geçerli kayıt`, async (_ad, oku) => {
      const silinecek = await kur()
      okunurkenSil(silinecek, zaman)
      const sonuc = await oku()
      webdav.kapat()
      rmSync(yerel, { recursive: true, force: true })
      expect(sonuc).toEqual(await oku()) // silme bittikten sonraki okumayla aynı
      expect(JSON.stringify(sonuc)).not.toMatch(/"bozukDosyaVar":true|ENOENT|EPERM/)
    })
  }

  it('Ağ listesi silineni göstermeyi sürdürürse yedek o saat alınmıyor (geçersiz yedek yok), liste düzelince alınıyor', async () => {
    okunurkenSil(await kur(), 'liste eski')
    expect(await yedekAl(kok, { simdi: TARIH })).toEqual({ durum: 'alınamadı', hata: 'ENOENT' })
    webdav.kur(kok)
    expect(await yedekAl(kok, { simdi: TARIH })).toMatchObject({ durum: 'tamamlandı' })
  })

  it.each(['liste yeni', 'liste eski'] as const)('Eski kayıtların bir kısmı bilgisayarda, ötekiler ağdan yeni silinmiş (%s): yanlış çakışma çıkmıyor, bilgisayardakiler de siliniyor', async (zaman) => {
    const silinecek = await kur()
    const [r1, r2, r3, r4] = silinecek.get(proje())!
    // Bilgisayar projeyi r2'deyken okumuştu
    for (const ad of readdirSync(proje())) if (ad.startsWith('genel_') && ad !== r1 && ad !== r2) webdav.gizliler.add(join(proje(), ad))
    const gizli = new Set(webdav.gizliler)
    webdav.kur(kok)
    gizli.forEach((g) => webdav.gizliler.add(g))
    expect((await bolumuYereldenOku(proje(), yerelProje(), 'genel')).esas?.ad).toBe(r2)
    okunurkenSil(silinecek, zaman)
    const s = await bolumuYereldenOku(proje(), yerelProje(), 'genel')
    expect([s.esas?.kayit.n, s.bozukDosyaVar, cakismalariBul(s).dalUclari]).toEqual([15, false, []])
    expect(readdirSync(yerelProje()).filter((ad) => [r1, r2, r3, r4].includes(ad))).toEqual([])
  })

  it('Silme sırasında yeni kayıt da geldi: yenilenen listeyle son kayıt o', async () => {
    const silinecek = await kur()
    const son = readdirSync(proje()).find((ad) => ad.startsWith('genel_r15_'))!
    for (const oku of [() => bolumuOku(proje(), 'genel'), () => bolumuYereldenOku(proje(), yerelProje(), 'genel')]) {
      let yazildi = false
      const { writeFileSync } = await import('node:fs')
      webdav.kur(kok, {
        hata: (islem, yol) => {
          if (islem === 'readFile' && yol.includes('genel_') && !yazildi) {
            yazildi = true
            for (const ad of silinecek.get(proje())!) rmSync(join(proje(), ad), { force: true })
            writeFileSync(join(proje(), 'genel_r16_000000aa.dat'), JSON.stringify(kayit('genel', 16, [son], { n: 16 })))
          }
          return null
        }
      })
      expect((await oku()).esas?.kayit.n).toBe(16)
      webdav.kapat()
      rmSync(join(proje(), 'genel_r16_000000aa.dat'))
      for (const [i, ad] of silinecek.get(proje())!.slice(0, 4).entries()) writeFileSync(join(proje(), ad), JSON.stringify(kayit('genel', i + 1, i === 0 ? [] : [silinecek.get(proje())![i - 1]], { n: i + 1 })))
    }
  })

  it('Ağ okuma sırasında koptuysa (olmayan dosya gibi görünse de) kayıtlar silinmiş sayılmıyor: hata fırlatılıyor, yerel kopya duruyor', async () => {
    await kur()
    await klasoruYereldenOku(proje(), yerelProje())
    const yereldeki = readdirSync(yerelProje()).sort()
    const yeni = await kayitYaz(proje(), kayit('genel', 16, [yereldeki.find((ad) => ad.startsWith('genel_r15_'))!], { n: 16 }))
    for (const [kopma, oku] of [[1, () => bolumuYereldenOku(proje(), yerelProje(), 'genel')], [3, () => bolumuYereldenOku(proje(), yerelProje(), 'genel')], [1, () => klasoruYereldenOku(proje(), yerelProje())], [1, () => bolumuOku(proje(), 'genel')]] as const) {
      let okuma = 0
      webdav.kur(kok, { hata: (islem, yol) => (islem === 'readFile' && yol.endsWith(yeni) ? (okuma++, 'ENOENT') : islem === 'readdir' && okuma >= kopma ? 'ENETUNREACH' : null) })
      await expect(oku()).rejects.toMatchObject({ code: 'ENETUNREACH' })
      webdav.kapat()
      expect(readdirSync(yerelProje()).sort()).toEqual(yereldeki)
    }
  })

  it('Listede duran ama başka bir hatayla okunamayan dosya yine bozuk sayılıyor; olmayan dosya için başka kod veren ağda silinmiş sayılıyor', async () => {
    const silinecek = await kur()
    const son = readdirSync(proje()).find((ad) => ad.startsWith('genel_r15_'))!
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'readFile' && yol.endsWith(son) ? 'EIO' : null) })
    for (const s of [await bolumuOku(proje(), 'genel'), await bolumuYereldenOku(proje(), yerelProje(), 'genel')]) expect([s.esas?.kayit.n, s.bozuklar]).toEqual([14, [son]])
    rmSync(yerel, { recursive: true })
    for (const oku of [() => bolumuOku(proje(), 'genel'), () => bolumuYereldenOku(proje(), yerelProje(), 'genel')]) {
      const kopya = await bolumuOku(proje(), 'genel')
      okunurkenSil(silinecek, 'liste yeni')
      webdav.ayar.yokKodu = 'EIO'
      const s = await oku()
      webdav.kapat()
      expect([s.esas?.kayit.n, s.bozuklar]).toEqual([15, []])
      for (const ad of silinecek.get(proje())!) if (kopya.kayitlar.has(ad)) await (await import('node:fs/promises')).writeFile(join(proje(), ad), JSON.stringify(kopya.kayitlar.get(ad)!.kayit))
    }
  })

  it('Yazılan kayıt ilk listede yoktu, yenilenen listede görünüyor: yine sonuca giriyor (F2-61)', async () => {
    await kur()
    const son = readdirSync(proje()).find((ad) => ad.startsWith('genel_r15_'))!
    const ilkListe = readdirSync(proje())
    const yeni = kayit('genel', 16, [son], { n: 16 })
    const ad = await kayitYaz(proje(), yeni)
    webdav.kur(kok, { hata: (islem, yol) => (islem === 'readFile' && yol.includes('genel_r1_') ? 'EIO' : null) })
    expect((await bolumuOku(proje(), 'genel', ilkListe, new Map([[ad, yeni]]))).esas?.ad).toBe(ad)
  })

  it('Programın yazdığı kayıt listede henüz yokken eski kayıtlar siliniyor: yazılan kaydın bilgisayardaki kopyası duruyor', async () => {
    const silinecek = await kur()
    const son = readdirSync(proje()).find((ad) => ad.startsWith('genel_r15_'))!
    const { mkdirSync, writeFileSync } = await import('node:fs')
    const yeni = 'genel_r16_000000aa.dat' // ağda var, listede henüz görünmüyor
    for (const k of [proje(), yerelProje()]) {
      mkdirSync(k, { recursive: true })
      writeFileSync(join(k, yeni), JSON.stringify(kayit('genel', 16, [son], { n: 16 })))
    }
    okunurkenSil(silinecek, 'liste eski')
    webdav.gizliler.add(join(proje(), yeni))
    const s = await bolumuYereldenOku(proje(), yerelProje(), 'genel', new Set([yeni]))
    expect([s.esas?.ad, s.bozuklar, cakismalariBul(s).cakisanlar]).toEqual([yeni, [], []])
  })

  it('Silme sırasında klasöre yeni bir bölüm de geldi: klasör okuması onu da veriyor', async () => {
    const silinecek = await kur()
    const { writeFileSync } = await import('node:fs')
    okunurkenSil(silinecek, 'liste yeni')
    const asil = webdav.ayar.hata
    webdav.ayar.hata = (islem, yol) => {
      if (islem === 'readFile') writeFileSync(join(proje(), 'sorumlular_r1_000000aa.dat'), JSON.stringify(kayit('sorumlular', 1, [], { n: 1 })))
      return asil(islem, yol)
    }
    expect([...(await klasoruYereldenOku(proje(), yerelProje())).keys()]).toEqual(['gecmis_2026', 'genel', 'sorumlular'])
  })

  it('Bekleyen kaydın gönderilmesi: gönderilirken eski kayıtlar siliniyor; kayıt ağa yazılıyor, çakışma görünmüyor', async () => {
    const silinecek = await kur()
    const son = readdirSync(proje()).find((ad) => ad.startsWith('genel_r15_'))!
    const bekleyen = join(yerel, 'bekleyen')
    await kaydiBeklet(`projeler/${KIMLIK}`, kayit('genel', 16, [son], { n: 16 }), bekleyen, 'test')
    okunurkenSil(silinecek, 'liste eski')
    const g = await bekleyenleriGonder(kok, bekleyen)
    webdav.kapat()
    expect(g.gonderilenler.map((x) => [x.kayit.n, x.cakismaVar])).toEqual([[16, false]])
    expect((await bolumuOku(proje(), 'genel')).esas?.kayit.n).toBe(16)
  })

  it('İki bilgisayar aynı anda temizliyor: kalması gerekenler duruyor, okumalar hatasız', async () => {
    await kur()
    const oku = () => bolumuOku(proje(), 'genel')
    const [a, b] = await Promise.all([oku(), oku()])
    const sil = async (s: typeof a) => Promise.all(silinecekKayitlar(s, { revizyon: 10, gun: 0 }, new Date('2030-01-01')).silinecekler.map((ad) => unlink(join(proje(), ad)).catch(() => undefined)))
    const temizlik = Promise.all([sil(a), sil(b)])
    const okunan = await Promise.all(Array.from({ length: 10 }, oku))
    await temizlik
    for (const s of [...okunan, await oku()]) expect([s.esas?.kayit.n, s.bozukDosyaVar]).toEqual([15, false])
  })
})
