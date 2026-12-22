// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dugme, KenarMenu, OnayPenceresi } from '../../../ortak/arayuz'

const MENU = { girisler: [], secili: '', onSec: () => {} }
const UZUN = 'Kaydedilmeyi bekliyor · Çok uzun adlı bir ürün 10 mg uzatılmış salımlı film kaplı tablet'

afterEach(cleanup)

describe('KenarMenu kayıt satırı (F2-11g)', () => {
  it('verilen yazı ağ durumunun hemen üstünde, tek satırda; tamamı ipucunda', () => {
    render(<KenarMenu {...MENU} agDurumu={{ bagli: true, saniye: 3 }} kayitDurumu={UZUN} />)
    const satir = within(screen.getByRole('navigation')).getByRole('status')
    expect(satir.textContent).toBe(UZUN)
    expect(satir.title).toBe(UZUN)
    expect(satir.nextElementSibling!.textContent).toBe('Ağ klasörü bağlı · 3 sn önce yenilendi')
    const yazi = screen.getByText(UZUN).style
    expect([yazi.whiteSpace, yazi.overflow, yazi.textOverflow]).toEqual(['nowrap', 'hidden', 'ellipsis'])
  })

  it('yazı değişince satır yenileniyor; ağ durumu verilmese de görünüyor', () => {
    const { rerender } = render(<KenarMenu {...MENU} kayitDurumu={UZUN} />)
    rerender(<KenarMenu {...MENU} kayitDurumu="Kaydediliyor…" />)
    expect(screen.getByRole('status').textContent).toBe('Kaydediliyor…')
    expect(screen.getByRole('status').title).toBe('Kaydediliyor…')
  })

  it('verilmezse ya da boşsa menü eskisiyle aynı', () => {
    const eski = renderToStaticMarkup(<KenarMenu {...MENU} agDurumu={{ bagli: false }} />)
    expect(eski).not.toContain('role="status"')
    expect(renderToStaticMarkup(<KenarMenu {...MENU} agDurumu={{ bagli: false }} kayitDurumu="" />)).toBe(eski)
  })
})

describe('Dugme kapalı hali (F2-11g)', () => {
  it.each(['ana', 'ikincil'] as const)('%s: fareyle ve klavyeyle tetiklenmiyor; açılınca çalışıyor', async (tur) => {
    const kisi = userEvent.setup()
    const onTikla = vi.fn()
    const ciz = (kapali: boolean) => (
      <Dugme tur={tur} kapali={kapali} ikon={<svg data-testid="ikon" />} onTikla={onTikla}>
        Yeni Proje
      </Dugme>
    )
    const { rerender } = render(ciz(true))
    const dugme = screen.getByRole('button', { name: 'Yeni Proje' }) as HTMLButtonElement
    await kisi.click(dugme)
    await kisi.click(screen.getByTestId('ikon'))
    await kisi.tab()
    expect(document.activeElement).not.toBe(dugme)
    dugme.focus()
    await kisi.keyboard('{Enter} ')
    expect(onTikla).not.toHaveBeenCalled()

    rerender(ciz(false))
    await kisi.click(dugme)
    await kisi.keyboard('{Enter} ')
    expect(onTikla).toHaveBeenCalledTimes(3)
  })

  it('kapalıyken soluk; verilmezse eski görünüm', () => {
    const ciz = (ek: object) => renderToStaticMarkup(<Dugme onTikla={() => {}} {...ek}>A</Dugme>)
    expect(ciz({ tur: 'ana', kapali: true })).toMatch(/disabled="".*cursor:default;background:#E5E8EC;border:none;color:#5B6576/)
    expect(ciz({ kapali: true })).toMatch(/disabled="".*background:#FFFFFF;border:1px solid #DCE2EC;color:#94A3B8/)
    expect(ciz({ tur: 'ana' })).toContain('cursor:pointer;background:#1F2933;border:none;color:#FFFFFF')
    expect(ciz({})).toContain('cursor:pointer;background:#FFFFFF;border:1px solid #DCE2EC;color:#0F1B2D')
    expect(ciz({})).not.toContain('disabled')
  })
})

describe('OnayPenceresi ekleri (F2-11g)', () => {
  // Programdaki kullanım gibi: giriş boşken onay düğmesi kapalı.
  function YeniKayit({ onOnay }: { onOnay: (ad: string) => void }) {
    const [ad, setAd] = useState('')
    return (
      <OnayPenceresi baslik="Yeni kayıt" onayAdi="Oluştur" onayKapali={ad.trim() === ''} onOnay={() => onOnay(ad)} onVazgec={() => {}}>
        <input aria-label="Ad" data-odaklan value={ad} onChange={(o) => setAd(o.target.value)} />
      </OnayPenceresi>
    )
  }

  it('açılınca odak işaretli girişte; onay düğmesi kapalıyken çalışmıyor, giriş dolunca çalışıyor', async () => {
    const kisi = userEvent.setup()
    const onOnay = vi.fn()
    render(<YeniKayit onOnay={onOnay} />)
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Ad' }))
    const onay = screen.getByRole('button', { name: 'Oluştur' }) as HTMLButtonElement
    expect(onay.disabled).toBe(true)
    await kisi.click(onay)
    expect(onOnay).not.toHaveBeenCalled()

    await kisi.type(screen.getByRole('textbox'), 'Ürün X')
    expect(document.activeElement).toBe(screen.getByRole('textbox')) // yazarken odak yerinde kalıyor
    expect(onay.disabled).toBe(false)
    await kisi.click(onay)
    expect(onOnay.mock.calls).toEqual([['Ürün X']])
  })

  it('işaretli giriş yoksa odak yine "Vazgeç" düğmesinde; onay düğmesi açık', () => {
    render(
      <OnayPenceresi baslik="Silinsin mi?" onayAdi="Sil" onOnay={() => {}} onVazgec={() => {}}>
        <input aria-label="İşaretsiz" />
      </OnayPenceresi>
    )
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Vazgeç' }))
    expect((screen.getByRole('button', { name: 'Sil' }) as HTMLButtonElement).disabled).toBe(false)
  })
})
