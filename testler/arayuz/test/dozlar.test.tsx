// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DozEkleOrnegi, DozListesiOrnegi, FARKLAR } from './yardimci/dozOrnegi'

// Proje adları uydurmadır.
afterEach(cleanup)
const dugme = (name: string | RegExp) => screen.getByRole<HTMLButtonElement>('button', { name })
const kutu = (name: string) => screen.getByRole<HTMLInputElement>('textbox', { name })

describe('listede ana proje (F6-06)', () => {
  it('ok dozları açıp kapatıyor; dozlar girintili, açık ana projenin zemini vurgulu', async () => {
    render(<DozListesiOrnegi bildir={() => {}} />)
    const adlar = () => screen.getAllByRole('rowheader').map((h) => h.textContent)
    expect(adlar()).toEqual(['Ürün A 10 mgJenerik', 'Ürün B Film TabletAna proje · 2 doz', 'Ürün B 10 mgJenerik', 'Ürün B 20 mgJenerik'])
    const [a, ana, doz] = screen.getAllByRole('rowheader')
    expect([a, ana, doz].map((h) => (h.firstElementChild as HTMLElement).style.paddingLeft)).toEqual(['0px', '0px', '26px'])
    const zemin = (h: HTMLElement) => h.style.background
    expect([zemin(ana), zemin(a)]).toEqual(['rgb(248, 252, 253)', 'rgb(255, 255, 255)'])
    const ok = dugme('Ürün B Film Tablet: dozlar')
    expect(ok.getAttribute('aria-expanded')).toBe('true')
    await userEvent.click(ok)
    expect(adlar()).toEqual(['Ürün A 10 mgJenerik', 'Ürün B Film TabletAna proje · 2 doz'])
    expect(zemin(screen.getAllByRole('rowheader')[1])).toBe('rgb(255, 255, 255)')
  })

  it('Durum sütununda dozların sayısı (Türkçe küçük harf)', () => {
    render(<DozListesiOrnegi bildir={() => {}} />)
    const hucre = (screen.getAllByRole('row')[2] as HTMLTableRowElement).cells[1]
    expect([...hucre.querySelectorAll('span > span')].map((s) => s.textContent)).toEqual(['1 devam ediyor', '1 iptal edildi', '2 durumu girilmemiş'])
  })

  it('ortak bilgi şeridi ana projeye götürüyor', async () => {
    const bildir = vi.fn()
    render(<DozListesiOrnegi bildir={bildir} />)
    expect(screen.getByRole('note').textContent).toContain('Bu bilgiler bütün dozlarda ortaktır.')
    await userEvent.click(dugme('Ana projede düzenle'))
    expect(bildir.mock.calls).toEqual([['anaProje']])
  })
})

