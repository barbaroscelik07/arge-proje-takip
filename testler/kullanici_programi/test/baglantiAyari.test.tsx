import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAGLANTI_DOSYASI, baglantiAyariniHazirla, kayitliAgYolu, YEREL_KLASORLER } from '../../../kullanici_programi/src/main/baglantiAyari'
import { webdav } from '../../veri/test/yardimci/webdav'
import { BAGLANTI_UYARILARI, BaglantiUyarisi } from '../../../kullanici_programi/src/renderer/src/BaglantiUyarisi'

// Testlerde ağ klasörü yerel bir geçici klasördür; şirketin ağ yolu kullanılmaz (BT-021).
describe('bağlantı ayarı (F2-04)', () => {
  let tmp: string
  let programKlasoru: string
  let agKlasoru: string
  let yerel: string

  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'arge-baglanti-'))
    programKlasoru = join(tmp, 'program')
    agKlasoru = join(tmp, 'ortak')
    yerel = join(tmp, 'yerel')
    mkdirSync(programKlasoru)
    mkdirSync(agKlasoru)
  })

  afterEach(() => {
    webdav.kapat()
    rmSync(tmp, { recursive: true, force: true })
  })

  const dosya = (): string => join(programKlasoru, BAGLANTI_DOSYASI)

  it('Bitti: dosya yokken yol bir kez soruluyor ve dosya yazılıyor; ikinci açılışta sorulmuyor', async () => {
    const yoluSor = vi.fn(async () => agKlasoru)
    const ilk = await baglantiAyariniHazirla(programKlasoru, yerel, yoluSor)
    expect(ilk).toEqual({ durum: 'hazır', agYolu: agKlasoru, soruldu: true })
    expect(yoluSor).toHaveBeenCalledTimes(1)
    expect(JSON.parse(readFileSync(dosya(), 'utf8'))).toEqual({ agYolu: agKlasoru }) // program klasörüne yazıldı

    const ikinciSor = vi.fn(async () => 'başka bir yol')
    const ikinci = await baglantiAyariniHazirla(programKlasoru, yerel, ikinciSor)
    expect(ikinciSor).not.toHaveBeenCalled()
    expect(ikinci).toEqual({ durum: 'hazır', agYolu: agKlasoru, soruldu: false })
  })

  it('Bitti: ulaşılamayan yolda uyarı durumu dönüyor (sorulmadan)', async () => {
    writeFileSync(dosya(), JSON.stringify({ agYolu: join(tmp, 'yok') }))
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, yoluSor)).toEqual({ durum: 'ulaşılamıyor', agYolu: join(tmp, 'yok'), soruldu: false, hata: 'ENOENT' })
    expect(yoluSor).not.toHaveBeenCalled()
    expect(renderToStaticMarkup(<BaglantiUyarisi durum="ulaşılamıyor" />)).toBe('<div role="alert">Ağ klasörüne ulaşılamıyor.</div>')
  })

  it('Girilen yol o an ulaşılamıyorsa dosya yine yazılıyor ve uyarı dönüyor; sonraki açılışta sorulmuyor', async () => {
    const yol = join(tmp, 'henuz-yok')
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, async () => yol)).toMatchObject({ durum: 'ulaşılamıyor', soruldu: true })
    mkdirSync(yol)
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, yoluSor)).toEqual({ durum: 'hazır', agYolu: yol, soruldu: false })
    expect(yoluSor).not.toHaveBeenCalled()
  })

  it('Yol bir dosyaysa ulaşılamıyor (klasör değil)', async () => {
    writeFileSync(join(tmp, 'dosya.txt'), 'x')
    writeFileSync(dosya(), JSON.stringify({ agYolu: join(tmp, 'dosya.txt') }))
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, async () => null)).toMatchObject({ durum: 'ulaşılamıyor', hata: 'KLASOR_DEGIL' })
  })

  it('Kullanıcı vazgeçerse dosya yazılmıyor; sonraki açılışta yine soruluyor', async () => {
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, async () => null)).toEqual({ durum: 'yol girilmedi' })
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, async () => '   ')).toEqual({ durum: 'yol girilmedi' })
    expect(existsSync(dosya())).toBe(false)
    expect((await baglantiAyariniHazirla(programKlasoru, yerel, async () => agKlasoru)).durum).toBe('hazır')
  })

  it('Dosya bozuksa sorulmuyor, dosyaya dokunulmuyor; "ayar okunamadı" dönüyor', async () => {
    writeFileSync(dosya(), '{yarım')
    const yoluSor = vi.fn(async () => agKlasoru)
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, yoluSor)).toEqual({ durum: 'ayar okunamadı', hata: 'GECERSIZ_AYAR' })
    writeFileSync(dosya(), JSON.stringify({ agYolu: '' }))
    expect(await baglantiAyariniHazirla(programKlasoru, yerel, yoluSor)).toEqual({ durum: 'ayar okunamadı', hata: 'GECERSIZ_AYAR' })
    expect(yoluSor).not.toHaveBeenCalled()
    expect(readFileSync(dosya(), 'utf8')).toBe(JSON.stringify({ agYolu: '' }))
  })

  it('Program klasörüne yazılamazsa "ayar yazılamadı" dönüyor', async () => {
    expect(await baglantiAyariniHazirla(join(tmp, 'olmayan-program-klasoru'), yerel, async () => agKlasoru)).toEqual({ durum: 'ayar yazılamadı', hata: 'ENOENT' })
  })

  describe('ortak klasörün hatırlanması (F4-38)', () => {
    const sorma = vi.fn(async () => null)
    const yeniSurum = (): string => {
      const k = join(tmp, `surum_${Math.random()}`)
      mkdirSync(k)
      return k
    }
    const icindeki = (klasor: string): unknown => (existsSync(join(klasor, BAGLANTI_DOSYASI)) ? JSON.parse(readFileSync(join(klasor, BAGLANTI_DOSYASI), 'utf8')) : null)
    beforeEach(() => sorma.mockClear())

    it('Bitti: yeni sürüm boş klasöre açılınca sorulmuyor; yol yeni klasöre de yazılıyor', async () => {
      await baglantiAyariniHazirla(programKlasoru, yerel, async () => agKlasoru)
      expect(icindeki(yerel)).toEqual({ agYolu: agKlasoru })
      const yeni = yeniSurum()
      expect(await kayitliAgYolu(yeni, yerel)).toBe(agKlasoru) // açılıştaki liste de beklemeden gelir
      expect(await baglantiAyariniHazirla(yeni, yerel, sorma)).toEqual({ durum: 'hazır', agYolu: agKlasoru, soruldu: false })
      expect([sorma.mock.calls.length, icindeki(yeni)]).toEqual([0, { agYolu: agKlasoru }])
    })

    it('Önceki sürümün program klasöründeki ayarı, bağlanınca yerel klasöre de yazılıyor', async () => {
      writeFileSync(dosya(), JSON.stringify({ agYolu: agKlasoru }))
      await baglantiAyariniHazirla(programKlasoru, yerel, sorma)
      expect(await baglantiAyariniHazirla(yeniSurum(), yerel, sorma)).toMatchObject({ durum: 'hazır', agYolu: agKlasoru })
      expect(sorma).not.toHaveBeenCalled()
    })

    it('Bitti: hatırlanan yola ulaşılamıyorsa yeniden sorulmuyor, hatırlanan yol kalıyor', async () => {
      const yok = join(tmp, 'yok')
      mkdirSync(yerel)
      writeFileSync(join(yerel, BAGLANTI_DOSYASI), JSON.stringify({ agYolu: yok }))
      expect(await baglantiAyariniHazirla(programKlasoru, yerel, sorma)).toEqual({ durum: 'ulaşılamıyor', agYolu: yok, soruldu: false, hata: 'ENOENT' })
      expect([sorma.mock.calls.length, icindeki(yerel)]).toEqual([0, { agYolu: yok }])
    })

    it('İki yerde ayrı yol varsa program klasöründeki geçerli; ona ulaşılamıyorsa yereldeki değişmiyor', async () => {
      const oteki = join(tmp, 'oteki')
      mkdirSync(oteki)
      mkdirSync(yerel)
      writeFileSync(join(yerel, BAGLANTI_DOSYASI), JSON.stringify({ agYolu: oteki }))
      writeFileSync(dosya(), JSON.stringify({ agYolu: join(tmp, 'yok') }))
      expect(await baglantiAyariniHazirla(programKlasoru, yerel, sorma)).toMatchObject({ durum: 'ulaşılamıyor', agYolu: join(tmp, 'yok') })
      expect(icindeki(yerel)).toEqual({ agYolu: oteki })
      writeFileSync(dosya(), JSON.stringify({ agYolu: agKlasoru }))
      expect(await baglantiAyariniHazirla(programKlasoru, yerel, sorma)).toMatchObject({ durum: 'hazır', agYolu: agKlasoru })
      expect(icindeki(yerel)).toEqual({ agYolu: agKlasoru })
    })

    it('Yerel klasöre yazılamıyorsa program yine bağlanıyor; yereldeki dosya bozuksa yok sayılıyor', async () => {
      writeFileSync(yerel, '') // klasör açılamaz
      expect(await baglantiAyariniHazirla(programKlasoru, yerel, async () => agKlasoru)).toMatchObject({ durum: 'hazır', soruldu: true })
      rmSync(yerel)
      mkdirSync(yerel)
      writeFileSync(join(yerel, BAGLANTI_DOSYASI), '{yarım')
      expect(await baglantiAyariniHazirla(yeniSurum(), yerel, async () => agKlasoru)).toMatchObject({ durum: 'hazır', soruldu: true })
      expect(icindeki(yerel)).toEqual({ agYolu: agKlasoru })
    })

    it('Hatırlanan yol yeni program klasörüne yazılamıyorsa yine bağlanıyor', async () => {
      await baglantiAyariniHazirla(programKlasoru, yerel, async () => agKlasoru)
      const yeni = yeniSurum()
      webdav.kur(yeni, { hata: (i) => (i === 'writeFile' ? 'EACCES' : null) })
      expect(await baglantiAyariniHazirla(yeni, yerel, sorma)).toMatchObject({ durum: 'hazır', soruldu: false })
      expect([sorma.mock.calls.length, icindeki(yeni)]).toEqual([0, null])
    })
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
