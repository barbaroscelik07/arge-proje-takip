import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Imza } from '../../../ortak/arayuz'

describe('Imza (F2-01, örnek bileşen)', () => {
  it('imza birebir yazılır, tek satırda kalır ve büyük harfe çevrilmez (G4)', () => {
    expect(renderToStaticMarkup(<Imza />)).toBe(
      '<span style="white-space:nowrap;text-transform:none">Design by Barbaros ÇELİK</span>'
    )
  })

  it('büyük harfe çeviren bir alanın içinde de kendi kuralını korur', () => {
    const html = renderToStaticMarkup(
      <div style={{ textTransform: 'uppercase' }}>
        <Imza />
      </div>
    )
    expect(html).toMatch(/<span style="[^"]*text-transform:none[^"]*">Design by Barbaros ÇELİK<\/span>/)
  })
})
