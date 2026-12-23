// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, AyGirisi, ayOku, ayYaz, CokluMetinGirisi, SiparisGelenGirisi, Tablo, type SiparisGelen } from '../../../ortak/arayuz'

afterEach(cleanup)
const kutu = (name: string) => screen.getByRole('textbox', { name })

describe('ay ve yıl girişi: SKT (F2-11l)', () => {
  it('AA.YYYY yazılıp "YYYY-AA" okunuyor; geçersiz ay kabul edilmiyor', () => {
    expect([ayYaz('2029-06'), ayYaz(null), ayYaz('bilinmiyor')]).toEqual(['06.2029', '', 'bilinmiyor'])
    expect([ayOku('6.2029'), ayOku(' 06.2029 '), ayOku('')]).toEqual([{ deger: '2029-06' }, { deger: '2029-06' }, { deger: null }])
    for (const m of ['13.2029', '0.2029', '06.29', '01.06.2029', 'haziran']) expect(ayOku(m), m).toHaveProperty('hata')
  })

  it('kutu geçersiz değerde açık kalıyor, düzeltilince veriyor', async () => {
    const onBitir = vi.fn()
    render(<AyGirisi ad="SKT" deger={null} onBitir={onBitir} onVazgec={() => {}} />)
    await userEvent.type(kutu('SKT'), '13.2029{Enter}')
    expect(screen.getByRole('alert').textContent).toContain('AA.YYYY')
    await userEvent.clear(kutu('SKT'))
    await userEvent.type(kutu('SKT'), '06.2029{Enter}')
    expect(onBitir.mock.calls).toEqual([['2029-06']])
  })
})

