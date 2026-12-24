import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import type { Browser } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// F3-16b: Gizli bir kutu odak alamaz; jsdom bunu bilmez. Bu yüzden açılan listenin odağı ve yeri gerçek tarayıcıda denenir.
const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { useState } from 'react'
  import { AramaliSecim } from '../../../ortak/arayuz/src/AramaliSecim'
  function Ekran() {
    const [secili, setSecili] = useState(null)
    return <div style={{ position: 'absolute', right: 20, top: 20, width: 170 }}>
      <AramaliSecim ad="Var olan proje" yerTutucu="Proje seçin" aramaAdi="Proje ara" uyanYok="Yok" secili={secili} onSec={setSecili}
        secenekler={[{ kimlik: 'a', ad: 'Ürün A · P-0001' }, { kimlik: 'b', ad: 'Ürün B · P-0002' }]} />
    </div>
  }
  createRoot(document.getElementById('kok')).render(<Ekran />)`

describe.skipIf(!tarayiciVar)('AramaliSecim gerçek tarayıcıda (F3-16b)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    const klasor = (yol: string) => fileURLToPath(new URL(yol, import.meta.url))
    const sonuc = await build({
      stdin: { contents: PROGRAM, resolveDir: klasor('.'), loader: 'tsx' },
      nodePaths: [klasor('../node_modules')],
      bundle: true,
      write: false,
      jsx: 'automatic'
    })
    betik = sonuc.outputFiles[0].text
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  it('açılınca hemen yazılıp Enter ile seçiliyor; ikinci açılışta da; liste pencereden taşmıyor', async () => {
    const s = await tarayici.newPage({ viewport: { width: 1000, height: 600 } })
    await s.setContent('<!doctype html><html lang="tr"><body><div id="kok"></div></body></html>')
    await s.addScriptTag({ content: betik })
    const dugme = s.getByRole('button')
    for (const [yazi, ad] of [['0002', 'Ürün B · P-0002'], ['urun a', 'Ürün A · P-0001']]) {
      await dugme.click()
      const [d, l] = [(await dugme.boundingBox())!, (await s.getByRole('dialog').boundingBox())!]
      expect([l.width, Math.round(l.x + l.width)]).toEqual([340, Math.round(d.x + d.width)])
      await s.keyboard.type(yazi)
      await s.keyboard.press('Enter')
      expect(await dugme.getAttribute('aria-label')).toBe(`Var olan proje: ${ad}`)
    }
  })
})