describe('"Doz ekle" penceresi (F6-06)', () => {
  const ciz = (o: Omit<Parameters<typeof DozEkleOrnegi>[0], 'bildir'> = {}) => {
    const bildir = vi.fn()
    render(<DozEkleOrnegi bildir={bildir} {...o} />)
    return bildir
  }
  const varOlaniSec = async () => {
    await userEvent.click(screen.getByRole('radio', { name: 'Programdaki bir proje' }))
    await userEvent.click(dugme(/^Proje:/))
    await userEvent.click(screen.getByRole('option', { name: 'Ürün B 20 mg' }))
  }

  it('yeni doz: iki ad da yazılınca onaylanıyor, baştaki ve sondaki boşluk alınıyor', async () => {
    const bildir = ciz()
    expect(document.activeElement).toBe(kutu('Ana projenin adı'))
    expect(screen.getByText(/şablondaki 32 görevle açılır/)).toBeTruthy()
    await userEvent.type(kutu('Yeni dozun adı'), ' Ürün B 40 mg ')
    expect(dugme('Dozu ekle').disabled).toBe(true)
    await userEvent.type(kutu('Ana projenin adı'), 'Ürün B Film Tablet')
    expect(screen.getByText(/İkisi "Ürün B Film Tablet" ana projesinde toplanır/)).toBeTruthy()
    await userEvent.click(dugme('Dozu ekle'))
    expect(bildir.mock.calls).toEqual([['onay', { anaProjeAdi: 'Ürün B Film Tablet', tur: 'yeni', dozAdi: 'Ürün B 40 mg' }, {}]])
  })

  it('proje zaten bağlıysa ana projenin adı sorulmuyor', async () => {
    const bildir = ciz({ anaProje: 'Ürün B Film Tablet' })
    expect(screen.queryByRole('textbox', { name: 'Ana projenin adı' })).toBeNull()
    expect(document.activeElement).toBe(kutu('Yeni dozun adı'))
    await userEvent.type(kutu('Yeni dozun adı'), 'Ürün B 40 mg')
    await userEvent.click(dugme('Dozu ekle'))
    expect(bildir.mock.calls).toEqual([['onay', { anaProjeAdi: null, tur: 'yeni', dozAdi: 'Ürün B 40 mg' }, {}]])
  })

  it('programdaki proje: ad kutusunun yerine aranabilir liste; farklı değer yoksa ikinci adım açılmıyor', async () => {
    const bildir = ciz({ anaProje: 'Ürün B Film Tablet' })
    await userEvent.click(screen.getByRole('radio', { name: 'Programdaki bir proje' }))
    expect([screen.queryByRole('textbox'), dugme('Dozu ekle').disabled]).toEqual([null, true])
    expect(screen.getByText('Görevleri, tarihleri ve öteki siparişleri olduğu gibi kalır. Etkin madde ve siparişleri, patent, DMF / CEP ve referans ürün bilgileri ortak olur.')).toBeTruthy()
    await varOlaniSec()
    await userEvent.click(dugme('Dozu ekle'))
    expect(bildir.mock.calls).toEqual([['onay', { anaProjeAdi: null, tur: 'var', proje: 'b20' }, {}]])
    expect(screen.getByRole('dialog', { name: 'Doz ekle' })).toBeTruthy()
  })

  it('"Farklı bilgiler": ilki seçili gelir; seçimler her fark için bildirilir', async () => {
    const bildir = ciz({ anaProje: 'Ürün B Film Tablet', farklar: FARKLAR })
    await varOlaniSec()
    await userEvent.click(dugme('Dozu ekle'))
    expect(screen.getByRole('dialog', { name: 'Farklı bilgiler' })).toBeTruthy()
    expect(screen.getAllByRole('radiogroup').map((g) => g.getAttribute('aria-label'))).toEqual(FARKLAR.map((f) => f.yer))
    const bcs = within(screen.getByRole('radiogroup', { name: 'Etkin madde · BCS sınıfı' }))
    expect(bcs.getAllByRole<HTMLInputElement>('radio').map((r) => [r.labels![0].textContent, r.checked])).toEqual([['Ana projede: II', true], ['Ürün B 20 mg: IV', false]])
    expect(screen.getByText('Seçmediğiniz değeri projenin Geçmiş sekmesinde görebilirsiniz.')).toBeTruthy()
    await userEvent.click(bcs.getByRole('radio', { name: 'Ürün B 20 mg: IV' }))
    await userEvent.click(dugme('Dozu ekle'))
    expect(bildir.mock.calls.at(-1)).toEqual(['onay', { anaProjeAdi: null, tur: 'var', proje: 'b20' }, { bcs: 'eklenen', ulke: 'ilk', not: 'ilk' }])
  })

  it('ana proje yeni açılıyorsa iki seçenek de proje adıyla; "Geri" yazılanları saklıyor, seçimleri sıfırlıyor', async () => {
    const bildir = ciz({ farklar: FARKLAR })
    await userEvent.type(kutu('Ana projenin adı'), 'Ürün B Film Tablet')
    await varOlaniSec()
    await userEvent.click(dugme('Dozu ekle'))
    const ulke = () => within(screen.getByRole('radiogroup', { name: 'Menşei · Üretici A · Ülke' })).getAllByRole<HTMLInputElement>('radio')
    expect(ulke().map((r) => r.labels![0].textContent)).toEqual(['Ürün B 10 mg: Hindistan', 'Ürün B 20 mg: Çin'])
    expect(document.activeElement).toBe(dugme('Geri'))
    await userEvent.click(ulke()[1])
    await userEvent.click(dugme('Geri'))
    expect([kutu('Ana projenin adı').value, dugme(/^Proje:/).getAttribute('aria-label')]).toEqual(['Ürün B Film Tablet', 'Proje: Ürün B 20 mg'])
    await userEvent.click(dugme('Dozu ekle'))
    expect(ulke().map((r) => r.checked)).toEqual([true, false])
    expect(bildir.mock.calls.some((c) => c[0] === 'vazgec')).toBe(false)
  })

  it('Vazgeç yalnızca bildiriyor', async () => {
    const bildir = ciz()
    await userEvent.click(dugme('Vazgeç'))
    expect(bildir.mock.calls).toEqual([['vazgec']])
  })
})