describe('CokluMetinGirisi ve Alan "cokluMetin": hedef PSD (F2-11l)', () => {
  const PARCALAR = ['D10', 'D50', 'D90']
  it('alanda birlikte görünüyor; Tab kutular arasında geziyor, Enter hepsini veriyor', async () => {
    const kisi = userEvent.setup()
    const onDegis = vi.fn()
    render(<Alan ad="Hedef PSD" tur="cokluMetin" deger={['≤ 5', '', '≤ 45']} parcalar={PARCALAR} onDegis={onDegis} />)
    await kisi.click(screen.getByRole('button', { name: /≤ 5 · — · ≤ 45/ }))
    expect(document.activeElement).toBe(kutu('D10'))
    await kisi.tab()
    await kisi.keyboard('10–20')
    await kisi.tab()
    expect(document.activeElement).toBe(kutu('D90'))
    expect(onDegis).not.toHaveBeenCalled()
    await kisi.keyboard('{Enter}')
    expect(onDegis.mock.calls).toEqual([[['≤ 5', '10–20', '≤ 45']]])
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('boş alanda "—"; Esc vazgeçiyor, değişmeyen değer verilmiyor, dışarı tıklamak bir kez veriyor', async () => {
    const kisi = userEvent.setup()
    const onDegis = vi.fn()
    render(
      <>
        <Alan ad="Hedef PSD" tur="cokluMetin" deger={['', '', '']} parcalar={PARCALAR} onDegis={onDegis} />
        <p>Dışarısı</p>
      </>
    )
    const ac = () => kisi.click(screen.getByRole('button', { name: /—/ }))
    await ac()
    await kisi.keyboard('5{Escape}')
    await ac()
    await kisi.keyboard('{Enter}')
    expect(onDegis).not.toHaveBeenCalled()
    await ac()
    await kisi.keyboard('≤ 5')
    await kisi.click(screen.getByText('Dışarısı'))
    expect(onDegis.mock.calls).toEqual([[['≤ 5', '', '']]])
  })

  it('zorunluysa hepsi boş bırakılamıyor', async () => {
    const onBitir = vi.fn()
    render(<CokluMetinGirisi ad="PSD" zorunlu deger={['a', '']} parcalar={['Bir', 'İki']} onBitir={onBitir} onVazgec={() => {}} />)
    await userEvent.clear(kutu('Bir'))
    await userEvent.keyboard('{Enter}')
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(onBitir).not.toHaveBeenCalled()
  })
})

describe('SiparisGelenGirisi (F2-11l)', () => {
  const BOS: SiparisGelen = { siparis: { sayi: null, birim: '' }, gelen: { sayi: null, birim: '' } }
  const kur = (deger: SiparisGelen, ek = {}) => {
    const onBitir = vi.fn()
    const onVazgec = vi.fn()
    render(<SiparisGelenGirisi ad="Miktar" deger={deger} birimler={['kg', 'g']} onBitir={onBitir} onVazgec={onVazgec} {...ek} />)
    return { onBitir, onVazgec, kisi: userEvent.setup() }
  }

  it('iki miktar birlikte veriliyor; gelen birimi seçilmediyse siparişinki', async () => {
    const { onBitir, kisi } = kur(BOS, { ilkMetin: '5' })
    await kisi.selectOptions(screen.getByRole('combobox', { name: 'Sipariş miktarı: birim' }), 'g')
    await kisi.type(kutu('Gelen miktarı'), '4,5{Enter}')
    expect(onBitir.mock.calls).toEqual([[{ siparis: { sayi: 5, birim: 'g' }, gelen: { sayi: 4.5, birim: 'g' } }]])
  })

  it('geçersiz sayıda hangi kutu olduğu işaretli ve kutu açık; değişmeyen değer ve Esc kayıt vermiyor', async () => {
    const { onBitir, onVazgec, kisi } = kur({ siparis: { sayi: 5, birim: 'kutu' }, gelen: { sayi: null, birim: '' } })
    expect((screen.getByRole('combobox', { name: 'Sipariş miktarı: birim' }) as HTMLSelectElement).value).toBe('kutu') // listeden çıkarılmış birim
    await kisi.type(kutu('Gelen miktarı'), '1.250{Enter}')
    expect(kutu('Gelen miktarı').getAttribute('aria-invalid')).toBe('true')
    expect(kutu('Sipariş miktarı').getAttribute('aria-invalid')).toBe('false')
    await kisi.clear(kutu('Gelen miktarı'))
    await kisi.keyboard('{Enter}')
    expect(onVazgec).toHaveBeenCalledOnce()
    expect(onBitir).not.toHaveBeenCalled()
  })

  it('kutuların yanındaki yazıya tıklamak girişi kapatmıyor', async () => {
    const { onBitir, onVazgec, kisi } = kur(BOS, { ilkMetin: '5' })
    await kisi.click(screen.getByText('Gelen'))
    expect(document.activeElement).toBe(kutu('Sipariş miktarı'))
    expect(onBitir.mock.calls.length + onVazgec.mock.calls.length).toBe(0)
  })

  it('tablo hücresinde: Tab kutuları gezip son kutudan yandaki hücreye geçiyor', async () => {
    const kisi = userEvent.setup()
    const onDuzenle = vi.fn()
    render(
      <Tablo
        ad="Lotlar"
        satirlar={[BOS]}
        satirKimligi={() => 'l1'}
        sutunlar={[
          { kimlik: 'miktar', baslik: 'Miktar', hucre: () => 'miktar hücresi', duzenle: (s, g) => <SiparisGelenGirisi {...g} deger={s} birimler={['kg']} /> },
          { kimlik: 'lot', baslik: 'Lot', hucre: () => 'lot hücresi' }
        ]}
        onDuzenle={onDuzenle}
      />
    )
    await kisi.click(screen.getByText('miktar hücresi'))
    await kisi.keyboard('7')
    for (let i = 0; i < 4; i++) await kisi.tab()
    expect(onDuzenle.mock.calls).toEqual([['l1', 'miktar', { siparis: { sayi: 7, birim: 'kg' }, gelen: { sayi: null, birim: 'kg' } }]])
    expect(document.activeElement?.textContent).toBe('lot hücresi')
  })
})
