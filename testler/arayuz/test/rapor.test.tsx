// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RaporAlPenceresi, RaporKartlari, RaporSonucu, type RaporAlPenceresiOzellikleri, type RaporDurumu, type RaporProjesi, type RaporSecimi } from '../../../ortak/arayuz'
import { renkSiniflari } from './yardimci/renkSinifi'

// Rapor ekranlarının ortak parçaları (F4-10). Proje adları uydurmadır.
afterEach(cleanup)
const dugme = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement
const urunler = (sayi: number): RaporProjesi[] => Array.from({ length: sayi }, (_, i) => ({ kimlik: `p${i + 1}`, ad: `Ürün ${i + 1}` }))

describe('RaporKartlari (F4-10)', () => {
  it('üç kart: ad, biçim, cümle; "Rapor al" hangi rapor olduğunu bildiriyor', async () => {
    const onRaporAl = vi.fn()
    render(<RaporKartlari onRaporAl={onRaporAl} />)
    const kartlar = screen.getAllByRole('region')
    expect(kartlar.map((k) => k.textContent)).toEqual([
      'Proje RaporuExcelProjenin bütün bilgileri, görevleri ve siparişleri; üç sayfa.Rapor al',
      'Milestone RaporuExcel5 faz ve 16 adım, şirketin MILESTONE şablonunda.Rapor al',
      'Durum RaporuPDFProjelerin genel özeti ve her proje için bir sayfa.Rapor al'
    ])
    for (const k of kartlar) await userEvent.click(within(k).getByRole('button'))
    expect(onRaporAl.mock.calls).toEqual([['proje'], ['milestone'], ['durum']])
  })

  it('rapor hazırlanırken düğmeler kapalı', () => {
    render(<RaporKartlari hazirlaniyor onRaporAl={() => {}} />)
    expect(screen.getAllByRole('button').map((d) => (d as HTMLButtonElement).disabled)).toEqual([true, true, true])
  })
})

