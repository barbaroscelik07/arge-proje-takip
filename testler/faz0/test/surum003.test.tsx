import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { surumBilgisi } from '../araclar/surumJson.mjs'
import { Uygulama } from '../src/renderer/src/Uygulama'
import paket from '../package.json'
import kilit from '../package-lock.json'

// F0-40: Sürüm numarası 0.0.3 yapıldı (F0-22: 0.0.2). Sürüm tek yerden gelir: testler/faz0/package.json.
describe('sürüm 0.0.3', () => {
  it('paket ayarlarında ve kilit dosyasında sürüm 0.0.3', () => {
    expect(paket.version).toBe('0.0.3')
    expect(kilit.version).toBe('0.0.3')
    expect(kilit.packages[''].version).toBe('0.0.3')
  })

  it('pencerede "Sürüm 0.0.3" görünür', () => {
    expect(renderToStaticMarkup(<Uygulama />)).toContain('<span id="faz0-surum">Sürüm 0.0.3</span>')
  })

  it('derlemenin zip\'e koyduğu surum.json 0.0.3', () => {
    expect(surumBilgisi(paket)).toEqual({ surum: '0.0.3' })
  })
})
