import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BAGLANTI_DOSYASI, baglantiAyariniHazirla, YEREL_KLASORLER } from '../../../kullanici_programi/src/main/baglantiAyari'
import { BAGLANTI_UYARILARI, BaglantiUyarisi } from '../../../kullanici_programi/src/renderer/src/BaglantiUyarisi'

// Testlerde ağ klasörü yerel bir geçici klasördür; şirketin ağ yolu kullanılmaz (BT-021).
describe('bağlantı ayarı (F2-04)', () => {
  let tmp: string
  let programKlasoru: string
  let agKlasoru: string

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-baglanti-'))
    programKlasoru = join(tmp, 'program')
    agKlasoru = join(tmp, 'ortak')
    mkdirSync(programKlasoru)
    mkdirSync(agKlasoru)
  })

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true })
  })

  const dosya = (): string => join(programKlasoru, BAGLANTI_DOSYASI)

  it('Bitti: dosya yokken yol bir kez soruluyor ve dosya yazılıyor; ikinci açılışta sorulmuyor', async () => {
    const yoluSor = vi.fn(async () => agKlasoru)
    const ilk = await baglantiAyariniHazirla(programKlasoru, yoluSor)
    expect(ilk).toEqual({ durum: 'hazır', agYolu: agKlasoru, soruldu: true })
    expect(yoluSor).toHaveBeenCalledTimes(1)
    expect(JSON.parse(readFileSync(dosya(), 'utf8'))).toEqual({ agYolu: agKlasoru }) // program klasörüne yazıldı

    const ikinciSor = vi.fn(async () => 'başka bir yol')
    const ikinci = await baglantiAyariniHazirla(programKlasoru, ikinciSor)
    expect(ikinciSor).not.toHaveBeenCalled()
    expect(ikinci).toEqual({ durum: 'hazır', agYolu: agKlasoru, soruldu: false })
  })

  it('Bitti: ulaşılamayan yolda uyarı durumu dönüyor (sorulmadan)', async () => {
    writeFileSync(dosya(), JSON.stringify({ agYolu: join(tmp, 'yok') }))
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yoluSor)).toEqual({ durum: 'ulaşılamıyor', agYolu: join(tmp, 'yok'), soruldu: false, hata: 'ENOENT' })
    expect(yoluSor).not.toHaveBeenCalled()
    expect(renderToStaticMarkup(<BaglantiUyarisi durum="ulaşılamıyor" />)).toBe('<div role="alert">Ağ klasörüne ulaşılamıyor.</div>')
  })

  it('Girilen yol o an ulaşılamıyorsa dosya yine yazılıyor ve uyarı dönüyor; sonraki açılışta sorulmuyor', async () => {
    const yol = join(tmp, 'henuz-yok')
    expect(await baglantiAyariniHazirla(programKlasoru, async () => yol)).toMatchObject({ durum: 'ulaşılamıyor', soruldu: true })
    mkdirSync(yol)
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yoluSor)).toEqual({ durum: 'hazır', agYolu: yol, soruldu: false })
    expect(yoluSor).not.toHaveBeenCalled()
  })

  it('Yol bir dosyaysa ulaşılamıyor (klasör değil)', async () => {
    writeFileSync(join(tmp, 'dosya.txt'), 'x')
    writeFileSync(dosya(), JSON.stringify({ agYolu: join(tmp, 'dosya.txt') }))
    expect(await baglantiAyariniHazirla(programKlasoru, async () => null)).toMatchObject({ durum: 'ulaşılamıyor', hata: 'KLASOR_DEGIL' })
  })

  it('Kullanıcı vazgeçerse dosya yazılmıyor; sonraki açılışta yine soruluyor', async () => {
    expect(await baglantiAyariniHazirla(programKlasoru, async () => null)).toEqual({ durum: 'yol girilmedi' })
    expect(await baglantiAyariniHazirla(programKlasoru, async () => '   ')).toEqual({ durum: 'yol girilmedi' })
    expect(existsSync(dosya())).toBe(false)
    expect((await baglantiAyariniHazirla(programKlasoru, async () => agKlasoru)).durum).toBe('hazır')
  })

  it('Dosya bozuksa sorulmuyor, dosyaya dokunulmuyor; "ayar okunamadı" dönüyor', async () => {
    writeFileSync(dosya(), '{yarım')
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yoluSor)).toEqual({ durum: 'ayar okunamadı', hata: 'GECERSIZ_AYAR' })
    writeFileSync(dosya(), JSON.stringify({ agYolu: '' }))
    expect(await baglantiAyariniHazirla(programKlasoru, yoluSor)).toEqual({ durum: 'ayar okunamadı', hata: 'GECERSIZ_AYAR' })
    expect(yoluSor).not.toHaveBeenCalled()
    expect(readFileSync(dosya(), 'utf8')).toBe(JSON.stringify({ agYolu: '' }))
  })

  it('Program klasörüne yazılamazsa "ayar yazılamadı" dönüyor', async () => {
    expect(await baglantiAyariniHazirla(join(tmp, 'olmayan-program-klasoru'), async () => agKlasoru)).toEqual({ durum: 'ayar yazılamadı', hata: 'ENOENT' })
  })

  it('Uyarılar: ulaşılabiliyorsa ya da durum henüz bilinmiyorsa bir şey gösterilmiyor', () => {
    expect(renderToStaticMarkup(<BaglantiUyarisi durum="hazır" />)).toBe('')
    expect(renderToStaticMarkup(<BaglantiUyarisi durum={null} />)).toBe('')
    for (const [durum, metin] of Object.entries(BAGLANTI_UYARILARI)) expect(renderToStaticMarkup(<BaglantiUyarisi durum={durum as never} />)).toContain(metin)
  })

  it('Yerel klasör C:\\ARGE_Takip\\ altında', () => {
    expect(YEREL_KLASORLER).toEqual({ kok: 'C:\\ARGE_Takip', bekleyen: 'C:\\ARGE_Takip\\bekleyen' })
  })
})
