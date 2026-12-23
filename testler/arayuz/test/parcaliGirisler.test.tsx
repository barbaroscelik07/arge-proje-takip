// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, AyGirisi, ayOku, ayYaz, CokluMetinGirisi, SayiBirimGirisi, SiparisGelenGirisi, Tablo, VarYokBelgeGirisi, type SiparisGelen, type VarYokBelge } from '../../../ortak/arayuz'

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

describe('serbest birim (F2-11m)', () => {
  const BIRIMLER = ['kg', 'g', 'mg', 'L', 'mL', 'adet', 'kutu', 'şişe', 'flakon']
  const kur = (birim: string, serbestBirim?: boolean) => {
    const onBitir = vi.fn()
    render(<SayiBirimGirisi ad="Miktar" deger={{ sayi: 5, birim }} birimler={BIRIMLER} serbestBirim={serbestBirim} onBitir={onBitir} onVazgec={() => {}} />)
    return { onBitir, kisi: userEvent.setup(), birimKutusu: screen.getByRole('combobox', { name: 'Miktar: birim' }) }
  }

  it('listedeki birim yalnızca harf büyüklüğüyle ayrılıyorsa listedeki yazılışı veriliyor', async () => {
    for (const [yazilan, beklenen] of [['KG', 'kg'], [' ml ', 'mL'], ['ŞİŞE', 'şişe'], ['bidon', 'bidon'], ['Bidon ', 'Bidon']]) {
      const { onBitir, kisi, birimKutusu } = kur('g', true)
      await kisi.clear(birimKutusu)
      await kisi.type(birimKutusu, `${yazilan}{Enter}`)
      expect(onBitir.mock.calls, yazilan).toEqual([[{ sayi: 5, birim: beklenen }]])
      cleanup()
    }
  })

  it('listeden fareyle ve oklarla seçiliyor; sayıdan birime Tab ile geçiliyor, seçim girişi kapatmıyor', async () => {
    const { onBitir, kisi, birimKutusu } = kur('g', true)
    await kisi.tab()
    expect(document.activeElement).toBe(birimKutusu)
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(BIRIMLER)
    await kisi.click(screen.getByRole('option', { name: 'flakon' }))
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(document.activeElement).toBe(birimKutusu)
    await kisi.keyboard('{ArrowUp}')
    expect(onBitir).not.toHaveBeenCalled()
    await kisi.tab()
    expect(onBitir.mock.calls).toEqual([[{ sayi: 5, birim: 'şişe' }]])
  })

  it('sayı varken birim boş bırakılamıyor', async () => {
    const { onBitir, kisi, birimKutusu } = kur('kg', true)
    await kisi.clear(birimKutusu)
    await kisi.keyboard('{Enter}')
    expect(screen.getByRole('alert').textContent).toContain('Birimi yazın')
    expect(onBitir).not.toHaveBeenCalled()
  })

  it('verilmezse birim eskisi gibi yalnızca listeden seçiliyor', () => {
    expect(kur('kg').birimKutusu.tagName).toBe('SELECT')
  })

  it('"Sipariş / gelen miktar" hücresinde de geçerli: yazılan birim gelen miktara da gidiyor', async () => {
    const kisi = userEvent.setup()
    const onBitir = vi.fn()
    render(<SiparisGelenGirisi ad="Miktar" serbestBirim deger={{ siparis: { sayi: null, birim: '' }, gelen: { sayi: null, birim: '' } }} birimler={BIRIMLER} onBitir={onBitir} onVazgec={() => {}} />)
    await kisi.type(kutu('Sipariş miktarı'), '3')
    const birim = screen.getByRole('combobox', { name: 'Sipariş miktarı: birim' })
    await kisi.clear(birim)
    await kisi.type(birim, 'FLAKON')
    await kisi.type(kutu('Gelen miktarı'), '2{Enter}')
    expect(onBitir.mock.calls).toEqual([[{ siparis: { sayi: 3, birim: 'flakon' }, gelen: { sayi: 2, birim: 'flakon' } }]])
  })
})

