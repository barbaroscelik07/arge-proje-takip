import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { betikDerle } from './yardimci/betikDerle'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// F4-20 – F4-22: Kaydırma, odak ve gerçek çift tıklama jsdom'da denenemez.
const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { useState } from 'react'
  import { Tablo } from '../../../ortak/arayuz/src/Tablo'
  import { TurSecimi } from '../../../ortak/arayuz/src/TurSecimi'
  import { MetinEkleme } from '../../../ortak/arayuz/src/MetinEkleme'
  import { FiltreMenusu } from '../../../ortak/arayuz/src/FiltreMenusu'
  window.kayit = []
  const SATIRLAR = Array.from({ length: 40 }, (_, i) => ({ k: String(i + 1), ad: 'Ürün ' + (i + 1) }))
  function Icerik() {
    const [geldi, setGeldi] = useState(false)
    if (!geldi) setTimeout(() => setGeldi(true), 60)
    return <div style={{ height: geldi ? 240 : 10 }}>bilgiler</div>
  }
  function Program() {
    const [secili, setSecili] = useState([])
    const [tur, setTur] = useState('Jenerik')
    return <main id="ekran" style={{ height: '100vh', overflowY: 'auto', boxSizing: 'border-box', padding: 20 }}>
      <div style={{ height: 80 }}><FiltreMenusu ad="Kişi" secili={secili} onDegis={setSecili} secenekler={SATIRLAR.map((s) => ({ kimlik: s.k, ad: s.ad, sayi: 1 }))} /></div>
      <div style={{ overflow: 'hidden', flexShrink: 0 }}><Tablo ad="Projeler" satirlar={SATIRLAR} satirKimligi={(s) => s.k}
        ozet={{ ad: (s) => s.ad, acAdi: 'Proje kartını aç', onAc: (k) => window.kayit.push(k), icerik: () => <Icerik /> }}
        sutunlar={[{ kimlik: 'ad', baslik: 'Proje', satirBasligi: true, hucre: (s, _, etkin) => <div style={{ display: 'flex', flexDirection: 'column' }}><span>{s.ad}</span><TurSecimi ad={s.ad + ': Tür'} tur={tur} secenekler={['Jenerik', 'Lansman']} onDegis={setTur} sekmeDisi={!etkin} /></div> }, { kimlik: 'genel', baslik: 'Genel', hucre: () => '%50' }]} /></div>
    </main>
  }
  const Metin = () => <MetinEkleme cerceveli alanlar={['Sipariş', 'Patent', 'Metot'].map((ad) => ({ kimlik: ad, ad }))} onEkle={(k) => { window.kayit.push(k); return new Promise(() => {}) }} />
  createRoot(document.getElementById('kok')).render(window.metin ? <Metin /> : <Program />)`

describe.skipIf(!tarayiciVar)('Projeler listesi gerçek tarayıcıda (F4-P7)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await betikDerle(PROGRAM)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  const ac = async (metin = false): Promise<Page> => {
    const s = await tarayici.newPage({ viewport: { width: 1000, height: 1000 } })
    await s.setContent('<!doctype html><html lang="tr"><body style="margin:0"><div id="kok"></div></body></html>')
    if (metin) await s.addScriptTag({ content: 'window.metin = true' })
    await s.addScriptTag({ content: betik })
    return s
  }
  const hucre = (s: Page, n: number) => s.getByRole('rowheader').nth(n - 1)
  const ust = (s: Page, n: number) => hucre(s, n).evaluate((e) => Math.round(e.getBoundingClientRect().top))
  const tikla = async (s: Page, n: number, kac = 1) => {
    const y = await ust(s, n)
    await s.mouse.click(300, y + 8, { clickCount: kac })
    await s.waitForTimeout(150) // içerik sonradan geliyor
    return y
  }
  const kaydir = (s: Page, y: number) => s.evaluate((v) => void (document.getElementById('ekran')!.scrollTop = v), y)
  const ozet = (s: Page) => s.getByRole('region')

  it('sayfa en üstteyken: üstteki özet kapanınca tıklanan satır kaymıyor; fare ayrılınca boşluk kapanıyor', async () => {
    const s = await ac()
    await tikla(s, 1)
    const once = await tikla(s, 2)
    expect([await ozet(s).count(), await ozet(s).getAttribute('aria-label'), await ust(s, 2)]).toEqual([1, 'Ürün 2 özeti', once])
    await s.mouse.move(300, once + 100) // satırdan kendi özetine geçmek yeri bozmaz
    expect(await ust(s, 2)).toBe(once)
    await s.mouse.move(300, 60)
    await s.waitForTimeout(50)
    expect(await ust(s, 2)).toBeLessThan(once - 200)
    expect(await s.locator('tr[data-ayrinti]').count()).toBe(1)
  })

  it('sayfa kaymışken: boşluk gerekmiyor, liste kaydırılıyor', async () => {
    const s = await ac()
    await tikla(s, 5)
    await kaydir(s, 500)
    const once = await tikla(s, 7)
    expect([await ust(s, 7), await s.locator('tr[data-ayrinti]').count()]).toEqual([once, 1])
  })

  it('sayfanın sonunda aynı satıra tıklayıp kapatınca satır kaymıyor', async () => {
    const s = await ac()
    await kaydir(s, 9999)
    await tikla(s, 39)
    await kaydir(s, 9999)
    const once = await tikla(s, 39)
    expect([await ozet(s).count(), await ust(s, 39)]).toEqual([0, once])
  })

  it('altta açılan özet, içeriği sonradan gelse de ekrana sığacak kadar kaydırılıyor', async () => {
    const s = await ac()
    const son = await s.getByRole('rowheader').evaluateAll((h) => h.filter((e) => e.getBoundingClientRect().bottom < innerHeight).length)
    await tikla(s, son)
    const k = (await ozet(s).boundingBox())!
    expect(k.height).toBeGreaterThan(240)
    expect(k.y + k.height).toBeLessThanOrEqual(1000)
    expect(await ust(s, son)).toBeGreaterThanOrEqual(0)
  })

  it('en alttaki satıra çift tıklayınca liste kaysa da o projenin kartı açılıyor', async () => {
    const s = await ac()
    const son = await s.getByRole('rowheader').evaluateAll((h) => h.filter((e) => e.getBoundingClientRect().bottom < innerHeight).length)
    const y = (await ust(s, son)) + 8
    await s.mouse.move(300, y)
    await s.mouse.down()
    await s.mouse.up()
    await s.waitForTimeout(120)
    expect(await ust(s, son)).toBeLessThan(y - 60)
    await s.mouse.down({ clickCount: 2 })
    await s.mouse.up({ clickCount: 2 })
    expect(await s.evaluate(() => (window as unknown as { kayit: string[] }).kayit)).toEqual([String(son)])
  })

  it('özet sığmıyorsa önce boşluk kısalıyor: tıklanan satır gereğinden çok kaymıyor', async () => {
    const s = await ac()
    await tikla(s, 1)
    const once = await tikla(s, 6)
    const k = (await ozet(s).boundingBox())!
    const bosluk = await s.locator('[data-bosluk]').evaluate((e) => e.getBoundingClientRect().height)
    expect(k.y + k.height).toBeLessThanOrEqual(1000)
    expect(k.y + k.height).toBeGreaterThan(980)
    expect(Math.abs(once - (await ust(s, 6)) + bosluk - k.height)).toBeLessThanOrEqual(3)
    expect(await s.evaluate(() => document.getElementById('ekran')!.scrollTop)).toBe(0)
  })

  it('metin kutuları: yazarken başka düğmeye tek tıklama yetiyor; boş bırakılan kutuda da', async () => {
    const s = await ac(true)
    const kutu = (ad: string) => s.getByRole('textbox', { name: ad }).count()
    await s.getByRole('button', { name: '+ Patent' }).click()
    await s.keyboard.type('yazı')
    await s.getByRole('button', { name: '+ Metot' }).click()
    expect([await s.evaluate(() => (window as unknown as { kayit: string[] }).kayit), await kutu('Metot')]).toEqual([['Patent'], 1])
    await s.getByRole('button', { name: '+ Sipariş' }).click()
    expect([await kutu('Metot'), await kutu('Sipariş')]).toEqual([0, 1])
  })

  it('tür yazısı bölünmüyor: tek satır', async () => {
    const s = await ac()
    expect((await s.getByRole('button', { name: 'Ürün 1: Tür' }).boundingBox())!.height).toBeLessThan(26)
  })

  it('tür: fareyle açılıyor, kutuya yazılıyor; özet açılmıyor', async () => {
    const s = await ac()
    await s.getByRole('button', { name: 'Ürün 2: Tür' }).click()
    await s.getByRole('textbox', { name: 'Başka tür yazın' }).click()
    await s.keyboard.type('Ortak')
    await s.keyboard.press('Enter')
    expect([await s.getByRole('button', { name: 'Ürün 2: Tür' }).textContent(), await ozet(s).count()]).toEqual(['Ortak', 0])
    await s.keyboard.press('Enter') // odak düğmede kaldı
    await s.keyboard.press('ArrowDown')
    await s.keyboard.press('Enter')
    expect(await s.getByRole('button', { name: 'Ürün 2: Tür' }).textContent()).toBe('Lansman')
  })

  it('filtre: açılınca odak arama kutusunda; yazıp Enter ile işaretleniyor, Esc kapatıyor', async () => {
    const s = await ac()
    await s.getByRole('button', { name: 'Kişi' }).click()
    await s.keyboard.type('ürün 12')
    await s.keyboard.press('Enter')
    await s.keyboard.press('Escape')
    expect([await s.getByRole('button', { name: /^Kişi/ }).textContent(), await s.getByRole('listbox').count()]).toEqual(['Kişi: Ürün 12', 0])
  })
})
