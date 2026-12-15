import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { surumBilgisi } from '../araclar/surumJson.mjs'
import { Uygulama } from '../src/renderer/src/Uygulama'
import paket from '../package.json'
import kilit from '../package-lock.json'

// F0-48: Sürüm numarası 0.0.4 yapıldı (F0-40: 0.0.3, F0-22: 0.0.2). Sürüm tek yerden gelir: testler/faz0/package.json.
describe('sürüm 0.0.4', () => {
  it('paket ayarlarında ve kilit dosyasında sürüm 0.0.4', () => {
    expect(paket.version).toBe('0.0.4')
    expect(kilit.version).toBe('0.0.4')
    expect(kilit.packages[''].version).toBe('0.0.4')
  })

  it('pencerede "Sürüm 0.0.4" görünür', () => {
    expect(renderToStaticMarkup(<Uygulama />)).toContain('<span id="faz0-surum">Sürüm 0.0.4</span>')
  })

  it('derlemenin zip\'e koyduğu surum.json 0.0.4', () => {
    expect(surumBilgisi(paket)).toEqual({ surum: '0.0.4' })
  })
})
