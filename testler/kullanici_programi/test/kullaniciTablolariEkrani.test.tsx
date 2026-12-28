// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { ctrlZ, kart, kartiGoster, kopruKur, seciliSekme, sekmeAc } from './yardimci/kart'
import { bas, bekle, hucreler, menuden, satirlar, yaz, yazilar } from './yardimci/kartSahnesi'
import { ekraniAc, kartiAc, olunca, programiAc, programiKaldir, programKur, yazildi } from './yardimci/program'

// F3-30: Bilgiler sekmesinde kullanıcının tabloları ve sütunları (TASARIM.md "Kullanıcının kendi tablosu, sütunu ve dosya / bağlantı
// alanı" 1–10, 20).
const FORMUL = 'Formülasyon ve Üretim'
const PATENT = 'Patent Bilgileri'
const T = 'Stabilite sonuçları'
const bolge = (ad: string): HTMLElement => screen.getByRole('region', { name: ad })
const icinde = (kap: HTMLElement, ad: string | RegExp): HTMLElement => within(kap).getByRole('button', { name: ad })
const pencere = () => within(screen.getByRole('dialog'))
const yaziyaz = (ad: string | RegExp, deger: string, i = 0): void => void fireEvent.change(pencere().getAllByRole('textbox', { name: ad })[i], { target: { value: deger } })
const turSec = (tur: string, i = 0): void => {
  fireEvent.click(pencere().getAllByRole('combobox', { name: /^Sütun türü/ })[i])
  fireEvent.click(screen.getAllByRole('option').find((o) => o.textContent === tur)!)
}
const onayla = (ad: string): Promise<void> => bas(pencere().getByRole('button', { name: ad }))
const basliklar = (tablo: string): string[] => within(screen.getByRole('grid', { name: tablo })).getAllByRole('columnheader').map((b) => b.getAttribute('aria-label') ?? b.textContent!).filter((b) => b !== 'Sıra' && b !== 'Satır işlemleri')
const tabloAdlari = (): string[] => within(bolge(FORMUL)).getAllByRole('grid').map((t) => t.getAttribute('aria-label')!)

async function tabloEkle(ad: string, sutunlar: [string, string?, string?][]): Promise<void> {
  await menuden(bolge(FORMUL), `${FORMUL}: ekle`, 'Tablo ekle')
  yaziyaz(/^Tablo adı/, ad)
  for (const [i, [sutun, tur, liste]] of sutunlar.entries()) {
    if (i > 0) fireEvent.click(pencere().getByRole('button', { name: '+ Sütun ekle' }))
    yaziyaz('Sütun adı', sutun, i)
    if (tur !== undefined) turSec(tur, i)
    if (liste !== undefined) {
      const kutular = pencere().getAllByRole('textbox', { name: /her satıra bir tane/ })
      fireEvent.change(kutular.at(-1)!, { target: { value: liste } })
    }
  }
  await onayla('Tablo ekle')
}
async function sutunEkle(bolum: HTMLElement, ad: string, tur?: string, liste?: string): Promise<void> {
  await bas(icinde(bolum, '+ Sütun ekle'))
  yaziyaz(/^Sütun adı/, ad)
  if (tur !== undefined) turSec(tur)
  if (liste !== undefined) yaziyaz(/her satıra bir tane/, liste)
  await onayla('Sütun ekle')
}
const sutunda = (ad: string, islem: string): Promise<void> => menuden(document.body, `${ad} sütunu: işlemler`, islem)
const ac = async (h: HTMLElement): Promise<void> => {
  fireEvent.doubleClick(h)
  await bekle()
}
const panoda: Record<string, string> = {}
const olay = () => ({ clipboardData: { getData: (t: string) => panoda[t] ?? '', setData: (t: string, m: string) => void (panoda[t] = m) } })
async function yapistir(metin: string): Promise<void> {
  panoda['text/plain'] = metin
  fireEvent.paste(document.activeElement ?? document.body, olay())
  await bekle()
}
async function sec(bas_: HTMLElement, son = bas_): Promise<void> {
  fireEvent.mouseDown(bas_)
  if (son !== bas_) fireEvent.mouseDown(son, { shiftKey: true })
  fireEvent.mouseUp(document.body)
  await bekle()
}

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

