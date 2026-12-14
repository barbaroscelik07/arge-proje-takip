import { describe, expect, it } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import type { TestSonucu } from '../src/kopru'
import { sonucMetni } from '../src/renderer/src/sonucListesi'
import { TestEkrani } from '../src/renderer/src/Uygulama'

// Uydurma iki sonuç: biri geçen, biri hata metniyle kalan.
const sonuclar: TestSonucu[] = [
  { ad: 'Okuma/yazma', gecti: true, sureMs: 12.4 },
  { ad: 'Kilit dosyası', gecti: false, sureMs: 340, hata: 'EBUSY: dosya başka bir işlemde açık' }
]

const beklenen = ['Okuma/yazma | Geçti | 12 ms', 'Kilit dosyası | Kaldı | 340 ms | EBUSY: dosya başka bir işlemde açık'].join('\n')

describe('sonuç listesi', () => {
  it('her test bir satır: ad, Geçti/Kaldı, süre (ms) ve hata metni', () => {
    expect(sonucMetni(sonuclar)).toBe(beklenen)
  })

  it('sonuç yoksa metin boş', () => {
    expect(sonucMetni([])).toBe('')
  })

  it('test ekranında tek bir salt okunur metin kutusunda doğru görünür', () => {
    const html = renderToStaticMarkup(<TestEkrani testKlasoru="C:\Ag\faz0_test" sonuclar={sonuclar} />)
    const kutu = html.match(/<textarea id="faz0-sonuc-listesi"([^>]*)>([\s\S]*?)<\/textarea>/)
    expect(kutu).not.toBeNull()
    expect(kutu![1]).toContain('readonly=""')
    expect(kutu![2]).toBe(beklenen)
    expect(html.match(/<textarea/g)).toHaveLength(1)
  })
})
