import type { Browser } from 'playwright-core'
import { afterAll, beforeAll, expect, it, describe } from 'vitest'
import { betikDerle } from './yardimci/betikDerle'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { IslemMenusu, RaporAlMenusu, SecimSatiri } from '../../../ortak/arayuz/src/index'
  window.kayit = []
  const bildir = (r) => window.kayit.push(r)
  createRoot(document.getElementById('kok')).render(
    <div style={{ fontFamily: "'IBM Plex Sans'" }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, padding: 20 }}>
        <RaporAlMenusu onRapor={bildir} />
        <IslemMenusu ad="Proje işlemleri" islemler={['raporAl', 'copeTasi']} onSec={() => {}} onRapor={bildir} />
      </div>
      <SecimSatiri ad="Seçilen projeler" metin="2 proje seçili" menu={<RaporAlMenusu onRapor={bildir} />} eylemler={[{ ad: 'Çöp kutusuna taşı', onSec: () => {} }]} />
    </div>)`

describe.skipIf(!tarayiciVar)('"Rapor al" menüsü gerçek tarayıcıda (F4-11a)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await betikDerle(PROGRAM)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  it('satırlar tek satıra sığıyor; "⋯" içinden fareyle ve klavyeyle rapor seçiliyor', async () => {
    const s = await tarayici.newPage({ viewport: { width: 600, height: 400 } })
    await s.setContent('<!doctype html><html lang="tr"><body style="margin:0"><div id="kok"></div></body></html>')
    await s.addScriptTag({ content: betik })
    await s.evaluate(() => document.fonts.ready)
    const boylar = () => s.getByRole('menuitem').evaluateAll((l) => l.map((e) => [e.scrollWidth <= e.clientWidth, e.clientHeight < 36]))
    await s.getByRole('button', { name: 'Rapor al' }).first().click()
    expect(await boylar()).toEqual([[true, true], [true, true], [true, true]])
    await s.keyboard.press('Escape')
    await s.getByRole('button', { name: 'Proje işlemleri' }).click()
    await s.getByRole('menuitem', { name: 'Rapor al' }).click()
    expect(await boylar()).toEqual([[true, true], [true, true], [true, true]])
    await s.getByRole('menuitem', { name: /Milestone/ }).click()
    await s.keyboard.press('Enter')
    await s.keyboard.press('ArrowRight')
    await s.keyboard.press('End')
    await s.keyboard.press('Enter')
    expect(await s.evaluate(() => (window as unknown as { kayit: string[] }).kayit)).toEqual(['milestone', 'durum'])

    // Seçim satırı (F4-11b): menünün düğmesi "Çöp kutusuna taşı"nın hemen solunda, aynı hizada ve boyda.
    const satir = s.getByRole('region', { name: 'Seçilen projeler' })
    const [m, c] = await Promise.all(['Rapor al', 'Çöp kutusuna taşı'].map((name) => satir.getByRole('button', { name }).boundingBox()))
    expect([m!.y, m!.height, m!.x + m!.width + 8]).toEqual([c!.y, c!.height, c!.x])
    await s.close()
  })
})
