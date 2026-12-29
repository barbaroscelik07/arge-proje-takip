// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArayuzProjeAyrintisi, ArayuzYeniProjeSonucu, ArgeKopru, OzetSatiri, ProgramDurumu, ProjeOzeti } from '../../../kullanici_programi/src/kopru'
import { gecikti, projeSatiri, sirala } from '../../../kullanici_programi/src/renderer/src/projelerListesi'
import { YENI_PROJE_UYARILARI } from '../../../kullanici_programi/src/renderer/src/YeniProjePenceresi'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'

// F2-26: Projeler ekranı; köprü taklit edilir, projeler uydurmadır.

const DURUMLAR = ['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı', 'Tamamlandı', 'İptal edildi']
const TURLER = ['Pasif', 'Lansman', 'Jenerik', 'Yeni Ürün', null]

function ozet(i: number, ek: Partial<ProjeOzeti> = {}): OzetSatiri {
  return {
    kimlik: `P-${String(i).padStart(4, '0')}`,
    cakismaVar: false,
    bozukDosyaVar: false,
    ozet: {
      urun_adi: `Ürün ${String.fromCharCode(64 + i)}`,
      farmasotik_form: i % 2 === 0 ? 'Film tablet' : 'Kapsül',
      etkin_maddeler: [`Madde ${i}`],
      durum: DURUMLAR[i % 6],
      oncelik: i % 6 === 0 ? null : i % 6,
      proje_turu: TURLER[i % 5],
      genel_ilerleme: { tamamlanan: i, uygulanabilir: 20, yuzde: i * 5 },
      pm_ilerlemesi: { tamamlanan: i % 17, uygulanabilir: 16, yuzde: Math.round(((i % 17) / 16) * 100) },
      formulasyon_sorumlusu: `Kişi F${i % 3}`,
      analitik_sorumlusu: `Kişi A${i % 4}`,
      analist: `Kişi N${i % 2}`,
      hedef_bitis_tarihi: `2099-01-${String(i).padStart(2, '0')}`,
      copte: null,
      ...ek
    } satisfies ProjeOzeti
  }
}
const YIRMI = Array.from({ length: 20 }, (_, i) => ozet(i + 1))

const DURUM: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }

let ozetler: OzetSatiri[]
let durum: ProgramDurumu
let ozetlerDegisti: () => void
let durumDegisti: () => void
let yeniProje: ReturnType<typeof vi.fn<(urunAdi: string) => Promise<ArayuzYeniProjeSonucu>>>
let projeAyrintisi: ReturnType<typeof vi.fn<(kimlik: string) => Promise<ArayuzProjeAyrintisi>>>

const AYRINTI: ArayuzProjeAyrintisi = {
  etkinMaddeler: ['Rupatadin fumarat', 'Montelukast sodyum'],
  doz: '10 mg',
  farmasotikForm: 'film tablet',
  baslangicTarihi: '2025-09-10',
  hedefBitisTarihi: null,
  oncelik: null,
  fazlar: [
    { no: 1, ad: 'Hazırlık / Tedarik', tamamlanan: 4, uygulanabilir: 4, yuzde: 100 },
    { no: 4, ad: 'Klinik çalışmalar', tamamlanan: 2, uygulanabilir: 3, yuzde: 67 },
    { no: 5, ad: 'Ruhsat', tamamlanan: 0, uygulanabilir: 0, yuzde: null }
  ],
  siradakiAdimlar: [
    { no: 15, ad: 'CTD hazırlanması', planlananBitis: '2026-12-14', gecikmeli: true },
    { no: 16, ad: 'Bakanlık başvurusu', planlananBitis: null, gecikmeli: false }
  ]
}

beforeEach(() => {
  ozetler = YIRMI
  durum = DURUM
  yeniProje = vi.fn()
  projeAyrintisi = vi.fn(async () => AYRINTI)
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
    ozetler: vi.fn(async () => ozetler),
    programDurumu: vi.fn(async () => durum),
    projeAyrintisi,
    yeniProje,
    filtreSecenekleri: vi.fn(async () => ({ turler: ['Pasif', 'Lansman', 'Jenerik', 'Yeni Ürün'], kisiler: ['Işıl Deneme', 'Kişi F1'], roller: { formulasyon_sorumlusu: ['Işıl Deneme', 'Kişi F1'], analitik_sorumlusu: ['Işıl Deneme', 'Kişi F1'], analist: [] } })),
    ozetlerDegisti: (f) => ((ozetlerDegisti = f), () => undefined),
    durumDegisti: (f) => ((durumDegisti = f), () => undefined)
  }
})
afterEach(cleanup)

async function ac(): Promise<void> {
  render(<Uygulama />)
  await act(async () => undefined)
}
const satirlar = (): HTMLElement[] => within(screen.getByRole('grid', { name: 'Projeler' })).getAllByRole('row').slice(1).filter((r) => !r.hasAttribute('data-ayrinti'))
const adlar = (): string[] => screen.queryAllByRole('rowheader').map((h) => h.querySelector('span')!.textContent!)
const kartlar = (): Record<string, number> =>
  Object.fromEntries([...screen.getByRole('region', { name: 'Durum özeti' }).children].map((k) => [k.children[0].textContent!, Number(k.children[1].textContent)]))
