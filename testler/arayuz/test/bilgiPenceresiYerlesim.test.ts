import type { Browser } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { betikDerle } from './yardimci/betikDerle'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// F4-17b: jsdom yerleşim hesaplamaz; uzun listenin pencere içinde kayması gerçek tarayıcıda denenir.
const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { BasitTablo } from '../../../ortak/arayuz/src/BasitTablo'
  import { BilgiPenceresi } from '../../../ortak/arayuz/src/Pencere'
  const satirlar = [...Array(window.satirSayisi)].map((_, i) => 'Ürün ' + (i + 1))
  createRoot(document.getElementById('kok')).render(
    <BilgiPenceresi genis baslik="Değişiklikler" onKapat={() => {}} eylemler={[{ ad: 'Kopyala', onSec: () => {} }]} altEylem={{ ad: 'Bir daha gösterme', aciklama: 'Kayıtlar silinmez, bu bilgisayarda kalır.', onSec: () => {} }}>
      <BasitTablo ad="Liste" enAzGenislik={600} satirlar={satirlar} satirKimligi={(s) => s} sutunlar={[{ kimlik: 'p', baslik: 'Proje', hucre: (s) => s }]} />
    </BilgiPenceresi>
  )`

describe.skipIf(!tarayiciVar)('BilgiPenceresi yerleşimi (F4-17b)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await betikDerle(PROGRAM)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  it.each([
    ['uzun liste', 80, 1180, 700, 880],
    ['uzun liste, dar ve alçak pencere', 80, 720, 420, 672],
    ['kısa liste', 2, 1180, 700, 880]
  ])('%s: başlık ve düğmeler görünüyor, yalnızca içerik kayıyor', async (_, satirSayisi, width, height, genislik) => {
    const s = await tarayici.newPage({ viewport: { width, height } })
    await s.setContent('<!doctype html><html lang="tr"><body><div id="kok"></div></body></html>')
    await s.evaluate((n) => Object.assign(window, { satirSayisi: n }), satirSayisi)
    await s.addScriptTag({ content: betik })
    const pencere = (await s.getByRole('dialog').boundingBox())!
    expect(pencere.width).toBe(genislik)
    expect(pencere.y >= 0 && pencere.y + pencere.height <= height).toBe(true)
    const icerik = s.locator('[data-icerik]')
    const kayar = await icerik.evaluate((e) => e.scrollHeight > e.clientHeight)
    expect(kayar).toBe(satirSayisi > 2)
    if (kayar) {
      // Klavye: odak "Kapat"tan geriye gidip içeriğe gelince End en alta kaydırır.
      await icerik.focus()
      await s.keyboard.press('End')
      await s.waitForFunction(() => document.querySelector('[data-icerik]')!.scrollTop > 0)
    }
    for (const o of [s.getByRole('heading'), ...['Bir daha gösterme', 'Kopyala', 'Kapat'].map((name) => s.getByRole('button', { name }))]) {
      const k = (await o.boundingBox())!
      expect(k.y >= pencere.y && k.y + k.height <= pencere.y + pencere.height).toBe(true)
    }
    await s.close()
  })
})
