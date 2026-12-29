// @vitest-environment jsdom
import { cleanup, fireEvent, screen } from '@testing-library/react'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { hucreDuzenleyici } from '../../../kullanici_programi/src/main/hucreDuzenleme'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { TERCIHLER_DOSYASI, TercihDeposu } from '../../../kullanici_programi/src/main/tercihler'
import { izlenenKayit } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { baskaBilgisayar, bekle, dugmeyeBas, ekraniAc, hucre, listedeYaz, listeYazisi, olunca, program, programiAc, programiKaldir, programKur, yazildi, yenile } from './yardimci/program'

// F4-26: Filtre seçiminin bu bilgisayarda saklanması ve filtreyle birlikte düzenleme, çalışan programda. Süzme ve sayılar:
// projelerEkrani.test.tsx. Projeler uydurmadır.
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur(['Alfa', 'Beta', 'Gama'])
  webdav.kur(program.o.agYolu)
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})
const adlar = (): string[] => [...document.querySelectorAll('[role="rowheader"]')].map((x) => x.querySelector('span')!.textContent!)
const menu = (ad: string): HTMLElement => [...document.querySelectorAll<HTMLElement>('section[aria-label="Filtre"] button')].find((b) => b.textContent!.startsWith(ad))!
async function sec(ad: string, ...secenekler: string[]): Promise<void> {
  fireEvent.click(menu(ad))
  await bekle()
  for (const s of secenekler) fireEvent.click(screen.getAllByRole('option').find((o) => o.children[1].textContent === s)!)
  fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })
  await bekle(10)
}
const dosya = (): string => join(program.o.yerelKok, TERCIHLER_DOSYASI)
// Program kapanır ve yeniden açılır.
async function yenidenAc(): Promise<void> {
  cleanup()
  await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 10_000)
  await programiAc(program.o)
  await ekraniAc()
}

describe('filtre seçiminin saklanması (F4-26)', { timeout: 60_000 }, () => {
  it('Bitti: seçim program yeniden açılınca duruyor, "Temizle" de saklanıyor; ağ klasörüne yazılmıyor', async () => {
    await ekraniAc()
    await listedeYaz('Durum', 'Beklemede', 1)
    await yazildi()
    await sec('Durum', 'Beklemede', 'Tamamlandı')
    expect(adlar()).toEqual(['Beta'])
    await yenidenAc()
    await olunca(() => expect([menu('Durum').textContent, adlar()]).toEqual(['Durum: 2 seçili', ['Beta']]))
    expect(readdirSync(program.o.agYolu, { recursive: true }).filter((d) => String(d).includes('tercih'))).toEqual([])
    await dugmeyeBas('Temizle')
    await yenidenAc()
    await bekle(50)
    expect([menu('Durum').textContent, adlar()]).toEqual(['Durum', ['Alfa', 'Beta', 'Gama']])
  })

  it('Seçimden hemen sonra kapanan program seçimi saklıyor', async () => {
    await ekraniAc()
    fireEvent.click(menu('Durum'))
    await bekle()
    fireEvent.click(screen.getAllByRole('option')[0])
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 10_000)
    expect(JSON.parse(readFileSync(dosya(), 'utf8'))).toMatchObject({ projeFiltresi: { Durum: ['Başlamadı'] } })
  })

  it('Dosya bozuksa filtre boş başlıyor ve yeni seçim saklanıyor; dosyadaki başka tercihe dokunulmuyor', async () => {
    writeFileSync(dosya(), '{"projeFil')
    const d = new TercihDeposu(program.o.yerelKok)
    expect(await d.oku()).toEqual({})
    await d.yaz({ projeFiltresi: { Tür: ['Jenerik'] } })
    writeFileSync(dosya(), JSON.stringify({ ...JSON.parse(readFileSync(dosya(), 'utf8')), baska: 1 }))
    await d.yaz({ projeFiltresi: { Tür: [''] } })
    expect(JSON.parse(readFileSync(dosya(), 'utf8'))).toEqual({ projeFiltresi: { Tür: [''] }, baska: 1 })
    writeFileSync(dosya(), JSON.stringify({ projeFiltresi: { Tür: 'Jenerik' } })) // biçimi tanınmıyor
    expect(await d.oku()).toEqual({})
    await d.yaz({ projeFiltresi: 'x' } as never)
    expect(existsSync(dosya())).toBe(true)
  })

  it('Yazılırken proje başkasının değişikliğiyle filtreden çıktı: satır ve yazı duruyor, kaydedilince listeden kalkıyor', async () => {
    await ekraniAc()
    await sec('Durum', 'Başlamadı')
    fireEvent.doubleClick(hucre('Formülasyon', 0))
    const kutu = hucre('Formülasyon', 0).querySelector('input')!
    fireEvent.change(kutu, { target: { value: 'Uydurma Kişi' } })
    const o = baskaBilgisayar()
    const oto = new OtomatikKayit(izlenenKayit(o))
    await hucreDuzenleyici(o, oto)({ kimlik: 'P-0001', hucreler: [{ alan: 'durum', gorulen: null, yeni: 'Beklemede' }] })
    await oto.hemenKaydet('P-0001', 'genel')
    await yenile()
    await olunca(() => expect(listeYazisi('Durum')).toBe('Beklemede'))
    expect([adlar(), hucre('Formülasyon', 0).querySelector('input')?.value]).toEqual([['Alfa', 'Beta', 'Gama'], 'Uydurma Kişi'])
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await olunca(() => expect(adlar()).toEqual(['Beta', 'Gama']))
    await yazildi()
    await dugmeyeBas('Temizle')
    expect(listeYazisi('Formülasyon')).toBe('Uydurma Kişi')
  })
})
