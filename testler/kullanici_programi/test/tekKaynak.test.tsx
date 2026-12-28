// @vitest-environment jsdom
import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { fireEvent } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { tabloAlaniDegeri } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import { YANSIMA_SURESI_MS } from '../../../kullanici_programi/src/main/canliDegerler'
import type { ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { agda, alan, alanaYaz, baslik, bekle, dugmeyeBas, ekraniAc, hucre, kartiAc, listeden, listedeYaz, listeyeDon, listeYazisi, olunca, P, program, programiKaldir, programKur, sekme, soruCikmiyor, tabloSatirlari, yavas, yazildi, yazmaSuruyor, yenile } from './yardimci/program'

// F2-61: Bir ekranda değişen değer, ağa yazılmayı beklemeden bütün ekranlarda görünür (YOL_HARITASI.md'deki tablonun her
// satırı). Çalışan programın tamamı denenir (yardimci/program.tsx). Ağ yavaştır: yazma 0,6–2,5 sn; yeni dosya klasör
// listesinde 2 sn sonra görünür.
const gorevler = (): HTMLElement[] => [...document.querySelectorAll<HTMLElement>('[role="tabpanel"] table tbody tr')]
async function goreviBitir(i: number): Promise<void> {
  const sutun = [...gorevler()[i].closest('table')!.querySelectorAll('thead th')].findIndex((x) => x.textContent === 'Durum')
  fireEvent.doubleClick(gorevler()[i].children[sutun])
  const kutu = gorevler()[i].children[sutun].querySelector('input')!
  fireEvent.change(kutu, { target: { value: 'Tamamlandı' } })
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await bekle(20)
}

beforeEach(async () => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
  await programKur()
})
afterEach(async () => {
  await programiKaldir()
  delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
})

