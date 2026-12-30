import type { Browser, Page } from 'playwright-core'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { betikDerle } from './yardimci/betikDerle'
import { tarayiciAc, tarayiciVar } from './yardimci/tarayici'

// Faz 6'nın ekranları gerçek tarayıcıda: yerleşim ve kaydırma jsdom'da ölçülemez.
const PROGRAM = `
  import { createRoot } from 'react-dom/client'
  import { AnaSayfaIkonu, Dugme, IndirIkonu, KenarMenu, ProgramCercevesi, UstAlan, uzunTarihYaz } from '../../../ortak/arayuz/src/index'
  import { GenelBakisOrnegi } from './yardimci/genelBakisOrnegi'
  import { DokumanlarOrnegi, GorevlerOrnegi, TedarikOrnegi } from './yardimci/genelListeOrnegi'
  import { TakvimOrnegi } from './yardimci/takvimOrnegi'
  import { ProjeKartlariOrnegi } from './yardimci/projeKartlariOrnegi'
  import { ZamanCizelgesiOrnegi } from './yardimci/zamanCizelgesiOrnegi'
  import { DozEkleOrnegi, DozListesiOrnegi, FARKLAR } from './yardimci/dozOrnegi'
  window.kayit = []
  const bildir = (...o) => window.kayit.push(o)
  const EKRANLAR = {
    genel: () => <>
      <UstAlan baslik="Genel Bakış" aciklama={uzunTarihYaz('2026-12-28')}><Dugme buyuk ikon={<IndirIkonu />} onTikla={() => {}}>PDF al</Dugme></UstAlan>
      <GenelBakisOrnegi bildir={bildir} />
    </>,
    gorevler: () => <GorevlerOrnegi bildir={bildir} />,
    tedarik: () => <TedarikOrnegi bildir={bildir} />,
    dokumanlar: () => <DokumanlarOrnegi bildir={bildir} />,
    takvim: () => <TakvimOrnegi bildir={bildir} />,
    kartlar: () => <ProjeKartlariOrnegi bildir={bildir} />,
    cizelge: () => <ZamanCizelgesiOrnegi bildir={bildir} karttan />,
    cizelge24: () => <ZamanCizelgesiOrnegi bildir={bildir} ilkAralik={24} />,
    cizelgeOcak: () => <ZamanCizelgesiOrnegi bildir={bildir} bugun="2027-01-06" />,
    dozListesi: () => <DozListesiOrnegi bildir={bildir} />,
    dozEkle: () => <DozEkleOrnegi bildir={bildir} anaProje="Ürün B Film Tablet" farklar={FARKLAR} />
  }
  const Ekran = EKRANLAR[window.ekran]
  createRoot(document.getElementById('kok')).render(
    <ProgramCercevesi menu={<KenarMenu secili="genel" onSec={() => {}} girisler={[{ kimlik: 'genel', ad: 'Genel Bakış', ikon: <AnaSayfaIkonu /> }]} />}><Ekran /></ProgramCercevesi>)`

