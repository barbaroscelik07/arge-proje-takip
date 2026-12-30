// @vitest-environment jsdom
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { AKTARIM_NOTLARI_ALANI, bolumuOku } from '@arge/veri'
import type { AktarimOnizlemeProjesi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { AktarimEkrani } from '../../../kullanici_programi/src/renderer/src/AktarimEkrani'
import { webdav } from '../../veri/test/yardimci/webdav'
import { bekle, dugmeyeBas, ekraniAc, geciciKlasor, kartiAc, listedeYaz, olunca, P, program, programiKaldir, programKur, secilecekler, sekme } from './yardimci/program'
import { baskaDosya, durumDosyasi, duzenle, timelineDosyasi } from './yardimci/excel'

// F3-19, F3-20: "Excel'den aktar" ekranının ilk iki aşaması, çalışan programda (yardimci/program.tsx) ve uydurma Excel
// dosyalarıyla.
const yol = (ad: string): string => join(geciciKlasor(), 'excel', ad)
const kutu = (ad: string): HTMLElement => screen.getByRole('region', { name: ad })
const satirlar = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('table[aria-label="Eşleştirme"] tbody tr')]
const yazilar = (): string[][] => satirlar().map((s) => [s.querySelector('input')!.value, ...[...s.children].slice(1).map((h) => h.textContent!)])
const baslikVar = (ad: string): boolean => [...document.querySelectorAll('h1')].some((h) => h.textContent === ad && h.closest('[style*="display: none"]') === null)
async function listedenSec(dugme: HTMLElement, secenek: string): Promise<void> {
  fireEvent.click(dugme)
  await bekle()
  fireEvent.click(screen.getAllByRole('option').find((s) => s.textContent === secenek)!)
  await bekle(50)
}
async function birak(kutuAdi: string, ...dosyalar: string[]): Promise<void> {
  const files = dosyalar.map((d) => Object.assign(new File([], d.split(/[\\/]/).at(-1)!), { yol: d }))
  fireEvent.drop(kutu(kutuAdi), { dataTransfer: { types: ['Files'], files } })
  await olunca(() => expect(screen.queryByText('Dosyalar okunuyor…')).toBeNull())
}
async function aktarimiAc(): Promise<void> {
  await dugmeyeBas("Excel'den aktar")
  await olunca(() => expect(baslikVar("Excel'den aktar")).toBe(true))
  await bekle(100)
}
const agHali = (): string[] => (readdirSync(program.o.agYolu, { recursive: true }) as string[]).filter((a) => a.endsWith('.dat')).sort()

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  Object.assign(HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.open = true }, close(this: HTMLDialogElement) { this.open = false } })
  await programKur(['Beta 5 mg', 'Omega'])
  mkdirSync(join(geciciKlasor(), 'excel'))
  secilecekler.dosya = []
  secilecekler.klasor = []
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe("Excel'den aktar › Dosyalar (F3-19)", { timeout: 60_000 }, () => {
  it('Bitti: iki kutu, eşleştirme, ad düzeltme ve işlem seçimi çalışıyor; proje seçilmeden önizlemeye geçilmiyor', async () => {
    const T = [await timelineDosyasi(yol('Takip Alfa.xlsx'), 'Alfa'), await timelineDosyasi(yol('Takip Beta.xlsx'), 'Beta 5 mg'), await timelineDosyasi(yol('Takip Gama.xlsx'))]
    const D = [await durumDosyasi(yol('Alfa durum.xlsx'), ['Alfa']), await durumDosyasi(yol('Delta durum.xlsx'), ['Delta'])]
    await ekraniAc()
    await aktarimiAc()
    expect(screen.getByRole('list', { name: 'Aktarım aşamaları' }).textContent).toBe('1Dosyalar2Önizleme3Aktarım')
    expect((screen.getByRole('button', { name: 'Önizle' }) as HTMLButtonElement).disabled).toBe(true)
    await birak('Timeline dosyaları', ...T, D[0])
    expect(kutu('Timeline dosyaları').textContent).toContain('3 dosya eklendi')
    expect(screen.getByRole('alert').textContent).toContain('“Alfa durum.xlsx” Timeline kutusuna bırakıldı, ama durum düzeninde. Durum dosyalarına alındı.')
    await dugmeyeBas('Tamam')
    await bekle(50)
    expect(screen.queryByRole('alert')).toBeNull()
    secilecekler.klasor = [join(geciciKlasor(), 'excel')] // aynı dosyalar yeniden gelir
    await baskaDosya(yol('Bütçe.xlsx'))
    fireEvent.click(within(kutu('Durum dosyaları')).getByRole('button', { name: 'Klasör seç' }))
    await olunca(() => expect(kutu('Durum dosyaları').textContent).toContain('2 dosya eklendi'))
    expect(yazilar()).toEqual([
      ['Alfa', 'Takip Alfa.xlsx', 'Alfa durum.xlsx', 'Hazır', 'Yeni proje oluştur'],
      ['Beta 5 mg', 'Takip Beta.xlsx', 'Dosya seç', 'Programda var', 'Atla'],
      ['Gama', 'Takip Gama.xlsx', 'Dosya seç', 'Adı kontrol edinDosyada ürün adı yok; dosya adından önerildi.', 'Yeni proje oluştur'],
      ['Delta', 'Dosya seç', 'Delta durum.xlsx', 'Yalnızca Durum', 'Yeni proje oluştur']
    ])
    expect(document.body.textContent).toContain('4 proje · 1 proje kontrol bekliyor')
    expect(screen.getByRole('region', { name: 'Tanınmayan dosyalar' }).textContent).toBe('Tanınmayan dosya (1)Bütçe.xlsx · Timeline ya da durum düzeninde değil, aktarılmaz.')

    // Ad düzeltme
    const ad = satirlar()[2].querySelector('input')!
    fireEvent.change(ad, { target: { value: 'Gama 20 mg' } })
    fireEvent.keyDown(ad, { key: 'Enter' })
    await olunca(() => expect(yazilar()[2].slice(0, 4)).toEqual(['Gama 20 mg', 'Takip Gama.xlsx', 'Dosya seç', 'Yalnızca Timeline']))
    // Satırın kendi dosyası listede bir kez (KP-141)
    const liste = within(satirlar()[3]).getByRole('combobox', { name: /Durum dosyası/ })
    fireEvent.click(liste)
    expect(screen.getAllByRole('option').filter((x) => x.textContent === 'Delta durum.xlsx')).toHaveLength(1)
    fireEvent.click(liste)
    await bekle()
    // Eşleştirme
    await listedenSec(within(satirlar()[2]).getByRole('combobox', { name: /Durum dosyası/ }), 'Delta durum.xlsx')
    await olunca(() => expect(yazilar().map((s) => s.slice(0, 4))).toContainEqual(['Gama 20 mg', 'Takip Gama.xlsx', 'Delta durum.xlsx', 'Hazır']))
    expect(satirlar()).toHaveLength(3)
    // İşlem ve proje seçimi
    await listedenSec(within(satirlar()[0]).getByRole('combobox', { name: /Yapılacak işlem/ }), 'Var olan projeye ekle')
    await olunca(() => expect((screen.getByRole('button', { name: 'Önizle' }) as HTMLButtonElement).disabled).toBe(true))
    await listedenSec(within(satirlar()[0]).getByRole('button', { name: /Var olan proje/ }), 'Omega · P-0002')
    await olunca(() => expect((screen.getByRole('button', { name: 'Önizle' }) as HTMLButtonElement).disabled).toBe(false))
  })

  it('DEN-172 (B1): dosyalar okunurken yapılan değişiklik, yeni dosyaların görünmesini engellemiyor', async () => {
    const [a, b] = [await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa'), await timelineDosyasi(yol('Beta.xlsx'), 'Yeni ürün')]
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', a)
    fireEvent.drop(kutu('Timeline dosyaları'), { dataTransfer: { types: ['Files'], files: [Object.assign(new File([], 'Beta.xlsx'), { yol: b })] } })
    expect(screen.queryAllByText('Dosyalar okunuyor…')).toHaveLength(2)
    const ad = satirlar()[0].querySelector('input')!
    fireEvent.change(ad, { target: { value: 'Alfa 10 mg' } })
    fireEvent.keyDown(ad, { key: 'Enter' })
    expect(screen.queryAllByText('Dosyalar okunuyor…')).toHaveLength(2) // değişiklik okuma sürerken yapıldı
    await olunca(() => expect(screen.queryByText('Dosyalar okunuyor…')).toBeNull())
    expect(yazilar().map((s) => s[0])).toEqual(['Alfa 10 mg', 'Yeni ürün'])
    expect(kutu('Timeline dosyaları').textContent).toContain('2 dosya eklendi')
  })

  it('Geç dönen eski yanıt, sonraki değişikliğin sonucunu geri almıyor', async () => {
    const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', t)
    const asil = window.arge.aktarimDegistir
    const adYaz = (deger: string): void => {
      const ad = satirlar()[0].querySelector('input')!
      fireEvent.change(ad, { target: { value: deger } })
      fireEvent.keyDown(ad, { key: 'Enter' })
    }
    window.arge.aktarimDegistir = async (d) => {
      const s = await asil(d)
      await new Promise((r) => setTimeout(r, 150))
      return s
    }
    adYaz('Birinci')
    window.arge.aktarimDegistir = asil
    await bekle(20)
    adYaz('İkinci')
    await bekle(300)
    expect(yazilar()[0][0]).toBe('İkinci')
  })

  it('Yanıt verilmeden çıkışta sorulmuyor; "← Projeler", "Vazgeç" ve menü listeye dönüyor; yeniden açılınca boş', async () => {
    const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
    await ekraniAc()
    for (const cik of [() => dugmeyeBas('← Projeler'), () => dugmeyeBas('Vazgeç'), async () => void fireEvent.click(within(screen.getByRole('navigation', { name: 'Ana menü' })).getByRole('button', { name: 'Projeler' }))]) {
      await aktarimiAc()
      expect(satirlar()).toHaveLength(0)
      await birak('Timeline dosyaları', t)
      expect(satirlar()).toHaveLength(1)
      await cik()
      await bekle(50)
      expect(document.querySelector('dialog')).toBeNull()
      expect([baslikVar('Projeler'), baslikVar("Excel'den aktar")]).toEqual([true, false])
    }
  })

  it('Kutunun dışına bırakılan dosya pencereyi değiştirmiyor', async () => {
    await ekraniAc()
    await aktarimiAc()
    expect(fireEvent.drop(document.body, { dataTransfer: { types: ['Files'], files: [] } })).toBe(false) // olay engellendi
  })
})

describe("Excel'den aktar › Önizleme (F3-20)", { timeout: 60_000 }, () => {
  async function onizlemeyeGec(): Promise<void> {
    const T = [await timelineDosyasi(yol('Takip Alfa.xlsx'), 'Alfa', { fazlalik: true }), await timelineDosyasi(yol('Takip Beta.xlsx'), 'Beta 5 mg', { fazlalik: true })]
    const D = await durumDosyasi(yol('Alfa durum.xlsx'), ['Alfa'], { fazlalik: true })
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', ...T)
    await birak('Durum dosyaları', D)
    await listedenSec(within(satirlar()[1]).getByRole('combobox', { name: /Yapılacak işlem/ }), 'Var olan projeye ekle')
    await dugmeyeBas('Önizle')
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
    await bekle(100)
  }
  const projeler = (): string[] => within(screen.getByRole('navigation', { name: 'Aktarılacak projeler' })).getAllByRole('button').map((b) => b.textContent!)

  it('Bitti: bu ekranda ağa hiçbir şey yazılmıyor; yanıt verilince çıkışta soruluyor, "Geri"de yanıtlar duruyor', async () => {
    const once = agHali()
    await onizlemeyeGec()
    expect(document.body.textContent).toContain('Henüz hiçbir şey yazılmadı. Soruları yanıtlayın, bilgileri gözden geçirin.')
    expect(projeler().map((p) => p.replace(/\d+ soru$/, ''))).toEqual(['Alfa', 'Beta 5 mg'])
    expect(document.body.textContent).toMatch(/2 proje · \d+ soruda önerilen seçenek işaretli/)
    const soruSayisi = Number(/(\d+) soruda/.exec(document.body.textContent!)![1])
    expect(screen.getByRole('region', { name: 'Sorular' })).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Programda yeri olmayan bilgiler' })).toBeTruthy()
    // Bir soruyu yanıtla
    const secenek = within(screen.getByRole('region', { name: 'Sorular' })).getAllByRole('radio').find((r) => !(r as HTMLInputElement).checked && r.getAttribute('aria-checked') !== 'true')!
    fireEvent.click(secenek)
    await bekle(100)
    const sonra = Number(/(\d+) soruda/.exec(document.body.textContent!)![1])
    expect([soruSayisi, soruSayisi - 1]).toContain(sonra)
    // Kategori seç
    const kategori = within(screen.getByRole('table', { name: 'Tedarik' })).getAllByRole('combobox')[0]
    await listedenSec(kategori, 'Reaktif')
    expect(within(screen.getByRole('table', { name: 'Tedarik' })).getAllByRole('combobox')[0].textContent).toBe('Reaktif')
    // Çıkış sorusu
    await dugmeyeBas('← Projeler')
    expect(document.querySelector('dialog')!.textContent).toContain('Aktarımdan çıkılsın mı?Verdiğiniz yanıtlar silinir. Projelere hiçbir şey yazılmadı.')
    await dugmeyeBas('Vazgeç')
    await dugmeyeBas('Geri')
    await dugmeyeBas('← Projeler') // Dosyalar'da da sorulur
    await dugmeyeBas('Vazgeç')
    await dugmeyeBas('Önizle')
    await olunca(() => expect(screen.queryByRole('table', { name: 'Tedarik' })).not.toBeNull())
    expect(within(screen.getByRole('table', { name: 'Tedarik' })).getAllByRole('combobox')[0].textContent).toBe('Reaktif')
    await dugmeyeBas('← Projeler')
    await dugmeyeBas('Çık')
    expect(baslikVar('Projeler')).toBe(true)
    expect(agHali()).toEqual(once)
  })

  it('DEN-172 (B2, B3): önizleme hazırlanırken tablo, kutular ve düğmeler kapalı; kutularda "Dosyalar okunuyor…" yazmıyor', async () => {
    const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', t)
    const asil = window.arge.aktarimOnizle
    let birakDevam = (): void => undefined
    const engel = new Promise<void>((r) => (birakDevam = r))
    window.arge.aktarimOnizle = () => engel.then(asil)
    await dugmeyeBas('Önizle')
    expect(screen.getByText('Önizleme hazırlanıyor…')).toBeTruthy()
    expect(screen.queryByText('Dosyalar okunuyor…')).toBeNull()
    expect(kutu('Timeline dosyaları').textContent).toContain('1 dosya eklendi')
    for (const x of [satirlar()[0], kutu('Timeline dosyaları'), kutu('Durum dosyaları')]) expect(x.closest('[inert]')).not.toBeNull()
    for (const ad of ['Vazgeç', 'Önizle']) expect((screen.getByRole('button', { name: ad }) as HTMLButtonElement).disabled).toBe(true)
    birakDevam()
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
    await dugmeyeBas('Geri')
    expect(satirlar()[0].closest('[inert]')).toBeNull()
  })

  it('Yanıt kaydedilemediyse ekranda işaretli kalmıyor: önizleme yeniden hazırlanıyor', async () => {
    await onizlemeyeGec()
    const secenekler = (): HTMLElement[] => within(screen.getByRole('region', { name: 'Sorular' })).getAllByRole('radio')
    const isaretliler = (): boolean[] => secenekler().map((r) => (r as HTMLInputElement).checked === true || r.getAttribute('aria-checked') === 'true')
    const once = isaretliler()
    const asil = window.arge.aktarimCevapla
    window.arge.aktarimCevapla = async () => null
    fireEvent.click(secenekler()[once.indexOf(false)])
    expect(isaretliler()).not.toEqual(once)
    window.arge.aktarimCevapla = asil
    await olunca(() => expect(isaretliler()).toEqual(once))
  })

  it('Yazı kutusu: art arda yazılan harfler kaybolmuyor; boş bırakılınca önerilen seçenek işaretleniyor', async () => {
    await onizlemeyeGec()
    const soru = screen.getAllByRole('radiogroup').find((g) => /retici/.test(g.textContent!) && /belirtilmemiş/.test(g.textContent!))!
    const yazili = within(soru).getAllByRole('radio').at(-1)!
    fireEvent.click(yazili)
    await bekle(100)
    const giris = (): HTMLInputElement => soru.querySelector('input:not([type="radio"])') as HTMLInputElement
    expect(giris()).not.toBeNull()
    for (const m of ['Ü', 'Ür', 'Üre', 'Üretici Z']) fireEvent.change(giris(), { target: { value: m } })
    expect(giris().value).toBe('Üretici Z')
    await bekle(150)
    expect(giris().value).toBe('Üretici Z')
    fireEvent.click(screen.getByRole('button', { name: /^DMF \/ CEP/ }))
    await bekle()
    fireEvent.change(giris(), { target: { value: '' } })
    fireEvent.blur(giris())
    await bekle(100)
    expect(giris()).toBeNull()
  })

  it('Var olan proje okunamadı: listede "Okunamadı", aktarılacak sayılmıyor; "Yeniden dene" ile geliyor', async () => {
    const asil = window.arge.aktarimOnizle
    window.arge.aktarimOnizle = async () => {
      const s = (await asil()) as { projeler: AktarimOnizlemeProjesi[] }
      return { projeler: s.projeler.map((p, i) => (i === 1 ? { ...p, okunamadi: true, sorular: [], uyarilar: [], bolumler: [], tedarik: [], yeriOlmayan: [] } : p)) }
    }
    await onizlemeyeGec()
    expect(projeler()[1]).toBe('Beta 5 mgOkunamadı')
    expect(screen.getByRole('button', { name: '1 projeyi aktar' })).toBeTruthy()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Aktarılacak projeler' })).getAllByRole('button')[1])
    await bekle(50)
    expect(screen.getByRole('alert').textContent).toContain('Programdaki proje okunamadı; aktarılmayacak.')
    await dugmeyeBas('Yeniden dene')
    await olunca(() => expect(projeler()[1]).toMatch(/^Beta 5 mg(\d+ soru|Soru yok)$/))
    expect(screen.getByRole('button', { name: '2 projeyi aktar' })).toBeTruthy()
  })

  it('Şablon okunamadı: Dosyalar ekranında kalınıyor, uyarı ve "Yeniden dene" çıkıyor', async () => {
    const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', t)
    const asil = window.arge.aktarimOnizle
    window.arge.aktarimOnizle = async () => ({ hata: 'SABLON_OKUNAMADI' })
    await dugmeyeBas('Önizle')
    await bekle(50)
    expect(screen.getByRole('alert').textContent).toContain('Ortak klasördeki bazı bilgiler okunamadı; önizleme hazırlanamadı.')
    window.arge.aktarimOnizle = asil
    await dugmeyeBas('Yeniden dene')
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
  })
})

describe('"Aktar" onayı (F3-20; E2)', { timeout: 60_000 }, () => {
  async function ac(duzenlemeAcik = true): Promise<string[]> {
    const T = [await timelineDosyasi(yol('A.xlsx'), 'Alfa', { fazlalik: true }), await timelineDosyasi(yol('B.xlsx'), 'Gama', { fazlalik: true })]
    render(<AktarimEkrani duzenlemeAcik={duzenlemeAcik} cikis={{ current: () => undefined }} onKapat={() => undefined} aktarim={null} onProjeAc={() => undefined} />)
    await bekle(100)
    await birak('Timeline dosyaları', ...T)
    await dugmeyeBas('Önizle')
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
    await bekle(50)
    return satirKimlikleri()
  }
  const satirKimlikleri = async (): Promise<string[]> => ((await window.arge.aktarimOnizle()) as { projeler: AktarimOnizlemeProjesi[] }).projeler.map((p) => p.kimlik)

  it('Bitti: bakılmamış soru varsa sayısıyla onay soruluyor; hepsine bakılınca sorulmadan başlıyor', async () => {
    const onAktar = vi.fn(async () => true)
    window.arge.aktarimBaslat = onAktar
    const kimlikler = await ac()
    const nav = within(screen.getByRole('navigation', { name: 'Aktarılacak projeler' })).getAllByRole('button')
    const n = Number(/(\d+) soru$/.exec(nav[1].textContent!)![1])
    await dugmeyeBas('2 projeyi aktar')
    expect(onAktar).not.toHaveBeenCalled()
    expect(document.querySelector('dialog')!.textContent).toContain(`${n} soruda önerilen seçenek kullanılacak.`)
    await dugmeyeBas('Vazgeç')
    expect(onAktar).not.toHaveBeenCalled()
    await dugmeyeBas('2 projeyi aktar')
    await dugmeyeBas('Aktar')
    expect(onAktar).toHaveBeenCalledWith(kimlikler)
    fireEvent.click(nav[1])
    await bekle(50)
    fireEvent.click(nav[0])
    await bekle(50)
    await dugmeyeBas('2 projeyi aktar')
    expect(document.querySelector('dialog')).toBeNull()
    expect(onAktar).toHaveBeenCalledTimes(2)
  })

  it('Bakım açıkken "Aktar" kapalı', async () => {
    await ac(false)
    expect((screen.getByRole('button', { name: '2 projeyi aktar' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe("Excel'den aktarılan proje (F3-18, MIM-113)", { timeout: 60_000 }, () => {
  it('Aktarım yazılırken kartta "Excel\'den aktarılıyor…" yazıyor ve kart salt okunur; bitince açılıyor', async () => {
    await ekraniAc()
    await kartiAc()
    await sekme('Bilgiler')
    const duzenlenebilir = (): number => document.querySelectorAll('[role="tabpanel"] button[title="Düzenlemek için tıklayın"]').length
    const once = duzenlenebilir()
    expect(once).toBeGreaterThan(0)
    let bitir = (): void => undefined
    const is = program.kurulum.otomatik!.saltOkunurken(P, () => new Promise<void>((r) => (bitir = r)))
    await olunca(() => expect(document.body.textContent).toContain("Excel'den aktarılıyor…"))
    expect(duzenlenebilir()).toBe(0)
    await act(async () => {
      bitir()
      await is
    })
    await olunca(() => expect(document.body.textContent).not.toContain("Excel'den aktarılıyor…"))
    await olunca(() => expect(duzenlenebilir()).toBe(once))
  })

  it('Projeler tablosunda yazılmayan değerin sebebi görünüyor', async () => {
    await ekraniAc()
    let bitir = (): void => undefined
    const is = program.kurulum.otomatik!.saltOkunurken(P, () => new Promise<void>((r) => (bitir = r)))
    await bekle(50)
    await listedeYaz('Durum', 'Devam ediyor')
    await olunca(() => expect(document.body.textContent).toContain("Beta 5 mg · Durum · Devam ediyor (proje Excel'den aktarılıyor)"))
    bitir()
    await is
  })
})

describe("Excel'den aktar › Aktarım (F3-21)", { timeout: 60_000 }, () => {
  const sonuclar = (): string[][] => [...document.querySelectorAll('table[aria-label="Aktarılan projeler"] tbody tr')].map((s) => [...s.children].map((h) => h.textContent!))
  async function baslat(...adlar: string[]): Promise<void> {
    const T: string[] = []
    for (const ad of adlar) T.push(await timelineDosyasi(yol(`Takip ${ad}.xlsx`), ad))
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', ...T)
    await dugmeyeBas('Önizle')
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
    await bekle(50)
    await dugmeyeBas(`${adlar.length} projeyi aktar`)
    if (document.querySelector('dialog') !== null) await dugmeyeBas('Aktar')
    await olunca(() => expect(sonuclar()).toHaveLength(adlar.length))
  }
  const sonuc = (): string | null => screen.queryByRole('region', { name: 'Aktarım sonucu' })?.textContent ?? null
  const acik = (ad: string): boolean => [...document.querySelectorAll('h1')].at(-1)!.textContent === ad

  // F4-43: Dosyadaki notlar: önizlemede hangi yerde görünüyorsa oraya yazılır (iki dosya, ekrandan, baştan sona).
  it('Bitti (F4-43): önizlemede gösterilen yer ile yazılan yer aynı; ikinci kez aktarılınca hiçbir şey yazılmıyor', async () => {
    const T = await timelineDosyasi(yol('Takip Alfa.xlsx'), 'Alfa', { fazlalik: true })
    await duzenle(T, (k) => {
      const s = k.worksheets[0]
      const ilk = s.rowCount + 1
      ;['GENEL NOTLAR / AÇIKLAMALAR', 'EP monografı uygulanacak.', 'MSDS geldi.', 'Yeri belli olmayan satır.', 'BCS Class 2'].forEach((x, i) => (s.getCell(`A${ilk + i}`).value = x))
    })
    const D = await durumDosyasi(yol('Alfa durum.xlsx'), ['Alfa'], { fazlalik: true })
    const aktar = async (): Promise<AktarimOnizlemeProjesi> => {
      await aktarimiAc()
      await birak('Timeline dosyaları', T)
      await birak('Durum dosyaları', D)
      const s = satirlar()[0]
      if (s.textContent!.includes('Atla')) await listedenSec(within(s).getByRole('combobox', { name: /: Atla$/ }), 'Var olan projeye ekle')
      await dugmeyeBas('Önizle')
      await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
      await bekle(50)
      const [onizlenen] = ((await window.arge.aktarimOnizle()) as { projeler: AktarimOnizlemeProjesi[] }).projeler
      for (const x of onizlenen.yeriOlmayan) expect(document.body.textContent).toContain(x.deger.split('\n')[0])
      await dugmeyeBas('1 projeyi aktar')
      if (document.querySelector('dialog') !== null) await dugmeyeBas('Aktar')
      await olunca(() => expect(sonuc()).toContain('1 proje aktarıldı'))
      return onizlenen
    }
    await ekraniAc()
    const o = await aktar()
    const kimlik = 'P-0003'
    const kart = (await window.arge.projeKarti(kimlik)) as ProjeKartiVerisi
    const bolum = (ad: string) => o.bolumler.find((b) => b.ad === ad)!
    const alani = (ad: string, alan: string): string | undefined => bolum(ad).alanlar.find((a) => a.ad === alan)?.deger

    const metinler = kart.etkinMadde.etkinMaddeler[0].metinler.map((m) => [m.ad, m.deger])
    expect(metinler).toEqual(['Açıklama', 'Farmakope ve analitik metot'].map((ad) => [ad, alani('Etkin madde', ad)]))
    expect(metinler.map(([, x]) => x)).toEqual([expect.stringContaining('MSDS geldi.'), 'EP monografı uygulanacak.'])
    const kutular = kart.bolumler.find((b) => b.kimlik === 'durum')!.alanlar.map((a) => [a.ad, (a.deger as { metin: string } | null)?.metin]).filter(([, x]) => x !== undefined)
    expect(kutular).toEqual(bolum('Durum açıklaması').alanlar.map((a) => [a.ad, a.deger]))
    expect(kutular.filter(([, x]) => x!.startsWith("Excel'den: ")).map(([ad]) => ad)).toEqual(['Etkin madde siparişi', 'Patent'])
    const dmf = bolum('DMF / CEP')
    const degerlendirmeler = dmf.satirlar.map((s) => [s[0], s[dmf.sutunlar.indexOf('Değerlendirme')]])
    expect(kart.etkinMadde.ureticiler.map((u) => [u.ad, u.degerlendirme])).toEqual(degerlendirmeler)
    expect(degerlendirmeler.filter(([, x]) => x !== '').length).toBeGreaterThan(1)
    const notlar = kart.bolumler.find((b) => b.kimlik === 'genel')!.alanlar.find((a) => a.ad === AKTARIM_NOTLARI_ALANI)!.deger as string
    expect(notlar.split('\n').slice(0, o.yeriOlmayan.length)).toEqual(o.yeriOlmayan.map((x) => `${x.ad}: ${x.deger}`))
    expect(notlar).toContain('Yeri belli olmayan satır.')
    expect(JSON.stringify(kart)).not.toContain('Class 2') // programda zaten var

    await dugmeyeBas('Projelere dön')
    const kayitlar = async (): Promise<number[]> => Promise.all(['genel', 'etkin_madde', 'dmf_cep'].map(async (b) => (await bolumuOku(join(program.o.agYolu, 'projeler', kimlik), b)).kayitlar.size))
    const once = await kayitlar()
    await aktar()
    expect(await kayitlar()).toEqual(once)
  })

  it('Bitti: ilerleme görünüyor; başka ekrana geçilince aktarım sürüyor, ekran kaldığı yerden açılıyor; "Projelere dön" sonucu kapatıyor', async () => {
    webdav.kur(program.o.agYolu, { yazmaMs: 120 })
    await baslat('Alfa', 'Gama')
    expect(document.body.textContent).toContain('Projeler sırayla yazılır. Bir projedeki sorun ötekileri durdurmaz.')
    expect(document.querySelector('[aria-current="step"]')!.textContent).toBe('3Aktarım')
    expect(screen.getByRole('region', { name: 'Aktarım ilerlemesi' }).textContent).toContain('0 / 2 proje işlendi · 0 aktarıldı, 0 aktarılamadı')
    expect(sonuclar()).toEqual([['Alfa', 'Aktarılıyor…', '—', ''], ['Gama', 'Bekliyor', '—', '']])
    await dugmeyeBas('← Projeler') // sorulmadan
    expect(document.querySelector('dialog')).toBeNull()
    expect(baslikVar('Projeler')).toBe(true)
    await aktarimiAc()
    expect(sonuclar()).toHaveLength(2)
    await olunca(() => expect(sonuc()).toContain('2 proje aktarıldı'))
    expect(sonuclar().map((s) => [s[0], s[1], s[3]])).toEqual([['Alfa', 'Aktarıldı', 'Projeyi aç'], ['Gama', 'Aktarıldı', 'Projeyi aç']])
    expect(sonuclar()[0][2]).toMatch(/^\d+ görev/)
    expect(sonuc()).not.toMatch(/aktar$|yeniden dene/)
    // Projeyi aç → kart; ekran yeniden açılınca sonuç duruyor
    fireEvent.click(screen.getAllByRole('button', { name: 'Projeyi aç' })[1])
    await olunca(() => expect(acik('Gama')).toBe(true))
    await dugmeyeBas('Projeler')
    await aktarimiAc()
    expect(sonuc()).toContain('2 proje aktarıldı')
    await dugmeyeBas('Projelere dön')
    await olunca(() => expect(baslikVar('Projeler')).toBe(true))
    expect([...document.querySelectorAll('[role="rowheader"]')].map((x) => x.textContent)).toEqual(expect.arrayContaining([expect.stringContaining('Alfa'), expect.stringContaining('Gama')]))
    await aktarimiAc()
    expect(satirlar()).toHaveLength(0)
    expect(document.querySelector('[aria-current="step"]')!.textContent).toBe('1Dosyalar')
  })

  it('Bitti: aktarılamayan ötekileri durdurmuyor; satırdaki ve alttaki "yeniden dene" tek projeyi tamamlıyor', async () => {
    let bozuk = true
    webdav.kur(program.o.agYolu, { hata: (i, y) => (bozuk && i === 'writeFile' && /P-0003\/tedarik_r1_/.test(y) ? 'EIO' : null) })
    await baslat('Alfa', 'Gama')
    await olunca(() => expect(sonuc()).toContain('1 proje aktarıldı, 1 proje aktarılamadı'))
    expect(sonuclar()[0]).toEqual(['Alfa', 'Aktarılamadı', 'Yazılamadı.', 'Yeniden dene'])
    await dugmeyeBas('Yeniden dene')
    await olunca(() => expect(sonuc()).toContain('1 proje aktarıldı, 1 proje aktarılamadı'))
    bozuk = false
    await dugmeyeBas('Aktarılamayanı yeniden dene')
    await olunca(() => expect(sonuc()).toContain('2 proje aktarıldı'))
    expect(readdirSync(join(program.o.agYolu, 'projeler'))).toEqual(['P-0001', 'P-0002', 'P-0003', 'P-0004'])
  })

  it('"Durdur": düğme "Durduruluyor…" oluyor; kalanlar "Aktarılmadı"; "Kalanları aktar" sürdürüyor', async () => {
    webdav.kur(program.o.agYolu, { yazmaMs: 120 })
    await baslat('Alfa', 'Gama', 'Delta')
    await dugmeyeBas('Durdur')
    await olunca(() => expect((screen.getByRole('button', { name: 'Durduruluyor…' }) as HTMLButtonElement).disabled).toBe(true))
    await olunca(() => expect(sonuc()).toContain('1 proje aktarıldı, 2 proje aktarılmadı'))
    expect(sonuclar().map((s) => s[1])).toEqual(['Aktarıldı', 'Aktarılmadı', 'Aktarılmadı'])
    webdav.kur(program.o.agYolu)
    await dugmeyeBas('Kalanları aktar')
    await olunca(() => expect(sonuc()).toContain('3 proje aktarıldı'))
  })

  it('Program kapatılırken soru her ekranda çıkıyor; kalan proje sayısı yazıyor; kalan yoksa o bölüm yazmıyor', async () => {
    webdav.kur(program.o.agYolu, { yazmaMs: 150 })
    await baslat('Alfa', 'Gama', 'Delta')
    await dugmeyeBas('← Projeler')
    let yanit = program.kurulum.kapanisSorusu!.sor()!
    await olunca(() => expect(document.querySelector('dialog')).not.toBeNull())
    expect(document.querySelector('dialog')!.textContent).toBe('Aktarım sürüyor. Program kapatılsın mı?Yazılmakta olan proje tamamlanır, kalan 2 proje aktarılmaz.VazgeçKapat')
    await dugmeyeBas('Vazgeç')
    expect(await yanit).toBe(false)
    await olunca(() => expect(document.querySelector('dialog')).toBeNull())
    await act(async () => program.kurulum.aktarim!.durdur())
    yanit = program.kurulum.kapanisSorusu!.sor()!
    await olunca(() => expect(document.querySelector('dialog')).not.toBeNull())
    expect(document.querySelector('dialog')!.textContent).toContain('Yazılmakta olan proje tamamlanır.')
    await dugmeyeBas('Kapat')
    expect(await yanit).toBe(true)
  })

  it('Önizleme artık geçerli değilse hiçbir şey yazılmıyor, önizleme yeniden hazırlanıyor', async () => {
    const t = await timelineDosyasi(yol('Alfa.xlsx'), 'Alfa')
    await ekraniAc()
    await aktarimiAc()
    await birak('Timeline dosyaları', t)
    await dugmeyeBas('Önizle')
    await olunca(() => expect(screen.queryByRole('navigation', { name: 'Aktarılacak projeler' })).not.toBeNull())
    const once = agHali()
    const asil = window.arge.aktarimBaslat
    window.arge.aktarimBaslat = async () => asil(['olmayan'])
    await dugmeyeBas('1 projeyi aktar')
    if (document.querySelector('dialog') !== null) await dugmeyeBas('Aktar')
    await bekle(200)
    expect(agHali()).toEqual(once)
    expect((screen.getByRole('button', { name: '1 projeyi aktar' }) as HTMLButtonElement).disabled).toBe(false)
  })
})

it('Bitti (F3-20a): hiçbir ekranda "Product Management" yok', () => {
  const kok = join(__dirname, '../../..')
  const bulunan = ['ortak/arayuz/src', 'kullanici_programi/src'].flatMap((k) => (readdirSync(join(kok, k), { recursive: true }) as string[]).filter((a) => /\.tsx?$/.test(a) && /product management/i.test(readFileSync(join(kok, k, a), 'utf8'))))
  expect(bulunan).toEqual([])
})