const araYaz = (metin: string): void => void fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: metin } })

describe('Projeler ekranı (F2-26)', () => {
  it('Bitti: uydurma 20 projede kart sayıları ve tablo satırları özetlerle aynı', async () => {
    await ac()
    const say = (...d: string[]): number => YIRMI.filter((s) => d.includes((s.ozet as ProjeOzeti).durum as string)).length
    expect(kartlar()).toEqual({
      'Toplam proje': 20,
      Başlamadı: say('Başlamadı'),
      'Devam ediyor': say('Devam ediyor'),
      Beklemede: say('Beklemede'),
      Tamamlandı: say('Tamamlandı'),
      'Yarım kaldı / İptal': say('Yarım kaldı', 'İptal edildi')
    })
    expect(satirlar()).toHaveLength(20)
    satirlar().forEach((satir, i) => {
      const o = YIRMI[i].ozet as ProjeOzeti
      const hucreler = [...satir.children].map((h) => h.textContent)
      const pm = o.pm_ilerlemesi!
      expect(hucreler).toEqual([
        `${o.urun_adi}${o.proje_turu ?? 'Tür seçin'}`,
        o.durum,
        o.oncelik === null ? 'Belirlenmedi' : String(o.oncelik),
        `%${o.genel_ilerleme.yuzde}`,
        `${pm.tamamlanan}/${pm.uygulanabilir}`,
        o.formulasyon_sorumlusu,
        o.analitik_sorumlusu,
        `${String(i + 1).padStart(2, '0')}.01.2099`,
        '' // satır menüsü (F3-24)
      ])
    })
  })

  it('Başlık, alt yazı, menü ve sütunlar; sonraki fazların öğeleri, satır çoğaltma ve sürükleme yok', async () => {
    await ac()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Projeler')
    expect(screen.getByText('Ar-Ge projelerinin güncel durumu')).toBeTruthy()
    expect(within(screen.getByRole('navigation')).getAllByRole('button').map((d) => d.textContent)).toEqual(['Projeler', 'Raporlar', 'Kişisel Ayarlar']) // F4-11, F4-40
    expect(screen.getAllByRole('columnheader').map((b) => b.textContent)).toEqual(['Proje', 'Durum', 'Öncelik', 'Genel ilerleme', 'Milestone ilerleme', 'Formülasyon', 'Analitik', 'Hedef bitiş', ''])
    expect(screen.queryByRole('tab')).toBeNull()
    expect(screen.queryByRole('button', { name: /Satırı|Rapor al/ })).toBeNull()
    expect(screen.getByRole('button', { name: "Excel'den aktar" })).toBeTruthy() // F3-19
    expect(document.body.textContent).toContain('Design by Barbaros ÇELİK')
  })

  it('Bitti: arama ürün adı, etkin madde, form ve üç sorumluya göre süzüyor (Türkçe büyük/küçük harf); kartlar değişmiyor', async () => {
    ozetler = [...YIRMI, ozet(21, { urun_adi: 'İbuprofen 400 mg', etkin_maddeler: ['ibuprofen lizin'], farmasotik_form: 'Şurup', formulasyon_sorumlusu: 'Işık Öz', analitik_sorumlusu: 'Umut Er', analist: 'Çınar Ak' })]
    await ac()
    expect(screen.getByRole('searchbox').getAttribute('placeholder')).toBe('Proje, etkin madde veya sorumlu ara')
    for (const aranan of ['ibuprofen 400', 'LİZİN', 'şurup', 'IŞIK', 'umut', 'çınar']) {
      araYaz(aranan)
      expect(adlar(), aranan).toEqual(['İbuprofen 400 mg'])
    }
    expect(kartlar()['Toplam proje']).toBe(21)
    araYaz('Madde 7')
    expect(adlar()).toEqual(['Ürün G'])
    araYaz('yok böyle')
    expect(adlar()).toEqual([])
    araYaz('')
    expect(adlar()).toHaveLength(21)
  })

  it('Bitti: sütun başlığına tıklayınca sıralama değişiyor, yeniden tıklayınca ters dönüyor', async () => {
    await ac()
    const artan = adlar()
    const baslik = (ad: string): void => void fireEvent.click(within(screen.getByRole('grid', { name: 'Projeler' })).getByRole('button', { name: ad }))
    baslik('Proje')
    expect(adlar()).toEqual(artan)
    baslik('Proje')
    expect(adlar()).toEqual([...artan].reverse())
    baslik('Durum')
    const durumlar = satirlar().map((s) => DURUMLAR.indexOf(s.children[1].textContent!))
    expect(durumlar).toEqual([...durumlar].sort((a, b) => a - b))
  })

  it('Sıralamada boş değerler iki yönde de sonda; numara sırası sayısal', () => {
    const s = [ozet(1, { oncelik: null }), ozet(2, { oncelik: 3 }), ozet(3, { oncelik: 1 })].map(projeSatiri)
    const sira = (yon: 'artan' | 'azalan'): string[] => sirala(s, { sutun: 'oncelik', yon }).map((x) => x.kimlik)
    expect(sira('artan')).toEqual(['P-0003', 'P-0002', 'P-0001'])
    expect(sira('azalan')).toEqual(['P-0002', 'P-0003', 'P-0001'])
    expect(sirala([{ ...s[0], kimlik: 'P-10000' }, { ...s[1], kimlik: 'P-9999' }], null).map((x) => x.kimlik)).toEqual(['P-9999', 'P-10000'])
  })

  it('Geçerli özeti olmayan proje numarasıyla, öteki hücreler "—"; yalnızca Toplam\'da sayılıyor', async () => {
    ozetler = [{ kimlik: 'P-0007', ozet: null, cakismaVar: false, bozukDosyaVar: true }]
    await ac()
    expect([...satirlar()[0].children].map((h) => h.textContent)).toEqual(['P-0007', '—', '—', '—', '—', '—', '—', '—', ''])
    expect(Object.values(kartlar())).toEqual([1, 0, 0, 0, 0, 0])
  })

  it('Eski şemalı özet (yeni alanlar yok) hata vermeden görünüyor; durumu girilmemiş proje Başlamadı sayılıyor', async () => {
    const { etkin_maddeler: _e, proje_turu: _t, analist: _a, ...eski } = ozet(1, { durum: null }).ozet as ProjeOzeti
    ozetler = [{ ...ozet(1), ozet: eski }]
    await ac()
    expect(satirlar()[0].children[1].textContent).toBe('Başlamadı')
    expect(satirlar()[0].children[0].textContent).toBe('Ürün ATür seçin')
    expect(kartlar()['Başlamadı']).toBe(1)
  })

  it('Geciken hedef bitiş: tamamlanan ve iptal edilen projede işaretlenmiyor', () => {
    const s = (d: string): ReturnType<typeof projeSatiri> => projeSatiri(ozet(1, { durum: d, hedef_bitis_tarihi: '2026-10-31' }))
    expect(DURUMLAR.filter((d) => gecikti(s(d), '2026-12-22'))).toEqual(['Başlamadı', 'Devam ediyor', 'Beklemede', 'Yarım kaldı'])
    expect(gecikti(s('Devam ediyor'), '2026-10-31')).toBe(false)
  })

  it('Bitti: bekleyen kayıt varken menünün altında, ağ durumunun üstünde ürün adıyla satır; kapanışta "Kaydediliyor…"', async () => {
    durum = { ...DURUM, bekleyenProjeler: ['P-0002'], sonYenileme: new Date(Date.now() - 12_000).toISOString() }
    await ac()
    const menu = screen.getByRole('navigation')
    const satir = within(menu).getByRole('status')
    expect(satir.textContent).toBe('Kaydedilmeyi bekliyor · Ürün B')
    expect(satir.nextElementSibling!.textContent).toMatch(/^Ağ klasörü bağlı · 1[23] sn önce yenilendi$/)
    durum = { ...durum, kaydediliyor: true }
    await act(async () => durumDegisti())
    expect(within(menu).getByRole('status').textContent).toBe('Kaydediliyor…')
    durum = { ...DURUM, baglanti: 'ulaşılamıyor' }
    await act(async () => durumDegisti())
    expect(within(menu).queryByRole('status')).toBeNull()
    expect(menu.textContent).toContain('Ağ klasörüne ulaşılamıyor')
  })

  it('Bitti (F2-53): ağ durumu satırı uzun süre sonra da görünüyor ve saymayı sürdürüyor; her başarılı yenilemede baştan sayıyor', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'], now: new Date('2026-12-24T09:00:00Z') })
    try {
      const yenilendi = (): string => (durum = { ...durum, sonYenileme: new Date().toISOString() }).sonYenileme!
      const satir = (): string | undefined => /Ağ klasörü.*?yenilendi/.exec(screen.getByRole('navigation').textContent!)?.[0]
      yenilendi()
      await ac()
      expect(satir()).toBe('Ağ klasörü bağlı · 0 sn önce yenilendi')
      for (let i = 0; i < 120; i++) { // 30 dakika, 15 saniyede bir yenileme
        await act(async () => vi.advanceTimersByTime(14_000))
        expect(satir()).toBe('Ağ klasörü bağlı · 14 sn önce yenilendi')
        await act(async () => vi.advanceTimersByTime(1000))
        yenilendi()
        await act(async () => durumDegisti())
        expect(satir()).toBe('Ağ klasörü bağlı · 0 sn önce yenilendi')
      }
      await act(async () => vi.advanceTimersByTime(3_600_000)) // yenileme gelmese de satır kalıyor
      expect(satir()).toBe('Ağ klasörü bağlı · 3600 sn önce yenilendi')
    } finally {
      vi.useRealTimers()
    }
  })

  it('Özetler değişince liste yenileniyor', async () => {
    await ac()
    ozetler = YIRMI.slice(0, 3)
    await act(async () => ozetlerDegisti())
    expect(adlar()).toEqual(['Ürün A', 'Ürün B', 'Ürün C'])
  })
})

