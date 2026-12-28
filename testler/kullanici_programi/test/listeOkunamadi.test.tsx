// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { rmSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'
import { webdav } from '../../veri/test/yardimci/webdav'
import { ekraniAc, olunca, program, programiAc, programiKaldir, programKur } from './yardimci/program'

// F3-45 (RAP-29): Özet klasörü olmayan ya da okunamayan ortak klasörde Projeler ekranı.
beforeEach(() => void (HTMLElement.prototype.scrollIntoView = vi.fn()))
afterEach(programiKaldir)
const uyari = (): string[] => [...document.querySelectorAll('[data-uyari]')].map((u) => `${u.getAttribute('data-uyari')}: ${u.textContent}`)
const toplam = (): HTMLElement | null => screen.queryByText('Toplam proje')
const satirlar = (): number => document.querySelectorAll('tbody [role="rowheader"]').length

describe('Projeler ekranında eksik ya da okunamayan özetler (F3-45)', { timeout: 60_000 }, () => {
  it('Bitti: ozetler\\ klasörü yokken açılan programda bütün projeler listeye geliyor', async () => {
    const { o } = await programKur(['Ürün A', 'Ürün B', 'Ürün C'])
    rmSync(join(o.agYolu, 'ozetler'), { recursive: true })
    rmSync(join(o.yerelKok, 'yerel_kopya'), { recursive: true, force: true }) // yeni bilgisayar
    await programiAc(o)
    render(<Uygulama />)
    await program.kurulum.okuyucu!.acilisDenetimi() // baslat() bunu ilk yenilemeden sonra arkada yapar
    await olunca(() => expect([satirlar(), toplam() !== null, uyari()]).toEqual([3, true, []]))
  })

  it.each([
    ['ağ yok', (): string => 'ENETUNREACH'],
    ['ortak klasör yerinde, projeler okunamıyor', (_i: string, yol: string): string | null => (/^(ozetler|projeler)/.test(yol) ? 'EIO' : null)]
  ])('Bitti: %s: "Toplam proje 0" yerine ağ uyarısı; düzelince liste ve sayılar geliyor', async (_ad, hata) => {
    const { o } = await programKur(['Ürün A', 'Ürün B'])
    rmSync(join(o.yerelKok, 'yerel_kopya'), { recursive: true, force: true })
    webdav.kur(o.agYolu, { hata: hata as never })
    await programiAc(o)
    render(<Uygulama />)
    await olunca(() => expect([uyari(), toplam(), satirlar()]).toEqual([['baglanti: Ağ klasörüne ulaşılamıyor.'], null, 0]))
    webdav.kapat()
    await program.kurulum.izleyici.denetle()
    await program.kurulum.okuyucu!.yenile()
    await olunca(() => expect([uyari(), toplam() !== null, satirlar()]).toEqual([[], true, 2]))
  })

  it('Ağ yokken bilgisayardaki liste varsa sayılar görünmeye devam ediyor', async () => {
    const { o } = await programKur(['Ürün A'])
    webdav.kur(o.agYolu, { hata: () => 'ENETUNREACH' })
    cleanup()
    await programiAc(o)
    await ekraniAc()
    await olunca(() => expect([uyari().length, toplam() !== null, satirlar()]).toEqual([1, true, 1]))
  })
})
