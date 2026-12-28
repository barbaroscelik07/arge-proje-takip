// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MetinGirisi, Tablo, TurSecimi, type TabloOzellikleri } from '../../../ortak/arayuz'

afterEach(cleanup)
interface Satir { k: string; ad: string; durum: string }
const SATIRLAR: Satir[] = ['A', 'B', 'C'].map((x) => ({ k: x, ad: `Ürün ${x}`, durum: 'Sürüyor' }))
const tablo = (o: Partial<TabloOzellikleri<Satir>> = {}) => (
  <Tablo<Satir>
    ad="Projeler"
    satirlar={SATIRLAR}
    satirKimligi={(s) => s.k}
    onDuzenle={() => {}}
    sutunlar={[
      { kimlik: 'ad', baslik: 'Proje', satirBasligi: true, hucre: (s) => s.ad },
      { kimlik: 'durum', baslik: 'Durum', hucre: (s) => s.durum, duzenle: (s, g) => <MetinGirisi {...g} deger={s.durum} /> },
      { kimlik: 'genel', baslik: 'Genel', hucre: () => '%50' }
    ]}
    ozet={{ ad: (s) => s.ad, acAdi: 'Proje kartını aç', onAc: () => {}, icerik: (s) => <p>{s.ad} bilgileri</p> }}
    {...o}
  />
)
const ozetler = () => screen.queryAllByRole('region').map((b) => b.getAttribute('aria-label'))
const ad = (x: string) => screen.getByRole('rowheader', { name: `Ürün ${x}` })
const satir = (x: string) => ad(x).closest('tr')!

describe('Tablo › satırın altında açılan özet (F4-21)', () => {
  it('salt okunur hücre satırın hemen altında açıyor; başka satır öncekini kapatıyor; aynı satır, ok ve Esc kapatıyor', async () => {
    render(tablo())
    expect(satir('A').getAttribute('aria-expanded')).toBe('false')
    await userEvent.click(ad('A'))
    expect(ozetler()).toEqual(['Ürün A özeti'])
    expect(satir('A').nextElementSibling?.textContent).toBe('Ürün A · özetProje kartını açÜrün A bilgileri')
    await userEvent.click(satir('C').cells[2])
    expect([ozetler(), satir('C').getAttribute('aria-expanded')]).toEqual([['Ürün C özeti'], 'true'])
    await userEvent.click(ad('C'))
    expect(ozetler()).toEqual([])
    await userEvent.click(ad('B'))
    await userEvent.click(screen.getByRole('button', { name: 'Özeti kapat' }))
    expect([ozetler(), satir('B').contains(document.activeElement)]).toEqual([[], true])
    await userEvent.keyboard('{Home}{Enter}')
    expect(ozetler()).toEqual(['Ürün B özeti'])
    await userEvent.keyboard('{Escape}')
    expect(ozetler()).toEqual([])
  })

  it('düzenlenen hücreye tıklamak açmıyor ve kapatmıyor', async () => {
    render(tablo())
    await userEvent.click(satir('A').cells[1])
    expect(ozetler()).toEqual([])
    await userEvent.click(ad('A'))
    await userEvent.click(satir('B').cells[1])
    expect(ozetler()).toEqual(['Ürün A özeti'])
  })

  it('kart: düğme ve ada çift tıklama açıyor; öteki sütunlara ve özetin içine çift tıklama açmıyor', async () => {
    const onAc = vi.fn()
    render(tablo({ ozet: { ad: (s) => s.ad, acAdi: 'Proje kartını aç', onAc, icerik: () => 'bilgiler' } }))
    await userEvent.dblClick(ad('B'))
    expect([onAc.mock.calls, ozetler()]).toEqual([[['B']], ['Ürün B özeti']])
    await userEvent.dblClick(ad('B')) // özeti açıkken de: kart açılır, özet açık kalır
    expect([onAc.mock.calls.length, ozetler()]).toEqual([2, ['Ürün B özeti']])
    await userEvent.dblClick(screen.getByText('bilgiler'))
    await userEvent.dblClick(satir('A').cells[2])
    expect(onAc).toHaveBeenCalledTimes(2)
    await userEvent.click(screen.getByRole('button', { name: 'Proje kartını aç' }))
    expect(onAc.mock.calls[2]).toEqual(['A'])
  })

  it('sıralama değişince özet projesiyle gidiyor, içerik yenileniyor; satırı kalkınca kapanıyor ve kendiliğinden açılmıyor', async () => {
    const { rerender } = render(tablo())
    await userEvent.click(ad('B'))
    rerender(tablo({ satirlar: [...SATIRLAR].reverse().map((s) => ({ ...s, durum: 'Yeni' })), ozet: { ad: (s) => s.ad, acAdi: 'Aç', onAc: () => {}, icerik: (s) => s.durum } }))
    expect(satir('B').nextElementSibling?.textContent).toBe('Ürün B · özetAçYeni')
    rerender(tablo({ satirlar: SATIRLAR.filter((s) => s.k !== 'B') }))
    rerender(tablo())
    expect(ozetler()).toEqual([])
  })

  it('seçime girmiyor: özet satırında seçili hücre yok ve satır işaretli', async () => {
    const onHucreSec = vi.fn()
    render(tablo({ onHucreSec }))
    await userEvent.click(ad('A'))
    expect(satir('A').nextElementSibling?.matches('[data-ayrinti]')).toBe(true)
    fireEvent.mouseDown(ad('A'))
    fireEvent.mouseDown(ad('B'), { shiftKey: true })
    expect(onHucreSec).toHaveBeenLastCalledWith({ satirlar: ['A', 'B'], sutunlar: ['ad'] })
    expect(document.querySelectorAll('[data-ayrinti] [aria-selected="true"]')).toHaveLength(0)
  })

  it('verilmezse eskisi gibi: tıklamak bir şey açmıyor', async () => {
    render(tablo({ ozet: undefined }))
    await userEvent.click(ad('A'))
    expect([ozetler(), satir('A').hasAttribute('aria-expanded')]).toEqual([[], false])
  })
})