describe('filtre (F4-26)', () => {
  const satir = (): HTMLElement => screen.getByRole('region', { name: 'Filtre' })
  const dugme = (menu: string): HTMLElement => within(satir()).getByRole('button', { name: new RegExp(`^${menu}`) })
  const menuAc = (menu: string): void => void fireEvent.click(dugme(menu))
  const kapat = (): void => void fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Escape' })
  // Menüyü açar, satırları işaretler (ya da işareti kaldırır) ve kapatır; satırın adı sayısıyla birlikte yazar.
  const sec = (menu: string, ...adlar: string[]): void => {
    menuAc(menu)
    for (const ad of adlar) fireEvent.click(screen.getAllByRole('option').find((o) => o.children[1].textContent === ad)!)
    kapat()
  }
  const menudekiler = (menu: string): [string, number][] => {
    menuAc(menu)
    const s = screen.getAllByRole('option').map((o): [string, number] => [o.children[1].textContent!, Number(o.children[2].textContent)])
    kapat()
    return s
  }
  const uyanlar = (kosul: (o: ProjeOzeti) => boolean): string[] => ozetler.filter((s) => s.ozet !== null && kosul(s.ozet as ProjeOzeti)).map((s) => (s.ozet as ProjeOzeti).urun_adi as string)
  const sayi = (): string => within(satir()).getByRole('status').textContent!

  it('Bitti: menüler birlikte süzüyor, bir menüdeki seçimlerden biri yetiyor; arama ile birlikte; kartlar değişmiyor; "Temizle"', async () => {
    await ac()
    expect(screen.queryByRole('button', { name: 'Filtrele' })).toBeNull()
    expect(within(satir()).getAllByRole('button').map((d) => d.textContent)).toEqual(['Tür', 'Durum', 'Öncelik', 'Formülasyon', 'Analitik', 'Çöp kutusu'])
    expect(sayi()).toBe('20 proje')
    sec('Durum', 'Beklemede', 'Tamamlandı')
    const durumu = (o: ProjeOzeti): boolean => ['Beklemede', 'Tamamlandı'].includes(o.durum as string)
    expect([adlar(), dugme('Durum').textContent]).toEqual([uyanlar(durumu), 'Durum: 2 seçili'])
    expect(kartlar()['Toplam proje']).toBe(20)
    sec('Analitik', 'Kişi A2')
    expect(adlar()).toEqual(uyanlar((o) => durumu(o) && o.analitik_sorumlusu === 'Kişi A2'))
    expect([dugme('Analitik').textContent, sayi()]).toEqual(['Analitik: Kişi A2', `${adlar().length} proje`])
    araYaz(adlar()[0])
    expect(adlar()).toHaveLength(1)
    araYaz('')
    fireEvent.click(screen.getByRole('button', { name: 'Temizle' }))
    expect([adlar().length, screen.queryByRole('button', { name: 'Temizle' })]).toEqual([20, null])
    sec('Öncelik', '1', 'Belirlenmedi')
    expect(adlar()).toEqual(uyanlar((o) => o.oncelik === 1 || o.oncelik === null))
  })

  it('Bitti: sayılar öteki menülerdeki seçime ve aramaya göre; kendi seçimi sayıları değiştirmiyor; bilgisi boş ve kullanılmayan değerler', async () => {
    ozetler = [
      ozet(1, { proje_turu: 'Jenerik', durum: 'Beklemede', formulasyon_sorumlusu: 'Kişi F1' }),
      ozet(2, { proje_turu: 'Jenerik', durum: 'Tamamlandı', formulasyon_sorumlusu: null, analitik_sorumlusu: '' }),
      ozet(3, { proje_turu: 'Ortak geliştirme', durum: 'Beklemede', oncelik: null }),
      ozet(4, { proje_turu: null, durum: 'Beklemede' }),
      { ...ozet(5), ozet: null } // özeti okunamadı: hiçbir menüde sayılmaz
    ]
    await ac()
    const TUR = (...n: number[]): [string, number][] => ['Pasif', 'Lansman', 'Jenerik', 'Yeni Ürün', 'Ortak geliştirme', 'Türü yok'].map((ad, i) => [ad, n[i]])
    expect(menudekiler('Tür')).toEqual(TUR(0, 0, 2, 0, 1, 1))
    sec('Durum', 'Beklemede')
    expect(menudekiler('Tür')).toEqual(TUR(0, 0, 1, 0, 1, 1))
    sec('Tür', 'Jenerik')
    expect(menudekiler('Tür')).toEqual(TUR(0, 0, 1, 0, 1, 1))
    expect(menudekiler('Durum').filter(([, n]) => n > 0)).toEqual([['Beklemede', 1], ['Tamamlandı', 1]])
    sec('Durum', 'Beklemede') // işaret kalkıyor
    sec('Tür', 'Jenerik', 'Türü yok')
    expect(adlar()).toEqual(['Ürün D'])
    araYaz('Ürün A')
    expect(menudekiler('Tür')).toEqual(TUR(0, 0, 1, 0, 0, 0))
    expect([adlar(), screen.queryByText('Bu seçime uyan proje yok.') !== null]).toEqual([[], true])
    araYaz('')
    fireEvent.click(screen.getByRole('button', { name: 'Temizle' }))
    expect(menudekiler('Öncelik').map(([ad]) => ad)).toEqual(['1', '2', '3', '4', '5', 'Belirlenmedi'])
    expect(menudekiler('Durum').map(([ad]) => ad)).toEqual(DURUMLAR)
    expect(menudekiler('Formülasyon')).toEqual([['Işıl Deneme', 0], ['Kişi F0', 1], ['Kişi F1', 2], ['Belirlenmemiş', 1]])
    sec('Analitik', 'Belirlenmemiş')
    expect(adlar()).toEqual(['Ürün B'])
  })

  it('Uyan proje yok: "Bu seçime uyan proje yok." ve "Temizle"; "Türü yok" adını taşıyan tür, türü boş olanla karışmıyor', async () => {
    ozetler = [ozet(1, { proje_turu: 'Türü yok' }), ozet(2, { proje_turu: null })]
    await ac()
    sec('Durum', 'Yarım kaldı')
    expect([screen.queryByRole('grid', { name: 'Projeler' }), sayi()]).toEqual([null, '0 proje'])
    fireEvent.click(within(screen.getByText('Bu seçime uyan proje yok.').parentElement!).getByRole('button', { name: 'Temizle' }))
    expect(adlar()).toEqual(['Ürün A', 'Ürün B'])
    menuAc('Tür')
    fireEvent.click(screen.getAllByRole('option').at(-1)!)
    expect(adlar()).toEqual(['Ürün B'])
  })
})

