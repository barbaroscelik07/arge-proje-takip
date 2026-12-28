import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { betikDerle } from './yardimci/betikDerle'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// Faz 6'nın genel ekranları gerçek tarayıcıda: yerleşim ve kaydırma jsdom'da ölçülemez.
const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { AnaSayfaIkonu, Dugme, IndirIkonu, KenarMenu, ProgramCercevesi, UstAlan, uzunTarihYaz } from '../../../ortak/arayuz/src/index'
  import { GenelBakisOrnegi } from './yardimci/genelBakisOrnegi'
  window.kayit = []
  const bildir = (...o) => window.kayit.push(o)
  const EKRANLAR = {
    genel: () => <>
      <UstAlan baslik="Genel Bakış" aciklama={uzunTarihYaz('2026-12-28')}><Dugme buyuk ikon={<IndirIkonu />} onTikla={() => {}}>PDF al</Dugme></UstAlan>
      <GenelBakisOrnegi bildir={bildir} />
    </>
  }
  const Ekran = EKRANLAR[window.ekran]
  createRoot(document.getElementById('kok')).render(
    <ProgramCercevesi menu={<KenarMenu secili="genel" onSec={() => {}} girisler={[{ kimlik: 'genel', ad: 'Genel Bakış', ikon: <AnaSayfaIkonu /> }]} />}><Ekran /></ProgramCercevesi>)`

describe.skipIf(!tarayiciVar)('genel ekranlar gerçek tarayıcıda (F6-P1)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await betikDerle(PROGRAM)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  const ac = async (ekran: string, genislik = 1440): Promise<Page> => {
    const s = await tarayici.newPage({ viewport: { width: genislik, height: 900 } })
    await s.setContent('<!doctype html><html lang="tr"><body style="margin:0"><div id="kok"></div></body></html>')
    await s.addScriptTag({ content: `window.ekran = '${ekran}'` })
    await s.addScriptTag({ content: betik })
    await s.evaluate(() => document.fonts.ready)
    return s
  }
  const kutu = async (s: Page, ad: string) => (await s.getByRole('region', { name: ad }).boundingBox())!
  const tasma = (s: Page) => s.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  it('Genel Bakış: 1440 px\'te altı kart tek satırda, bölümler yan yana; hiçbir tablo kaymıyor', async () => {
    const s = await ac('genel')
    const kartlar = await s.getByRole('region', { name: 'Durum özeti' }).getByRole('button').evaluateAll((k) => k.map((e) => Math.round(e.getBoundingClientRect().top)))
    expect([kartlar.length, new Set(kartlar).size]).toEqual([6, 1])
    const [geciken, yaklasan] = [await kutu(s, 'Geciken görevler'), await kutu(s, 'Yaklaşan görevler')]
    expect([geciken.y, geciken.height]).toEqual([yaklasan.y, yaklasan.height])
    expect((await kutu(s, 'Bekleyen siparişler')).y).toBe((await kutu(s, 'Son açıklamalar')).y)
    expect(await s.locator('table').evaluateAll((t) => t.filter((e) => e.parentElement!.scrollWidth > e.parentElement!.clientWidth).length)).toBe(0)
    expect(await tasma(s)).toBe(0)
  })

  it('Genel Bakış: dar pencerede bölümler alt alta, sayfa yana kaymıyor; açıklama en çok iki satır', async () => {
    const s = await ac('genel', 900)
    const [geciken, yaklasan] = [await kutu(s, 'Geciken görevler'), await kutu(s, 'Yaklaşan görevler')]
    expect(yaklasan.y).toBeGreaterThanOrEqual(geciken.y + geciken.height)
    expect(await tasma(s)).toBe(0)
    const satirlar = await s.getByRole('region', { name: 'Son açıklamalar' }).getByRole('listitem').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height))
    expect(satirlar[0] - satirlar[1]).toBeLessThan(25) // uzun metin yalnızca bir satır daha uzun
  })
})
