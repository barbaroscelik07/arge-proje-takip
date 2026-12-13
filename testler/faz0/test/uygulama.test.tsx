import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Uygulama } from '../src/renderer/src/Uygulama'

describe('Uygulama', () => {
  it('boş pencerenin kök öğesini çizer', () => {
    const html = renderToStaticMarkup(<Uygulama />)
    expect(html).toContain('id="faz0-uygulama"')
  })
})
