// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Alan, DosyaAlani, DosyaBaglantiPenceresi, internetAdresiMi, type BagliDosya, type DosyaBaglantiPenceresiOzellikleri } from '../../../ortak/arayuz'

// Dosya / bağlantı alanı (F3-27). Dosya adları ve adresler uydurmadır.
afterEach(cleanup)
const dugme = (name: string | RegExp) => screen.getByRole('button', { name }) as HTMLButtonElement
const DOSYA: BagliDosya = { tur: 'dosya', ad: 'Stabilite 6. ay.pdf' }
const WEB: BagliDosya = { tur: 'internet', adres: 'https://ornek.test/kayit', ad: 'Kayıt' }

describe('DosyaAlani (F3-27)', () => {
  const kur = (deger: BagliDosya | null, salt = false) => {
    const o = { onAc: vi.fn(), onSec: vi.fn(), onKaldir: vi.fn() }
    render(<DosyaAlani ad="Belge" deger={deger} {...(salt ? { onAc: o.onAc } : o)} />)
    return o
  }

  it('boşken ekleme düğmesi pencereyi istiyor; menü yok', async () => {
    const o = kur(null)
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['+ Dosya ya da bağlantı'])
    await userEvent.click(dugme('+ Dosya ya da bağlantı'))
    expect(o.onSec).toHaveBeenCalledOnce()
  })

  it.each([
    ['dosya', DOSYA, 'PDFStabilite 6. ay.pdf', 'Dosyayı aç'],
    ['internet adresi', WEB, 'WEBKayıt', 'https://ornek.test/kayit'],
    ['adsız internet adresi', { ...WEB, ad: '' }, 'WEBhttps://ornek.test/kayit', 'https://ornek.test/kayit'],
    ['bulunamayan dosya', { ...DOSYA, bulunamadi: true }, 'PDFStabilite 6. ay.pdfDosya bulunamadı', 'Dosyayı aç']
  ] as [string, BagliDosya, string, string][])('%s: rozet, ad ve ipucu; ada basınca açılıyor', async (_, deger, yazi, ipucu) => {
    const o = kur(deger, true)
    expect(document.body.textContent).toBe(yazi)
    const ad = screen.getByRole('button') // salt okunur: yalnızca ad, menü yok
    expect(ad.title).toBe(ipucu)
    await userEvent.click(ad)
    expect(o.onAc).toHaveBeenCalledOnce()
  })

  it('menü: Aç, Değiştir, Kaldır; yalnızca fare üstündeyken ya da odaktayken görünüyor', async () => {
    const o = kur(DOSYA)
    const menu = document.querySelector<HTMLElement>('[data-menu]')!
    expect(menu.style.opacity).toBe('0')
    fireEvent.mouseEnter(menu.parentElement!)
    expect(menu.style.opacity).toBe('1')
    fireEvent.mouseLeave(menu.parentElement!)
    expect(menu.style.opacity).toBe('0')
    await userEvent.tab()
    expect(menu.style.opacity).toBe('1')
    for (const ad of ['Aç', 'Değiştir', 'Kaldır']) {
      await userEvent.click(dugme('Belge: dosya işlemleri'))
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(['Aç', 'Değiştir', 'Kaldır'])
      await userEvent.click(screen.getByRole('menuitem', { name: ad }))
    }
    expect([o.onAc, o.onSec, o.onKaldir].map((f) => f.mock.calls.length)).toEqual([1, 1, 1])
  })

  it('listeden kaldırılmış doküman: yazı tıklanmıyor, menüde yalnızca Değiştir ve Kaldır (F3-31b)', async () => {
    const o = kur({ tur: 'kaldirilmis' })
    expect(document.body.textContent).toBe('Doküman listeden kaldırılmış')
    expect(screen.getAllByRole('button').map((d) => d.getAttribute('aria-label'))).toEqual(['Belge: dosya işlemleri'])
    await userEvent.click(screen.getByText('Doküman listeden kaldırılmış'))
    for (const ad of ['Değiştir', 'Kaldır']) {
      await userEvent.click(dugme('Belge: dosya işlemleri'))
      expect(screen.getAllByRole('menuitem').map((s) => s.textContent)).toEqual(['Değiştir', 'Kaldır'])
      await userEvent.click(screen.getByRole('menuitem', { name: ad }))
    }
    expect([o.onAc, o.onSec, o.onKaldir].map((f) => f.mock.calls.length)).toEqual([0, 1, 1])
    cleanup()
    kur({ tur: 'kaldirilmis' }, true) // salt okunur
    expect([document.body.textContent, screen.queryByRole('button')]).toEqual(['Doküman listeden kaldırılmış', null])
  })

  it('proje kartındaki alan: adı, "Bu projeye özel" ve iki ayrı menü; salt okunur boş alanda "—"', () => {
    const alan = (deger: BagliDosya | null, onSec?: () => void) => <Alan tur="dosya" ozel ad="Üretim talimatı" deger={deger} onAc={() => {}} onSec={onSec} onIslem={onSec && (() => {})} />
    const { container, rerender } = render(alan(DOSYA, () => {}))
    expect(screen.getAllByRole('button').map((d) => d.getAttribute('aria-label') ?? d.textContent)).toEqual(['Üretim talimatı: alan işlemleri', 'Stabilite 6. ay.pdf', 'Üretim talimatı: dosya işlemleri'])
    rerender(alan(null))
    expect(container.textContent).toBe('Üretim talimatıBu projeye özel—')
  })
})

