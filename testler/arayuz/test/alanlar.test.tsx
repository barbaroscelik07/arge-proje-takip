// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, ListeGirisi, sayiOku, sayiYaz, Sekmeler, Tablo, tarihOku, tarihYaz, type AlanOzellikleri } from '../../../ortak/arayuz'

afterEach(cleanup)

const tus = (key: string, ek = {}) => fireEvent.keyDown(document.activeElement!, { key, ...ek })
const kutudanCik = () => act(() => (document.activeElement as HTMLElement).blur())
const yaz = (value: string) => fireEvent.change(document.activeElement!, { target: { value } })

// Alanı çizer; onDegis çağrılarını toplar ve değeri programın yapacağı gibi geri verir.
function alan(o: AlanOzellikleri) {
  const onDegis = vi.fn()
  function Ekran() {
    const [deger, setDeger] = useState<unknown>(o.deger)
    const degis = (d: unknown) => {
      onDegis(d)
      setDeger(d)
    }
    return <Alan {...({ ...o, deger, onDegis: degis } as AlanOzellikleri)} />
  }
  render(<Ekran />)
  return onDegis
}
const degeriAc = () => fireEvent.click(screen.getByRole('button'))
const gorunen = () => screen.getByRole('button').textContent

describe('Sekmeler (F2-10)', () => {
  it('sekmeler programdan; tıklama ve oklar seçimi dışarı veriyor', () => {
    const onSec = vi.fn()
    render(<Sekmeler ad="Bölümler" sekmeler={[{ kimlik: 'a', ad: 'Bir' }, { kimlik: 'b', ad: 'İki' }, { kimlik: 'c', ad: 'Üç' }]} secili="a" onSec={onSec} />)
    expect(screen.getAllByRole('tab').map((s) => s.textContent)).toEqual(['Bir', 'İki', 'Üç'])
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Bir')
    fireEvent.click(screen.getByRole('tab', { name: 'İki' }))
    screen.getByRole('tab', { name: 'Bir' }).focus()
    tus('ArrowLeft')
    expect(document.activeElement?.textContent).toBe('Üç')
    tus('Home')
    expect(onSec.mock.calls).toEqual([['b'], ['c'], ['a']])
  })
})

