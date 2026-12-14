import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { DURUM_ADRESI, durumDosyasiTesti } from '../src/main/durumDosyasi'
import { sonucMetni } from '../src/renderer/src/sonucListesi'

// İnternete bağlanmadan denemek için bilgisayarın içinde küçük bir sunucu açılır.
describe('durum dosyası (yerel sunucuyla)', () => {
  let sunucu: Server
  let kok: string

  beforeAll(async () => {
    sunucu = createServer((istek, yanit) => {
      if (istek.url === '/ok') yanit.end('OK\n')
      else if (istek.url === '/off') yanit.end('OFF')
      else if (istek.url === '/garip') yanit.end('BELKİ')
      else if (istek.url === '/yanitsiz') return // hiç yanıt verilmez
      else {
        yanit.statusCode = 404
        yanit.end('yok')
      }
    })
    await new Promise<void>((r) => sunucu.listen(0, '127.0.0.1', r))
    kok = `http://127.0.0.1:${(sunucu.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    sunucu.closeAllConnections()
    await new Promise<void>((r) => sunucu.close(() => r()))
  })

  it('erişilebilir: OK okunur; içerik ve süre listede görünür', async () => {
    const sonuc = await durumDosyasiTesti(`${kok}/ok`)
    expect(sonuc).toMatchObject({ ad: 'Durum dosyası', gecti: true, bilgi: 'içerik: OK' })
    expect(sonucMetni([sonuc])).toMatch(/^Durum dosyası \| Geçti \| \d+ ms \| içerik: OK$/)
  })

  it('erişilebilir: OFF okunur', async () => {
    expect(await durumDosyasiTesti(`${kok}/off`)).toMatchObject({ gecti: true, bilgi: 'içerik: OFF' })
  })

  it('erişilemez (bağlantı kurulamıyor): "erişilemedi" yazılır, hata fırlatılmaz', async () => {
    const kapali = createServer()
    await new Promise<void>((r) => kapali.listen(0, '127.0.0.1', r))
    const port = (kapali.address() as AddressInfo).port
    await new Promise<void>((r) => kapali.close(() => r()))

    const sonuc = await durumDosyasiTesti(`http://127.0.0.1:${port}/durum.txt`)
    expect(sonuc).toMatchObject({ gecti: false, bilgi: 'erişilemedi' })
    expect(sonuc.hata).toBeTruthy()
    expect(sonucMetni([sonuc])).toMatch(/^Durum dosyası \| Kaldı \| \d+ ms \| erişilemedi \| /)
  })

  it('erişilemez (yanıt gelmiyor): zaman aşımıyla "erişilemedi" yazılır', async () => {
    const sonuc = await durumDosyasiTesti(`${kok}/yanitsiz`, 300)
    expect(sonuc).toMatchObject({ gecti: false, bilgi: 'erişilemedi', hata: '300 ms içinde yanıt gelmedi' })
  })

  it('erişilemez (dosya yok): HTTP durum kodu yazılır', async () => {
    expect(await durumDosyasiTesti(`${kok}/yok`)).toMatchObject({ gecti: false, bilgi: 'erişilemedi', hata: 'HTTP 404' })
  })

  it('içerik OK ya da OFF değilse kalır', async () => {
    expect(await durumDosyasiTesti(`${kok}/garip`)).toMatchObject({ gecti: false, bilgi: 'içerik tanınmadı' })
  })

  it('programdaki adres arge-durum reposunun durum.txt dosyası', () => {
    expect(DURUM_ADRESI).toBe('https://raw.githubusercontent.com/barbaroscelik07/arge-durum/main/durum.txt')
  })
})