describe('değişiklik bütün ekranlarda anında (F2-61)', { timeout: 60_000 }, () => {
  it('Listede değer değişiyor, yazma bitmeden kart açılıyor: kart yeni değeri gösteriyor', async () => {
    yavas(2500)
    await ekraniAc()
    await listedeYaz('Durum', 'Devam ediyor')
    await listedeYaz('Öncelik', '2')
    await kartiAc()
    await bekle(20)
    expect(yazmaSuruyor()).toBe(true)
    expect([listeden('Durum').textContent, listeden('Öncelik').textContent, baslik().parentElement!.textContent]).toEqual(['Devam ediyor', expect.stringContaining('2'), expect.stringContaining('Devam ediyor')])
    await yazildi()
    expect(listeden('Durum').textContent).toBe('Devam ediyor')
  })

  it('Kartta ürün adı değişiyor, yazma bitmeden listeye dönülüyor: liste ve seçilen projenin özeti yeni adı gösteriyor', async () => {
    yavas(2500)
    await ekraniAc()
    await kartiAc()
    await alanaYaz('Ürün adı', 'Yeni Ad')
    await alanaYaz('Farmasötik form', 'Tablet')
    await listeyeDon()
    await olunca(() => expect(listeYazisi('Proje')).toContain('Yeni Ad'), 300)
    await bekle(200) // yerel diskten okuma
    expect(yazmaSuruyor()).toBe(true)
    const panel = document.querySelector('section[aria-label="Seçilen proje"]')!
    expect([panel.querySelector('h2')!.textContent, panel.textContent]).toEqual(['Yeni Ad', expect.stringContaining('Tablet')])
    // Program kapanmadan ağdaki özet de yeni adla: öteki bilgisayarlar da görür
    await yazildi()
    expect((await agda()).ozet.urun_adi).toBe('Yeni Ad')
  })

  it('Kartta görev durumu değişiyor: üst banttaki ilerleme, Milestone sekmesi ve listedeki yüzde hemen değişiyor', async () => {
    yavas(2500)
    await ekraniAc()
    await kartiAc()
    await bekle(500) // Milestone tanımı okundu
    await sekme('Milestone')
    const once = document.querySelector('[role="tabpanel"]')!.textContent
    await sekme('Görevler')
    fireEvent.click(document.querySelector('[role="tabpanel"] h3')!.closest('section, [role="region"]')!.querySelector('button')!) // ilk grup
    await bekle()
    const kac = gorevler().length
    expect(kac).toBeGreaterThan(0)
    for (const i of Array(kac).keys()) await goreviBitir(i)
    const yuzde = (ad: string): string => document.querySelector(`section[aria-label="${ad}"] span + span`)!.textContent!
    const [genel, pm] = [yuzde('Genel ilerleme'), yuzde('Milestone ilerleme')]
    expect([genel, pm].every((y) => y !== '%0')).toBe(true)
    await sekme('Milestone')
    expect(document.querySelector('[role="tabpanel"]')!.textContent).not.toBe(once)
    await listeyeDon()
    await bekle(30)
    expect(yazmaSuruyor()).toBe(true)
    expect(listeYazisi('Genel ilerleme')).toContain(genel)
    const [biten, hepsi] = listeYazisi('Milestone ilerleme').match(/\d+/g)!.map(Number)
    expect(`%${Math.round((biten / hepsi) * 100)}`).toBe(pm)
  })

  it('Yazma bitmeden başka ekrandan başka alan değişiyor: ikisi de kaydediliyor, soru çıkmıyor', async () => {
    yavas()
    await ekraniAc()
    await listedeYaz('Durum', 'Devam ediyor')
    await kartiAc()
    await alanaYaz('Farmasötik form', 'Tablet')
    await listeyeDon()
    await listedeYaz('Öncelik', '3')
    await soruCikmiyor()
    await yazildi()
    const { genel, ozet, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), tabloAlaniDegeri(genel, 'oncelik'), ozet.farmasotik_form, dallar]).toEqual(['Devam ediyor', 3, 'Tablet', []])
  })

  it.each([
    ['yazma bitmeden', false],
    ['ilk değer kaydedildikten sonra', true]
  ])('Durum listede arka arkaya değişiyor, arada kart açılıyor (%s): kart hep son değeri gösteriyor, soru çıkmıyor', async (_, kaydedilince) => {
    yavas()
    await ekraniAc()
    for (const durum of ['Devam ediyor', 'Beklemede', 'Tamamlandı']) {
      await listedeYaz('Durum', durum)
      if (kaydedilince) await yazildi()
      await kartiAc()
      expect(listeden('Durum').textContent).toBe(durum)
      if (durum === 'Beklemede') await alanaYaz('Farmasötik form', 'Tablet') // aynı dosyadaki başka alan, listedeki değişikliğin ağ okuması sürerken de
      await listeyeDon()
      expect(listeYazisi('Durum')).toBe(durum)
    }
    await soruCikmiyor()
    await yazildi()
    const { genel, ozet, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), ozet.durum, ozet.farmasotik_form, dallar]).toEqual(['Tamamlandı', 'Tamamlandı', 'Tablet', []])
  })

  it('Ekranda eskimiş değer görünürken yapılan değişiklik: alandaki değeri bu program yazdıysa soru çıkmıyor', async () => {
    yavas()
    const degistir = (gorulen: unknown, yeni: string) => program.arge.hucreleriDegistir({ kimlik: P, hucreler: [{ alan: 'durum', gorulen, yeni }] })
    expect(await degistir(null, 'Devam ediyor')).toEqual({ cakisma: [], yazilmayan: [] })
    await yazildi()
    expect(await degistir(null, 'Beklemede')).toEqual({ cakisma: [], yazilmayan: [] })
    await yazildi()
    const { genel, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), dallar]).toEqual(['Beklemede', []])
  })

  it('Listedeki değişikliğin ağdaki hali okunurken: kart yeni değeri gösteriyor; o sırada kartta değişen değer eskisine dönmüyor', async () => {
    const { arge } = program
    await arge.projeKarti(P) // proje bu bilgisayarda da var
    webdav.kur(program.o.agYolu, { okumaMs: 1500, yazmaMs: 600, gecListe: 2000 })
    const listeden = arge.hucreleriDegistir({ kimlik: P, hucreler: [{ alan: 'durum', gorulen: null, yeni: 'Beklemede' }, { alan: 'oncelik', gorulen: null, yeni: 4 }] })
    await bekle(50)
    const kart = (await arge.projeKarti(P, true)) as ProjeKartiVerisi
    expect([kart.ust.durum, kart.ust.oncelik]).toEqual(['Beklemede', 4])
    expect(await arge.bilgiDegistir({ kimlik: P, dosyalar: kart.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'durum', deger: 'Tamamlandı' } })).toMatchObject({ durum: 'alındı' })
    expect(await listeden).toEqual({ cakisma: [], yazilmayan: [] })
    yavas()
    await yazildi()
    const { genel, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), tabloAlaniDegeri(genel, 'oncelik'), dallar]).toEqual(['Tamamlandı', 4, []])
  })

  it('Kartta bir alan, sonra listede durum değişiyor; kartta Ctrl+Z yalnızca karttaki alanı geri alıyor, soru çıkmıyor', async () => {
    yavas()
    await ekraniAc()
    await kartiAc()
    await alanaYaz('Farmasötik form', 'Tablet')
    await yazildi()
    await listeyeDon()
    await listedeYaz('Durum', 'Beklemede')
    await yazildi()
    await kartiAc()
    fireEvent.keyDown(document.body, { key: 'z', ctrlKey: true })
    await soruCikmiyor()
    expect(document.querySelector('[role="alert"]')).toBeNull()
    await yazildi()
    const { genel, ozet, dallar } = await agda()
    expect([alan('Farmasötik form').textContent, listeden('Durum').textContent, tabloAlaniDegeri(genel, 'durum'), ozet.farmasotik_form ?? null, dallar]).toEqual(['—', 'Beklemede', 'Beklemede', null, []])
  })

  it('Durum arka arkaya değiştirildikten sonra doküman ekleniyor (0.1.2 denemesi): soru çıkmıyor, hepsi kaydediliyor', async () => {
    yavas()
    await ekraniAc()
    await listedeYaz('Durum', 'Devam ediyor')
    await yazildi()
    await listedeYaz('Durum', 'Beklemede')
    await kartiAc()
    await sekme('Dokümanlar')
    await dugmeyeBas('+ Doküman ekle')
    await dugmeyeBas('Dosya seç')
    await olunca(() => expect([...document.querySelectorAll('dialog button')].find((b) => b.textContent === 'Ekle')!.matches(':disabled')).toBe(false))
    await dugmeyeBas('Ekle')
    await olunca(() => expect(tabloSatirlari('Dokümanlar')).toHaveLength(1))
    await soruCikmiyor()
    await yazildi()
    const { genel, dokumanlar, dallar } = await agda()
    expect([tabloAlaniDegeri(genel, 'durum'), dokumanlar, dallar]).toEqual(['Beklemede', [expect.objectContaining({ ad: 'Not.pdf' })], []])
  })

  it('Yazma bitmeden arkadan ağ yenilemesi geliyor: listedeki ve karttaki yeni değer eskisine dönmüyor', async () => {
    yavas(1500)
    await ekraniAc()
    await kartiAc()
    await alanaYaz('Ürün adı', 'Yeni Ad')
    for (let i = 0; i < 25; i++) {
      await yenile()
      await bekle(250)
      expect([baslik().textContent, alan('Ürün adı').textContent, hucre('Proje').textContent]).toEqual(['Yeni Ad', 'Yeni Ad', expect.stringContaining('Yeni Ad')])
    }
    await yazildi()
  })

  it('Yeni özet ağ listesinde görünüp yeniden kayboluyor: listedeki yeni değer eskisine dönmüyor', async () => {
    webdav.kur(program.o.agYolu)
    await ekraniAc()
    await kartiAc()
    await alanaYaz('Ürün adı', 'Yeni Ad')
    await yazildi()
    const listede = async (): Promise<unknown> => ((await program.arge.ozetler())[0].ozet as { urun_adi: string }).urun_adi
    const yerelKopya = join(program.o.yerelKok, 'yerel_kopya', 'ozetler')
    await yenile()
    const yeni = readdirSync(yerelKopya).find((ad) => ad.startsWith(`${P}_r2_`))!
    expect([yeni !== undefined, await listede()]).toEqual([true, 'Yeni Ad'])
    webdav.gizliler.add(join(program.o.agYolu, 'ozetler', yeni))
    await yenile()
    expect([readdirSync(yerelKopya).includes(yeni), await listede()]).toEqual([false, 'Yeni Ad'])
    webdav.gorunsun()
    await yenile()
    expect(await listede()).toBe('Yeni Ad')
    // Özet bir süre hep yansıttıysa bundan sonra özetteki geçerlidir (kayboluş arada olduysa süre yeniden başlar)
    const { canli } = program.kurulum.otomatik!
    const simdi = Date.now()
    const saat = vi.spyOn(Date, 'now')
    try {
      saat.mockReturnValue(simdi + YANSIMA_SURESI_MS - 5_000)
      await listede()
      expect(canli.ozeteYansiyacaklar(P, 'genel')).toBeDefined()
      saat.mockReturnValue(simdi + YANSIMA_SURESI_MS + 5_000)
      await listede()
      expect(canli.ozeteYansiyacaklar(P, 'genel')).toBeUndefined()
    } finally {
      saat.mockRestore()
    }
  })

  it('Ağa yazılamıyor: yeni değer iki ekranda da kalıyor, "Kaydedilmeyi bekliyor" görünüyor; düzelince yazılıyor', async () => {
    webdav.kur(program.o.agYolu, { okumaMs: 20, hata: (i) => (i === 'writeFile' ? 'EIO' : null) })
    await ekraniAc()
    await kartiAc()
    await alanaYaz('Ürün adı', 'Yeni Ad')
    await olunca(() => expect(document.body.textContent).toContain('Kaydedilmeyi bekliyor · Yeni Ad'))
    await yenile()
    await bekle(300)
    expect([baslik().textContent, listeYazisi('Proje')]).toEqual(['Yeni Ad', expect.stringContaining('Yeni Ad')])
    yavas()
    await olunca(async () => {
      await program.kurulum.izleyici.denetle()
      expect(document.body.textContent).not.toContain('Kaydedilmeyi bekliyor')
    })
    await yenile()
    await bekle(100)
    expect([baslik().textContent, listeYazisi('Proje')]).toEqual(['Yeni Ad', expect.stringContaining('Yeni Ad')])
    expect((await agda()).ozet.urun_adi).toBe('Yeni Ad')
  })
})