describe('yalnızca harf büyüklüğüyle ayrılan birimler: "mM" ve "MM" (F2-11m, DEN-132)', () => {
  const kur = (birim: string, serbestBirim: boolean, birimler = ['mM', 'MM', 'kg']) => {
    cleanup()
    const [onBitir, onVazgec] = [vi.fn(), vi.fn()]
    render(<SayiBirimGirisi ad="Miktar" deger={{ sayi: 5, birim }} birimler={birimler} serbestBirim={serbestBirim} onBitir={onBitir} onVazgec={onVazgec} />)
    return { onBitir, onVazgec, kisi: userEvent.setup(), birimKutusu: screen.getByRole('combobox', { name: 'Miktar: birim' }) }
  }

  it('listeden seçilen birim olduğu gibi veriliyor', async () => {
    for (const [ilk, secilen] of [['mM', 'MM'], ['MM', 'mM']]) {
      const { onBitir, kisi, birimKutusu } = kur(ilk, false)
      await kisi.selectOptions(birimKutusu, secilen)
      await kisi.keyboard('{Enter}')
      expect(onBitir.mock.calls).toEqual([[{ sayi: 5, birim: secilen }]])
    }
  })

  it('değiştirilmeden kapatılan alan kayıt oluşturmuyor; yalnızca sayı değişince birim aynı kalıyor', async () => {
    for (const serbest of [false, true]) {
      const { onBitir, onVazgec, kisi } = kur('MM', serbest)
      await kisi.keyboard('{Enter}')
      expect([onBitir.mock.calls.length, onVazgec.mock.calls.length]).toEqual([0, 1])
      const ikinci = kur('MM', serbest)
      await ikinci.kisi.clear(kutu('Miktar'))
      await ikinci.kisi.type(kutu('Miktar'), '7{Enter}')
      expect(ikinci.onBitir.mock.calls).toEqual([[{ sayi: 7, birim: 'MM' }]])
    }
    // Listedekinden farklı yazılışla kayıtlı birim de açıp kapatınca değişmiyor.
    const kg = kur('KG', true)
    await kg.kisi.keyboard('{Enter}')
    expect([kg.onBitir.mock.calls.length, kg.onVazgec.mock.calls.length]).toEqual([0, 1])
  })

  it('serbest birimde önce harfi harfine aynı birim: yazarken, listede seçili görünürken ve oklarla', async () => {
    const { onBitir, kisi, birimKutusu } = kur('kg', true)
    await kisi.click(birimKutusu)
    await kisi.clear(birimKutusu)
    await kisi.type(birimKutusu, 'MM')
    const secili = () => screen.getAllByRole('option').filter((s) => s.getAttribute('aria-selected') === 'true').map((s) => s.textContent)
    expect(secili()).toEqual(['MM'])
    await kisi.keyboard('{ArrowUp}')
    expect(secili()).toEqual(['mM'])
    await kisi.keyboard('{ArrowDown}{ArrowDown}')
    expect(secili()).toEqual(['kg'])
    await kisi.keyboard('{ArrowUp}{Enter}')
    expect(onBitir.mock.calls).toEqual([[{ sayi: 5, birim: 'MM' }]])
  })

  it('"Sipariş / gelen miktar" hücresinde değişmeyen miktarın birimi aynı kalıyor', async () => {
    const kisi = userEvent.setup()
    const onBitir = vi.fn()
    render(<SiparisGelenGirisi ad="Miktar" serbestBirim deger={{ siparis: { sayi: 5, birim: 'KG' }, gelen: { sayi: null, birim: '' } }} birimler={['kg', 'g']} onBitir={onBitir} onVazgec={() => {}} />)
    await kisi.type(kutu('Gelen miktarı'), '4{Enter}')
    expect(onBitir.mock.calls).toEqual([[{ siparis: { sayi: 5, birim: 'KG' }, gelen: { sayi: 4, birim: 'kg' } }]])
  })
})

describe('VarYokBelgeGirisi (F2-11m)', () => {
  const kur = (deger: VarYokBelge, ek: { versiyonlu?: boolean; ilkMetin?: string } = {}) => {
    const onBitir = vi.fn()
    const onVazgec = vi.fn()
    render(<VarYokBelgeGirisi ad="DMF" deger={deger} onBitir={onBitir} onVazgec={onVazgec} {...ek} />)
    return { onBitir, onVazgec, kisi: userEvent.setup(), secim: screen.getByRole('combobox', { name: 'DMF: Var / Yok' }) }
  }
  const DOLU: VarYokBelge = { durum: 'Var', belge_no: 'DMF-12', versiyon: 'v2' }

  it('"Yok" belge bilgisini gizliyor ama silmiyor; yeniden "Var" seçilince geri geliyor', async () => {
    const { onBitir, kisi, secim } = kur(DOLU, { versiyonlu: true })
    await kisi.selectOptions(secim, 'Yok')
    expect(screen.queryAllByRole('textbox')).toHaveLength(0)
    await kisi.selectOptions(secim, 'Var')
    expect(screen.getAllByRole('textbox').map((k) => (k as HTMLInputElement).value)).toEqual(['DMF-12', 'v2'])
    await kisi.selectOptions(secim, 'Yok')
    await kisi.keyboard('{Enter}')
    expect(onBitir.mock.calls).toEqual([[{ durum: 'Yok', belge_no: 'DMF-12', versiyon: 'v2' }]])
    cleanup()
    // Kaydedilen "Yok" sonradan "Var" yapılınca da bilgiler yerinde.
    const ikinci = kur(onBitir.mock.calls[0][0], { versiyonlu: true })
    await ikinci.kisi.selectOptions(ikinci.secim, 'Var')
    expect((kutu('DMF: Belge no') as HTMLInputElement).value).toBe('DMF-12')
  })

  it('yeni belge: Var, belge no ve versiyon Tab ile geziliyor; son kutudan Tab bitiriyor', async () => {
    const { onBitir, kisi } = kur({ durum: null, belge_no: '', versiyon: '' }, { versiyonlu: true, ilkMetin: 'v' })
    await kisi.tab()
    await kisi.keyboard(' DMF-7 ')
    await kisi.tab()
    await kisi.keyboard('v1')
    expect(onBitir).not.toHaveBeenCalled()
    await kisi.tab()
    expect(onBitir.mock.calls).toEqual([[{ durum: 'Var', belge_no: 'DMF-7', versiyon: 'v1' }]])
  })

  it('versiyon istenmezse kutusu yok (CEP); değişmeyen değer ve Esc kayıt vermiyor', async () => {
    const { onBitir, onVazgec, kisi } = kur(DOLU)
    expect(screen.getAllByRole('textbox')).toHaveLength(1)
    await kisi.keyboard('{Enter}')
    expect(onVazgec).toHaveBeenCalledOnce()
    cleanup()
    const ikinci = kur(DOLU)
    await ikinci.kisi.selectOptions(ikinci.secim, 'Yok')
    await ikinci.kisi.keyboard('{Escape}')
    expect(ikinci.onVazgec).toHaveBeenCalledOnce()
    expect(onBitir.mock.calls.length + ikinci.onBitir.mock.calls.length).toBe(0)
  })
})
