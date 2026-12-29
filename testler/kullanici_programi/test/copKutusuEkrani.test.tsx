// @vitest-environment jsdom
import { act, fireEvent, screen, within } from '@testing-library/react'
import { mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bolumuOku, copDurumu, COP_BOLUMU, kayitYaz, VERI_SEMA_SURUMU } from '@arge/veri'
import type { AktarimDurumu } from '../../../kullanici_programi/src/kopru'
import { veriIsleyicileri } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { alan, alanaYaz, baskaBilgisayar, bekle, dugmeyeBas, ekraniAc, geciciKlasor, kartiAc, listedeYaz, listeYazisi, olunca, program, programiKaldir, programKur, sekme, yavas, yazildi, yenile } from './yardimci/program'
import { timelineDosyasi } from './yardimci/excel'

// F3-24: Çöp kutusu ekranları, çalışan programda (yardimci/program.tsx). Yazma kuralları: copKutusu.test.ts. Proje ve ürün
// adları uydurmadır.
beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  Object.assign(HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.open = true }, close(this: HTMLDialogElement) { this.open = false } })
  await programKur(['Alfa', 'Beta', 'Gama'])
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

const adlar = (): string[] => [...document.querySelectorAll('[aria-label="Projeler"] tbody [role="rowheader"]')].map((x) => x.querySelector('span')!.textContent!)
const satirlar = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[aria-label="Projeler"] tbody tr:not([data-ayrinti])')]
const toplam = (): string => [...document.querySelectorAll('*')].find((x) => x.children.length === 2 && x.textContent!.startsWith('Toplam proje') || (x.children.length === 2 && x.textContent!.endsWith('Toplam proje')))!.textContent!.replace('Toplam proje', '')
// Satırlar Ctrl ile seçilir; seçim satırı çift tıklama süresi geçince açılır.
async function sec(...ad: string[]): Promise<void> {
  ad.forEach((a, i) => {
    const h = [...document.querySelectorAll<HTMLElement>('[aria-label="Projeler"] [role="rowheader"]')].find((x) => x.textContent!.startsWith(a))!
    fireEvent.mouseDown(h, { ctrlKey: i > 0 })
    fireEvent.mouseUp(document.body)
  })
  await bekle(600)
}
const secimSatiri = (): HTMLElement | null => screen.queryByRole('region', { name: 'Toplu değiştirme' })
const pencere = (): HTMLElement | null => document.querySelector('dialog')
const ctrlZ = async (): Promise<void> => {
  fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })
  await bekle(50)
}
const menuden = async (dugme: HTMLElement, islem: string): Promise<void> => {
  fireEvent.click(dugme)
  await bekle()
  const secenekler = screen.getAllByRole('menuitem')
  expect(secenekler.map((x) => x.textContent)).toEqual(islem === 'Geri yükle' ? [islem] : ['Rapor al', islem]) // F4-11
  fireEvent.click(secenekler.at(-1)!)
  await bekle(20)
}
const copDugmesi = (): HTMLElement => screen.getByRole('button', { name: /^Çöp kutusu( \(\d+\))?$/ })
const copuAc = async (): Promise<void> => {
  fireEvent.click(copDugmesi())
  await bekle(20)
}
const agda = async (kimlik: string): Promise<boolean> => copDurumu(await bolumuOku(join(program.o.agYolu, 'projeler', kimlik), COP_BOLUMU))?.copte ?? false
const baskasi = (copte: boolean, ...kimlikler: string[]): Promise<unknown> => veriIsleyicileri(baskaBilgisayar()).copKutusu!({ kimlikler, copte })

