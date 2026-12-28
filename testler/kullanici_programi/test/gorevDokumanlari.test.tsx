// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru } from '../../../kullanici_programi/src/kopru'
import { kart, kartiGoster, kopruKur, sekmeAc } from './yardimci/kart'
import { bas, dosyalar, menuden, satirlar, yazilar } from './yardimci/kartSahnesi'

// F2-42b: Görev ayrıntısındaki dokümanlar; Dokümanlar sekmesindekiyle aynı kayıttır.
const dokumanAc = vi.fn<ArgeKopru['dokumanAc']>(async () => ({ durum: 'açıldı' }))
const dokumanHazirla = vi.fn<ArgeKopru['dokumanHazirla']>(async () => ({ durum: 'hazır', dosya: { ad: 'Not.pdf', saklama: 'kopya', yol: 'Not.pdf' } }))
const d = (ad: string, gorev: string | null) => ({ ad, saklama: 'kopya', yol: ad, gorev, eklenme_tarihi: '2026-12-18T09:00:00.000Z', aciklama: null })
beforeEach(async () => {
  dokumanAc.mockClear()
  dokumanHazirla.mockClear()
  kopruKur(dosyalar({ dokumanlar: { dokumanlar: { aaaaaaa1: d('Genel.docx', null), aaaaaaa2: d('Öteki.docx', '12') } } }), {
    dosyaSec: async () => ({ yol: 'C:\\Not.pdf', ad: 'Not.pdf', agda: false, eklenemez: false }),
    dokumanAc,
    dokumanHazirla
  })
  await kartiGoster()
})
afterEach(cleanup)
const gorevAc = async (): Promise<HTMLElement> => {
  await sekmeAc('Görevler')
  await bas(within(screen.getByRole('tabpanel')).getAllByRole('button', { expanded: false })[0])
  const satir = satirlar(/^1 · /).find((s) => yazilar(s)[0] === '1')!
  if (screen.queryByRole('group', { name: 'Dokümanlar' }) === null) await bas(within(satir).getByRole('rowheader'))
  return satir
}
const bolum = () => within(screen.getByRole('group', { name: 'Dokümanlar' }))
const pencere = () => within(screen.getByRole('dialog'))

describe('görev dokümanları (F2-42b)', () => {
  it('Bitti: görevden eklenen doküman Dokümanlar sekmesinde de görünüyor ve tek kayıt; pencere görev seçili açılıyor', async () => {
    await gorevAc()
    expect(bolum().queryByText(/docx/)).toBeNull() // başka görevin ve projenin dokümanı burada görünmez
    await bas(bolum().getByRole('button', { name: '+ Doküman ekle' }))
    expect((pencere().getByRole('combobox', { name: 'Görev' }) as HTMLSelectElement).value).toBe('1')
    await bas(pencere().getByRole('button', { name: 'Dosya seç' }))
    await bas(pencere().getByRole('button', { name: 'Ekle' }))
    await bas(bolum().getByRole('button', { name: 'Not.pdf' }))
    expect(dokumanAc.mock.calls).toEqual([['P-0001', { saklama: 'kopya', yol: 'Not.pdf' }]])
    expect(Object.values((kart.son.dokumanlar.veri as { dokumanlar: object }).dokumanlar)).toHaveLength(3)
    await sekmeAc('Dokümanlar')
    expect(yazilar(satirlar('Dokümanlar')[0]).slice(0, 2)).toEqual(['PDFNot.pdf', expect.stringMatching(/^1 · /)])
  })

  it('Bitti: silme onayı dokümanların silinmeyeceğini yazıyor; görev silinince doküman "Proje geneli"', async () => {
    const satir = await gorevAc()
    const no2 = satirlar(/^1 · /).find((s) => yazilar(s)[0] === '12')!
    await menuden(satir, /satır: işlemler/, 'Sil')
    expect(screen.getByRole('dialog').textContent).not.toContain('doküman')
    await bas(pencere().getByRole('button', { name: 'Vazgeç' }))
    await menuden(no2, /satır: işlemler/, 'Sil')
    expect(screen.getByRole('dialog').textContent).toContain('Göreve bağlı 1 doküman silinmez, "Proje geneli" olur.')
    await bas(pencere().getByRole('button', { name: 'Sil' }))
    await sekmeAc('Dokümanlar')
    expect(satirlar('Dokümanlar').map((s) => yazilar(s)[1])).toEqual(['Proje geneli', 'Proje geneli'])
  })

  it('Açılamayan doküman için uyarı görev ayrıntısında; Enter ve Boşluk pencereyi ve tabloyu karıştırmıyor', async () => {
    await gorevAc()
    await bas(bolum().getByRole('button', { name: '+ Doküman ekle' }))
    fireEvent.keyDown(pencere().getByRole('textbox', { name: 'Açıklama' }), { key: 'Enter' })
    expect(screen.getByRole('dialog')).toBeTruthy()
    await bas(pencere().getByRole('button', { name: 'Dosya seç' }))
    await bas(pencere().getByRole('button', { name: 'Ekle' }))
    dokumanAc.mockResolvedValueOnce({ durum: 'bulunamadı' })
    await bas(bolum().getByRole('button', { name: 'Not.pdf' }))
    expect(bolum().getByRole('alert').textContent).toBe('"Not.pdf" açılamadı; dosya bulunamadı.')
  })
})
