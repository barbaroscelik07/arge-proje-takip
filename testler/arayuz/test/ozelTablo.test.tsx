// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BolumBasligi, TabloEklePenceresi, type SutunTuru } from '../../../ortak/arayuz'

// Kullanıcının kendi tablosu ve sütunu (F3-P8a). Türleri program verir; buradakiler denemedir.
afterEach(cleanup)
type Tur = 'metin' | 'sayi_birim' | 'liste'
const TURLER: readonly SutunTuru<Tur>[] = [{ tur: 'metin', ad: 'Kısa metin' }, { tur: 'sayi_birim', ad: 'Sayı + birim', liste: 'Birimler' }, { tur: 'liste', ad: 'Açılır liste', liste: 'Seçenekler' }]
const dugme = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement
const turSec = async (kap: HTMLElement, ad: string) => {
  await userEvent.click(within(kap).getByRole('combobox'))
  await userEvent.click(within(kap).getByRole('option', { name: ad }))
}

describe('Bölümdeki "+" menüsü (F3-25)', () => {
  it('"Alan ekle" ve "Tablo ekle" seçenekleri; seçim bildiriliyor', async () => {
    const onEkleSec = vi.fn()
    render(<BolumBasligi ad="Stabilite" onEkleSec={onEkleSec} />)
    for (const ad of ['Alan ekle', 'Tablo ekle']) {
      await userEvent.click(dugme('Stabilite: ekle'))
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(['Alan ekle', 'Tablo ekle'])
      await userEvent.click(screen.getByRole('menuitem', { name: ad }))
    }
    expect(onEkleSec.mock.calls).toEqual([['alanEkle'], ['tabloEkle']])
  })
})

describe('TabloEklePenceresi (F3-25)', () => {
  const kur = () => {
    const [onOnay, onVazgec] = [vi.fn(), vi.fn()]
    render(<TabloEklePenceresi turler={TURLER} onOnay={onOnay} onVazgec={onVazgec} />)
    return { onOnay, onVazgec, kisi: userEvent.setup() }
  }
  const sutunlar = () => screen.getAllByRole('group')
  const adKutusu = (i: number) => within(sutunlar()[i]).getByRole('textbox', { name: 'Sütun adı' })
  const onay = () => screen.getAllByRole('button', { name: 'Tablo ekle' }).pop() as HTMLButtonElement

  it('odak Tablo adında, bir boş Kısa metin sütunu var; son sütun çıkarılamıyor', () => {
    kur()
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Tablo adı/ }))
    expect(sutunlar()).toHaveLength(1)
    expect(within(sutunlar()[0]).getByRole('combobox').textContent).toBe('Kısa metin')
    expect([dugme('1. sütunu çıkar').disabled, onay().disabled]).toEqual([true, true])
  })

  it('adlar ve listeler dolunca ekleniyor; boşluklar kırpılıyor, listesiz türde seçenek yok', async () => {
    const { onOnay, kisi } = kur()
    await kisi.type(screen.getByRole('textbox', { name: /Tablo adı/ }), ' Stabilite sonuçları ')
    await kisi.type(adKutusu(0), ' Ay ')
    expect(onay().disabled).toBe(false)
    await kisi.click(dugme('+ Sütun ekle'))
    expect(document.activeElement).toBe(adKutusu(1))
    await kisi.keyboard('Sonuç')
    await turSec(sutunlar()[1], 'Açılır liste')
    expect(onay().disabled).toBe(true)
    await kisi.type(screen.getByRole('textbox', { name: 'Seçenekler (her satıra bir tane)' }), 'Uygun{Enter}{Enter} Uygun değil ')
    await kisi.click(onay())
    expect(onOnay.mock.calls).toEqual([[{ ad: 'Stabilite sonuçları', sutunlar: [{ ad: 'Ay', tur: 'metin' }, { ad: 'Sonuç', tur: 'liste', secenekler: ['Uygun', 'Uygun değil'] }] }]])
  })

  it('aynı sütun adı kabul edilmiyor (boşluk ve büyük/küçük harf ayrımı yok)', async () => {
    const { onOnay, kisi } = kur()
    await kisi.type(screen.getByRole('textbox', { name: /Tablo adı/ }), 'T')
    await kisi.type(adKutusu(0), 'İlk ay')
    await kisi.click(dugme('+ Sütun ekle'))
    await kisi.keyboard('ilk  AY ')
    expect(within(sutunlar()[1]).getByRole('alert').textContent).toBe('Bu ad zaten var.')
    expect(within(sutunlar()[0]).queryByRole('alert')).toBeNull()
    expect(onay().disabled).toBe(true)
    await kisi.click(onay())
    expect(onOnay).not.toHaveBeenCalled()
    await kisi.type(adKutusu(1), '2')
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onay().disabled).toBe(false)
  })

  it('sütun çıkarılınca ötekiler olduğu gibi kalıyor; 10 sütunda ekleme kapanıyor', async () => {
    const { kisi } = kur()
    for (let i = 0; i < 9; i++) {
      await kisi.type(adKutusu(i), `S${i + 1}`)
      await kisi.click(dugme('+ Sütun ekle'))
    }
    expect(sutunlar()).toHaveLength(10)
    const ekle = dugme('+ Sütun ekle')
    expect([ekle.getAttribute('aria-disabled'), ekle.title]).toEqual(['true', 'Bir tabloda en çok 10 sütun olabilir.'])
    await kisi.click(ekle)
    expect(sutunlar()).toHaveLength(10)
    await kisi.click(dugme('S2 sütununu çıkar'))
    expect(sutunlar().map((_, i) => (adKutusu(i) as HTMLInputElement).value)).toEqual(['S1', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8', 'S9', ''])
    expect(document.activeElement).toBe(adKutusu(0))
    expect(dugme('+ Sütun ekle').getAttribute('aria-disabled')).toBeNull()
  })
})
