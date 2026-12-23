import { describe, expect, it } from 'vitest'
// @ts-expect-error: .mjs derleme aracının tür bildirimi yok
import { surumIstegiKontrol } from '../../../kullanici_programi/araclar/surumIstegi.mjs'

const md = (satir: string): string =>
  ['# Sürüm isteği', '', '- `surum:` satırına yayımlanacak sürüm yazılır.', '', satir, 'not: -', ''].join('\n')

describe('sürüm isteği (docs/SURUM.md)', () => {
  it('"yok" ise yayımlamaz', () => {
    expect(surumIstegiKontrol(md('surum: yok'), '0.0.1')).toEqual({ yayimla: false, surum: null })
  })

  it('paket sürümüyle aynıysa yayımlar', () => {
    expect(surumIstegiKontrol(md('surum: 0.0.1'), '0.0.1')).toEqual({ yayimla: true, surum: '0.0.1' })
  })

  it('paket sürümüyle aynı değilse durur', () => {
    expect(() => surumIstegiKontrol(md('surum: 0.0.2'), '0.0.1')).toThrow('aynı değil')
  })

  it('"surum:" satırı yoksa durur', () => {
    expect(() => surumIstegiKontrol('# boş', '0.0.1')).toThrow('bulunamadı')
  })
})
