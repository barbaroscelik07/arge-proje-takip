// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, CakismaSorusu } from '../../../kullanici_programi/src/kopru'
import { CakismaSorulari } from '../../../kullanici_programi/src/renderer/src/CakismaSorulari'
import { pencereYazilari, TARAFSIZ_ETIKETLER } from '../../../kullanici_programi/src/renderer/src/cakismaYazilari'

// F2-25: Çakışma sorularının pencerede alan alan sorulması (köprü taklit edilir).

const ZAMAN_E = new Date(2026, 11, 22, 9, 5).toISOString()
const ZAMAN_D = new Date(2026, 11, 22, 10, 40).toISOString()

const soru = (sizinTaraf: CakismaSorusu['alanlar'][number]['sizinTaraf']): CakismaSorusu => ({
  kimlik: 'P-0001',
  bolum: 'tedarik',
  esas: 'tedarik_r3_aaaaaaaa.dat',
  dal: 'tedarik_r3_bbbbbbbb.dat',
  zamanlar: { esas: ZAMAN_E, dal: ZAMAN_D },
  alanlar: [
    { alan: 'a', esasDeger: 'E-a', dalDeger: 'D-a', gorunen: { ad: 'Tedarik · Malzeme · Lot', esas: 'E-a', dal: 'D-a' }, sizinTaraf },
    { alan: 'b', esasDeger: { sayi: 15, birim: 'kg' }, dalDeger: null, gorunen: { ad: 'Tedarik · Malzeme · Gelen miktar', esas: '15 kg', dal: '' }, sizinTaraf }
  ]
})

let arge: { cakismalar: ReturnType<typeof vi.fn>; cakismaYanitla: ReturnType<typeof vi.fn> }
beforeEach(() => {
  arge = { cakismalar: vi.fn(), cakismaYanitla: vi.fn(async () => ({ durum: 'birleştirildi', ad: 'tedarik_r4_cccccccc.dat' })) }
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = arge as unknown as Partial<ArgeKopru>
})
afterEach(cleanup)

const secenekler = () => screen.getAllByRole('button').slice(0, 2).map((d) => [...d.children].map((c) => c.textContent))