describe('satırın altında açılan özet (F4-27)', () => {
  const hucre = (ad: string): HTMLElement => screen.getAllByRole('rowheader').find((h) => h.querySelector('span')!.textContent === ad)!
  const tikla = async (oge: Element): Promise<void> => {
    fireEvent.mouseDown(oge)
    fireEvent.mouseUp(oge)
    fireEvent.click(oge)
    await act(async () => undefined)
  }
  const satiraTikla = (ad: string): Promise<void> => tikla(hucre(ad))
  const ozetleri = (): string[] => screen.queryAllByRole('region').map((r) => r.getAttribute('aria-label')!).filter((ad) => ad.endsWith(' özeti') && ad !== 'Durum özeti')
  const panel = (ad: string): HTMLElement => screen.getByRole('region', { name: `${ad} özeti` })
  const blok = (p: HTMLElement, ad: string): string[] => [...within(p).getByRole('region', { name: ad }).querySelectorAll('dl > div, :scope > div')].map((d) => d.textContent!)
  // Özetin hangi projenin satırının altında olduğu
  const ustundeki = (ad: string): string => panel(ad).closest('tr')!.previousElementSibling!.querySelector('[role="rowheader"] span')!.textContent!

  it('Bitti: tıklanan satırın hemen altında üç blok; aynı anda tek özet; yeniden tıklamak, ok ve Esc kapatıyor', async () => {
    await ac()
    expect(ozetleri()).toEqual([])
    await satiraTikla('Ürün B')
    expect(projeAyrintisi).toHaveBeenLastCalledWith('P-0002')
    const p = panel('Ürün B')
    expect(ustundeki('Ürün B')).toBe('Ürün B')
    expect(blok(p, 'Genel bilgiler')).toEqual(['Etkin maddeRupatadin fumarat, Montelukast sodyum', 'Doz / form10 mg film tablet', 'Başlangıç10.09.2025', 'Hedef bitiş—', 'Öncelik grubuBelirlenmedi'])
    expect(blok(p, 'Milestone fazları')).toEqual(['1 · Hazırlık / Tedarik✔ 4/4', '4 · Klinik çalışmalar2/3', '5 · Ruhsat—'])
    expect(blok(p, 'Sıradaki adımlar')).toEqual(['CTD hazırlanmasıPlanlanan bitiş 14.12.2026', 'Bakanlık başvurusuPlanlanan bitiş —'])
    await satiraTikla('Ürün D')
    expect(ozetleri()).toEqual(['Ürün D özeti'])
    await satiraTikla('Ürün D')
    expect(ozetleri()).toEqual([])
    await satiraTikla('Ürün D')
    fireEvent.click(within(panel('Ürün D')).getByRole('button', { name: 'Özeti kapat' }))
    expect(ozetleri()).toEqual([])
    await satiraTikla('Ürün D')
    fireEvent.keyDown(hucre('Ürün D'), { key: 'Escape' })
    expect(ozetleri()).toEqual([])
  })

  it('Düzenlenen hücreye ve türe tıklamak özeti açmıyor, kapatmıyor', async () => {
    await ac()
    const satir = (ad: string): HTMLElement => hucre(ad).closest('tr')!
    await tikla(satir('Ürün B').children[1])
    expect(ozetleri()).toEqual([])
    await tikla(satir('Ürün B').children[3]) // Genel ilerleme
    expect(ozetleri()).toEqual(['Ürün B özeti'])
    await tikla(satir('Ürün B').children[1])
    await tikla(within(satir('Ürün C')).getByRole('button', { name: /Tür/ }))
    expect(ozetleri()).toEqual(['Ürün B özeti'])
  })

  it('Bitti: sıralamada kendi projesiyle gidiyor; filtre ya da arama projeyi gizleyince ve proje çöpe taşınınca kapanıyor', async () => {
    await ac()
    await satiraTikla('Ürün B')
    const basliga = (): void => void fireEvent.click(within(screen.getByRole('grid', { name: 'Projeler' })).getByRole('button', { name: 'Proje' }))
    basliga()
    basliga() // azalan
    expect([adlar().at(-2), ustundeki('Ürün B')]).toEqual(['Ürün B', 'Ürün B'])
    araYaz('Ürün')
    expect(ozetleri()).toEqual(['Ürün B özeti'])
    araYaz('Ürün C')
    expect(ozetleri()).toEqual([])
    araYaz('')
    expect(ozetleri()).toEqual([])
    await satiraTikla('Ürün B')
    fireEvent.click(within(screen.getByRole('region', { name: 'Filtre' })).getByRole('button', { name: 'Durum' }))
    fireEvent.click(screen.getAllByRole('option').find((o) => o.children[1].textContent === DURUMLAR[0])!) // Ürün B bu durumda değil
    expect([adlar().includes('Ürün B'), ozetleri()]).toEqual([false, []])
    fireEvent.click(screen.getByRole('button', { name: 'Temizle' }))
    await satiraTikla('Ürün B')
    ozetler = YIRMI.map((s) => (s.kimlik === 'P-0002' ? ozet(2, { copte: '2026-12-29T06:00:00.000Z' }) : s))
    await act(async () => ozetlerDegisti())
    expect([adlar().includes('Ürün B'), ozetleri()]).toEqual([false, []])
  })

  it('Bitti: başkasının değişikliği gelince özet kapanmıyor, içeriği yenileniyor; geç gelen eski yanıt kullanılmıyor; okunamazsa uyarı', async () => {
    await ac()
    await satiraTikla('Ürün B')
    let eskiYanit: (a: ArayuzProjeAyrintisi) => void = () => undefined
    projeAyrintisi.mockImplementationOnce(() => new Promise((r) => (eskiYanit = r)))
    ozetler = [...YIRMI]
    await act(async () => ozetlerDegisti())
    expect(blok(panel('Ürün B'), 'Milestone fazları')).toHaveLength(3) // yenisi gelene kadar eldeki
    projeAyrintisi.mockResolvedValue({ ...(AYRINTI as object), doz: '20 mg' } as ArayuzProjeAyrintisi)
    ozetler = [...YIRMI]
    await act(async () => ozetlerDegisti())
    expect(blok(panel('Ürün B'), 'Genel bilgiler')[1]).toBe('Doz / form20 mg film tablet')
    await act(async () => eskiYanit({ ...(AYRINTI as object), doz: 'ESKİ' } as ArayuzProjeAyrintisi))
    expect(panel('Ürün B').textContent).not.toContain('ESKİ')
    const once = projeAyrintisi.mock.calls.length
    projeAyrintisi.mockResolvedValue({ hata: 'ENOENT' })
    ozetler = [...YIRMI]
    await act(async () => ozetlerDegisti())
    expect(projeAyrintisi).toHaveBeenCalledTimes(once + 2) // yerelden ve ağdan (F2-61)
    expect(within(panel('Ürün B')).getByRole('alert').textContent).toContain('okunamadı')
  })

  it('Bitti: "Proje kartını aç" ve ürün adına çift tıklama kartı açıyor; karttan dönünce aynı özet açık', async () => {
    window.arge.projeKarti = vi.fn(async () => ({ hata: 'ENOENT' }))
    window.arge.projeAcildi = vi.fn(async () => undefined)
    window.arge.cakismalar = vi.fn(async () => [])
    await ac()
    const don = async (): Promise<void> => {
      expect(screen.queryByRole('grid', { name: 'Projeler' })).toBeNull()
      fireEvent.click(within(screen.getByRole('navigation', { name: 'Ana menü' })).getByText('Projeler'))
      await act(async () => undefined)
    }
    await satiraTikla('Ürün B')
    fireEvent.click(within(panel('Ürün B')).getByRole('button', { name: 'Proje kartını aç' }))
    await act(async () => undefined)
    expect(vi.mocked(window.arge.projeKarti).mock.calls.at(-1)![0]).toBe('P-0002')
    await don()
    expect(ozetleri()).toEqual(['Ürün B özeti'])
    fireEvent.click(hucre('Ürün D'), { detail: 1 })
    fireEvent.click(hucre('Ürün D'), { detail: 2 })
    fireEvent.doubleClick(hucre('Ürün D'))
    await act(async () => undefined)
    expect(vi.mocked(window.arge.projeKarti).mock.calls.at(-1)![0]).toBe('P-0004')
    await don()
    expect(ozetleri()).toEqual(['Ürün D özeti'])
  })

  it('Açık özet kopyalama ve yapıştırmada satır sayılmıyor', async () => {
    window.arge.hucreleriDegistir = vi.fn(async () => ({ cakisma: [], yazilmayan: [] }))
    await ac()
    await satiraTikla('Ürün B')
    const [bas, son] = [hucre('Ürün B'), hucre('Ürün C')].map((h) => h.closest('tr')!.children[5]) // Formülasyon
    fireEvent.mouseDown(bas)
    fireEvent.mouseEnter(son, { buttons: 1 })
    fireEvent.mouseUp(son)
    const pano: Record<string, string> = {}
    const veri = { clipboardData: { getData: () => 'Ad 1\nAd 2', setData: (t: string, m: string) => void (pano[t] = m) } }
    fireEvent.copy(document.body, veri)
    expect(pano['text/plain']).toBe('Kişi F2\r\nKişi F0')
    fireEvent.paste(document.body, veri)
    await act(async () => undefined)
    expect(vi.mocked(window.arge.hucreleriDegistir).mock.calls.map(([i]) => [i.kimlik, i.hucreler[0].yeni])).toEqual([['P-0002', 'Ad 1'], ['P-0003', 'Ad 2']])
  })
})