describe('Alan: her tür değer gösteriyor ve değişikliği dışarı veriyor (F2-10)', () => {
  it('kısa metin', () => {
    const onDegis = alan({ tur: 'kisaMetin', ad: 'Doz', deger: '10 mg' })
    expect(gorunen()).toBe('10 mg')
    degeriAc()
    yaz(' 20 mg ')
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([['20 mg']])
    expect(gorunen()).toBe('20 mg')
    expect(document.activeElement).toBe(screen.getByRole('button'))
  })

  it('uzun metin: Enter satır başı, kutudan çıkmak bitirir', () => {
    const onDegis = alan({ tur: 'uzunMetin', ad: 'Açıklama', deger: 'Bir\nİki' })
    expect(gorunen()).toBe('Bir\nİki')
    degeriAc()
    yaz('Bir\nİki\n\n  Üç\n')
    tus('Enter')
    expect(onDegis).not.toHaveBeenCalled()
    kutudanCik()
    expect(onDegis.mock.calls).toEqual([['Bir\nİki\n\n  Üç']])
  })

  it('sayı: virgüllü yazılıyor, number olarak veriliyor', () => {
    const onDegis = alan({ tur: 'sayi', ad: 'Süre', deger: 2.5 })
    expect(gorunen()).toBe('2,5')
    degeriAc()
    yaz('1.250')
    tus('Enter')
    expect(screen.getByRole('alert').textContent).toContain('Nokta kullanmayın')
    expect(onDegis).not.toHaveBeenCalled()
    yaz('0,125')
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([[0.125]])
    degeriAc()
    yaz('')
    tus('Enter')
    expect(onDegis).toHaveBeenLastCalledWith(null)
    expect(gorunen()).toBe('—')
  })

  it('sayı + birim: birim listede yoksa da korunuyor', () => {
    const onDegis = alan({ tur: 'sayiBirim', ad: 'Miktar', deger: { sayi: 5, birim: 'fıçı' }, birimler: ['g', 'kg'] })
    expect(gorunen()).toBe('5 fıçı')
    degeriAc()
    const birim = screen.getByRole('combobox', { name: 'Miktar: birim' })
    expect([...birim.children].map((s) => s.textContent)).toEqual(['fıçı', 'g', 'kg'])
    yaz('7,5')
    birim.focus() // sayıdan birime geçmek düzenlemeyi bitirmiyor
    expect(onDegis).not.toHaveBeenCalled()
    fireEvent.change(birim, { target: { value: 'kg' } })
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([[{ sayi: 7.5, birim: 'kg' }]])
    expect(gorunen()).toBe('7,5 kg')
  })

  it('sayı + birim: boş alan açılıp kapatılınca kayıt oluşmuyor', () => {
    const onDegis = alan({ tur: 'sayiBirim', ad: 'Miktar', deger: { sayi: null, birim: '' }, birimler: ['g', 'kg'] })
    expect(gorunen()).toBe('—')
    degeriAc()
    tus('Enter')
    expect(onDegis).not.toHaveBeenCalled()
  })

  it('tarih: GG.AA.YYYY gösteriliyor, YYYY-AA-GG veriliyor; olmayan gün kabul edilmiyor', () => {
    const onDegis = alan({ tur: 'tarih', ad: 'Hedef bitiş', deger: '2027-03-15' })
    expect(gorunen()).toBe('15.03.2027')
    degeriAc()
    yaz('31.02.2027')
    tus('Enter')
    expect(screen.getByRole('alert').textContent).toContain('GG.AA.YYYY')
    yaz('1.4.2027')
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([['2027-04-01']])
    expect(gorunen()).toBe('01.04.2027')
  })

  it('açılır liste: bütün seçenekler görünüyor, tıklanan veriliyor; listede olmayan kabul edilmiyor', () => {
    const onDegis = alan({ tur: 'liste', ad: 'Form', deger: 'Tablet', secenekler: ['Tablet', 'Kapsül', 'İnhaler'] })
    degeriAc()
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Tablet', 'Kapsül', 'İnhaler'])
    yaz('Şurup')
    tus('Enter')
    expect(screen.getByRole('alert').textContent).toBe('Listeden bir değer seçin.')
    yaz('in')
    fireEvent.click(screen.getByRole('option', { name: 'İnhaler' })) // Türkçe harfle süzülüyor
    expect(onDegis.mock.calls).toEqual([['İnhaler']])
    expect(gorunen()).toBe('İnhaler')
  })

  it('serbest liste: listeden seçilebiliyor ya da yeni değer yazılabiliyor', () => {
    const onDegis = alan({ tur: 'liste', serbest: true, ad: 'Durum', deger: '', secenekler: ['Sipariş edildi', 'Temin edildi'] })
    degeriAc()
    yaz('Stok yok')
    expect(screen.queryByRole('listbox')).toBeNull()
    tus('Enter')
    degeriAc()
    tus('ArrowDown')
    tus('ArrowDown')
    tus('Enter')
    degeriAc()
    yaz('sipariş edildi') // listedeki yazılış kullanılıyor
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([['Stok yok'], ['Temin edildi'], ['Sipariş edildi']])
  })

  it('çoklu seçim: liste sırasıyla veriliyor; listeden çıkarılmış eski değer kaybolmuyor', () => {
    const onDegis = alan({ tur: 'cokluSecim', ad: 'Pazar', deger: ['Eski', 'TR'], secenekler: ['EU', 'TR', 'US'] })
    expect(gorunen()).toBe('Eski, TR')
    degeriAc()
    // Yazıya basmak odağı kutudan çıkarmıyor (çıkarsa tarayıcıda kutu kapanırdı).
    expect(fireEvent.mouseDown(screen.getByText('EU'))).toBe(false)
    fireEvent.click(screen.getByRole('checkbox', { name: 'EU' }))
    expect(onDegis).not.toHaveBeenCalled()
    tus('Enter')
    expect(onDegis.mock.calls).toEqual([[['EU', 'TR', 'Eski']]])
    degeriAc()
    fireEvent.click(screen.getByRole('checkbox', { name: 'EU' }))
    tus('Escape')
    expect(onDegis).toHaveBeenCalledTimes(1)
  })

  it('onay kutusu doğrudan işaretleniyor', () => {
    const onDegis = alan({ tur: 'onayKutusu', ad: 'BE gerekli', deger: false })
    fireEvent.click(screen.getByRole('checkbox', { name: 'BE gerekli' }))
    expect(onDegis.mock.calls).toEqual([[true]])
    expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(true)
  })
})

