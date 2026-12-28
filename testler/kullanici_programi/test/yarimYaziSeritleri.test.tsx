// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
vi.hoisted(() => {
  sessionStorage.setItem('yarimYazi', JSON.stringify([{ no: '1', alan: 'Doz', metin: null }, { no: '2', alan: 'Planlanan bitiş', metin: '12.1' }]))
  ;(window as { arge?: object }).arge = {}
})
import { YarimYaziSeritleri } from '../../../kullanici_programi/src/renderer/src/yarimYazi'

// F3-42: Ortak klasör değişince ekran baştan yüklenir; yarım kalan yazının şeritleri yeni ekranda da durur.
afterEach(cleanup)

it('Bitti: ekran baştan yüklenince şeritler duruyor; "Tamam" yalnızca kendi şeridini kaldırıyor ve yeniden gelmiyor', () => {
  render(<YarimYaziSeritleri />)
  expect(screen.getByRole('note').textContent).toBe('Yazmakta olduğunuz "Doz" alanı kaydedildi.Tamam')
  expect(screen.getByRole('alert').textContent).toBe('"Planlanan bitiş" alanına yazdığınız "12.1" kaydedilmedi.KopyalaTamam')
  fireEvent.click(screen.getAllByText('Tamam')[0])
  expect([screen.queryByRole('note'), screen.queryByRole('alert') !== null, JSON.parse(sessionStorage.getItem('yarimYazi')!)]).toEqual([null, true, [{ no: '2', alan: 'Planlanan bitiş', metin: '12.1' }]])
})