describe('çöp kutusu · Projeler listesi (F3-24)', { timeout: 60_000 }, () => {
  it('Bitti: seçili projeler onayla taşınıyor; listeden ve sayıdan çıkıyor; şeritteki "Geri al" geri getiriyor', async () => {
    await ekraniAc()
    expect(toplam()).toBe('3')
    await sec('Alfa')
    expect(secimSatiri()!.textContent).toBe('1 proje seçiliRapor alÇöp kutusuna taşı') // Durum ve Öncelik yok
    await sec('Alfa', 'Gama')
    expect(secimSatiri()!.textContent).toMatch(/^2 proje seçiliDurum.*Öncelik.*Çöp kutusuna taşı$/)
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Çöp kutusuna taşı' }))
    await bekle()
    expect(pencere()!.textContent).toBe('2 proje çöp kutusuna taşınsın mı?AlfaGamaProjeler silinmez, çöp kutusundan geri yüklenebilir.VazgeçÇöp kutusuna taşı')
    expect(document.activeElement!.textContent).toBe('Vazgeç')
    await dugmeyeBas('Vazgeç')
    expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama'])
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Çöp kutusuna taşı' }))
    await bekle()
    await dugmeyeBas('Çöp kutusuna taşı')
    await olunca(() => expect(screen.getByRole('note').textContent).toBe('2 proje çöp kutusuna taşındıGeri alKapat'))
    expect([adlar(), toplam()]).toEqual([['Beta'], '1'])
    expect([await agda('P-0001'), await agda('P-0002'), await agda('P-0003')]).toEqual([true, false, true])
    await dugmeyeBas('Geri al')
    await olunca(() => expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama']))
    expect(screen.queryByRole('note')).toBeNull()
    expect(toplam()).toBe('3')
    await yazildi()
    expect([await agda('P-0001'), await agda('P-0003')]).toEqual([false, false])
    await ctrlZ() // geri alınmış işlem ikinci kez geri alınmaz
    expect([pencere(), adlar().length]).toEqual([null, 3])
  })

  it('Ctrl+Z listede yapılan son işlemi geri alıyor: önce sonraki hücre değişikliği, sonra taşıma', async () => {
    await ekraniAc()
    await menuden(within(satirlar()[1]).getByRole('button', { name: /işlemler/ }), 'Çöp kutusuna taşı')
    expect(pencere()!.textContent).toContain('1 proje çöp kutusuna taşınsın mı?Beta')
    await dugmeyeBas('Çöp kutusuna taşı')
    await olunca(() => expect(adlar()).toEqual(['Alfa', 'Gama']))
    await listedeYaz('Durum', 'Devam ediyor', 1)
    await olunca(() => expect(listeYazisi('Durum', 1)).toBe('Devam ediyor'))
    await ctrlZ()
    await olunca(() => expect(listeYazisi('Durum', 1)).toBe('Başlamadı'))
    expect(adlar()).toEqual(['Alfa', 'Gama'])
    await ctrlZ()
    await olunca(() => expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama']))
    expect(screen.queryByRole('note')).toBeNull()
  })

  it('"Çöp kutusu" düğmesi (F4-26): sayısı; yalnızca çöptekiler, tarihiyle ve salt okunur, en yeni üstte; arama çalışıyor, kartlar değişmiyor; "Geri yükle" onaysız', async () => {
    await baskasi(true, 'P-0001')
    await bekle(20)
    await baskasi(true, 'P-0003')
    await ekraniAc()
    await yenile()
    await olunca(() => expect(adlar()).toEqual(['Beta']))
    expect(copDugmesi().textContent).toBe('Çöp kutusu (2)')
    await copuAc()
    expect(adlar()).toEqual(['Gama', 'Alfa'])
    expect([screen.getByText('Çöp kutusu · 2 proje') !== null, copDugmesi().style.background]).toEqual([true, 'rgb(31, 41, 51)'])
    expect(toplam()).toBe('1')
    const basliklar = [...document.querySelectorAll('[aria-label="Projeler"] thead th')].map((x) => x.textContent).filter((x) => x !== '')
    expect(basliklar.at(-1)).toContain('Çöpe taşındı')
    expect(listeYazisi('Çöpe taşındı')).toMatch(/^\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}$/)
    fireEvent.doubleClick(satirlar()[0].children[1])
    await bekle()
    expect(satirlar()[0].querySelector('input')).toBeNull()
    const arama = screen.getByPlaceholderText(/ara/)
    fireEvent.change(arama, { target: { value: 'gam' } })
    await bekle()
    expect(adlar()).toEqual(['Gama'])
    fireEvent.change(arama, { target: { value: '' } })
    await olunca(() => expect(adlar()).toHaveLength(2))
    await menuden(within(satirlar()[1]).getByRole('button', { name: /işlemler/ }), 'Geri yükle')
    expect(pencere()).toBeNull()
    await olunca(() => expect(adlar()).toEqual(['Gama']))
    await sec('Gama')
    expect(secimSatiri()!.textContent).toBe('1 proje seçiliGeri yükle')
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Geri yükle' }))
    await olunca(() => expect(document.body.textContent).toContain('Çöp kutusunda proje yok.'))
    expect(toplam()).toBe('3')
    expect(copDugmesi().textContent).toBe('Çöp kutusu')
    await dugmeyeBas('Projelere dön')
    expect([screen.queryByText(/^Çöp kutusu ·/), adlar()]).toEqual([null, ['Alfa', 'Beta', 'Gama']])
  })

  it('Bitti: yazılamayan proje listede kalıyor ve adıyla, nedeniyle yazıyor; ötekiler taşınıyor', async () => {
    await ekraniAc()
    let bitir = (): void => undefined
    const is = program.kurulum.otomatik!.saltOkunurken('P-0002', () => new Promise<void>((r) => (bitir = r)))
    await sec('Alfa', 'Beta')
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Çöp kutusuna taşı' }))
    await bekle()
    await dugmeyeBas('Çöp kutusuna taşı')
    await olunca(() => expect(screen.getByRole('alert').textContent).toBe("Çöp kutusuna taşınamayan projeler:Beta (proje Excel'den aktarılıyor)Kapat"))
    expect(adlar()).toEqual(['Beta', 'Gama'])
    expect(screen.getByRole('note').textContent).toContain('1 proje çöp kutusuna taşındı')
    await act(async () => {
      bitir()
      await is
    })
  })

  it('Bakım açıkken taşıma ve geri yükleme düğmeleri yok', async () => {
    await baskasi(true, 'P-0001')
    await kayitYaz(join(program.o.agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: new Date().toISOString(), veri: { acik: true }, degisenAlanlar: [] })
    await ekraniAc()
    await act(async () => void (await program.kurulum.izleyici.denetle()))
    await yenile()
    await sec('Beta')
    expect(secimSatiri()).toBeNull()
    fireEvent.click(within(satirlar()[0]).getByRole('button', { name: /işlemler/ }))
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Rapor al']) // F4-11: bakımda da alınır
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await copuAc()
    expect(adlar()).toEqual(['Alfa'])
    expect(within(satirlar()[0]).queryByRole('button', { name: /işlemler/ })).toBeNull()
  })
})

// DEN-184: Ağ yavaşken işlem sürer, liste sonucu geç gösterir.
describe('çöp kutusu · işlem sürerken Ctrl+Z (F3-24)', { timeout: 90_000 }, () => {
  const tasi = async (...ad: string[]): Promise<void> => {
    await sec(...ad)
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Çöp kutusuna taşı' }))
    await bekle()
    await dugmeyeBas('Çöp kutusuna taşı')
  }
  const serit = (): string | undefined => screen.queryByRole('note')?.textContent ?? undefined
  // Yeni dosyalar ağ listesinde 2 sn geç görünür.
  const agdaOlunca = (beklenen: boolean[]): Promise<void> => olunca(async () => expect([await agda('P-0001'), await agda('P-0002'), await agda('P-0003')]).toEqual(beklenen))
  // Bütün işlemler bitince (sıradaki boş istek en sonda yanıtlanır)
  const isler = async (): Promise<void> => {
    await act(async () => void (await program.arge.copKutusu({ kimlikler: [], copte: true })))
    await yazildi()
    await yenile()
  }

  it('Hücre değişikliğinden sonra taşınıp hemen Ctrl+Z: taşıma geri alınıyor, hücre değişmiyor, şerit kalmıyor; ikinci Ctrl+Z hücreyi geri alıyor', async () => {
    await ekraniAc()
    await listedeYaz('Durum', 'Devam ediyor', 0)
    await yazildi()
    yavas()
    await tasi('Beta')
    expect(adlar()).toContain('Beta') // listeden henüz çıkmadı
    await ctrlZ()
    await isler()
    expect([adlar(), listeYazisi('Durum', 0), serit()]).toEqual([['Alfa', 'Beta', 'Gama'], 'Devam ediyor', undefined])
    await agdaOlunca([false, false, false])
    await ctrlZ()
    await olunca(() => expect(listeYazisi('Durum', 0)).toBe('Başlamadı'))
  })

  it('Toplu taşıma sürerken bir proje daha taşınıp Ctrl+Z: yalnızca son taşıma geri alınıyor; ikinci Ctrl+Z toplu taşımayı geri alıyor', async () => {
    await ekraniAc()
    yavas()
    await tasi('Alfa', 'Beta')
    await tasi('Gama')
    expect(adlar()).toContain('Gama')
    await ctrlZ()
    await isler()
    expect([adlar(), serit()]).toEqual([['Gama'], '2 proje çöp kutusuna taşındıGeri alKapat'])
    await agdaOlunca([true, true, false])
    await ctrlZ()
    await isler()
    expect([adlar(), serit()]).toEqual([['Alfa', 'Beta', 'Gama'], undefined])
    await agdaOlunca([false, false, false])
  })

  it('Toplu taşıma sürerken geri alınıyor: projeler geri geliyor, "taşındı" şeridi hiç görünmüyor', async () => {
    await ekraniAc()
    yavas()
    await tasi('Alfa', 'Beta', 'Gama')
    await ctrlZ()
    const gorulen: (string | undefined)[] = []
    let bitti = false
    void program.arge.copKutusu({ kimlikler: [], copte: true }).then(() => (bitti = true))
    while (!bitti) {
      gorulen.push(serit())
      await bekle(20)
    }
    await isler()
    expect([adlar(), new Set([...gorulen, serit()])]).toEqual([['Alfa', 'Beta', 'Gama'], new Set([undefined])])
    await agdaOlunca([false, false, false])
  })

  it('Geri yüklemeden hemen sonra Ctrl+Z, geri yüklemeyi (onayla) geri alıyor; onun ardından önceki taşıma geri alınıyor', async () => {
    await ekraniAc()
    await tasi('Beta')
    await tasi('Alfa')
    await isler()
    yavas()
    await copuAc()
    await menuden(within(satirlar()[adlar().indexOf('Alfa')]).getByRole('button', { name: /işlemler/ }), 'Geri yükle')
    expect(adlar()).toContain('Alfa') // çöp kutusundan henüz çıkmadı
    await ctrlZ()
    expect(pencere()!.textContent).toContain('1 proje çöp kutusuna taşınsın mı?Alfa')
    await dugmeyeBas('Çöp kutusuna taşı')
    await ctrlZ() // Alfa'nın taşınması; liste iki işlem geride
    expect(pencere()).toBeNull()
    await isler()
    expect([adlar(), serit()]).toEqual([['Beta'], undefined])
    await agdaOlunca([false, true, false])
    await ctrlZ()
    await isler()
    await agdaOlunca([false, false, false])
  })

  it('İşlem sürerken başlatılan ikinci taşıma da yazılamadıysa iki proje de adıyla yazıyor', async () => {
    await ekraniAc()
    let bitir = (): void => undefined
    const kilit = new Promise<void>((r) => (bitir = r))
    const isleri = ['P-0002', 'P-0003'].map((k) => program.kurulum.otomatik!.saltOkunurken(k, () => kilit))
    yavas()
    await tasi('Alfa', 'Beta')
    await tasi('Gama')
    await isler()
    expect(screen.getByRole('alert').textContent).toBe("Çöp kutusuna taşınamayan projeler:Beta (proje Excel'den aktarılıyor)Gama (proje Excel'den aktarılıyor)Kapat")
    expect([adlar(), serit()]).toEqual([['Beta', 'Gama'], '1 proje çöp kutusuna taşındıGeri alKapat'])
    await act(async () => {
      bitir()
      await Promise.all(isleri)
    })
  })

  it('Yazılamayan taşıma geri alma sırasını bozmuyor: Ctrl+Z ondan önceki geri yüklemeyi geri alıyor', async () => {
    await baskasi(true, 'P-0002')
    await ekraniAc()
    await yenile()
    await copuAc()
    await menuden(within(satirlar()[0]).getByRole('button', { name: /işlemler/ }), 'Geri yükle')
    await isler()
    fireEvent.click(copDugmesi())
    await bekle()
    let bitir = (): void => undefined
    const is = program.kurulum.otomatik!.saltOkunurken('P-0002', () => new Promise<void>((r) => (bitir = r)))
    await tasi('Beta')
    await olunca(() => expect(screen.getByRole('alert').textContent).toContain('Beta'))
    await ctrlZ()
    expect(pencere()!.textContent).toContain('1 proje çöp kutusuna taşınsın mı?Beta')
    await act(async () => {
      bitir()
      await is
    })
  })

  it('Taşınan projeler tek tek geri yüklenince şeritteki sayı azalıyor, sonuncusunda şerit kalkıyor', async () => {
    await ekraniAc()
    await tasi('Alfa', 'Beta')
    await olunca(() => expect(serit()).toContain('2 proje'))
    await copuAc()
    for (const kalan of ['1 proje çöp kutusuna taşındıGeri alKapat', undefined]) {
      await menuden(within(satirlar()[0]).getByRole('button', { name: /işlemler/ }), 'Geri yükle')
      expect(serit()).toBe(kalan)
      await isler()
    }
    expect(serit()).toBeUndefined()
  })

  it("Başka bilgisayar projeyi geri yüklediyse Ctrl+Z o taşımayı atlayıp bir önceki işlemi geri alıyor", async () => {
    await ekraniAc()
    await listedeYaz('Durum', 'Devam ediyor', 0)
    await yazildi()
    await tasi('Beta')
    await isler()
    await baskasi(false, 'P-0002')
    await yenile()
    await olunca(() => expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama']))
    await ctrlZ()
    await olunca(() => expect(listeYazisi('Durum', 0)).toBe('Başlamadı'))
  })
})

describe('çöp kutusu · proje kartı (F3-24)', { timeout: 60_000 }, () => {
  const duzenlenebilir = (): number => document.querySelectorAll('[role="tabpanel"] button[title="Düzenlemek için tıklayın"]').length
  const serit = (): string => screen.queryAllByRole('note').map((x) => x.textContent!).find((x) => x.startsWith('Bu proje')) ?? ''

  it('Karttan taşınınca listeye dönülüyor; çöpteki kart salt okunur, "Geri yükle" ile açılıyor; Geçmiş\'te iki işlem de var', async () => {
    await ekraniAc()
    await kartiAc(0)
    await alanaYaz('Doz', '10 mg')
    await menuden(screen.getByRole('button', { name: 'Proje işlemleri' }), 'Çöp kutusuna taşı')
    await dugmeyeBas('Çöp kutusuna taşı')
    await olunca(() => expect(adlar()).toEqual(['Beta', 'Gama']))
    expect(document.querySelector('[role="tablist"]')).toBeNull()
    await olunca(() => expect(screen.getByRole('note').textContent).toContain('1 proje çöp kutusuna taşındı'))
    await yazildi()
    await copuAc()
    await kartiAc(0)
    expect(serit()).toMatch(/^Bu proje çöp kutusuna taşındı \(\d{2}\.\d{2}\.\d{4} \d{2}:\d{2}\)Geri yükleProjelere dön$/)
    expect(alan('Doz')).toBeUndefined()
    expect(document.querySelector('[role="tabpanel"]')!.textContent).toContain('10 mg') // taşınmadan önceki değişiklik yazıldı
    for (const s of ['Bilgiler', 'Etkin Madde', 'Görevler', 'Tedarik', 'Dokümanlar']) {
      await sekme(s)
      expect([s, duzenlenebilir()]).toEqual([s, 0])
      expect([...document.querySelectorAll('[role="tabpanel"] button')].filter((b) => b.textContent!.startsWith('+'))).toEqual([])
    }
    await yenile()
    await bekle(100)
    const yenileme = (await program.arge.programDurumu()).sonYenileme
    await menuden(screen.getByRole('button', { name: 'Proje işlemleri' }), 'Geri yükle')
    await olunca(() => expect(serit()).toBe(''))
    expect((await program.arge.programDurumu()).sonYenileme).toBe(yenileme) // sonraki ağ yenilemesi beklenmedi
    await sekme('Bilgiler')
    await olunca(() => expect(duzenlenebilir()).toBeGreaterThan(0))
    await yazildi()
    await sekme('Geçmiş')
    await olunca(() => expect(document.querySelector('[role="tabpanel"]')!.textContent).toMatch(/Proje.*Çöp kutusu.*Geri yüklendi.*Çöp kutusuna taşındı/s))
  })

  it('Başka bilgisayarda taşındı: kart sonraki yenilemede salt okunur oluyor; o ana kadar girilen değişiklik yazılıyor, proje çöpte kalıyor', async () => {
    await ekraniAc()
    await kartiAc(0)
    await bekle(200) // kart açılışındaki denetimler bitsin
    fireEvent.click(alan('Doz'))
    const kutu = document.activeElement as HTMLInputElement
    fireEvent.change(kutu, { target: { value: '25 mg' } })
    await baskasi(true, 'P-0001') // tam yazarken
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await bekle()
    await yenile()
    await olunca(() => expect(serit()).toContain('Bu proje çöp kutusuna taşındı'))
    expect(duzenlenebilir()).toBe(0)
    await yazildi()
    const v = JSON.stringify((await bolumuOku(join(program.o.agYolu, 'projeler', 'P-0001'), 'genel')).esas!.kayit.veri)
    expect([v.includes('25 mg'), await agda('P-0001')]).toEqual([true, true])
    fireEvent.click(screen.getByRole('button', { name: 'Projelere dön' }))
    await bekle()
    expect(adlar()).toEqual(['Beta', 'Gama'])
  })
})

describe("çöp kutusu · Excel'den aktarım (F3-24)", { timeout: 60_000 }, () => {
  const excel = (ad: string): string => join(geciciKlasor(), 'excel', `Takip ${ad}.xlsx`)
  const ekle = async (...ad: string[]): Promise<AktarimDurumu> => {
    await program.arge.aktarimAc()
    const yollar: string[] = []
    for (const a of ad) yollar.push(await timelineDosyasi(excel(a), a))
    return program.arge.aktarimDosyaEkle('timeline', yollar)
  }
  const bitince = (): Promise<void> => olunca(async () => expect((await program.arge.programDurumu()).aktarim!.suruyor).toBe(false))
  beforeEach(() => void mkdirSync(join(geciciKlasor(), 'excel')))

  it('Bitti: toplu aktarılmış projeler tek işlemle çöpe taşınıp geri yükleniyor', async () => {
    const d = await ekle('Delta', 'Epsilon', 'Zeta')
    await program.arge.aktarimOnizle()
    expect(await program.arge.aktarimBaslat(d.satirlar.map((s) => s.kimlik))).toBe(true)
    await bitince()
    await ekraniAc()
    await olunca(() => expect(adlar()).toHaveLength(6))
    await sec('Delta', 'Epsilon', 'Zeta')
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Çöp kutusuna taşı' }))
    await bekle()
    await dugmeyeBas('Çöp kutusuna taşı')
    await olunca(() => expect(screen.getByRole('note').textContent).toContain('3 proje çöp kutusuna taşındı'))
    expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama'])
    await copuAc()
    await sec('Delta', 'Epsilon', 'Zeta')
    fireEvent.click(within(secimSatiri()!).getByRole('button', { name: 'Geri yükle' }))
    await olunca(() => expect(document.body.textContent).toContain('Çöp kutusunda proje yok.'))
    fireEvent.click(copDugmesi())
    await bekle()
    expect(adlar()).toEqual(['Alfa', 'Beta', 'Gama', 'Delta', 'Epsilon', 'Zeta'])
    expect(readdirSync(join(program.o.agYolu, 'projeler'))).toHaveLength(6)
  })

  it('Çöpteki proje "Programda var" sayılmıyor ve seçilemiyor', async () => {
    await baskasi(true, 'P-0001')
    await program.kurulum.okuyucu!.yenile()
    const d = await ekle('Alfa', 'Beta')
    expect(d.satirlar.map((s) => [s.ad, s.sonuc, s.islem])).toEqual([['Alfa', 'yalnizcaTimeline', 'yeni'], ['Beta', 'programdaVar', 'atla']])
    expect(d.projeler.map((p) => p.kimlik)).toEqual(['P-0002', 'P-0003'])
  })

  it('Önizlemeden sonra çöpe taşınan projeye aktarım yapılmıyor: "Proje çöp kutusunda."; ötekiler sürüyor; geri yüklenince yeniden denenebiliyor', async () => {
    let d = await ekle('Alfa', 'Beta')
    for (const s of d.satirlar) d = await program.arge.aktarimDegistir({ tur: 'islem', satir: s.kimlik, islem: 'ekle' })
    const o = await program.arge.aktarimOnizle()
    if (!('projeler' in o)) throw new Error('önizleme')
    await baskasi(true, 'P-0001')
    await program.kurulum.okuyucu!.yenile()
    expect(await program.arge.aktarimCevapla(o.projeler[0].kimlik, { tur: 'bakildi' })).not.toBeNull() // önizleme duruyor
    const once = readdirSync(join(program.o.agYolu, 'projeler', 'P-0001')).length
    expect(await program.arge.aktarimBaslat(o.projeler.map((p) => p.kimlik))).toBe(true)
    await bitince()
    const sonuc = async (): Promise<string[][]> => (await program.arge.programDurumu()).aktarim!.satirlar.map((s) => [s.durum, s.ayrinti.replace(/\d+/g, 'n')])
    expect(await sonuc()).toEqual([['aktarilamadi', 'Proje çöp kutusunda.'], ['aktarildi', 'n görev, n tedarik satırı']])
    expect(readdirSync(join(program.o.agYolu, 'projeler', 'P-0001'))).toHaveLength(once)
    await baskasi(false, 'P-0001')
    await program.arge.aktarimYenidenDene()
    await bitince()
    expect((await sonuc())[0][0]).toBe('aktarildi')
  })
})