describe('Alan: ortak davranış (F2-10)', () => {
  it('zorunlu alan işaretli ve boş bırakılamıyor; Esc eski değere dönüyor', () => {
    const onDegis = alan({ tur: 'kisaMetin', ad: 'Ürün adı', deger: 'Ürün X', zorunlu: true })
    expect(screen.getByText('*')).toBeTruthy()
    degeriAc()
    yaz('   ')
    kutudanCik()
    expect(screen.getByRole('alert').textContent).toBe('Bu alan boş bırakılamaz.')
    screen.getByRole('textbox').focus()
    tus('Escape')
    expect(gorunen()).toBe('Ürün X')
    expect(onDegis).not.toHaveBeenCalled()
  })

  it('"Bu projeye özel" etiketi yalnızca özel alanda', () => {
    const { rerender } = render(<Alan tur="kisaMetin" ad="Sertlik" deger="80 N" ozel />)
    expect(screen.getByText('Bu projeye özel')).toBeTruthy()
    rerender(<Alan tur="kisaMetin" ad="Sertlik" deger="80 N" />)
    expect(screen.queryByText('Bu projeye özel')).toBeNull()
  })

  it('onDegis verilmeyen alan salt okunur; değer yerine programın öğesi gösterilebiliyor', () => {
    render(<Alan tur="onayKutusu" ad="BE" deger={true} />)
    render(<Alan tur="liste" ad="Durum" deger="Temin edildi" secenekler={[]} gosterim={<b>etiket</b>} />)
    expect(screen.getByText('Evet')).toBeTruthy()
    expect(screen.getByText('etiket')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('değer değişmediyse olay verilmiyor', () => {
    const onDegis = alan({ tur: 'tarih', ad: 'Tarih', deger: '2027-03-15' })
    degeriAc()
    yaz('15.3.2027')
    tus('Enter')
    expect(onDegis).not.toHaveBeenCalled()
  })

  it('giriş kutuları tablo hücresinde de çalışıyor: yazınca öneri geliyor, seçince alta geçiyor', () => {
    const onDuzenle = vi.fn()
    render(
      <Tablo
        ad="Kişiler"
        satirlar={['1', '2']}
        satirKimligi={(s) => s}
        sutunlar={[
          { kimlik: 'kisi', baslik: 'Sorumlu', hucre: (s) => `Kişi ${s}`, duzenle: (_, g) => <ListeGirisi {...g} deger="" serbest secenekler={['Kaya', 'Akın', 'Demir']} /> }
        ]}
        onDuzenle={onDuzenle}
      />
    )
    fireEvent.mouseDown(screen.getByText('Kişi 1'))
    tus('k')
    yaz('ka')
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['Kaya'])
    tus('ArrowDown')
    expect(onDuzenle).not.toHaveBeenCalled() // ok listede geziyor, tabloda değil
    tus('Enter')
    expect(onDuzenle.mock.calls).toEqual([['1', 'kisi', 'Kaya']])
    expect(document.activeElement).toBe(screen.getByText('Kişi 2'))
  })
})

describe('yazılış çevirisi (F2-10)', () => {
  it('sayılar kayıpsız gidip geliyor', () => {
    for (const s of [0, -3, 0.1, 1250, 0.0000005, 1234567.891]) expect(sayiOku(sayiYaz(s)), String(s)).toEqual({ deger: s })
    for (const m of ['1.250', '2.5', 'on', '1,2,3', '1 000', ',5']) expect(sayiOku(m), m).toHaveProperty('hata')
  })

  it('tarihler kayıpsız gidip geliyor; artık yıl doğru', () => {
    for (const t of ['2028-02-29', '2026-12-31', null]) expect(tarihOku(tarihYaz(t))).toEqual({ deger: t })
    for (const m of ['29.02.2027', '00.01.2027', '12.13.2027', '1.1.27', '2027-01-01']) expect(tarihOku(m), m).toHaveProperty('hata')
  })
})