describe('çakışma soruları (F2-25)', () => {
  it('Bu bilgisayarın dalı solda "Sizin değeriniz"; alan alan sorulur; hepsi seçilince birleşik kayıt istenir, sonra sorular yeniden alınır', async () => {
    arge.cakismalar.mockResolvedValueOnce([soru('dal')]).mockResolvedValueOnce([])
    render(<CakismaSorulari kimlik="P-0001" />)
    await screen.findByText('Alan 1 / 2')
    expect(secenekler()).toEqual([
      ['Sizin değeriniz', 'D-a'],
      ['Diğer değer', 'E-a']
    ])
    fireEvent.click(screen.getByRole('button', { name: /^Sizin değeriniz/ }))
    await screen.findByText('Alan 2 / 2')
    expect(secenekler()).toEqual([
      ['Sizin değeriniz', '(boş)'],
      ['Diğer değer', '15 kg']
    ])
    expect(arge.cakismaYanitla).not.toHaveBeenCalled() // ilk alan seçilince yazılmadı
    fireEvent.click(screen.getByRole('button', { name: /^Diğer değer/ }))
    await waitFor(() => expect(arge.cakismaYanitla).toHaveBeenCalledTimes(1))
    expect(arge.cakismaYanitla).toHaveBeenCalledWith({ kimlik: 'P-0001', bolum: 'tedarik', esas: 'tedarik_r3_aaaaaaaa.dat', dal: 'tedarik_r3_bbbbbbbb.dat', secimler: { a: 'dal', b: 'esas' } })
    await waitFor(() => expect(arge.cakismalar).toHaveBeenCalledTimes(2))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('Dalları bu bilgisayar yazmadıysa tarafsız etiketler ve kayıt zamanları; "Sonra karar ver" (aradaki alanda da) hiçbir şey yazmıyor', async () => {
    arge.cakismalar.mockResolvedValue([soru(null)])
    render(<CakismaSorulari kimlik="P-0001" />)
    await screen.findByText('Alan 1 / 2')
    expect(secenekler()).toEqual([
      ['Değer 1', 'E-a', 'kaydedildi 22.12.2026 09:05'],
      ['Değer 2', 'D-a', 'kaydedildi 22.12.2026 10:40']
    ])
    expect(document.body.textContent).not.toMatch(/önce|sonra değer/i)
    fireEvent.click(screen.getByRole('button', { name: /^Değer 1/ }))
    await screen.findByText('Alan 2 / 2')
    fireEvent.click(screen.getByRole('button', { name: 'Sonra karar ver' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(arge.cakismaYanitla).not.toHaveBeenCalled()
    expect(arge.cakismalar).toHaveBeenCalledTimes(1) // bu açılışta bir daha sorulmuyor
  })

  it('"Soru değişti" yanıtında sorular yeniden alınıyor', async () => {
    arge.cakismalar.mockResolvedValueOnce([{ ...soru('esas'), alanlar: [soru('esas').alanlar[0]] }]).mockResolvedValueOnce([])
    arge.cakismaYanitla.mockResolvedValueOnce({ durum: 'soru değişti' })
    render(<CakismaSorulari kimlik="P-0001" />)
    await screen.findByRole('button', { name: /^Sizin değeriniz/ })
    expect(screen.queryByText(/Alan 1 \//)).toBeNull() // tek alanda sıra bilgisi yok
    fireEvent.click(screen.getByRole('button', { name: /^Sizin değeriniz/ }))
    await waitFor(() => expect(arge.cakismaYanitla).toHaveBeenCalledWith(expect.objectContaining({ secimler: { a: 'esas' } })))
    await waitFor(() => expect(arge.cakismalar).toHaveBeenCalledTimes(2))
  })

  it('F2-25a: pencerede alanın görünen adı; Projeler tablosunda projenin adıyla ve sütun adıyla', () => {
    expect(pencereYazilari(soru('dal'), 0)).toMatchObject({ alan: 'Tedarik · Malzeme · Lot', sizinDegeriniz: 'D-a', digerDeger: 'E-a' })
    expect(pencereYazilari({ ...soru(null), alanlar: [soru(null).alanlar[0]] }, 0)).toEqual({ alan: 'Tedarik · Malzeme · Lot', sizinDegeriniz: 'E-a', digerDeger: 'D-a', etiketler: TARAFSIZ_ETIKETLER, kayitZamanlari: [ZAMAN_E, ZAMAN_D] })
    const durum = { alan: 'bilgiBolumleri.genel.alanlar.durum.deger', esasDeger: 'Beklemede', dalDeger: null, gorunen: { ad: 'Genel Proje Bilgileri · Durum', esas: 'Beklemede', dal: '' }, sizinTaraf: null }
    const genel: CakismaSorusu = { ...soru(null), bolum: 'genel', alanlar: [durum] }
    expect(pencereYazilari(genel, 0).alan).toBe('Genel Proje Bilgileri · Durum')
    expect(pencereYazilari(genel, 0, 'Ürün X').alan).toBe('Ürün X · Durum')
    expect(pencereYazilari({ ...genel, alanlar: [{ ...durum, alan: 'bilgiBolumleri.genel.alanlar.doz.deger', gorunen: { ...durum.gorunen, ad: 'Genel Proje Bilgileri · Doz' } }] }, 0, 'Ürün X').alan).toBe('Ürün X · Genel Proje Bilgileri · Doz')
  })

  it('MIM-48: etiket alan başına: bir alanda "Sizin değeriniz", ötekinde tarafsız', async () => {
    const s = soru('dal')
    s.alanlar[1] = { ...s.alanlar[1], sizinTaraf: null }
    arge.cakismalar.mockResolvedValueOnce([s]).mockResolvedValueOnce([])
    render(<CakismaSorulari kimlik="P-0001" />)
    await screen.findByText('Alan 1 / 2')
    expect(secenekler()).toEqual([
      ['Sizin değeriniz', 'D-a'],
      ['Diğer değer', 'E-a']
    ])
    fireEvent.click(screen.getByRole('button', { name: /^Diğer değer/ }))
    await screen.findByText('Alan 2 / 2')
    expect(secenekler()).toEqual([
      ['Değer 1', '15 kg', 'kaydedildi 22.12.2026 09:05'],
      ['Değer 2', '(boş)', 'kaydedildi 22.12.2026 10:40']
    ])
    fireEvent.click(screen.getByRole('button', { name: /^Değer 2/ }))
    await waitFor(() => expect(arge.cakismaYanitla).toHaveBeenCalledWith(expect.objectContaining({ secimler: { a: 'esas', b: 'dal' } })))
  })
})
