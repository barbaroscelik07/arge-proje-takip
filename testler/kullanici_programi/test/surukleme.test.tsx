// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { durumAciklamasiniDegistir, projeGorevleri, VARSAYILAN_SABLON_V1 } from '@arge/veri'
import type { ArgeKopru, KartGorunumu } from '../../../kullanici_programi/src/kopru'
import { BilgilerSekmesi } from '../../../kullanici_programi/src/renderer/src/BilgilerSekmesi'
import { GorevlerSekmesi } from '../../../kullanici_programi/src/renderer/src/GorevlerSekmesi'
import { TedarikSekmesi } from '../../../kullanici_programi/src/renderer/src/TedarikSekmesi'
import { bas, bekle, degisiklik, dosyalar, hucreler, Sahne, satirlar, yaz, type Degistir } from './yardimci/kartSahnesi'

// F2-41b: satırların, bölümlerin ve alanların sırasını sürükleyerek değiştirme. jsdom yerleşim yapmaz; öğelerin yeri
// verilir (alt alta, 40 px).
beforeEach(() => {
  degisiklik.mockClear()
  HTMLElement.prototype.scrollIntoView = vi.fn()
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = { filtreSecenekleri: async () => ({ turler: [], kisiler: [], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }) }
})
afterEach(() => {
  cleanup()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})
const goster = (sekme: (g: KartGorunumu, degistir?: Degistir) => JSX.Element, acik = true, ilk = dosyalar({ gorevler: projeGorevleri(VARSAYILAN_SABLON_V1) })) => render(<Sahne ilk={ilk} acik={acik}>{sekme}</Sahne>)
const bilgiler = (g: KartGorunumu, degistir?: Degistir) => <BilgilerSekmesi proje="P-0001" dokumanlar={g.dokumanlar} bolumler={g.bolumler} degistir={degistir} onSekme={() => undefined} />
const aktarim = { setData: () => {}, effectAllowed: '' }
const kutu = (i: number): DOMRect => ({ left: 0, right: 100, width: 100, top: i * 40, bottom: i * 40 + 40, height: 40 }) as DOMRect

function olay(tur: 'dragOver' | 'drop', oge: Element, y: number): void {
  const o = createEvent[tur](oge)
  Object.defineProperties(o, { clientX: { value: 50 }, clientY: { value: y } })
  fireEvent(oge, o)
}
async function satirSurukle(tablo: string, kaynak: number, hedef: number, alta: boolean): Promise<void> {
  const s = satirlar(tablo)
  s[hedef].getBoundingClientRect = () => kutu(0)
  fireEvent.dragStart(within(s[kaynak]).getByRole('button', { name: 'Satırı taşı' }), { dataTransfer: aktarim })
  olay('dragOver', s[hedef], alta ? 35 : 5)
  olay('drop', s[hedef], alta ? 35 : 5)
  await bekle()
}
// Tablo dışındaki liste: tutamacın listesinde, verilen öğenin altına bırakır.
async function ogeSurukle(tutamac: Element, hedef: number): Promise<void> {
  let kap = tutamac.parentElement!
  while (kap.children.length < 2 || ![...kap.children].every((c) => c.querySelector('[data-tutamac]'))) kap = kap.parentElement!
  ;[...kap.children].forEach((c, i) => (c.getBoundingClientRect = () => kutu(i)))
  fireEvent.dragStart(tutamac, { dataTransfer: aktarim })
  olay('dragOver', kap, hedef * 40 + 35)
  olay('drop', kap, hedef * 40 + 35)
  await bekle()
}

describe('sürükle-bırak (F2-41b)', () => {
  it('Bitti: görev kendi grubunda taşınıyor, numaralar aynı', async () => {
    const ad = '7 · BE/BY ve klinik çalışmalar'
    goster((g, degistir) => <GorevlerSekmesi proje="P-0001" veri={g.gorevler} dokumanlar={g.dokumanlar} degistir={degistir} />)
    await bas(within(screen.getByRole('region', { name: ad })).getAllByRole('button')[0])
    await satirSurukle(ad, 0, 3, true)
    await satirSurukle(ad, 4, 0, false)
    expect(satirlar(ad).map((s) => hucreler(s)[0].textContent)).toEqual(['32', '14', '15', '17', '13'])
    expect(degisiklik).toHaveBeenCalledTimes(2)
  })

  it('Bitti: tablo satırı taşınıyor; henüz değeri olmayan boş satır taşınmıyor', async () => {
    goster((g, degistir) => <TedarikSekmesi veri={g.tedarik} degistir={degistir} />)
    for (const m of ['A', 'B', 'C']) {
      await bas(screen.getByRole('button', { name: '+ Sipariş ekle' }))
      fireEvent.keyDown(screen.getByRole('combobox', { name: 'Kategori' }), { key: 'Escape' }) // kategori boş bırakıldı
      await bekle()
      fireEvent.doubleClick(hucreler(satirlar('Tedarik').at(-1)!)[1])
      await yaz(m)
    }
    const adlar = (): (string | null)[] => satirlar('Tedarik').map((s) => hucreler(s)[1].textContent)
    await satirSurukle('Tedarik', 0, 2, true)
    expect(adlar()).toEqual(['B', 'C', 'A'])
    degisiklik.mockClear()
    await bas(screen.getByRole('button', { name: '+ Sipariş ekle' }))
    await satirSurukle('Tedarik', 3, 0, false)
    expect(degisiklik).not.toHaveBeenCalled()
  })

  it('Bitti: bölüm soldaki listeden, alan kendi bölümünde sürükleniyor; açıklama kutusu da taşınıyor', async () => {
    const ilk = dosyalar()
    for (const [kutu, metin] of [['formulasyon', 'F'], ['patent', 'P']] as const) ilk.genel.veri = durumAciklamasiniDegistir(ilk.genel.veri, kutu, metin) // aradaki iki boş kutu düğmedir (F4-29)
    goster(bilgiler, true, ilk)
    await bekle()
    const nav = screen.getByRole('navigation', { name: 'Bölümler' })
    const bolumler = (): (string | null)[] => within(nav).getAllByRole('button').map((x) => x.textContent)
    const once = bolumler()
    await ogeSurukle(nav.querySelectorAll('[data-tutamac]')[0], 1)
    expect(bolumler()).toEqual([once[1], once[0], ...once.slice(2)])
    const genel = screen.getByRole('region', { name: 'Genel Proje Bilgileri' })
    const ilkAlan = (): string => genel.querySelector('[data-tutamac]')!.parentElement!.parentElement!.textContent!
    expect(ilkAlan()).toContain('Ürün adı')
    await ogeSurukle(genel.querySelectorAll('[data-tutamac]')[0], 1)
    expect(ilkAlan()).not.toContain('Ürün adı')
    const kutular = (): (string | null)[] => screen.getAllByRole('region').map((x) => x.getAttribute('aria-label')).filter((x) => x === 'Formülasyon' || x === 'Patent')
    const ikisi = kutular()
    await ogeSurukle(screen.getByRole('region', { name: ikisi[0]! }).querySelector('[data-tutamac]')!, 1)
    expect(kutular()).toEqual([...ikisi].reverse())
  })

  it('düzenleme kapalıyken tutamaç yok', async () => {
    goster(bilgiler, false)
    await bekle()
    expect(document.querySelector('[data-tutamac], [draggable]')).toBeNull()
  })
})
