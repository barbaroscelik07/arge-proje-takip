// @vitest-environment jsdom
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { bekle, ekraniAc, kartiAc, listeYazisi, listeyeDon, programiKaldir, programKur, satir, sekme } from './yardimci/program'

// F2-64a: Ekranlarda "PM" yerine "Milestone" yazar. Çalışan programın bütün ekranları: görünen yazılar, ipuçları ve ekran
// okuyucunun okuduğu adlar.
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur()
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

const pmYazilari = (): string[] =>
  [...document.body.querySelectorAll('*')]
    .flatMap((o) => [...[...o.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent!), ...['title', 'aria-label', 'placeholder', 'aria-valuetext'].map((a) => o.getAttribute(a) ?? '')])
    .filter((m) => /\bPM\b/.test(m))

it('Bitti: hiçbir ekranda "PM" yazısı yok; Projeler sütunu, seçilen projenin özeti ve proje kartı "Milestone" yazıyor', { timeout: 30_000 }, async () => {
  await ekraniAc()
  expect([...satir().closest('table')!.querySelectorAll('thead th')].map((b) => b.textContent)).toContain('Milestone ilerleme')
  expect(listeYazisi('Milestone ilerleme')).toMatch(/\d+\/\d+/)
  fireEvent.mouseDown(satir().querySelector('[role="rowheader"]')!)
  fireEvent.mouseUp(document.body)
  await bekle(300)
  expect(document.querySelector('section[aria-label="Seçilen proje"]')!.textContent).toMatch(/Genel %\d+ · Milestone %\d+/)
  expect(pmYazilari()).toEqual([])
  await kartiAc()
  await bekle(300)
  expect(screen.getByRole('region', { name: 'Milestone ilerleme' })).toBeTruthy()
  for (const s of [...document.querySelectorAll('[role="tab"]')].map((x) => x.textContent!)) {
    await sekme(s)
    await bekle(50)
    expect([s, pmYazilari()]).toEqual([s, []])
  }
  await listeyeDon()
  for (const m of [...document.querySelectorAll<HTMLElement>('nav[aria-label="Ana menü"] button')]) {
    fireEvent.click(m)
    await bekle(50)
    expect([m.textContent, pmYazilari()]).toEqual([m.textContent, []])
  }
})