describe('kullanıcının tablosu ve sütunları (F3-30)', { timeout: 30_000 }, () => {
  beforeEach(async () => {
    kopruKur()
    await kartiGoster()
  })
  afterEach(() => cleanup())

  it('K1, K2: "+" menüsünden tablo ekleniyor; adsız sütun ve aynı ad kabul edilmiyor; boş tabloda "Henüz satır yok"', async () => {
    await menuden(bolge(FORMUL), `${FORMUL}: ekle`, 'Tablo ekle')
    yaziyaz(/^Tablo adı/, T)
    const dugme = (): HTMLButtonElement => pencere().getByRole('button', { name: 'Tablo ekle' }) as HTMLButtonElement
    expect(dugme().disabled).toBe(true)
    yaziyaz('Sütun adı', 'Ay')
    fireEvent.click(pencere().getByRole('button', { name: '+ Sütun ekle' }))
    yaziyaz('Sütun adı', 'ay', 1)
    expect(dugme().disabled).toBe(true)
    yaziyaz('Sütun adı', 'Sonuç', 1)
    await onayla('Tablo ekle')
    expect(tabloAdlari()).toEqual(['Birim formül', T])
    expect([basliklar(T), within(bolge(T)).getByText('Bu projeye özel') !== null, within(bolge(T)).getByText('Henüz satır yok.') !== null]).toEqual([['Ay', 'Sonuç'], true, true])
  })

  it('K4, K5: her sütun türü kendi kutusuyla düzenleniyor; satır menüsü çalışıyor', async () => {
    await tabloEkle(T, [['Metin'], ['Uzun', 'Uzun metin'], ['Sayı', 'Sayı'], ['Miktar', 'Sayı + birim', 'mg\ng'], ['Gün', 'Tarih'], ['Seçim', 'Açılır liste', 'Bir\nİki'], ['Çoklu', 'Çoklu seçim', 'A\nB\nC'], ['Uygun', 'Onay kutusu']])
    await bas(icinde(bolge(T), '+ Satır ekle'))
    await yaz('S1')
    const h = (i: number, r = 0): HTMLElement => hucreler(satirlar(T)[r])[i]
    const kutuya = async (i: number, rol: string, deger: string): Promise<void> => {
      await ac(h(i))
      fireEvent.change(within(h(i)).getByRole(rol), { target: { value: deger } })
      fireEvent.keyDown(within(h(i)).getByRole(rol), { key: 'Enter', ctrlKey: true })
      await bekle()
    }
    await kutuya(1, 'textbox', 'bir\niki')
    await kutuya(2, 'textbox', '2,5')
    await kutuya(3, 'textbox', '80')
    await kutuya(4, 'textbox', '28.12.2026')
    await kutuya(5, 'combobox', 'İki')
    await ac(h(6))
    for (const x of ['C', 'A']) fireEvent.click(within(h(6)).getByRole('checkbox', { name: x }))
    fireEvent.keyDown(within(h(6)).getByRole('group'), { key: 'Enter' })
    await bekle()
    await bas(within(h(7)).getByRole('checkbox', { name: 'Uygun' }))
    expect(yazilar(satirlar(T)[0]).slice(0, 7)).toEqual(['S1', 'bir\niki', '2,5', '80 mg', '28.12.2026', 'İki', 'A, C'])
    expect((within(h(7)).getByRole('checkbox') as HTMLInputElement).checked).toBe(true)
    // Listede olmayan seçim yazılamaz (hazır sütunların listesinden farkı)
    await ac(h(5))
    fireEvent.change(within(h(5)).getByRole('combobox'), { target: { value: 'Üç' } })
    fireEvent.keyDown(within(h(5)).getByRole('combobox'), { key: 'Enter' })
    await bekle()
    fireEvent.keyDown(within(h(5)).getByRole('combobox'), { key: 'Escape' })
    expect(yazilar(satirlar(T)[0])[5]).toBe('İki')
    await menuden(satirlar(T)[0], /satır: işlemler/, 'Çoğalt')
    expect(yazilar(satirlar(T)[1]).slice(0, 7)).toEqual(yazilar(satirlar(T)[0]).slice(0, 7))
    expect(screen.queryByText(/yazılamadı/)).toBeNull()
  })

  it('(20) Boş satırda kutunun işaretlenmesi ilk değerdir', async () => {
    await tabloEkle(T, [['Uygun', 'Onay kutusu'], ['Not']])
    await bas(icinde(bolge(T), '+ Satır ekle'))
    fireEvent.keyDown(screen.getByRole('textbox'), { key: 'Escape' })
    await bekle()
    const once = kart.degisiklik.mock.calls.length
    await bas(within(satirlar(T)[0]).getByRole('checkbox'))
    expect([satirlar(T).length, kart.degisiklik.mock.calls.length - once, (within(satirlar(T)[0]).getByRole('checkbox') as HTMLInputElement).checked]).toEqual([1, 1, true])
  })

  it('K3: tablo yeniden adlandırılıyor, taşınıyor ve siliniyor; hazır tablonun üstüne çıkamıyor; onayda satır sayısı; Ctrl+Z geri getiriyor', async () => {
    await tabloEkle('Bir', [['a']])
    await tabloEkle('İki', [['b']])
    await bas(icinde(bolge('İki'), '+ Satır ekle'))
    await yaz('dolu')
    fireEvent.click(icinde(bolge('Bir'), 'Bir: tablo işlemleri'))
    expect(screen.getByRole('menuitem', { name: 'Yukarı taşı' }).getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(screen.getByRole('menuitem', { name: 'Aşağı taşı' }))
    await bekle()
    expect(tabloAdlari()).toEqual(['Birim formül', 'İki', 'Bir'])
    await menuden(bolge('Bir'), 'Bir: tablo işlemleri', 'Yeniden adlandır')
    yaziyaz('Tablo adı', 'Üç')
    await onayla('Kaydet')
    expect(tabloAdlari()).toEqual(['Birim formül', 'İki', 'Üç'])
    await menuden(bolge('İki'), 'İki: tablo işlemleri', 'Sil')
    expect(screen.getByRole('dialog').textContent).toContain('Bu tabloda 1 satır var.')
    await onayla('Sil')
    expect(tabloAdlari()).toEqual(['Birim formül', 'Üç'])
    await sekmeAc('Tedarik')
    await ctrlZ()
    expect([seciliSekme(), tabloAdlari(), yazilar(satirlar('İki')[0])[0]]).toEqual(['Bilgiler', ['Birim formül', 'İki', 'Üç'], 'dolu'])
  })

  it('K6–K9: hazır tabloya sütun ekleniyor; menüsü, seçenekleri, silme onayı; hazır sütunun menüsü yok; 10 sütunda düğme soluk', async () => {
    const p = bolge(PATENT)
    const hazir = basliklar('Patentler')
    await sutunEkle(p, 'Ülke', 'Açılır liste', 'TR\nDE')
    await sutunEkle(p, 'Not')
    expect(basliklar('Patentler')).toEqual([...hazir, 'Ülke', 'Not'])
    expect(within(p).getAllByRole('button', { name: /sütunu: işlemler/ }).map((d) => d.getAttribute('aria-label'))).toEqual(['Ülke sütunu: işlemler', 'Not sütunu: işlemler'])
    const kapali = (ad: string): string[] => {
      fireEvent.click(icinde(p, `${ad} sütunu: işlemler`))
      const k = screen.getAllByRole('menuitem').filter((m) => m.getAttribute('aria-disabled') === 'true').map((m) => m.textContent!)
      fireEvent.click(icinde(p, `${ad} sütunu: işlemler`))
      return k
    }
    expect([kapali('Ülke'), kapali('Not')]).toEqual([['Sola taşı'], ['Sağa taşı']])
    await sutunda('Ülke', 'Sağa taşı')
    expect(basliklar('Patentler')).toEqual([...hazir, 'Not', 'Ülke'])
    await sutunda('Not', 'Yeniden adlandır')
    yaziyaz('Sütun adı', 'patent NO')
    expect((pencere().getByRole('button', { name: 'Kaydet' }) as HTMLButtonElement).disabled).toBe(true) // hazır sütunun adı
    yaziyaz('Sütun adı', 'Notlar')
    await onayla('Kaydet')
    await bas(icinde(p, '+ Satır ekle'))
    await yaz('Hammadde')
    const ulke = (): HTMLElement => hucreler(satirlar('Patentler')[0])[hazir.length + 1]
    await ac(ulke())
    await yaz('DE')
    await sutunda('Ülke', 'Seçenekleri düzenle')
    expect((pencere().getByRole('textbox') as HTMLTextAreaElement).value).toBe('TR\nDE')
    yaziyaz(/Seçenekler/, 'TR\nFR')
    await onayla('Kaydet')
    expect(ulke().textContent).toBe('DE') // değer durur
    await sutunda('Ülke', 'Sil')
    expect(screen.getByRole('dialog').textContent).toContain('Bu sütunda 1 dolu hücre var.')
    await onayla('Sil')
    expect(basliklar('Patentler')).toEqual([...hazir, 'Notlar'])
    await ctrlZ()
    expect([basliklar('Patentler'), ulke().textContent]).toEqual([[...hazir, 'Notlar', 'Ülke'], 'DE'])
    for (let n = hazir.length + 2; n < 10; n++) await sutunEkle(p, `s${n}`)
    const dugme = icinde(p, '+ Sütun ekle')
    expect([dugme.getAttribute('aria-disabled'), dugme.title]).toEqual(['true', 'Bir tabloda en çok 10 sütun olabilir.'])
  })

  it('K8: tablodaki tek sütun silinemiyor; başka sekmede girilen bölümlerde "+", satır ve sütun düğmesi yok', async () => {
    await tabloEkle(T, [['Tek']])
    fireEvent.click(icinde(bolge(T), 'Tek sütunu: işlemler'))
    expect(screen.getByRole('menuitem', { name: 'Sil' }).getAttribute('aria-disabled')).toBe('true')
    for (const b of ['Referans Ürün Bilgileri', 'DMF / CEP Bilgileri']) expect(within(bolge(b)).queryByRole('button', { name: /ekle$/ })).toBeNull()
  })

  it('(20) Yapıştırma: her tür kendi biçimiyle; uymayan yazılmıyor ve bildiriliyor; bir Ctrl+Z hepsini geri alıyor; kopyalanan aynı biçimde', async () => {
    await tabloEkle(T, [['Ad'], ['Uygun', 'Onay kutusu'], ['Çoklu', 'Çoklu seçim', 'A\nB, C\nD'], ['Miktar', 'Sayı + birim', 'g\nmg'], ['Seçim', 'Açılır liste', 'Bir\nİki'], ['Gün', 'Tarih'], ['Sayı', 'Sayı']])
    for (const ad of ['x', 'y']) {
      await bas(icinde(bolge(T), '+ Satır ekle'))
      await yaz(ad)
    }
    await sec(hucreler(satirlar(T)[0])[0])
    const once = kart.degisiklik.mock.calls.length
    await yapistir('Bir\tevet\tb, c, a\t5 mg\tiki\t28.12.2026\t2,5\r\nİki\tbelki\tA, Z\t5 kg\tÜç\t28/12\t1.5\r\nFazla\r\n\r\n')
    const oku = (): string[][] => satirlar(T).map((s) => hucreler(s).slice(0, 7).map((h) => (h.querySelector('input') === null ? h.textContent! : String((h.querySelector('input') as HTMLInputElement).checked))))
    expect(oku()).toEqual([
      ['Bir', 'true', 'B, C, A', '5 mg', 'İki', '28.12.2026', '2,5'],
      ['İki', 'false', '—', '—', '—', '—', '—']
    ])
    expect(kart.degisiklik.mock.calls.length - once).toBe(1)
    expect([...bolge(FORMUL).querySelectorAll('li')].map((l) => l.textContent)).toEqual([
      ...['Uygun · belki', 'Çoklu · A, Z', 'Miktar · 5 kg', 'Seçim · Üç', 'Gün · 28/12', 'Sayı · 1.5'].map((x) => `${T} · ${x} (uygun değer değil)`),
      `${T} · Ad · Fazla (tablonun dışında)`
    ])
    await sec(hucreler(satirlar(T)[0])[0], hucreler(satirlar(T)[0])[6])
    fireEvent.copy(document.activeElement!, olay())
    expect(panoda['text/plain']).toBe('Bir\tEvet\tB, C, A\t5 mg\tİki\t28.12.2026\t2,5')
    await ctrlZ()
    expect(oku()).toEqual([
      ['x', 'false', '—', '—', '—', '—', '—'],
      ['y', 'false', '—', '—', '—', '—', '—']
    ])
  })

  it('Boş hücreye yapıştırılan boş değer yazılmıyor; dolu hücreyi boşaltıyor', async () => {
    await tabloEkle(T, [['Ad'], ['Uygun', 'Onay kutusu'], ['Not']])
    await bas(icinde(bolge(T), '+ Satır ekle'))
    await yaz('x')
    const satirVerisi = (): unknown[] => {
      const { tablolar } = (kart.son.formulasyon.veri as { bilgiBolumleri: { formulasyon: { tablolar: Record<string, { ad: string; satirlar: Record<string, object> }> } } }).bilgiBolumleri.formulasyon
      return Object.values(Object.values(Object.values(tablolar).find((t) => t.ad === T)!.satirlar)[0])
    }
    await sec(hucreler(satirlar(T)[0])[0])
    await yapistir('y\t\t')
    expect(satirVerisi()).toEqual(['y'])
    await yapistir('\thayır\tnot')
    expect(satirVerisi().sort()).toEqual(['not', null].sort())
  })

  it('Boş satıra yapıştırılan değerler satırı kaydediyor; hazır tabloya da yapıştırılıyor (liste serbest, tarih denetimli)', async () => {
    await bas(icinde(bolge(PATENT), '+ Satır ekle'))
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' })
    await bekle()
    await yapistir('hammadde\tEP1\t01.02.2027')
    expect([satirlar('Patentler').length, yazilar(satirlar('Patentler')[0]).slice(0, 3)]).toEqual([1, ['Hammadde', 'EP1', '01.02.2027']])
    await ctrlZ()
    expect(satirlar('Patentler')).toHaveLength(0)
  })
})

describe('salt okunur kart (F3-30)', () => {
  afterEach(() => cleanup())
  it('Tablo ve sütun düğmeleri, menüleri yok; onay kutusu yazıyla; yapıştırma yazmıyor', async () => {
    kopruKur()
    await kartiGoster()
    await tabloEkle(T, [['Ad'], ['Uygun', 'Onay kutusu']])
    await bas(icinde(bolge(T), '+ Satır ekle'))
    await yaz('S1')
    const veri = kart.son
    cleanup()
    kopruKur(veri)
    await kartiGoster(false)
    expect(within(bolge(T)).queryByRole('button', { name: /ekle$|işlemler/ })).toBeNull()
    expect(yazilar(satirlar(T)[0])).toEqual(['S1', 'Hayır'])
    await sec(hucreler(satirlar(T)[0])[0])
    await yapistir('Başka\tbelki')
    expect([yazilar(satirlar(T)[0])[0], kart.degisiklik.mock.calls.length, screen.queryByText(/Yazılmayan değerler/)]).toEqual(['S1', 0, null])
  })
})

describe('programın tamamıyla (F3-30)', { timeout: 60_000 }, () => {
  afterEach(programiKaldir)
  it('Bitti: kullanıcının tablosu ve hazır tabloya eklenen sütun kaydediliyor, program kapatılıp açılınca duruyor', async () => {
    const { o } = await programKur()
    await ekraniAc()
    await kartiAc()
    await tabloEkle(T, [['Ay'], ['Uygun', 'Onay kutusu']])
    await olunca(() => bolge(T))
    await bas(icinde(bolge(T), '+ Satır ekle'))
    await yaz('6. ay')
    await olunca(() => expect(yazilar(satirlar(T)[0])[0]).toBe('6. ay'))
    await bas(within(satirlar(T)[0]).getByRole('checkbox'))
    await sutunEkle(bolge(PATENT), 'Ülke')
    await olunca(() => expect(basliklar('Patentler')).toContain('Ülke'))
    await bas(icinde(bolge(PATENT), '+ Satır ekle'))
    await yaz('Hammadde')
    await olunca(() => expect(satirlar('Patentler')).toHaveLength(1))
    await ac(hucreler(satirlar('Patentler')[0])[5])
    await yaz('TR')
    await yazildi()
    cleanup()
    await programiAc(o)
    await ekraniAc()
    await kartiAc()
    await olunca(() => expect([yazilar(satirlar(T)[0])[0], (within(satirlar(T)[0]).getByRole('checkbox') as HTMLInputElement).checked, yazilar(satirlar('Patentler')[0])[5]]).toEqual(['6. ay', true, 'TR']))
  })
})
