import { renderToStaticMarkup } from 'react-dom/server'
import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { AnaSayfaIkonu, KenarMenu, ProgramCercevesi } from '../../../ortak/arayuz'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// F2-11s: yerleşim gerçek tarayıcıda ölçülür.
const girisler = (sayi: number) => Array.from({ length: sayi }, (_, i) => ({ kimlik: `${i}`, ad: `Ekran ${i + 1}`, ikon: <AnaSayfaIkonu /> }))
const sayfa = (girisSayisi: number, icerikBoyu: number) =>
  `<!doctype html><html lang="tr"><head><meta charset="utf-8"><style>body{margin:0}</style></head><body>${renderToStaticMarkup(
    <ProgramCercevesi menu={<KenarMenu girisler={girisler(girisSayisi)} secili="0" onSec={() => {}} agDurumu={{ bagli: false }} kayitDurumu="Kaydediliyor…" />}>
      <div style={{ height: icerikBoyu, flex: 'none' }}>İçerik</div>
    </ProgramCercevesi>
  )}</body></html>`

describe.skipIf(!tarayiciVar)('sabit kenar menü (F2-11s)', () => {
  let tarayici: Browser
  let s: Page
  beforeAll(async () => {
    tarayici = await tarayiciAc()
    s = await tarayici.newPage()
  }, 60_000)
  afterAll(() => tarayici?.close())

  const ac = async (girisSayisi: number, icerikBoyu: number, width: number, height: number) => {
    await s.setViewportSize({ width, height })
    await s.setContent(sayfa(girisSayisi, icerikBoyu))
  }
  const kaydir = (y: number) => s.evaluate((hedef) => (window.scrollTo(0, hedef), window.scrollY), y)
  const kutu = async (metin: string) => (await s.getByText(metin, { exact: true }).first().boundingBox())!
  const imza = async () => (await s.getByText('Barbaros ÇELİK').first().boundingBox())!

  it('uzun içerik kaydırılınca içerik kayıyor, menü ve imza aynı yerde kalıyor', async () => {
    await ac(2, 3000, 1280, 800)
    const [giris, alt, icerik] = [await kutu('Ekran 1'), await imza(), await kutu('İçerik')]
    for (const y of [700, 99_999]) {
      const kayan = await kaydir(y)
      expect(kayan).toBeGreaterThan(600)
      expect(await kutu('Ekran 1')).toEqual(giris)
      expect(await imza()).toEqual(alt)
      expect((await kutu('İçerik')).y).toBe(icerik.y - kayan)
    }
    expect(alt.y + alt.height).toBeLessThanOrEqual(800)
    expect(alt.y).toBeGreaterThan(700) // imza pencerenin altındadır
  })

  it('menünün grafit zemini sayfanın sonuna kadar iniyor; kısa içerikte sayfa kaymıyor', async () => {
    await ac(2, 3000, 1280, 800)
    const [menu, belge] = [(await s.getByRole('navigation').boundingBox())!, await s.evaluate(() => document.documentElement.scrollHeight)]
    expect(menu.height).toBe(belge)
    await ac(2, 100, 1280, 800)
    expect(await kaydir(500)).toBe(0)
  })

  it('kısa pencerede menü kendi içinde kayıyor; ağ durumu, kayıt satırı ve imza görünür kalıyor', async () => {
    await ac(12, 3000, 1280, 420)
    const gorunur = async (k: { y: number; height: number }) => k.y >= 0 && k.y + k.height <= 420
    const altlar = async () => [await gorunur(await kutu('Kaydediliyor…')), await gorunur(await kutu('Ağ klasörüne ulaşılamıyor')), await gorunur(await imza())]
    expect(await altlar()).toEqual([true, true, true])
    expect(await gorunur(await kutu('Ekran 12'))).toBe(false)
    await s.getByRole('button', { name: 'Ekran 12' }).focus() // klavyeyle gelinen giriş görünür olur
    expect(await gorunur(await kutu('Ekran 12'))).toBe(true)
    expect(await altlar()).toEqual([true, true, true])
    expect(await s.evaluate(() => window.scrollY)).toBe(0)
  })

  it('dar pencerede menü eskisi gibi içeriğin üstünde, kendi boyunda ve sayfayla birlikte kayıyor', async () => {
    await ac(12, 3000, 700, 420)
    const [menu, icerik, alt] = [(await s.getByRole('navigation').boundingBox())!, await kutu('İçerik'), await imza()]
    expect(icerik.y).toBeGreaterThanOrEqual(menu.y + menu.height)
    expect(menu.height).toBeGreaterThan(420) // içeride kaymaz, bütün girişler açıktadır
    expect(alt.y).toBeGreaterThan((await kutu('Ekran 12')).y)
    const kayan = await kaydir(300)
    expect((await imza()).y).toBe(alt.y - kayan)
  })
})