describe('yeni proje (F2-28)', () => {
  const dugme = (): HTMLButtonElement => screen.getByRole('button', { name: 'Yeni Proje' })
  const olustur = (): HTMLButtonElement => screen.getByRole('button', { name: 'Oluştur' })
  const adYaz = (ad: string): void => void fireEvent.change(screen.getByRole('textbox', { name: /Ürün adı/ }), { target: { value: ad } })
  const pencereAc = async (): Promise<void> => {
    await ac()
    fireEvent.click(dugme())
  }
  const OLUSTU = { durum: 'oluşturuldu', kimlik: 'P-0021', klasor: '', kayitlar: {} } as unknown as ArayuzYeniProjeSonucu

  it.each([
    ['hazır', true],
    ['ulaşılamıyor', true],
    ['yol girilmedi', false]
  ] as const)('Bitti (F2-53): ortak klasör sorulurken basıldıysa pencere soru kapanınca kendiliğinden açılıyor (%s: %s)', async (baglanti, acilir) => {
    let yanitla: (d: ProgramDurumu) => void = () => undefined
    window.arge.programDurumu = () => new Promise<ProgramDurumu>((r) => (yanitla = r)) // yol sorulurken yanıt gelmez
    await pencereAc()
    expect(screen.queryByRole('dialog')).toBeNull()
    await act(async () => yanitla({ ...DURUM, baglanti }))
    expect(screen.queryByRole('dialog', { name: 'Yeni proje' }) !== null).toBe(acilir)
  })

  it('Bitti: ürün adıyla oluşan proje tabloda seçili geliyor ve özeti açılıyor (arama ve filtre onu gizlemiyor)', async () => {
    yeniProje.mockImplementation(async (ad) => {
      ozetler = [...YIRMI, ozet(21, { urun_adi: ad })]
      ozetlerDegisti()
      return OLUSTU
    })
    await ac()
    araYaz('Ürün A')
    fireEvent.click(dugme())
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Ürün adı/ }))
    expect(olustur().disabled).toBe(true)
    adYaz('   ')
    expect(olustur().disabled).toBe(true)
    adYaz(' Yeni Ürün X ')
    fireEvent.click(olustur())
    fireEvent.click(olustur()) // oluşturma sürerken ikinci tıklama
    await act(async () => undefined)
    expect(yeniProje.mock.calls).toEqual([['Yeni Ürün X']])
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(adlar()).toHaveLength(21)
    expect(satirlar().filter((s) => s.getAttribute('aria-selected') === 'true').map((s) => s.querySelector('span')!.textContent)).toEqual(['Yeni Ürün X'])
    expect(screen.getByRole('region', { name: 'Yeni Ürün X özeti' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Özeti kapat' })) // kapatılınca kendiliğinden yeniden açılmıyor
    araYaz('Ürün A')
    araYaz('')
    expect(screen.queryByRole('region', { name: 'Yeni Ürün X özeti' })).toBeNull()
  })

  it('Bitti: numara verilemezse uyarı çıkıyor, proje oluşmuyor; yazılan ad kaybolmuyor', async () => {
    yeniProje.mockResolvedValue({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'cop_kutusu', hata: 'EIO' }] })
    await pencereAc()
    adYaz('Ürün X')
    fireEvent.click(olustur())
    await act(async () => undefined)
    const p = screen.getByRole('dialog')
    expect(within(p).getByRole('alert').textContent).toBe(YENI_PROJE_UYARILARI.okunamadı)
    expect((within(p).getByRole('textbox') as HTMLInputElement).value).toBe('Ürün X')
    expect(adlar()).toHaveLength(20)
    yeniProje.mockResolvedValue({ durum: 'bakım modu' })
    fireEvent.click(olustur())
    await act(async () => undefined)
    expect(within(p).getByRole('alert').textContent).toBe(YENI_PROJE_UYARILARI['bakım modu'])
    yeniProje.mockRejectedValue(new Error('ENOENT'))
    fireEvent.click(olustur())
    await act(async () => undefined)
    expect(within(p).getByRole('alert').textContent).toBe(YENI_PROJE_UYARILARI.hata)
    fireEvent.click(within(p).getByRole('button', { name: 'Vazgeç' }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Bitti: bakımda ve kapanışta "Yeni Proje" kapalı; pencere açıkken bakım başlarsa Oluştur da kapanıyor', async () => {
    await pencereAc()
    adYaz('Ürün X')
    expect(olustur().disabled).toBe(false)
    durum = { ...DURUM, bakim: 'açık' }
    await act(async () => durumDegisti())
    expect(dugme().disabled).toBe(true)
    expect(olustur().disabled).toBe(true)
    durum = { ...DURUM, kaydediliyor: true }
    await act(async () => durumDegisti())
    expect(dugme().disabled).toBe(true)
    durum = DURUM
    await act(async () => durumDegisti())
    expect(dugme().disabled).toBe(false)
  })
})