describe.skipIf(!tarayiciVar)('Faz 6 ekranları gerçek tarayıcıda (F6-P1, F6-P2)', () => {
  let tarayici: Browser
  let betik: string
  beforeAll(async () => {
    betik = await betikDerle(PROGRAM)
    tarayici = await tarayiciAc()
  }, 60_000)
  afterAll(() => tarayici?.close())

  const ac = async (ekran: string, genislik = 1440): Promise<Page> => {
    const z = [performance.now()]
    const c = await tarayici.newContext({ viewport: { width: genislik, height: 900 } })
    z.push(performance.now())
    const s = await c.newPage()
    z.push(performance.now())
    await s.setContent('<!doctype html><html lang="tr"><body style="margin:0"><div id="kok"></div></body></html>')
    z.push(performance.now())
    await s.addScriptTag({ content: `window.ekran = '${ekran}'` })
    z.push(performance.now())
    await s.addScriptTag({ content: betik })
    z.push(performance.now())
    await s.evaluate(() => document.fonts.ready)
    z.push(performance.now())
    process.stdout.write(`OLCUM sayfa ${ekran} ${genislik} baglam/sayfa/icerik/betik1/betik2/yazi ${z.slice(1).map((t, i) => Math.round(t - z[i])).join(' ')}\n`)
    return s
  }
  const kutu = async (s: Page, ad: string) => (await s.getByRole('region', { name: ad }).boundingBox())!
  const tasma = (s: Page) => s.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  it('Genel Bakış: 1440 px\'te altı kart tek satırda, bölümler yan yana; hiçbir tablo kaymıyor', async () => {
    const s = await ac('genel')
    const kartlar = await s.getByRole('region', { name: 'Durum özeti' }).getByRole('button').evaluateAll((k) => k.map((e) => Math.round(e.getBoundingClientRect().top)))
    expect([kartlar.length, new Set(kartlar).size]).toEqual([6, 1])
    const [geciken, yaklasan] = [await kutu(s, 'Geciken görevler'), await kutu(s, 'Yaklaşan görevler')]
    expect([geciken.y, geciken.height]).toEqual([yaklasan.y, yaklasan.height])
    expect((await kutu(s, 'Bekleyen siparişler')).y).toBe((await kutu(s, 'Son açıklamalar')).y)
    expect(await s.locator('table').evaluateAll((t) => t.filter((e) => e.parentElement!.scrollWidth > e.parentElement!.clientWidth).length)).toBe(0)
    expect(await tasma(s)).toBe(0)
  })

  it('Genel Bakış: dar pencerede bölümler alt alta, sayfa yana kaymıyor; açıklama en çok iki satır', async () => {
    const s = await ac('genel', 900)
    const [geciken, yaklasan] = [await kutu(s, 'Geciken görevler'), await kutu(s, 'Yaklaşan görevler')]
    expect(yaklasan.y).toBeGreaterThanOrEqual(geciken.y + geciken.height)
    expect(await tasma(s)).toBe(0)
    const satirlar = await s.getByRole('region', { name: 'Son açıklamalar' }).getByRole('listitem').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height))
    expect(satirlar[0] - satirlar[1]).toBeLessThan(25) // uzun metin yalnızca bir satır daha uzun
  })
  it.each(['gorevler', 'tedarik', 'dokumanlar'])('%s: 1440 px\'te bütün sütunlar sığıyor, tarih ve etiketler tek satırda', async (ekran) => {
    const s = await ac(ekran)
    expect(await s.locator('table').evaluate((t) => t.parentElement!.scrollWidth - t.parentElement!.clientWidth)).toBe(0)
    expect(await tasma(s)).toBe(0)
    const boylar = await s.locator('tbody tr').evaluateAll((l) => l.map((e) => e.getBoundingClientRect().height))
    expect(Math.max(...boylar)).toBeLessThan(85)
  })

  it('Görevler: sayfaya sığmayan listede kaydırılmış halde tıklama ve düzenleme sayfayı oynatmıyor (H28)', async () => {
    const s = await ac('gorevler')
    await s.evaluate(() => window.scrollTo(0, 1800))
    const kayma = () => s.evaluate(() => window.scrollY)
    const once = await kayma()
    expect(once).toBe(1800)
    const satir = s.getByRole('row').nth(40)
    await satir.getByRole('button').first().click()
    const hedef = satir.getByRole('gridcell').nth(2) // Durum
    await hedef.dblclick()
    const liste = (await s.getByRole('listbox').boundingBox())!
    expect([liste.y >= 0, liste.y + liste.height <= 900]).toEqual([true, true])
    await s.getByRole('option', { name: 'Uygulanamaz' }).click()
    expect([await hedef.textContent(), await kayma()]).toEqual(['Uygulanamaz', once])
    const kayit = (await s.evaluate(() => (window as unknown as { kayit: string[][] }).kayit)).map((k) => k[0])
    expect(kayit).toEqual(['gorev', 'duzenle'])
    expect(await s.locator('tr[aria-selected="true"]').count()).toBe(0)
  })
  it('Takvim: hafta sonu sütunları dar, uzun ad taşmıyor; dar pencerede sayfa değil takvim kayıyor', async () => {
    const s = await ac('takvim')
    const genislikler = await s.getByRole('columnheader').evaluateAll((b) => b.map((e) => Math.round(e.getBoundingClientRect().width)))
    expect(Math.max(...genislikler.slice(0, 5)) - Math.min(...genislikler.slice(0, 5))).toBeLessThanOrEqual(1)
    expect(genislikler[5] / genislikler[0]).toBeCloseTo(0.62, 1)
    expect(await s.getByRole('cell').evaluateAll((h) => h.filter((e) => e.scrollWidth > e.clientWidth).length)).toBe(0)
    expect(await tasma(s)).toBe(0)
    const dar = await ac('takvim', 820)
    expect([await tasma(dar), await dar.locator('table').evaluate((t) => t.parentElement!.scrollWidth > t.parentElement!.clientWidth)]).toEqual([0, true])
  })
  it('Kartlar: gerçek sürükleme durumu değiştiriyor, tıklama sayılmıyor; "⋯" kartın üzerine gelince görünüyor', async () => {
    const s = await ac('kartlar')
    expect(await tasma(s)).toBe(0)
    const kart = s.getByRole('article', { name: 'Ürün A 10 mg' })
    const gorunurluk = () => kart.getByRole('button', { name: /işlemleri/ }).evaluate((d) => getComputedStyle(d.closest('span')!).opacity)
    expect(await gorunurluk()).toBe('0')
    await kart.hover()
    expect(await gorunurluk()).toBe('1')
    await kart.dragTo(s.getByRole('region', { name: 'Beklemede' }))
    expect(await s.evaluate(() => (window as unknown as { kayit: string[][] }).kayit)).toEqual([['durum', 'a', 'Beklemede']])
    expect(await s.getByRole('region', { name: 'Beklemede' }).getByRole('article').count()).toBe(2)
  })

  it('Kartlar: dar sütun sürüklerken beklenince açılıyor; dar pencerede sütunlar kendi içinde kayıyor', async () => {
    const s = await ac('kartlar')
    const [k, d] = [(await s.getByRole('article', { name: 'Ürün A 10 mg' }).boundingBox())!, (await s.getByRole('button', { name: /^Yarım kaldı/ }).boundingBox())!]
    await s.mouse.move(k.x + 60, k.y + 60)
    await s.mouse.down()
    await s.mouse.move(d.x + 10, d.y + 200, { steps: 5 })
    await s.mouse.move(d.x + 12, d.y + 205)
    await s.getByRole('region', { name: 'Yarım kaldı' }).waitFor()
    const acilan = (await s.getByRole('region', { name: 'Yarım kaldı' }).boundingBox())!
    await s.mouse.move(acilan.x + 60, acilan.y + 200, { steps: 3 })
    await s.mouse.up()
    expect(await s.getByRole('region', { name: 'Yarım kaldı' }).getByRole('article', { name: 'Ürün A 10 mg' }).count()).toBe(1)
    const darPencere = await ac('kartlar', 900)
    expect(await tasma(darPencere)).toBe(0)
  })
  it.each(['cizelge', 'cizelge24', 'cizelgeOcak'])('%s: üst satırdaki yazılar birbirine binmiyor, sayfa yana kaymıyor', async (ekran) => {
    const s = await ac(ekran)
    expect(await tasma(s)).toBe(0)
    const yazilar = await s.getByRole('columnheader', { name: 'Takvim' }).locator('span').evaluateAll((l) =>
      l.map((e) => {
        const r = document.createRange()
        r.selectNodeContents(e)
        const k = r.getBoundingClientRect()
        return { metin: e.textContent!, sol: k.left, sag: k.right, ust: k.top, alt: k.bottom }
      })
    )
    const binen = yazilar.flatMap((a, i) => yazilar.slice(i + 1).filter((b) => a.sol < b.sag && b.sol < a.sag && a.ust < b.alt - 3 && b.ust < a.alt - 3).map((b) => `${a.metin} / ${b.metin}`))
    expect(binen).toEqual([])
  })

  it('Zaman Çizelgesi: çubuk sürüklenmiyor; küçük pencere çubuğun yanında, ekranın içinde', async () => {
    const s = await ac('cizelge')
    const cubuk = s.getByRole('button', { name: /^5 · .*ayrıntı/ })
    const once = (await cubuk.boundingBox())!
    await s.mouse.move(once.x + 10, once.y + 19)
    await s.mouse.down()
    await s.mouse.move(once.x + 200, once.y + 19, { steps: 5 })
    await s.mouse.up()
    expect(await cubuk.boundingBox()).toEqual(once)
    await s.keyboard.press('Escape')
    await cubuk.click()
    const p = (await s.getByRole('dialog').boundingBox())!
    expect([p.x >= 0, p.x + p.width <= 1440, p.y + p.height <= 900, p.y >= once.y + once.height || p.y + p.height <= once.y]).toEqual([true, true, true, true])
    expect(await s.getByRole('dialog').evaluate((e) => e.scrollHeight - e.clientHeight)).toBe(0)
  })
  it('Doz ekle: proje listesi pencerenin önünde açılıyor; uzun değer üç satırda kesiliyor, "Tamamını göster" açıyor', async () => {
    const s = await ac('dozEkle')
    await s.getByRole('radio', { name: 'Programdaki bir proje' }).check()
    await s.getByRole('button', { name: /^Proje:/ }).click()
    await s.keyboard.type('20')
    await s.getByRole('option', { name: 'Ürün B 20 mg' }).click()
    await s.getByRole('button', { name: 'Dozu ekle' }).click()
    await s.getByRole('dialog', { name: 'Farklı bilgiler' }).waitFor()
    expect(await s.evaluate(() => document.activeElement?.textContent)).toBe('Geri')
    const goster = s.getByRole('button', { name: /^Tamamını göster/ })
    await goster.first().waitFor() // yazı ölçüldükten sonra çıkar
    expect(await goster.count()).toBe(1)
    const yazi = s.getByRole('radiogroup', { name: 'Patent · Not' }).locator('label').nth(1)
    const kesik = await yazi.evaluate((e) => e.parentElement!.clientHeight)
    expect(kesik).toBeLessThan(70)
    await goster.click()
    expect(await yazi.evaluate((e) => e.parentElement!.clientHeight)).toBeGreaterThan(kesik)
    expect(await goster.count()).toBe(0)
    const p = (await s.getByRole('dialog').boundingBox())!
    expect(p.y + p.height).toBeLessThanOrEqual(900)
  })
})
