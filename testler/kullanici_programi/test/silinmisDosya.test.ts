import { cpSync, mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bilgiAlaniDegeri, bolumuOku, kayitYaz, VERI_SEMA_SURUMU, type Kayit } from '@arge/veri'
import { KOPRU_KANALLARI, type ArgeKopru, type ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { aktarimTabani } from '../../../kullanici_programi/src/main/aktarimYazma'
import { kapanistaKaydet, kopruyuKur, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { ozetiYenile, sonKayitlariUnut, yeniProje } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { webdav } from '../../veri/test/yardimci/webdav'

// F5-33: Ekranların bütün okuma yolları, okunurken eski kayıtlar silinirken (TASARIM.md "Otomatik temizlik" 6). Program köprüsünden,
// gerçek dosyalarla; adlar uydurmadır. Veri katmanının yolları testler/veri/test/silinmisDosya.test.ts dosyasındadır.
const KIMLIK = 'P-0001'
const YIL = new Date().getFullYear()
let tmp = ''
let ag = ''
let acik: { k: Kurulum; kok: string }[] = []
let silinecek = new Map<string, string[]>()
const proje = (): string => join(ag, 'projeler', KIMLIK)
const ozetler = (): string => join(ag, 'ozetler')

beforeEach(async () => {
  sonKayitlariUnut()
  oturumdaYazilanlariUnut()
  tmp = mkdtempSync(join(tmpdir(), 'arge-silinmis-'))
  ag = join(tmp, 'ag')
  mkdirSync(ag)
  const o = { agYolu: ag, yerelKok: join(tmp, 'kurucu') }
  await yeniProje(o, 'Ürün X')
  const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown): Kayit => ({ sema: VERI_SEMA_SURUMU, bolum, n, dayanak, tarih: new Date().toISOString(), veri, degisenAlanlar: [] })
  silinecek = new Map([[proje(), []], [ozetler(), []]])
  for (const bolum of ['genel', 'gorevler', 'tedarik', `gecmis_${YIL}`]) {
    const ilk = bolum.startsWith('gecmis') ? null : (await bolumuOku(proje(), bolum)).esas!
    const adlar = ilk === null ? [] : [ilk.ad]
    for (let n = adlar.length + 1; n <= 14; n++) {
      const veri = ilk === null ? { girisler: Array.from({ length: n }, (_, i) => ({ kimlik: `k${i}`, tarih: `${YIL}-01-01T00:00:00.000Z`, bolum: 'genel', kayit: 'x', alan: 'bilgiBolumleri.genel.alanlar.doz.deger', onceki: `${i} mg`, yeni: `${i + 1} mg` })) } : ilk.kayit.veri
      adlar.push(await kayitYaz(proje(), kayit(bolum, n, n === 1 ? [] : [adlar.at(-1)!], veri)))
    }
    silinecek.get(proje())!.push(...adlar.slice(0, 4))
  }
  for (let i = 0; i < 6; i++) {
    const s = await bolumuOku(proje(), 'genel')
    await kayitYaz(proje(), kayit('genel', s.esas!.kayit.n + 1, [s.esas!.ad], s.esas!.kayit.veri))
    await ozetiYenile(o, KIMLIK)
  }
  silinecek.set(ozetler(), readdirSync(ozetler()).sort((a, b) => Number(/_r(\d+)_/.exec(a)![1]) - Number(/_r(\d+)_/.exec(b)![1])).slice(0, 4))
  sonKayitlariUnut()
})
afterEach(async () => {
  webdav.kapat()
  for (const { k, kok } of acik) await kapanistaKaydet(Promise.resolve(k), kok, 3000)
  acik = []
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

async function ac(kok = join(tmp, 'yerel')): Promise<{ k: Kurulum; arge: ArgeKopru }> {
  const m = new Map<string, (...a: unknown[]) => unknown>()
  const k = await kopruyuKur({ handle: (kanal, f) => void m.set(kanal, f as never) }, Promise.resolve({ durum: 'hazır', agYolu: ag, soruldu: false }), kok, { ozetlerDegisti: () => undefined })
  acik.push({ k, kok })
  const arge = Object.fromEntries(Object.entries(KOPRU_KANALLARI).map(([ad, kanal]) => [ad, async (...a: unknown[]) => structuredClone(await m.get(kanal)!({}, ...structuredClone(a)))])) as unknown as ArgeKopru
  return { k, arge }
}
// Eski kayıtlar, klasörün ilk dosyası okunurken silinir; listeEski: ağ listesi silinenleri göstermeyi sürdürür.
function okunurkenSil(listeEski: boolean): void {
  webdav.kur(ag, {
    hata: (islem, yol) => {
      if (islem !== 'readFile') return null
      for (const [klasor, adlar] of silinecek) {
        if (!join(ag, yol).startsWith(klasor)) continue
        for (const ad of adlar) rmSync(join(klasor, ad), { force: true })
        if (listeEski) webdav.hayaletler.set(klasor, adlar)
      }
      return null
    }
  })
}

type Program = Awaited<ReturnType<typeof ac>>
const doz = async (): Promise<unknown> => bilgiAlaniDegeri((await bolumuOku(proje(), 'genel')).esas!.kayit.veri, 'genel', 'doz')
const YOLLAR: [string, (p: Program) => Promise<unknown>][] = [
  ['proje kartı', ({ arge }) => arge.projeKarti(KIMLIK)],
  ['proje kartı, ilk okuma (bilgisayardaki kopyadan)', async ({ arge }) => (await arge.projeKarti(KIMLIK), arge.projeKarti(KIMLIK, true))],
  ['özet paneli', ({ arge }) => arge.projeAyrintisi(KIMLIK)],
  ['Geçmiş sekmesi', ({ arge }) => arge.gecmis(KIMLIK)],
  ['çakışma soruları', ({ arge }) => arge.cakismalar(KIMLIK)],
  ['Projeler listesi', async ({ k }) => (await k.okuyucu!.yenile()).map(({ kimlik, ozet, bozukDosyaVar }) => ({ kimlik, ozet, bozukDosyaVar }))],
  ['açılıştaki özet denetimi', async ({ k }) => (await k.okuyucu!.acilisDenetimi(), (await k.okuyucu!.yenile()).map(({ ozet, bozukDosyaVar }) => ({ ozet, bozukDosyaVar })))],
  ['tabloda düzenleme', async ({ k, arge }) => {
    const s = await arge.hucreleriDegistir({ kimlik: KIMLIK, hucreler: [{ alan: 'oncelik', gorulen: null, yeni: 2 }] })
    await k.otomatik!.hemenKaydet(KIMLIK, 'genel')
    return [s, (await bolumuOku(proje(), 'genel')).esas!.kayit.n]
  }],
  ['kartta düzenleme ve kayıt', async ({ k, arge }) => {
    const v = (await arge.projeKarti(KIMLIK)) as ProjeKartiVerisi
    const s = await arge.bilgiDegistir({ kimlik: KIMLIK, dosyalar: v.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '5 mg' } })
    await k.otomatik!.hemenKaydet(KIMLIK, 'genel')
    return [s.durum, await doz()]
  }],
  ['Excel aktarımının var olan projeyi okuması', async ({ k }) => aktarimTabani(k.ortam!, k.otomatik!, KIMLIK, { etkinMadde: { ad: null } as never, menseiKartlari: [] })],
  ['çöp kutusuna taşıma', async ({ arge }) => arge.copKutusu({ kimlikler: [KIMLIK], copte: true })]
]

describe('ekranların okuma yolları: listedeki dosya okunurken silinmiş (F5-33)', { timeout: 60_000 }, () => {
  for (const listeEski of [false, true]) {
    it.each(YOLLAR)(`Bitti (${listeEski ? 'liste eski' : 'liste yeni'}): %s: hata ve uyarı yok, silme bittikten sonrakiyle aynı`, async (_ad, oku) => {
      const asil = join(tmp, 'asil')
      cpSync(ag, asil, { recursive: true })
      const p = await ac()
      okunurkenSil(listeEski)
      const sonuc = await oku(p)
      expect(p.k.izleyici.durum().bozukDosyaOlanProjeler).toEqual([])
      webdav.kapat()
      await kapanistaKaydet(Promise.resolve(p.k), join(tmp, 'yerel'), 3000)
      acik = []
      // Karşılaştırma: aynı klasörün, silme bitmiş hali
      sonKayitlariUnut()
      oturumdaYazilanlariUnut()
      rmSync(ag, { recursive: true })
      cpSync(asil, ag, { recursive: true })
      for (const [klasor, adlar] of silinecek) for (const ad of adlar) rmSync(join(klasor, ad))
      expect(sonuc).toEqual(await oku(await ac(join(tmp, 'yerel2'))))
      expect(JSON.stringify(sonuc)).not.toMatch(/ENOENT|OKUNAMADI|GECERSIZ|"bozukDosyaVar":true/)
    })
  }

  it.each([false, true])('Bitti: çakışma sorusu ve yanıtı sırasında eski kayıtlar siliniyor (liste eski: %s): yalnızca gerçek soru çıkıyor, yanıt yazılıyor', async (listeEski) => {
    const s = await bolumuOku(proje(), 'genel')
    const son = s.esas!
    const yaz = (n: number, deger: string): Promise<string> => {
      const veri = structuredClone(son.kayit.veri) as { bilgiBolumleri: { genel: { alanlar: Record<string, { deger: unknown }> } } }
      veri.bilgiBolumleri.genel.alanlar.doz.deger = deger
      return kayitYaz(proje(), { ...son.kayit, n, dayanak: [son.ad], veri })
    }
    await yaz(son.kayit.n + 1, '1 mg')
    await yaz(son.kayit.n + 1, '2 mg')
    const { arge } = await ac()
    okunurkenSil(listeEski)
    const sorular = await arge.cakismalar(KIMLIK)
    expect(sorular.map((x) => [x.bolum, x.alanlar.map((a) => [a.gorunen.esas, a.gorunen.dal].sort())])).toEqual([['genel', [['1 mg', '2 mg']]]])
    const { bolum, esas, dal, alanlar } = sorular[0]
    expect(await arge.cakismaYanitla({ kimlik: KIMLIK, bolum, esas, dal, secimler: { [alanlar[0].alan]: 'dal' } })).toMatchObject({ durum: 'birleştirildi' })
    webdav.kapat()
    expect(await doz()).toBe(alanlar[0].gorunen.dal)
  })
})