describe('RaporAlPenceresi (F4-10)', () => {
  // Programın yerine: Durum Raporu tek dosya, ötekiler proje başına bir dosya.
  const kur = (ek: Partial<RaporAlPenceresiOzellikleri> = {}) => {
    const rapor = ek.rapor ?? 'durum'
    const o = { onOnay: vi.fn(), onVazgec: vi.fn(), onKlasorSec: vi.fn() }
    const dosya = (s: RaporSecimi) => ({ sayi: rapor === 'durum' ? 1 : s.kapsam === 'butun' ? 28 : s.projeler.length, ad: `${s.kapsam}-${s.projeler.join('+')}-${s.icerik}` })
    render(<RaporAlPenceresi rapor={rapor} projeler={urunler(3)} butunSayisi={28} klasor="Belgeler › Raporlar" dosya={dosya} {...o} {...ek} />)
    return { ...o, kisi: userEvent.setup() }
  }
  const secenekler = () => screen.getAllByRole('radio').map((r) => [r.getAttribute('aria-label'), (r as HTMLInputElement).checked])

  it('Durum Raporu: kapsam, içerik, kayıt yeri ve dosya adı; seçim veriliyor', async () => {
    const { onOnay, onKlasorSec, kisi } = kur()
    expect(screen.getByRole('dialog', { name: 'Durum Raporu · PDF' })).toBeTruthy()
    expect(secenekler()).toEqual([['Seçili projeler (3)', true], ['Bütün projeler (28)', false], ['Genel özet ve proje sayfaları', true], ['Yalnızca genel özet', false]])
    expect(screen.getByText('Ürün 1, Ürün 2, Ürün 3')).toBeTruthy()
    expect(screen.getByRole('group', { name: 'Kayıt yeri' }).textContent).toBe('Kayıt yeriBelgeler › RaporlarDeğiştirsecili-p1+p2+p3-sayfalar')
    await kisi.click(dugme('Değiştir'))
    expect(onKlasorSec).toHaveBeenCalledOnce()
    await kisi.click(dugme('Raporu al'))
    await kisi.click(screen.getByText('Arşivdeki projeler girmez.'))
    await kisi.click(screen.getByText('Proje sayfaları çıkmaz.'))
    await kisi.click(dugme('Raporu al'))
    expect(onOnay.mock.calls).toEqual([[{ kapsam: 'secili', projeler: ['p1', 'p2', 'p3'], icerik: 'sayfalar' }], [{ kapsam: 'butun', projeler: [], icerik: 'ozet' }]])
  })

  it.each(['proje', 'milestone'] as const)('%s raporunda İçerik yok; çok dosyada sayı yazıyor', async (rapor) => {
    const { onOnay, kisi } = kur({ rapor })
    expect(screen.queryByRole('radiogroup', { name: 'İçerik' })).toBeNull()
    expect(screen.getByText('3 dosya, her proje için ayrı: secili-p1+p2+p3-null')).toBeTruthy()
    await kisi.click(dugme('Raporu al'))
    expect(onOnay.mock.calls).toEqual([[{ kapsam: 'secili', projeler: ['p1', 'p2', 'p3'], icerik: null }]])
  })

  const icerikVarMi = () => screen.queryByRole('radiogroup', { name: 'İçerik' }) !== null

  it('Durum Raporu tek proje için alınırken İçerik sorulmuyor (proje kartı)', async () => {
    const { onOnay, kisi } = kur({ projeler: urunler(1) })
    expect(icerikVarMi()).toBe(false)
    await kisi.click(dugme('Raporu al'))
    expect(onOnay.mock.calls).toEqual([[{ kapsam: 'secili', projeler: ['p1'], icerik: 'sayfalar' }]])
    await kisi.click(screen.getByRole('radio', { name: 'Bütün projeler (28)' }))
    expect(icerikVarMi()).toBe(true)
  })

  it('"Bütün projeler (1)" seçilince de İçerik sorulmuyor', async () => {
    const { onOnay, kisi } = kur({ butunSayisi: 1 })
    await kisi.click(screen.getByText('Proje sayfaları çıkmaz.'))
    await kisi.click(screen.getByRole('radio', { name: 'Bütün projeler (1)' }))
    expect(icerikVarMi()).toBe(false)
    await kisi.click(dugme('Raporu al'))
    expect(onOnay.mock.calls).toEqual([[{ kapsam: 'butun', projeler: [], icerik: 'sayfalar' }]])
  })

  it('listede tek projeye inince İçerik kapanıyor ve "Yalnızca genel özet" geçerli olmuyor; çoğalınca geri geliyor', async () => {
    const { onOnay, kisi } = kur({ projeler: urunler(3), secilir: true })
    const isaretle = (ad: string) => kisi.click(screen.getByRole('option', { name: ad }))
    expect(icerikVarMi()).toBe(false) // seçim yokken de sorulmaz
    await isaretle('Ürün 1')
    expect(icerikVarMi()).toBe(false)
    await isaretle('Ürün 2')
    expect(icerikVarMi()).toBe(true)
    await kisi.click(screen.getByText('Proje sayfaları çıkmaz.'))
    await kisi.click(dugme('Raporu al'))
    await isaretle('Ürün 1')
    expect(icerikVarMi()).toBe(false)
    expect(screen.getByText('secili-p2-sayfalar')).toBeTruthy() // dosya adı da bu seçimle isteniyor
    await kisi.click(dugme('Raporu al'))
    await isaretle('Ürün 3')
    expect(secenekler().slice(-1)).toEqual([['Yalnızca genel özet', true]])
    expect(onOnay.mock.calls.map(([s]) => [s.projeler, s.icerik])).toEqual([[['p1', 'p2'], 'ozet'], [['p2'], 'sayfalar']])
  })

  it('en çok 3 ad yazılıyor, sonra kalan sayısı', () => {
    kur({ projeler: urunler(15) })
    expect(screen.getByText('Ürün 1, Ürün 2, Ürün 3 ve 12 proje daha')).toBeTruthy()
  })

  it('ağ yokken yerel bilgi uyarısı görünüyor, varken görünmüyor', () => {
    kur()
    expect(screen.queryByRole('alert')).toBeNull()
    cleanup()
    kur({ agaUlasilamiyor: true })
    expect(screen.getByRole('alert').textContent).toBe('Ağa ulaşılamıyor, rapor bu bilgisayardaki son bilgilerle hazırlanacak.')
  })

  const LISTE: RaporProjesi[] = [{ kimlik: 'a', ad: 'Arşivli ürün', arsivde: true }, { kimlik: 'i', ad: 'İkinci ürün' }, { kimlik: 'b', ad: 'Birinci ürün' }]
  const satirlar = () => screen.getAllByRole('option').map((s) => [s.textContent, s.getAttribute('aria-selected')])

  it('listeden seçim: hiçbiri seçili gelmiyor, arşiv sonda; arama seçimi bozmuyor', async () => {
    const { onOnay, kisi } = kur({ rapor: 'milestone', projeler: LISTE, secilir: true })
    const ara = screen.getByRole('searchbox', { name: 'Proje ara' })
    expect(document.activeElement).toBe(ara)
    expect(satirlar()).toEqual([['İkinci ürün', 'false'], ['Birinci ürün', 'false'], ['Arşivli ürünArşiv', 'false']])
    expect(screen.getByText('Listeden seçin.')).toBeTruthy()
    expect(dugme('Raporu al').disabled).toBe(true)
    expect(screen.getByRole('group', { name: 'Kayıt yeri' }).textContent).toBe('Kayıt yeriBelgeler › RaporlarDeğiştir') // seçim yokken dosya adı yok
    await kisi.click(screen.getByRole('option', { name: /Arşivli/ }))
    await kisi.type(ara, 'ikinci')
    expect(satirlar()).toEqual([['İkinci ürün', 'false']])
    await kisi.click(screen.getByRole('option'))
    expect(secenekler()[0]).toEqual(['Seçili projeler (2)', true])
    await kisi.type(ara, 'x')
    expect(screen.getByText('Aramaya uyan proje yok.')).toBeTruthy()
    await kisi.click(dugme('Raporu al'))
    expect(onOnay.mock.calls).toEqual([[{ kapsam: 'secili', projeler: ['i', 'a'], icerik: null }]])
  })

  it('"Bütün projeler" seçilince liste kapanıyor, seçilenlerin adı yazıyor; geri dönünce seçim duruyor', async () => {
    const { kisi } = kur({ projeler: LISTE, secilir: true })
    await kisi.click(screen.getByRole('option', { name: 'Birinci ürün' }))
    await kisi.click(screen.getByRole('radio', { name: 'Bütün projeler (28)' }))
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(screen.getByText('Birinci ürün')).toBeTruthy()
    await kisi.click(screen.getByRole('radio', { name: 'Seçili projeler (1)' }))
    expect(satirlar()[1]).toEqual(['Birinci ürün', 'true'])
  })

  it('klavye: oklarla geziliyor, Boşluk seçiyor ve bırakıyor', async () => {
    const { kisi } = kur({ projeler: LISTE, secilir: true })
    screen.getByRole('listbox').focus()
    await kisi.keyboard('{ArrowDown}[Space]{End}[Space]{Home}[Space][Space]')
    expect(satirlar().map((s) => s[1])).toEqual(['false', 'true', 'true'])
  })

  it('programda proje yoksa bunu söylüyor; iki kapsamda da rapor alınamıyor', async () => {
    const { kisi } = kur({ projeler: [], secilir: true, butunSayisi: 0 })
    expect(screen.getByText('Programda proje yok.')).toBeTruthy()
    expect(dugme('Raporu al').disabled).toBe(true)
    await kisi.click(screen.getByRole('radio', { name: 'Bütün projeler (0)' }))
    expect(dugme('Raporu al').disabled).toBe(true)
  })
})

