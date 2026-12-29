// @vitest-environment jsdom
import { cleanup, fireEvent, screen, within } from '@testing-library/react'
import ExcelJS from 'exceljs'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { klasorKimlikleri, oranVeYuzde } from '@arge/veri'
import { copKutusuIsleyici } from '../../../kullanici_programi/src/main/copKutusu'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { yeniDosyaYaz, yerelKopyaYazisi } from '../../../kullanici_programi/src/main/raporIsi'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { izlenenKayit, sonKayitlariUnut } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { raporAdi } from '../../../kullanici_programi/src/raporAdi'
import { webdav } from '../../veri/test/yardimci/webdav'
import { alan, alanaYaz, baskaBilgisayar, bekle, belgeler, dugmeyeBas, ekraniAc, geciciKlasor, hucre, kartiAc, listeyeDon, olunca, otursun, program, programiAc, programiKaldir, programKur, rapor, satir, yenile } from './yardimci/program'

// F4-11, F4-12, F4-14: Rapor alma, çalışan programın tamamıyla (TASARIM.md "Raporlar › Ortak kurallar"). PDF'in basılması
// raporPdf.test.ts'tedir; burada dosyada belgenin HTML'i vardır. Veriler uydurmadır.
const URUNLER = ['Ürün A', 'Ürün B', 'Ürün C']
const GUN = ((t) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`)(new Date())
const pencere = (): HTMLElement | null => document.querySelector<HTMLElement>('dialog')
const menu = async (ad: string): Promise<void> => {
  fireEvent.click([...document.querySelectorAll<HTMLElement>('nav button')].find((b) => b.textContent === ad)!)
  await bekle()
}
const menudenSec = async (ad: string): Promise<void> => {
  fireEvent.click(screen.getAllByRole('menuitem').find((m) => m.textContent!.startsWith(ad))!)
  await otursun()
}
const raporAlMenusu = async (ad: string, ust: HTMLElement = document.body): Promise<void> => {
  fireEvent.click(within(ust).getAllByRole('button', { name: 'Rapor al' }).at(0)!)
  await bekle()
  await menudenSec(ad)
}
const sec = async (...satirlar: number[]): Promise<void> => {
  for (const [i, no] of satirlar.entries()) {
    const h = satir(no).querySelector('[role="rowheader"]')!
    fireEvent.mouseDown(h, { ctrlKey: i > 0 })
    fireEvent.mouseUp(h, { ctrlKey: i > 0 })
    fireEvent.click(h, { ctrlKey: i > 0 })
  }
  await olunca(() => expect(secimSatiri()?.textContent).toContain(`${satirlar.length} proje seçili`))
}
const secimSatiri = (): HTMLElement => document.querySelector<HTMLElement>('section[aria-label="Toplu değiştirme"]')!
const kapsam = (): string => pencere()!.querySelector('[aria-label="Kapsam"]')!.textContent!
const sonuc = (): string | undefined => [...document.querySelectorAll('main [role="status"]')].map((s) => s.textContent!).find((m) => /^Rapor(lar)? |^\d+ rapor/.test(m))
const bitti = (metin: RegExp | string): Promise<void> => olunca(() => (typeof metin === 'string' ? expect(sonuc()).toBe(metin) : expect(sonuc()).toMatch(metin)))
// Önceki sonuç kapatılır: yeni sonuç onunla karışmasın.
const raporuAl = async (): Promise<void> => {
  await program.arge.raporKapat()
  await olunca(() => expect(sonuc()).toBeUndefined())
  await dugmeyeBas('Raporu al')
}
const raporEkranindan = async (ad: string, projeler: readonly string[] | 'butun'): Promise<void> => {
  await menu('Raporlar')
  fireEvent.click(within(screen.getByRole('region', { name: ad })).getByRole('button', { name: 'Rapor al' }))
  await olunca(() => expect(pencere()).not.toBeNull())
  if (projeler === 'butun') fireEvent.click(within(pencere()!).getByText(/^Bütün projeler/))
  else for (const p of projeler) fireEvent.click(within(pencere()!).getByRole('option', { name: p }))
  await bekle()
}
const dosyalar = (klasor = belgeler()): string[] => readdirSync(klasor).sort()
const kitap = async (ad: string): Promise<ExcelJS.Workbook> => {
  const k = new ExcelJS.Workbook()
  await k.xlsx.load(readFileSync(join(belgeler(), ad)) as unknown as ArrayBuffer)
  return k
}
const yazilari = (k: ExcelJS.Workbook): string => {
  const l: string[] = []
  k.eachSheet((s) => s.eachRow((r) => r.eachCell((h) => void l.push(JSON.stringify(h.value)))))
  return l.join('\n')
}
const gizliYazilar = (k: ExcelJS.Workbook): string => {
  const l: string[] = []
  k.eachSheet((s) => s.eachRow((r) => r.eachCell((h) => void l.push(String(h.value)))))
  return l.join('\n')
}
const copeTasi = async (kimlik: string): Promise<void> => {
  const o = baskaBilgisayar()
  await copKutusuIsleyici(o, new OtomatikKayit(izlenenKayit(o)))({ kimlikler: [kimlik], copte: true })
  await yenile()
}

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur(URUNLER)
  await ekraniAc()
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('"Rapor al" üç yerden (F4-11)', { timeout: 60_000 }, () => {
  it('Karttaki düğmeden ve "⋯" menüsünden: yalnızca o proje; üç rapor', async () => {
    await kartiAc(1)
    for (const [ad, bicim] of [['Proje Raporu', 'Excel'], ['Milestone Raporu', 'Excel'], ['Durum Raporu', 'PDF']]) {
      await raporAlMenusu(ad)
      expect([pencere()!.querySelector('h2')!.textContent, kapsam()]).toEqual([`${ad} · ${bicim}`, expect.stringMatching(/^(Kapsam)?Seçili projeler \(1\)Ürün BBütün projeler \(3\)/)])
      expect(pencere()!.textContent).toContain(`${ad} - Ürün B - ${GUN}.${bicim === 'PDF' ? 'pdf' : 'xlsx'}`)
      await dugmeyeBas('Vazgeç')
    }
    fireEvent.click(screen.getByRole('button', { name: 'Proje işlemleri' }))
    await bekle()
    await menudenSec('Rapor al')
    await menudenSec('Milestone Raporu')
    expect(kapsam()).toContain('Ürün B')
  })

  it('Seçim satırından: seçili projeler; satırın "⋯" menüsünden: o proje', async () => {
    await sec(0, 2)
    await raporAlMenusu('Durum Raporu', secimSatiri())
    expect(kapsam()).toContain('Seçili projeler (2)Ürün A, Ürün C')
    expect(pencere()!.textContent).toContain(`Durum Raporu - 2 proje - ${GUN}.pdf`)
    fireEvent.click(within(pencere()!).getByText('Yalnızca genel özet'))
    expect(pencere()!.textContent).toContain(`Durum Raporu - Genel özet - 2 proje - ${GUN}.pdf`)
    await dugmeyeBas('Vazgeç')
    await raporAlMenusu('Proje Raporu', secimSatiri())
    expect(pencere()!.textContent).toContain(`2 dosya, her proje için ayrı: Proje Raporu - <proje adı> - ${GUN}.xlsx`)
    await dugmeyeBas('Vazgeç')
    fireEvent.click(satir(1).querySelector('button[aria-haspopup="menu"]')!)
    await bekle()
    await menudenSec('Rapor al')
    await menudenSec('Proje Raporu')
    expect(kapsam()).toContain('Seçili projeler (1)Ürün B')
  })

  it('Raporlar ekranından: liste, hiçbiri seçili değil; kart açıkken menüden geçilince kart kapanıyor', async () => {
    await kartiAc()
    await menu('Raporlar')
    expect(document.querySelector('[role="tablist"]')).toBeNull()
    expect([...document.querySelectorAll('h1')].map((h) => h.textContent)).toContain('Raporlar')
    await raporEkranindan('Proje Raporu', [])
    expect([within(pencere()!).getAllByRole('option').map((x) => x.textContent), kapsam()]).toEqual([URUNLER, expect.stringContaining('Seçili projeler (0)Listeden seçin.')])
    expect(within(pencere()!).getByRole('button', { name: 'Raporu al' }).hasAttribute('disabled')).toBe(true)
    await dugmeyeBas('Vazgeç')
    await menu('Projeler')
    expect(satir(0).textContent).toContain('Ürün A')
  })

  it('Çöpteki proje: kartında ve çöp listesinde "Rapor al" yok, "Bütün projeler"e ve listeye girmiyor', async () => {
    await kartiAc(1)
    await copeTasi('P-0002')
    await olunca(() => expect(screen.queryByRole('button', { name: 'Rapor al' })).toBeNull())
    await raporEkranindan('Milestone Raporu', [])
    expect([kapsam(), within(pencere()!).queryAllByRole('option').map((x) => x.textContent)]).toEqual([expect.stringContaining('Bütün projeler (2)'), ['Ürün A', 'Ürün C']])
    fireEvent.click(within(pencere()!).getByText(/^Bütün projeler/))
    await raporuAl()
    await bitti(/^2 rapor hazır\./)
    expect(dosyalar()).toEqual([`Milestone Raporu - Ürün A - ${GUN}.xlsx`, `Milestone Raporu - Ürün C - ${GUN}.xlsx`])
    await menu('Projeler')
    fireEvent.click(screen.getByRole('button', { name: /^Çöp kutusu/ }))
    await bekle()
    await sec(0)
    expect(within(secimSatiri()).queryByRole('button', { name: 'Rapor al' })).toBeNull()
    fireEvent.click(satir(0).querySelector('button[aria-haspopup="menu"]')!)
    await bekle()
    expect(screen.getAllByRole('menuitem').map((m) => m.textContent)).toEqual(['Geri yükle'])
  })

  it('"Excel\'den aktar" ekranı açıkken menüden Raporlar\'a geçiliyor', async () => {
    await dugmeyeBas("Excel'den aktar")
    await menu('Raporlar')
    expect([...document.querySelectorAll('h1')].at(-1)!.textContent).toBe('Raporlar')
  })
})

describe('kayıt yeri, dosya adı ve sonuç (F4-12)', { timeout: 90_000 }, () => {
  it('İlk seferde Belgeler; seçilen klasör hatırlanıyor (program yeniden açılınca da), silindiyse yeniden Belgeler', async () => {
    await kartiAc()
    await raporAlMenusu('Milestone Raporu')
    const yeri = (): string => pencere()!.querySelector('[aria-label="Kayıt yeri"]')!.textContent!
    expect(yeri()).toMatch(/^Kayıt yeriBelgelerDeğiştir/)
    await dugmeyeBas('Değiştir') // vazgeçildi
    await otursun()
    expect(yeri()).toMatch(/^Kayıt yeriBelgelerDeğiştir/)
    rapor.klasor = join(belgeler(), 'Raporlar')
    mkdirSync(rapor.klasor)
    await dugmeyeBas('Değiştir')
    await otursun()
    expect(yeri()).toMatch(/^Kayıt yeriBelgeler › RaporlarDeğiştir/)
    await dugmeyeBas('Vazgeç') // rapor alınmadı: son kullanılan değişmez
    await raporAlMenusu('Milestone Raporu')
    expect(yeri()).toMatch(/^Kayıt yeriBelgelerDeğiştir/)
    await dugmeyeBas('Değiştir')
    await otursun()
    await raporuAl()
    await bitti(`Rapor hazır. Milestone Raporu - Ürün A - ${GUN}.xlsxDosyayı açKlasörü aç`)
    expect(dosyalar(rapor.klasor)).toEqual([`Milestone Raporu - Ürün A - ${GUN}.xlsx`])
    await dugmeyeBas('Dosyayı aç')
    await dugmeyeBas('Klasörü aç')
    await otursun()
    expect(rapor.acilanlar).toEqual([join(rapor.klasor, `Milestone Raporu - Ürün A - ${GUN}.xlsx`), rapor.klasor])
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    cleanup()
    await programiAc(program.o)
    await ekraniAc()
    await kartiAc()
    await raporAlMenusu('Durum Raporu')
    expect(yeri()).toMatch(/^Kayıt yeriBelgeler › RaporlarDeğiştir/)
    await dugmeyeBas('Vazgeç')
    rmSync(rapor.klasor, { recursive: true })
    await raporAlMenusu('Durum Raporu')
    expect(yeri()).toMatch(/^Kayıt yeriBelgelerDeğiştir/)
  })

  it('Var olan dosyanın üzerine yazılmıyor: "(2)", "(3)"', async () => {
    const ad = `Milestone Raporu - Ürün A - ${GUN}`
    writeFileSync(join(belgeler(), `${ad}.xlsx`), 'eski')
    for (let i = 2; i < 4; i++) {
      await raporEkranindan('Milestone Raporu', ['Ürün A'])
      await raporuAl()
      await bitti(new RegExp(`^Rapor hazır\\. .*\\(${i}\\)\\.xlsx`))
    }
    expect([dosyalar(), readFileSync(join(belgeler(), `${ad}.xlsx`), 'utf8')]).toEqual([[`${ad} (2).xlsx`, `${ad} (3).xlsx`, `${ad}.xlsx`], 'eski'])
  })

  it('Biri alınamazsa ötekiler alınıyor; alınamayan adı ve nedeniyle yazıyor; Durum Raporu\'nda da', async () => {
    const [ag, baska] = [join(program.o.agYolu, 'projeler', 'P-0002'), join(geciciKlasor(), 'gizli')]
    renameSync(ag, baska)
    rmSync(join(program.o.yerelKok, 'yerel_kopya', 'projeler', 'P-0002'), { recursive: true, force: true })
    await raporEkranindan('Proje Raporu', 'butun')
    await raporuAl()
    await bitti('2 rapor hazır, 1 rapor alınamadı.Ürün B: Proje okunamadı.Klasörü aç')
    expect(dosyalar()).toEqual([`Proje Raporu - Ürün A - ${GUN}.xlsx`, `Proje Raporu - Ürün C - ${GUN}.xlsx`])
    await raporEkranindan('Durum Raporu', 'butun')
    await raporuAl()
    await bitti('1 rapor hazır, 1 rapor alınamadı.Ürün B: Proje okunamadı.Dosyayı açKlasörü aç')
    expect(dosyalar()[0]).toBe(`Durum Raporu - 2 proje - ${GUN}.pdf`)
    renameSync(baska, ag)
  })

  // DEN-216: Bütün projelerin bu bilgisayarda eski bir kopyası var; başkası sonra P-0002 ve P-0003'ün dozunu değiştirdi.
  describe('bir proje ağdan okunamıyor, ortak klasöre ulaşılıyor', () => {
    beforeEach(async () => {
      for (const kimlik of ['P-0001', 'P-0002', 'P-0003']) await program.arge.projeKarti(kimlik)
      const o = baskaBilgisayar()
      for (const kimlik of ['P-0002', 'P-0003']) {
        const oto = new OtomatikKayit(izlenenKayit(o))
        const k = (await projeKartiniGetir(o, kimlik, oto)) as ProjeKartiVerisi
        bilgiDegistir(oto, { kimlik, dosyalar: k.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: 'YENİ DOZ' } })
        await oto.hemenKaydet(kimlik, 'genel')
      }
    })
    const al = async (tur: 'proje' | 'milestone' | 'durum' = 'proje'): Promise<unknown> => {
      expect(await program.arge.raporAl({ rapor: tur, kapsam: 'butun', projeler: [], icerik: tur === 'durum' ? 'sayfalar' : null })).toBe(true)
      await olunca(async () => expect((await program.arge.raporDurumu())?.durum).toBe('bitti'))
      return program.arge.raporDurumu()
    }
    const yeniDozVar = async (urun: string): Promise<boolean> => yazilari(await kitap(`Proje Raporu - ${urun} - ${GUN}.xlsx`)).includes('YENİ DOZ')

    it.each([
      ['projenin okuması bir kez takıldı', (i: string, yol: string, kac: number) => i === 'readdir' && /P-0002$/.test(yol) && kac === 0],
      ['yeni kaydın okuması bir kez takıldı', (i: string, yol: string, kac: number) => i === 'readFile' && /P-0002.genel_r/.test(yol) && kac === 0]
    ])('(a) %s: yeniden deneniyor, hepsi son bilgiyle', async (_, takildi) => {
      let kac = 0
      webdav.kur(program.o.agYolu, { hata: (i, yol) => (takildi(i, yol, kac) ? (kac++, 'ETIMEDOUT') : null) })
      expect(await al()).toEqual({ durum: 'bitti', hazir: 3, alinamayanlar: [] })
      expect([kac, await yeniDozVar('Ürün B'), await yeniDozVar('Ürün C')]).toEqual([1, true, true])
    })

    it('(b) Projenin ağdaki klasörü yok: eski kopyasıyla alınmıyor, nedeni yazıyor; ötekiler son bilgiyle', async () => {
      const [ag, baska] = [join(program.o.agYolu, 'projeler', 'P-0002'), join(geciciKlasor(), 'gizli')]
      renameSync(ag, baska)
      expect(await al()).toEqual({ durum: 'bitti', hazir: 2, alinamayanlar: [{ ad: 'Ürün B', neden: 'Proje okunamadı.' }] })
      expect(await yeniDozVar('Ürün C')).toBe(true)
      renameSync(baska, ag)
    })

    it('Ağ kısa süre koptu: o sıradaki proje bilgisayardaki kopyadan, ağ dönünce sonraki yine ağdan', async () => {
      // Ürün B okunurken kopar; ulaşılıyor mu diye bakılınca (ortak klasörün listesi) bir kez daha hata verir, sonra düzelir.
      let kopuk = false
      let duzeldi = false
      webdav.kur(program.o.agYolu, {
        hata: (i, yol) => {
          if (!duzeldi && /P-0002/.test(yol)) kopuk = true
          const hata = kopuk ? 'ENETUNREACH' : null
          if (kopuk && i === 'readdir' && yol === '') [kopuk, duzeldi] = [false, true]
          return hata
        }
      })
      expect(await al()).toEqual({ durum: 'bitti', hazir: 3, alinamayanlar: [], ekYazi: 'Ağa ulaşılamadı. Ürün B bu bilgisayardaki son bilgilerle hazırlandı.' })
      expect([await yeniDozVar('Ürün B'), await yeniDozVar('Ürün C')]).toEqual([false, true])
      await bitti('3 rapor hazır.Ağa ulaşılamadı. Ürün B bu bilgisayardaki son bilgilerle hazırlandı.Klasörü aç') // F4-45: ekranda
    })

    it.each([
      ['proje', 'P-0002', 'Ürün B ve Ürün C'],
      ['milestone', 'P-0003', 'Ürün C'],
      ['durum', 'P-0002', 'Ürün B ve Ürün C']
    ] as const)('Bitti (F4-45): %s raporunda ağ %s okunurken koptu ve gelmedi: yalnızca bu bilgisayardaki kopyadan yazılanlar sayılıyor', async (tur, kopan, kim) => {
      let kopuk = false
      webdav.kur(program.o.agYolu, { hata: (_, yol) => ((kopuk ||= yol.includes(kopan)) ? 'ENETUNREACH' : null) })
      expect(await al(tur)).toMatchObject({ durum: 'bitti', alinamayanlar: [], ekYazi: `Ağa ulaşılamadı. ${kim} bu bilgisayardaki son bilgilerle hazırlandı.` })
      webdav.kur(program.o.agYolu)
    })

    it('F4-45: raporu yazılamayan proje sayılmıyor; "Bütün projeler" yazmıyor', async () => {
      // Ürün B'nin bu bilgisayardaki kopyası yok: ağ yokken raporu alınamaz.
      rmSync(join(program.o.yerelKok, 'yerel_kopya', 'projeler', 'P-0002'), { recursive: true })
      sonKayitlariUnut()
      webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
      expect(await al()).toEqual({ durum: 'bitti', hazir: 2, alinamayanlar: [{ ad: 'Ürün B', neden: 'Proje okunamadı.' }], ekYazi: 'Ağa ulaşılamadı. Ürün A ve Ürün C bu bilgisayardaki son bilgilerle hazırlandı.' })
      webdav.kur(program.o.agYolu)
    })

    it('Ağ geç hata veriyor (3 sn): sonraki projelerde en fazla 1 sn bekleniyor', async () => {
      webdav.kur(program.o.agYolu, { okumaMs: 3000, hata: () => 'ETIMEDOUT' })
      let ikinci = 0
      const izle = setInterval(() => void program.arge.raporDurumu().then((d) => d?.durum === 'hazirlaniyor' && d.sira === 2 && (ikinci ||= performance.now())), 20)
      expect(await al()).toEqual({ durum: 'bitti', hazir: 3, alinamayanlar: [], ekYazi: 'Ağa ulaşılamadı. Bütün projeler bu bilgisayardaki son bilgilerle hazırlandı.' })
      clearInterval(izle)
      expect(ikinci).toBeGreaterThan(0)
      expect(performance.now() - ikinci).toBeLessThan(4000)
      webdav.kur(program.o.agYolu)
    }, 60_000)
  })

  it('Klasöre yazılamıyor ya da klasör bu arada silindi: "Rapor alınamadı", neden; sonuç "×" ile kalkıyor, ekran değişince duruyor', async () => {
    rapor.klasor = join(belgeler(), 'Silinecek')
    mkdirSync(rapor.klasor)
    await raporEkranindan('Milestone Raporu', ['Ürün A'])
    await dugmeyeBas('Değiştir')
    await otursun()
    rmSync(rapor.klasor, { recursive: true })
    await raporuAl()
    await bitti('Rapor alınamadı. Ürün A: Klasör bulunamadı.')
    await menu('Projeler')
    expect(sonuc()).toBe('Rapor alınamadı. Ürün A: Klasör bulunamadı.')
    await kartiAc()
    expect(document.querySelector('main')!.textContent!.startsWith('Rapor alınamadı.')).toBe(true) // en üstte
    fireEvent.click(screen.getByRole('button', { name: 'Rapor sonucunu kapat' }))
    await olunca(() => expect(sonuc()).toBeUndefined())
  })

  it('Yazılırken disk doldu: yarım dosya kalmıyor', async () => {
    const klasor = join(geciciKlasor(), 'dolu')
    mkdirSync(klasor)
    await expect(yeniDosyaYaz(klasor, 'Rapor', '.xlsx', { length: -1 } as unknown as Uint8Array)).rejects.toThrow()
    expect(dosyalar(klasor)).toEqual([])
  })

  it('Hazırlanırken "Rapor al" düğmeleri soluk; ilerleme yazıyor; kullanıcının son değişikliği raporda', async () => {
    await kartiAc()
    await alanaYaz('Doz', '7 mg')
    await raporAlMenusu('Proje Raporu') // değişiklik henüz kaydedilmedi
    fireEvent.click(within(pencere()!).getByText(/^Bütün projeler/))
    await raporuAl()
    await olunca(() => expect(sonuc()).toMatch(/^Raporlar hazırlanıyor… [1-3] \/ 3$/))
    const ikinci = program.arge.raporAl({ rapor: 'proje', kapsam: 'butun', projeler: [], icerik: null })
    expect(screen.getByRole('button', { name: 'Rapor al' }).hasAttribute('disabled')).toBe(true)
    await menu('Raporlar')
    expect(screen.getAllByRole('button', { name: 'Rapor al' }).every((b) => b.hasAttribute('disabled'))).toBe(true)
    expect(await ikinci).toBe(false)
    await bitti('3 rapor hazır.Klasörü aç')
    expect(yazilari(await kitap(`Proje Raporu - Ürün A - ${GUN}.xlsx`))).toContain('7 mg')
  })

  it('Program rapor hazırlanırken kapatılıyor: yarım dosya yok, kalanlar yazılmıyor', async () => {
    expect(await program.arge.raporAl({ rapor: 'proje', kapsam: 'butun', projeler: [], icerik: null })).toBe(true)
    await olunca(() => expect(dosyalar().length).toBeGreaterThan(0))
    await kapanistaKaydet(Promise.resolve(program.kurulum), program.o.yerelKok, 3000)
    const kalan = dosyalar()
    await bekle(1500)
    expect(dosyalar()).toEqual(kalan)
    for (const ad of kalan) expect((await kitap(ad)).worksheets.length).toBeGreaterThan(2)
  })

  it('F4-45: bu bilgisayardaki kopyadan yazılanlar: en çok 5 ad, sonra "ve 4 proje daha"; hepsiyse "Bütün projeler"', () => {
    const adlar = Array.from({ length: 9 }, (_, i) => `Ürün ${i + 1}`)
    const kim = (n: number, hepsi = false): string | undefined => yerelKopyaYazisi(adlar.slice(0, n), hepsi)?.replace(/^Ağa ulaşılamadı\. | bu bilgisayardaki son bilgilerle hazırlandı\.$/g, '')
    expect([0, 1, 2, 3, 5, 6, 9].map((n) => kim(n))).toEqual([undefined, 'Ürün 1', 'Ürün 1 ve Ürün 2', 'Ürün 1, Ürün 2 ve Ürün 3', 'Ürün 1, Ürün 2, Ürün 3, Ürün 4 ve Ürün 5', 'Ürün 1, Ürün 2, Ürün 3, Ürün 4, Ürün 5 ve 1 proje daha', 'Ürün 1, Ürün 2, Ürün 3, Ürün 4, Ürün 5 ve 4 proje daha'])
    expect([kim(0, true), kim(1, true), kim(2, true), kim(9, true)]).toEqual([undefined, 'Ürün 1', 'Bütün projeler', 'Bütün projeler'])
  })

  it('Dosya adı: Windows\'un kabul etmediği karakterler "-", çok uzun ad kısalıyor', () => {
    expect(raporAdi('proje', ' A/B: "10 mg" <x>|?*\\ ', '2026-12-29')).toEqual({ ad: 'Proje Raporu - A-B- -10 mg- -x----- - 2026-12-29', uzanti: '.xlsx' })
    expect(raporAdi('durum', 'x'.repeat(300), '2026-12-29').ad).toHaveLength('Durum Raporu -  - 2026-12-29'.length + 100)
  })
})

describe('üç rapor baştan sona (F4-14)', { timeout: 120_000 }, () => {
  const BUTUN = 'Ağa ulaşılamadı. Bütün projeler bu bilgisayardaki son bilgilerle hazırlandı.' // F4-45
  const ucu = async (uyari: boolean): Promise<void> => {
    for (const ad of ['Proje Raporu', 'Milestone Raporu', 'Durum Raporu']) {
      await raporEkranindan(ad, 'butun')
      expect(pencere()!.textContent!.includes('Ağa ulaşılamıyor, rapor bu bilgisayardaki son bilgilerle hazırlanacak.')).toBe(uyari)
      await raporuAl()
      const ek = uyari ? BUTUN : ''
      await bitti(ad === 'Durum Raporu' ? `Rapor hazır. Durum Raporu - 3 proje - ${GUN}.pdf${ek}Dosyayı açKlasörü aç` : `3 rapor hazır.${ek}Klasörü aç`)
    }
    expect(dosyalar()).toEqual([`Durum Raporu - 3 proje - ${GUN}.pdf`, ...['Milestone Raporu', 'Proje Raporu'].flatMap((r) => URUNLER.map((u) => `${r} - ${u} - ${GUN}.xlsx`))])
    const proje = await kitap(`Proje Raporu - Ürün A - ${GUN}.xlsx`)
    expect(yazilari(proje)).toContain('12 mg')
    // Gizli sayfada projenin ve ortak klasörün kimliği var, ağ yolu yok (RAP-32)
    const gizli = proje.getWorksheet('Program')!
    expect([gizli.getCell('B2').text, gizli.getCell('B3').text]).toEqual([JSON.stringify(kimlikler), 'P-0001'])
    for (const yol of [program.o.agYolu, JSON.stringify(program.o.agYolu).slice(1, -1)]) expect(gizliYazilar(proje)).not.toContain(yol)
    expect((await kitap(`Milestone Raporu - Ürün B - ${GUN}.xlsx`)).getWorksheet('Milestone')!.getCell('C3').text).toBe('Ürün B')
    const html = readFileSync(join(belgeler(), `Durum Raporu - 3 proje - ${GUN}.pdf`), 'utf8')
    for (const x of ['Bütün projeler (3)', ...URUNLER, '<section class="proje', 'IBM Plex Sans']) expect(html).toContain(x)
  }
  let kimlikler: string[] = []
  beforeEach(async () => {
    kimlikler = await klasorKimlikleri(program.o.agYolu)
    await kartiAc()
    await alanaYaz('Doz', '12 mg')
    await olunca(() => expect(program.kurulum.otomatik!.bekleyenDegisiklikVar()).toBe(false))
  })

  it('Bitti: ağ varken üç dosya da açılıyor, uyarı yok', () => ucu(false))

  it('Bitti: ağ yokken uyarı çıkıyor; raporlar bu bilgisayardaki son bilgilerle', async () => {
    for (const i of [2, 1]) {
      await listeyeDon()
      await kartiAc(i) // bu bilgisayarda bir kopyası olsun
      await olunca(() => expect(alan('Doz')).toBeDefined())
    }
    webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
    await program.kurulum.izleyici.denetle()
    await bekle(50)
    await ucu(true)
    webdav.kur(program.o.agYolu)
  })

  it('Ağ, program fark etmeden koptu: Milestone Raporu yine bu bilgisayardaki tanım ve bilgilerle alınıyor', async () => {
    webdav.kur(program.o.agYolu, { hata: () => 'ENETUNREACH' })
    expect(await program.arge.raporAl({ rapor: 'milestone', kapsam: 'secili', projeler: ['P-0001'], icerik: null })).toBe(true)
    await bitti(/^Rapor hazır\./)
    webdav.kur(program.o.agYolu)
  })

  it('Bitti: 1–200 görevin bütün oranlarında program ile Excel aynı yüzdeyi gösteriyor', async () => {
    expect(oranVeYuzde(23, 40).yuzde).toBe(58)
    await raporEkranindan('Proje Raporu', ['Ürün A'])
    await raporuAl()
    await bitti(/^Rapor hazır\./)
    const k = await kitap(`Proje Raporu - Ürün A - ${GUN}.xlsx`)
    const formuller: string[] = []
    k.eachSheet((s) => s.eachRow((r) => r.eachCell((h) => void (/^IF\(B\d+=0,""/.test(h.formula ?? '') && formuller.push(h.formula)))))
    expect(formuller.length).toBe(2) // genel ve Milestone ilerlemesi
    for (const f of formuller) {
      // Excel formülü olduğu gibi JavaScript'e çevrilir: hücreler, IF, AND, INT ve "=".
      const [tamam, toplam] = /AND\((B\d+)<(B\d+)/.exec(f)!.slice(1)
      const hesapla = new Function(tamam, toplam, 'IF', 'AND', 'INT', `return ${f.replace(/(?<![<>])=/g, '===')}`) as (...a: unknown[]) => unknown
      for (let u = 1; u <= 200; u++) for (let t = 0; t <= u; t++) {
        const excel = hesapla(t, u, (k: boolean, a: unknown, b: unknown) => (k ? a : b), (...a: boolean[]) => a.every(Boolean), Math.floor)
        if (excel !== oranVeYuzde(t, u).yuzde) expect([t, u, excel]).toEqual([t, u, oranVeYuzde(t, u).yuzde])
      }
    }
  })
})
