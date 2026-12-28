// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BasitTablo, BilgiPenceresi } from '../../../ortak/arayuz'

afterEach(cleanup)
const dugme = (name: string) => screen.getByRole('button', { name })

describe('BilgiPenceresi (F4-17b)', () => {
  it('başlık, tablo, düğmeler ve gri açıklama; odak "Kapat"ta', () => {
    render(
      <BilgiPenceresi genis baslik="Yazılamamış değişiklikler" onKapat={() => {}} eylemler={[{ ad: 'Kopyala', onSec: () => {} }]} altEylem={{ ad: 'Bir daha gösterme', aciklama: 'Kayıtlar silinmez.', onSec: () => {} }}>
        <BasitTablo ad="Değişiklikler" enAzGenislik={600} satirlar={[{ proje: 'Ürün A', deger: '' }]} satirKimligi={(s) => s.proje} sutunlar={[{ kimlik: 'p', baslik: 'Proje', hucre: (s) => s.proje }, { kimlik: 'd', baslik: 'Değer', hucre: (s) => s.deger }]} />
      </BilgiPenceresi>
    )
    const pencere = screen.getByRole('dialog', { name: 'Yazılamamış değişiklikler' })
    expect(pencere.textContent).toBe('Yazılamamış değişikliklerProjeDeğerÜrün A—Bir daha göstermeKayıtlar silinmez.KopyalaKapat')
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Bir daha gösterme', 'Kopyala', 'Kapat'])
    expect(document.activeElement).toBe(dugme('Kapat'))
  })

  it('her düğme kendi işini bildiriyor; Esc de kapatıyor', async () => {
    const [onKapat, kopyala, gosterme] = [vi.fn(), vi.fn(), vi.fn()]
    render(
      <BilgiPenceresi baslik="B" onKapat={onKapat} eylemler={[{ ad: 'Kopyala', onSec: kopyala }]} altEylem={{ ad: 'Bir daha gösterme', aciklama: 'a', onSec: gosterme }}>
        x
      </BilgiPenceresi>
    )
    for (const ad of ['Kopyala', 'Bir daha gösterme', 'Kapat']) await userEvent.click(dugme(ad))
    expect([kopyala, gosterme, onKapat].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
    fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
    expect(onKapat).toHaveBeenCalledTimes(2)
  })

  it('isteğe bağlı düğmeler verilmezse yalnızca "Kapat" var; düğmenin adı değişince odak kalıyor', async () => {
    render(
      <BilgiPenceresi baslik="B" onKapat={() => {}}>
        x
      </BilgiPenceresi>
    )
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Kapat'])
    cleanup()
    function Ekran() {
      const [tamam, setTamam] = useState(false)
      return (
        <BilgiPenceresi baslik="B" onKapat={() => {}} eylemler={[{ ad: tamam ? 'Kopyalandı' : 'Kopyala', onSec: () => setTamam(true) }]}>
          x
        </BilgiPenceresi>
      )
    }
    render(<Ekran />)
    await userEvent.click(dugme('Kopyala'))
    expect(document.activeElement).toBe(dugme('Kopyalandı'))
  })
})