describe('internetAdresiMi (F3-27)', () => {
  it.each([
    ['https://ornek.test', true],
    ['http://ornek.test/a?b=1', true],
    [' HTTPS://ORNEK.TEST ', true],
    ['ornek.test', false],
    ['www.ornek.test', false],
    ['ftp://ornek.test', false],
    ['file:///C:/a.txt', false],
    ['javascript:alert(1)', false],
    ['https:ornek.test', false],
    ['https://', false],
    ['https://ornek.test/a b', false],
    ['', false]
  ])('%j → %s', (adres, sonuc) => {
    expect(internetAdresiMi(adres)).toBe(sonuc)
  })
})

describe('DosyaBaglantiPenceresi (F3-27)', () => {
  const DOKUMANLAR = [{ kimlik: 'd1', ad: 'Üretim raporu.docx' }, { kimlik: 'd2', ad: 'İmpürite.xlsx' }, { kimlik: 'd3', ad: 'Stabilite.pdf' }]
  const kur = (ek: Partial<DosyaBaglantiPenceresiOzellikleri> = {}) => {
    const o = { onOnay: vi.fn(), onVazgec: vi.fn(), onDosyaSec: vi.fn() }
    const pencere = (e: Partial<DosyaBaglantiPenceresiOzellikleri>) => <DosyaBaglantiPenceresi baslik="Belge · 6. ay" dosya={null} dokumanlar={DOKUMANLAR} {...o} {...e} />
    const { rerender } = render(pencere(ek))
    return { ...o, kisi: userEvent.setup(), yenile: (e: Partial<DosyaBaglantiPenceresiOzellikleri>) => rerender(pencere(e)) }
  }
  const sec = (ad: string) => userEvent.click(screen.getByRole('radio', { name: ad }))
  const AG = { ad: 'Rapor.pdf', agda: true, eklenemez: false }

  it('boş alanda "Yeni dosya" seçili; dosya seçilmeden eklenemiyor; saklama seçimi veriliyor', async () => {
    const { onOnay, onDosyaSec, kisi, yenile } = kur()
    expect(screen.getByRole('dialog', { name: 'Belge · 6. ay' })).toBeTruthy()
    expect((screen.getByRole('radio', { name: 'Yeni dosya' }) as HTMLInputElement).checked).toBe(true)
    expect(document.activeElement).toBe(dugme('Dosya seç'))
    expect(dugme('Ekle').disabled).toBe(true)
    await kisi.click(dugme('Dosya seç'))
    expect(onDosyaSec).toHaveBeenCalledOnce()
    yenile({ dosya: AG })
    await sec('Ağdaki dosyaya bağlantı')
    await kisi.click(dugme('Ekle'))
    expect(onOnay.mock.calls).toEqual([[{ tur: 'yeni', saklama: 'bağlantı' }]])
    // Sonradan bilgisayardaki bir dosya seçilirse bağlantı kapanır, kopya geçerli olur.
    yenile({ dosya: { ...AG, agda: false } })
    expect((screen.getByRole('radio', { name: 'Ağdaki dosyaya bağlantı' }) as HTMLInputElement).disabled).toBe(true)
    await kisi.click(dugme('Ekle'))
    expect(onOnay.mock.calls[1]).toEqual([{ tur: 'yeni', saklama: 'kopya' }])
  })

  it('eklenemeyen türde ve kopyalanırken onay kapalı; uyarı pencerede görünüyor', () => {
    const { yenile } = kur({ dosya: { ...AG, eklenemez: true }, uyari: 'Bu tür eklenemez.' })
    expect(screen.getByRole('alert').textContent).toBe('Bu tür eklenemez.')
    expect(dugme('Ekle').disabled).toBe(true)
    yenile({ dosya: AG, hazirlaniyor: true })
    expect([dugme('Kopyalanıyor…').disabled, dugme('Dosya seç').matches(':disabled'), dugme('Vazgeç').matches(':disabled')]).toEqual([true, true, false])
  })

  it('projedeki doküman: aranıyor, listeden seçiliyor; seçilmeden eklenemiyor', async () => {
    const { onOnay, kisi } = kur()
    await sec('Projedeki bir doküman')
    expect(screen.getAllByRole('option').map((s) => s.textContent)).toEqual(['DOCXÜretim raporu.docx', 'XLSXİmpürite.xlsx', 'PDFStabilite.pdf'])
    expect(dugme('Ekle').disabled).toBe(true)
    const ara = screen.getByRole('searchbox', { name: 'Doküman ara' })
    await kisi.type(ara, 'imp')
    expect(screen.getAllByRole('option')).toHaveLength(1)
    await kisi.click(screen.getByRole('option'))
    expect(dugme('Ekle').disabled).toBe(false)
    await kisi.type(ara, 'x')
    expect(screen.getByText('Aramaya uyan doküman yok.')).toBeTruthy()
    expect(dugme('Ekle').disabled).toBe(true)
    await kisi.clear(ara)
    screen.getByRole('listbox').focus()
    await kisi.keyboard('{ArrowDown}')
    await kisi.click(dugme('Ekle'))
    expect(onOnay.mock.calls).toEqual([[{ tur: 'dokuman', kimlik: 'd3' }]])
  })

  it('projede doküman yoksa bunu söylüyor', async () => {
    kur({ dokumanlar: [] })
    await sec('Projedeki bir doküman')
    expect(screen.getByText('Bu projede doküman yok.')).toBeTruthy()
    expect(dugme('Ekle').disabled).toBe(true)
  })

  it('internet adresi: http ve https dışındaki kabul edilmiyor; uyarı yazarken değil, kutudan çıkınca', async () => {
    const { onOnay, kisi } = kur()
    await sec('İnternet adresi')
    const adres = screen.getByRole('textbox', { name: /Adres/ })
    await kisi.type(adres, 'ftp://ornek.test')
    expect(screen.queryByRole('alert')).toBeNull()
    await kisi.tab()
    expect(screen.getByRole('alert').textContent).toBe('Adres http:// ya da https:// ile başlamalıdır.')
    expect(dugme('Ekle').disabled).toBe(true)
    await kisi.clear(adres)
    expect(screen.queryByRole('alert')).toBeNull()
    await kisi.type(adres, ' https://ornek.test/a ')
    await kisi.type(screen.getByRole('textbox', { name: 'Görünen ad' }), ' Kayıt ')
    await kisi.click(dugme('Ekle'))
    expect(onOnay.mock.calls).toEqual([[{ tur: 'internet', adres: 'https://ornek.test/a', ad: 'Kayıt' }]])
  })

  it('gri not seçili saklamaya göre değişiyor; dosya bağlanamıyorsa kopyanınki, başka seçenekte hiçbiri (F3-47)', async () => {
    const { yenile } = kur({ dosya: AG, not: { kopya: 'Kopya notu', bağlantı: 'Bağlantı notu' } })
    const notlar = () => screen.queryAllByText(/notu$/).map((n) => n.textContent)
    expect(notlar()).toEqual(['Kopya notu'])
    await sec('Ağdaki dosyaya bağlantı')
    expect(notlar()).toEqual(['Bağlantı notu'])
    yenile({ dosya: AG, not: { kopya: 'Kopya notu' } })
    expect(notlar()).toEqual([])
    yenile({ dosya: { ...AG, agda: false }, not: { kopya: 'Kopya notu', bağlantı: 'Bağlantı notu' } })
    expect([notlar(), screen.queryByRole('alert')]).toEqual([['Kopya notu'], null])
    await sec('İnternet adresi')
    expect(notlar()).toEqual([])
  })

  it('kaldırılmış dokümanda "Değiştir" yazıyor, "Yeni dosya" seçili geliyor (F3-31c)', () => {
    kur({ degistir: true })
    expect(screen.getAllByRole('button').map((d) => d.textContent)).toEqual(['Dosya seç', 'Vazgeç', 'Değiştir'])
    expect((screen.getByRole('radio', { name: 'Yeni dosya' }) as HTMLInputElement).checked).toBe(true)
  })

  it('"Değiştir": var olan kayıt seçili geliyor', async () => {
    const { onOnay, kisi } = kur({ mevcut: { tur: 'dokuman', kimlik: 'd2' } })
    expect(screen.getByRole('option', { selected: true }).textContent).toBe('XLSXİmpürite.xlsx')
    await kisi.click(dugme('Değiştir'))
    expect(onOnay.mock.calls).toEqual([[{ tur: 'dokuman', kimlik: 'd2' }]])
    cleanup()
    kur({ mevcut: { tur: 'internet', adres: 'https://ornek.test', ad: 'Örnek' } })
    expect(screen.getAllByRole('textbox').map((k) => (k as HTMLInputElement).value)).toEqual(['https://ornek.test', 'Örnek'])
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Adres/ }))
    expect(dugme('Değiştir').disabled).toBe(false)
  })
})
