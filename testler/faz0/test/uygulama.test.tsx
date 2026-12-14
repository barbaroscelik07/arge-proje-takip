import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { TestEkrani, Uygulama } from '../src/renderer/src/Uygulama'
import paket from '../package.json'

describe('Uygulama', () => {
  const html = renderToStaticMarkup(<Uygulama />)

  it('pencerenin kök öğesini çizer', () => {
    expect(html).toContain('id="faz0-uygulama"')
  })

  it('açılışta klasör seçim ekranını gösterir; yol seçilmeden test ekranı açılmaz', () => {
    expect(html).toContain('id="faz0-klasor-secimi"')
    expect(html).not.toContain('id="faz0-test-ekrani"')
  })

  it('yol seçilince test ekranı açılan faz0_test klasörünü gösterir', () => {
    const ekran = renderToStaticMarkup(<TestEkrani testKlasoru={'C:\\Ag\\faz0_test'} sonuclar={[]} />)
    expect(ekran).toContain('id="faz0-test-ekrani"')
    expect(ekran).toContain('C:\\Ag\\faz0_test')
  })

  it('sürüm numarası paket ayarlarındaki sürümle aynı', () => {
    expect(html).toContain(`<span id="faz0-surum">Sürüm ${paket.version}</span>`)
  })

  it('imza tek satırda ve büyük harfe çevrilmeden görünür', () => {
    const imza = html.match(/<span id="faz0-imza" style="([^"]*)">([^<]*)<\/span>/)
    expect(imza).not.toBeNull()
    expect(imza![2]).toBe('Design by Barbaros ÇELİK')
    expect(imza![1]).toContain('white-space:nowrap')
    expect(imza![1]).toContain('text-transform:none')
    expect(html).not.toMatch(/text-transform:\s*uppercase/)
  })
})