describe('RaporSonucu (F4-10)', () => {
  const hata = (sayi: number) => Array.from({ length: sayi }, (_, i) => ({ ad: `Ürün ${i + 1}`, neden: 'Klasöre yazılamadı.' }))
  const H = 'Klasöre yazılamadı.'
  const DURUMLAR: [string, RaporDurumu, string, string[]][] = [
    ['tek rapor hazırlanıyor', { durum: 'hazirlaniyor', sira: 1, toplam: 1 }, 'Rapor hazırlanıyor…', []],
    ['çok rapor hazırlanıyor', { durum: 'hazirlaniyor', sira: 2, toplam: 5 }, 'Raporlar hazırlanıyor… 2 / 5', []],
    ['tek rapor hazır', { durum: 'bitti', hazir: 1, dosyaAdi: 'a.pdf', alinamayanlar: [] }, 'Rapor hazır. a.pdf', ['Dosyayı aç', 'Klasörü aç', '×']],
    ['çok rapor hazır', { durum: 'bitti', hazir: 3, alinamayanlar: [] }, '3 rapor hazır.', ['Klasörü aç', '×']],
    ['bir kısmı alınamadı', { durum: 'bitti', hazir: 3, alinamayanlar: hata(1) }, `3 rapor hazır, 1 rapor alınamadı.Ürün 1: ${H}`, ['Klasörü aç', '×']],
    ['yalnızca biri hazır', { durum: 'bitti', hazir: 1, dosyaAdi: 'a.xlsx', alinamayanlar: hata(2) }, `1 rapor hazır, 2 rapor alınamadı.Ürün 1: ${H}Ürün 2: ${H}`, ['Dosyayı aç', 'Klasörü aç', '×']],
    ['tek rapor alınamadı', { durum: 'bitti', hazir: 0, alinamayanlar: hata(1) }, `Rapor alınamadı. Ürün 1: ${H}`, ['×']],
    ['hiçbiri alınamadı', { durum: 'bitti', hazir: 0, alinamayanlar: hata(9) }, `Raporlar alınamadı.${[1, 2, 3, 4, 5].map((i) => `Ürün ${i}: ${H}`).join('')}ve 4 proje daha`, ['×']]
  ]
  const satir = (sonuc: RaporDurumu, o = { onDosyaAc: () => {}, onKlasorAc: () => {}, onKapat: () => {} }) => <RaporSonucu sonuc={sonuc} {...o} />

  it.each(DURUMLAR)('%s', (_, sonuc, yazi, dugmeler) => {
    render(satir(sonuc))
    const s = screen.getByRole('status')
    expect((s.firstElementChild ?? s).textContent).toBe(yazi)
    expect(within(s).queryAllByRole('button').map((d) => d.textContent || '×')).toEqual(dugmeler)
  })

  it('ek yazı sonucun altında gri; düğmeler duruyor (F4-44)', () => {
    const EK = 'Ağa ulaşılamadı. Ürün 2 ve Ürün 3 bu bilgisayardaki son bilgilerle hazırlandı.'
    const { rerender } = render(satir({ durum: 'bitti', hazir: 1, dosyaAdi: 'a.pdf', alinamayanlar: [], ekYazi: EK }))
    const s = screen.getByRole('status')
    expect(s.firstElementChild!.textContent).toBe(`Rapor hazır. a.pdf${EK}`)
    expect([screen.getByText(EK).tagName, screen.getByText(EK).style.color]).toEqual(['DIV', 'rgb(91, 101, 118)'])
    expect(within(s).getAllByRole('button').map((d) => d.textContent || '×')).toEqual(['Dosyayı aç', 'Klasörü aç', '×'])
    rerender(satir({ durum: 'bitti', hazir: 3, alinamayanlar: hata(2), ekYazi: EK })) // alınamayanların da altında
    expect(s.firstElementChild!.lastElementChild!.textContent).toBe(EK)
  })

  it('ek yazı verilmezse görünüm eskisiyle aynı (F4-44)', () => {
    const sonuc: RaporDurumu = { durum: 'bitti', hazir: 1, dosyaAdi: 'a.pdf', alinamayanlar: [] }
    const cizim = renderToStaticMarkup(satir(sonuc))
    expect(renderToStaticMarkup(satir({ ...sonuc, ekYazi: '' }))).toBe(cizim)
    render(satir(sonuc))
    expect(screen.getByRole('status').firstElementChild!.children.length).toBe(1) // yalnızca kalın başlık
  })

  it('düğmeler kendi işini bildiriyor', async () => {
    const o = { onDosyaAc: vi.fn(), onKlasorAc: vi.fn(), onKapat: vi.fn() }
    render(satir({ durum: 'bitti', hazir: 1, dosyaAdi: 'a.pdf', alinamayanlar: [] }, o))
    await userEvent.click(dugme('Dosyayı aç'))
    await userEvent.click(dugme('Klasörü aç'))
    await userEvent.click(dugme('Klasörü aç'))
    for (const _ of [1, 2, 3]) await userEvent.click(dugme('Rapor sonucunu kapat'))
    expect([o.onDosyaAc, o.onKlasorAc, o.onKapat].map((f) => f.mock.calls.length)).toEqual([1, 2, 3])
  })

  it('sonuç satırında sarı ve kırmızı yok', () => {
    const siniflar = renkSiniflari(DURUMLAR.map((d) => renderToStaticMarkup(satir(d[1].durum === 'bitti' ? { ...d[1], ekYazi: 'Ek yazı' } : d[1]))).join(''))
    expect([siniflar.has('sarı'), siniflar.has('kırmızı')]).toEqual([false, false])
  })
})
