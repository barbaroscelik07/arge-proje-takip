// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, ProgramDurumu } from '../../../kullanici_programi/src/kopru'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'

// F2-58: Ürün adının kartın üst bandından düzenlenmesi. Ekran, ana süreç işlevleri ve dosyalar gerçektir; proje uydurmadır.
const DURUM: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }

describe('ürün adı kartın üst bandından (F2-58)', () => {
  let tmp: string
  let oto: OtomatikKayit
  let okuyucu: OzetOkuyucu
  let durum: ProgramDurumu

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-ad-'))
    const o: VeriOrtami = { agYolu: join(tmp, 'ag'), yerelKok: join(tmp, 'yerel') }
    mkdirSync(o.agYolu)
    await yeniProje(o, 'Deneme Ürün')
    durum = DURUM
    let degisti = (): void => undefined
    oto = new OtomatikKayit({ ...izlenenKayit(o), gecikme: 10, yenidenDeneme: 10 })
    okuyucu = new OzetOkuyucu(o, { degisti: () => degisti() })
    await okuyucu.yenile()
    ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
      ...(veriIsleyicileri(o, okuyucu, undefined, oto) as unknown as ArgeKopru),
      programDurumu: async () => durum,
      durumDegisti: () => () => undefined,
      ozetlerDegisti: (f) => ((degisti = f), () => undefined)
    }
  })
  afterEach(async () => {
    cleanup()
    await vi.waitFor(() => expect(oto.bekleyenDegisiklikVar()).toBe(false))
    await new Promise((r) => setTimeout(r, 100))
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  const bekle = (ms = 0): Promise<void> => act(() => new Promise<void>((r) => setTimeout(r, ms)))
  const kartiAc = async (): Promise<void> => {
    render(<Uygulama />)
    const satir = await screen.findByRole('rowheader', { name: /Deneme Ürün/ })
    fireEvent.mouseDown(satir)
    fireEvent.mouseUp(document.body)
    await bekle()
    fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ }))
    await vi.waitFor(() => expect(document.querySelector('[role="tablist"]')).not.toBeNull())
    await bekle(50)
  }
  const baslik = (): HTMLElement => screen.getByRole('heading', { level: 1 })
  const bilgilerde = (): string => {
    const b = [...document.querySelectorAll<HTMLElement>('button[aria-labelledby]')].find((x) => /^Ürün adı/.test(document.getElementById(x.getAttribute('aria-labelledby')!.split(' ')[0])?.textContent ?? ''))
    return b!.textContent!
  }

  it('Bitti: kalemle değişen ad kartın başlığında, Bilgiler sekmesinde ve Projeler tablosunda; Bilgiler\'de değişince başlıkta da', async () => {
    await kartiAc()
    fireEvent.click(within(baslik()).getByRole('button', { name: 'Ürün adı: düzenle' }))
    const kutu = within(baslik()).getByRole('textbox', { name: 'Ürün adı' })
    fireEvent.change(kutu, { target: { value: 'Yeni Ad' } })
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await bekle(50)
    expect([baslik().textContent, bilgilerde()]).toEqual(['Yeni Ad', 'Yeni Ad'])
    expect(screen.getByRole('navigation', { name: 'Konum' }).textContent).toBe('Projeler / Yeni Ad')
    // Bilgiler → başlık
    fireEvent.click([...document.querySelectorAll<HTMLElement>('button[aria-labelledby]')].find((b) => b.textContent === 'Yeni Ad')!)
    const alan = screen.getByRole('textbox', { name: /Ürün adı/ })
    fireEvent.change(alan, { target: { value: 'Son Ad' } })
    fireEvent.keyDown(alan, { key: 'Enter' })
    await bekle(50)
    expect(baslik().textContent).toBe('Son Ad')
    await vi.waitFor(() => expect(oto.bekleyenDegisiklikVar()).toBe(false))
    await vi.waitFor(async () => {
      await act(async () => void (await okuyucu.yenile())) // düzenli yenileme
      expect((await okuyucu.yereldenListe()).map((s) => (s.ozet as { urun_adi: string }).urun_adi)).toEqual(['Son Ad'])
    }, { timeout: 5000 })
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Konum' })).getByRole('button', { name: 'Projeler' }))
    await bekle(20)
    expect(screen.getByRole('rowheader').textContent).toContain('Son Ad')
    fireEvent.doubleClick(screen.getByRole('rowheader')) // tabloda salt okunur
    expect(screen.queryByRole('textbox')).toBeNull()
  }, 20_000)

  it('Bitti: boş ad kabul edilmiyor (kutu açık kalıyor); Esc vazgeçiyor', async () => {
    await kartiAc()
    fireEvent.click(within(baslik()).getByRole('button', { name: 'Ürün adı: Deneme Ürün' })) // ada basınca da açılıyor
    const kutu = (): HTMLInputElement => within(baslik()).getByRole('textbox', { name: 'Ürün adı' })
    fireEvent.change(kutu(), { target: { value: '   ' } })
    fireEvent.keyDown(kutu(), { key: 'Enter' })
    expect(kutu().getAttribute('aria-invalid')).toBe('true')
    fireEvent.change(kutu(), { target: { value: 'Başka' } })
    fireEvent.keyDown(kutu(), { key: 'Escape' })
    await bekle(20)
    expect(baslik().textContent).toBe('Deneme Ürün')
    expect(oto.bekleyenDegisiklikVar()).toBe(false)
  }, 20_000)

  it('Bakımda kalem yok, ad salt okunur', async () => {
    await kartiAc()
    cleanup()
    durum = { ...DURUM, bakim: 'açık' }
    await kartiAc()
    expect(within(baslik()).queryByRole('button')).toBeNull()
  }, 20_000)
})
