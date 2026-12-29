import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ekraniDerle, tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// F4-42: Projeler listesinde tıklama, gerçek tarayıcıda. 0.2.1'de özet tablonun altındaydı: başka projeye basınca özet bir an
// boşalıyor, sayfa kısalıyor, sayfanın sonunda satırlar basılı farenin altından kayıyor ve sürükleyerek seçme sayılıyordu.
// Köprü taklittir; özet, ağdaki gibi sonradan gelir. Projeler uydurmadır.
const KOPRU = `
  const ozetler = Array.from({ length: 30 }, (_, i) => ({
    kimlik: 'P-' + String(i + 1).padStart(4, '0'), cakismaVar: false, bozukDosyaVar: false,
    ozet: { urun_adi: 'Ürün ' + String(i + 1).padStart(2, '0'), farmasotik_form: 'Tablet', etkin_maddeler: [], durum: 'Başlamadı', oncelik: null, proje_turu: 'Jenerik', genel_ilerleme: { tamamlanan: 0, uygulanabilir: 23, yuzde: 0 }, pm_ilerlemesi: { tamamlanan: 0, uygulanabilir: 16, yuzde: 0 }, formulasyon_sorumlusu: null, analitik_sorumlusu: null, analist: null, hedef_bitis_tarihi: null, copte: null }
  }))
  const faz = (no) => ({ no, ad: 'Faz ' + no, tamamlanan: 0, uygulanabilir: 4, yuzde: 0 })
  const adim = (no) => ({ no, ad: 'Adım ' + no, planlananBitis: null, gecikmeli: false })
  const AYRINTI = { etkinMaddeler: [], doz: null, farmasotikForm: null, baslangicTarihi: null, hedefBitisTarihi: null, oncelik: null, fazlar: [1, 2, 3, 4, 5].map(faz), siradakiAdimlar: [1, 2, 3].map(adim) }
  const bos = () => () => undefined
  window.arge = {
    ozetler: async () => ozetler,
    programDurumu: async () => ({ baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }),
    projeAyrintisi: (_, ilk) => new Promise((r) => setTimeout(() => r(AYRINTI), ilk ? 60 : 150)),
    filtreSecenekleri: async () => ({ turler: ['Jenerik'], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }),
    ozetlerDegisti: bos, durumDegisti: bos
  }`

describe.skipIf(!tarayiciVar)('Projeler listesinde tıklama gerçek tarayıcıda (F4-42)', { timeout: 60_000 }, () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await ekraniDerle(KOPRU)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  const ac = async (): Promise<Page> => {
    const s = await tarayici.newPage({ viewport: { width: 1280, height: 1100 } })
    await s.setContent('<!doctype html><html lang="tr"><body style="margin:0"><div id="root"></div></body></html>')
    await s.addScriptTag({ content: betik })
    await s.getByText('Ürün 30').waitFor()
    return s
  }
  const satir = (s: Page, ad: string) => s.getByRole('rowheader').filter({ hasText: ad })
  const yeri = async (s: Page, ad: string): Promise<{ x: number; y: number }> => {
    const k = (await satir(s, ad).boundingBox())!
    return { x: Math.round(k.x + 120), y: Math.round(k.y + 14) }
  }
  const secililer = (s: Page): Promise<string[]> => s.locator('tbody tr[aria-selected="true"] [role="rowheader"] span:first-child').allTextContents().then((l) => l.filter((x) => x.startsWith('Ürün')))
  const kaydir = async (s: Page, y: number): Promise<void> => {
    await s.evaluate((v) => void (document.documentElement.scrollTop = v), y)
    await s.waitForTimeout(100)
  }
  // Ekranda bütünüyle görünen satırlar
  const gorunenler = (s: Page): Promise<string[]> => s.getByRole('rowheader').evaluateAll((l) => l.filter((h) => h.getBoundingClientRect().top > 0 && h.getBoundingClientRect().bottom < innerHeight).map((h) => h.querySelector('span')!.textContent!))
  // Kullanıcının tıklaması: tuş kısa süre basılı kalır, el biraz oynar.
  const bas = async (s: Page, ad: string): Promise<number[]> => {
    const y = await yeri(s, ad)
    const gorulen = [y.y]
    await s.mouse.move(y.x, y.y)
    await s.mouse.down()
    for (let i = 1; i <= 8; i++) {
      await s.waitForTimeout(30)
      await s.mouse.move(y.x + (i % 3), y.y)
      gorulen.push((await yeri(s, ad)).y)
    }
    await s.mouse.up()
    return gorulen
  }

  it.each([
    ['başında', 0, 1],
    ['ortasında', 700, 5],
    ['sonunda', 99_999, 5]
  ])('Bitti: sayfanın %s, başka bir özet açıkken tıklanan tek proje seçiliyor; satır farenin altından kaymıyor, özeti altında açılıyor', async (_, y, sira) => {
    const s = await ac()
    await bas(s, 'Ürün 01')
    await s.waitForTimeout(900) // özet geldi, seçim satırı açıldı
    await kaydir(s, y)
    const hedef = (await gorunenler(s))[sira]
    const gorulen = await bas(s, hedef)
    expect([...new Set(gorulen)]).toEqual([gorulen[0]]) // basılıyken
    await s.waitForTimeout(900)
    expect(await secililer(s)).toEqual([hedef])
    expect(await s.locator('[role="region"][aria-label$=" özeti"]').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')))).toContain(`${hedef} özeti`)
    await s.close()
  })

  it('Seçim satırı açılırken tıklanan satır yerinde kalıyor; sayfa o kadar kayıyor', async () => {
    const s = await ac()
    await kaydir(s, 700)
    const hedef = (await gorunenler(s))[2]
    const once = (await bas(s, hedef))[0]
    await s.getByRole('region', { name: 'Toplu değiştirme' }).waitFor({ state: 'attached' })
    await s.waitForTimeout(100)
    expect([(await yeri(s, hedef)).y, await s.evaluate(() => document.documentElement.scrollTop > 700)]).toEqual([once, true])
    await s.close()
  })

  it('Bitti: bilerek sürükleyerek seçme çalışıyor; açık özetin üstünden geçilse de', async () => {
    const s = await ac()
    await bas(s, 'Ürün 03')
    await s.waitForTimeout(900)
    await kaydir(s, 330)
    const [bas1, son] = [await yeri(s, 'Ürün 02'), await yeri(s, 'Ürün 04')]
    await s.mouse.move(bas1.x, bas1.y)
    await s.mouse.down()
    await s.mouse.move(son.x, son.y, { steps: 12 })
    await s.mouse.up()
    expect(await secililer(s)).toEqual(['Ürün 02', 'Ürün 03', 'Ürün 04'])
    await s.close()
  })
})