describe('TurSecimi (F4-22)', () => {
  const TURLER = ['Jenerik', 'Lansman', 'Yeni Ürün', 'İyileştirme', 'Pasif']
  const kur = (tur = 'Jenerik', onDegis: ((t: string) => void) | null = vi.fn()) => {
    render(<TurSecimi ad="Ürün A: Tür" tur={tur} secenekler={TURLER} onDegis={onDegis ?? undefined} />)
    return onDegis
  }
  const tur = () => screen.getByRole('button', { name: /^Ürün A: Tür/ })

  it('yazıya basınca liste ve altta "Başka tür yazın"; seçince bildiriyor; simge yok', async () => {
    const onDegis = kur()
    expect([tur().textContent, document.querySelector('svg')]).toEqual(['Jenerik', null])
    await userEvent.click(tur())
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(TURLER)
    expect(screen.getByRole('textbox', { name: 'Başka tür yazın' })).toBeTruthy()
    await userEvent.click(screen.getByRole('option', { name: 'İyileştirme' }))
    expect([(onDegis as ReturnType<typeof vi.fn>).mock.calls, screen.queryByRole('listbox')]).toEqual([[['İyileştirme']], null])
  })

  it('seçili türe yeniden basmak boşaltıyor; boşken "Tür seçin" yazıyor', async () => {
    const onDegis = kur()
    await userEvent.click(tur())
    await userEvent.click(screen.getByRole('option', { name: 'Jenerik' }))
    expect(onDegis).toHaveBeenCalledWith('')
    cleanup()
    kur('')
    expect(tur().textContent).toBe('Tür seçin')
  })

  it('başka tür: Enter ve dışarı tıklamak kaydediyor, Esc kaydetmiyor; listedeki tür listedeki gibi yazılıyor', async () => {
    const onDegis = kur()
    await userEvent.click(tur())
    await userEvent.type(screen.getByRole('textbox'), ' Ortak geliştirme {Enter}')
    await userEvent.click(tur())
    await userEvent.type(screen.getByRole('textbox'), 'iyileştirme')
    await userEvent.click(document.body)
    await userEvent.click(tur())
    await userEvent.type(screen.getByRole('textbox'), 'vazgeçilen{Escape}')
    await userEvent.click(tur())
    await userEvent.click(document.body)
    expect((onDegis as ReturnType<typeof vi.fn>).mock.calls).toEqual([['Ortak geliştirme'], ['İyileştirme']])
  })

  it('klavye: Enter açıyor, oklar geziyor, sondan sonra yazma kutusu; Esc düğmeye dönüyor', async () => {
    const onDegis = kur()
    await userEvent.tab()
    await userEvent.keyboard('{Enter}{ArrowDown}{Enter}')
    expect(onDegis).toHaveBeenCalledWith('Lansman')
    await userEvent.keyboard('{Enter}{End}{ArrowDown}')
    expect(document.activeElement).toBe(screen.getByRole('textbox'))
    await userEvent.keyboard('{Escape}')
    expect([document.activeElement, screen.queryByRole('listbox')]).toEqual([tur(), null])
  })

  it('salt okunurken yalnızca yazı; tür de boşsa hiçbir şey', () => {
    kur('Pasif', null)
    expect([screen.queryByRole('button'), screen.getByText('Pasif').tagName]).toEqual([null, 'SPAN'])
    cleanup()
    kur('', null)
    expect(document.body.textContent).toBe('')
  })

  it('tabloda: özeti açmıyor, kapatmıyor, satırı seçmiyor; çift tıklamak kartı açmıyor; Esc önce listeyi kapatıyor', async () => {
    const [onAc, onSatirSec, onDegis] = [vi.fn(), vi.fn(), vi.fn()]
    render(
      tablo({
        onSatirSec,
        ozet: { ad: (s) => s.ad, acAdi: 'Aç', onAc, icerik: () => 'bilgiler' },
        sutunlar: [{ kimlik: 'ad', baslik: 'Proje', satirBasligi: true, hucre: (s, _secili, etkin) => (<><span>{s.ad}</span><TurSecimi ad={`${s.ad}: Tür`} tur="Jenerik" secenekler={TURLER} onDegis={onDegis} sekmeDisi={!etkin} /></>) }]
      })
    )
    const [a, b] = screen.getAllByRole('button', { name: /Tür/ })
    expect([a.tabIndex, b.tabIndex]).toEqual([0, -1])
    await userEvent.click(a)
    expect([ozetler(), onSatirSec.mock.calls]).toEqual([[], []])
    await userEvent.type(screen.getByRole('textbox'), 'ab')
    await userEvent.keyboard('{Escape}')
    await userEvent.dblClick(b)
    await userEvent.keyboard('{Escape}')
    expect([onAc.mock.calls, onDegis.mock.calls]).toEqual([[], []])
    await userEvent.click(screen.getByText('Ürün A'))
    await userEvent.click(b)
    expect(ozetler()).toEqual(['Ürün A özeti'])
    await userEvent.keyboard('{Escape}')
    expect([ozetler(), screen.queryByRole('listbox')]).toEqual([['Ürün A özeti'], null])
    await userEvent.keyboard('{Escape}')
    expect(ozetler()).toEqual([])
  })
})
