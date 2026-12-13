import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { Uygulama } from '../src/renderer/src/Uygulama'

describe('Uygulama', () => {
  it('boş pencereyi "Design by Barbaros ÇELİK" yazısıyla çizer', () => {
    const html = renderToStaticMarkup(<Uygulama />)
    expect(html).toContain('Design by Barbaros ÇELİK')
  })
})