// F2-32a: jsdom yerleşim hesaplamaz; tablonun ve çubukların genişliği taklit edilir (gerçek ölçüm Electron'da yapıldı).
describe('dar pencerede ilerleme çubukları (F2-32a)', () => {
  let cubuk: (tur: string) => number
  let gozlemci: (g: number) => void
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000)
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.getAttribute('role') === 'progressbar' ? cubuk(this.getAttribute('aria-label')!) : 0
    })
    vi.stubGlobal('ResizeObserver', class {
      constructor(f: (x: { contentRect: { width: number } }[]) => void) {
        gozlemci = (g) => act(() => f([{ contentRect: { width: g } }]))
      }
      observe(): void {}
      disconnect(): void {}
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  const tablo = (): HTMLElement => screen.getByRole('grid', { name: 'Projeler' })
  const cubuklar = (): number => within(tablo()).queryAllByRole('progressbar').length

  it('Bitti: iki çubuk da en az 40 px ise görünüyor; biri 40 px\'ten darsa bütün satırlarda ikisi birlikte gizli, yüzde ve sayı kalıyor; genişleyince geri geliyor', async () => {
    cubuk = () => 40
    await ac()
    const satirSayisi = within(tablo()).getAllByRole('row').length - 1
    const yazilar = (): string[] => within(tablo()).getAllByRole('row').slice(1).map((r) => [...r.children].map((h) => h.textContent).join('|'))
    const genisYazilar = yazilar()
    const genisSayi = cubuklar()
    expect(genisSayi).toBeGreaterThan(satirSayisi) // iki sütunda da
    cubuk = (tur) => (tur === 'Milestone ilerleme' ? 39 : 60) // yalnızca biri sığmıyor
    gozlemci(951)
    expect(cubuklar()).toBe(0)
    expect(yazilar()).toEqual(genisYazilar) // yüzde ve sayı bütün satırlarda aynı
    cubuk = () => 41
    gozlemci(1111)
    expect(cubuklar()).toBe(genisSayi)
  })

  it('Çubuklar gizliyken açılan yer Proje, Formülasyon ve Analitik sütunlarında; toplam genişlik iki halde de %100', async () => {
    const genislikler = (): Record<string, number> => Object.fromEntries(within(tablo()).getAllByRole('columnheader').filter((h) => h.style.width.endsWith('%')).map((h) => [h.textContent, parseFloat(h.style.width)]))
    const toplam = (g: Record<string, number>): number => Object.values(g).reduce((a, b) => a + b, 0)
    cubuk = () => 50
    await ac()
    const genis = genislikler()
    cubuk = () => 10
    gozlemci(951)
    const dar = genislikler()
    expect([toplam(genis), toplam(dar)]).toEqual([100, 100])
    for (const s of ['Proje', 'Formülasyon', 'Analitik']) expect(dar[s]).toBeGreaterThan(genis[s])
    for (const s of ['Genel ilerleme', 'Milestone ilerleme']) expect(dar[s]).toBeLessThan(genis[s])
  })
})
