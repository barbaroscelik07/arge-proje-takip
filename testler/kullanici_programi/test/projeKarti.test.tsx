// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArayuzProjeKarti, ArgeKopru, OzetSatiri, ProgramDurumu, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { bilgiBolumleriniOku, farkliAlanlar, VARSAYILAN_BILGI_BOLUMLERI, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi } from '@arge/veri'
import { bilgiDegistir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import type { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProjeDurumuEtiketi } from '@arge/arayuz'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'

// F2-33: Proje kartının üst bölümü ve sekmeler; köprü taklit edilir, proje uydurmadır.
const DURUM: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }
const satir = (kimlik: string, ad: string): OzetSatiri => ({ kimlik, cakismaVar: false, bozukDosyaVar: false, ozet: { urun_adi: ad } })
const UST: ProjeKartiVerisi['ust'] = {
  urunAdi: 'Ürün A',
  durum: 'Devam ediyor',
  oncelik: 1,
  doz: '10 mg',
  farmasotikForm: 'film tablet',
  baslangicTarihi: '2025-09-10',
  hedefBitisTarihi: '2027-03-15',
  etkinMaddeler: ['Madde A', 'Madde B'],
  genelIlerleme: { tamamlanan: 18, uygulanabilir: 23, uygulanamaz: 9, yuzde: 78 },
  pmIlerlemesi: { tamamlanan: 13, uygulanabilir: 16, yuzde: 81, eslestirilmemis: 2 },
  siradakiAdim: { no: 14, ad: 'CTD hazırlanması', planlananBitis: '2026-12-30' }
}

// Bölümler veri katmanının kendi işlevlerinden; Bilgiler sekmesindeki işlem ana süreçteki gibi uygulanır (kayıt taklit).
const degisiklik = vi.fn(() => ({ durum: 'alındı' }) as const)
const kartVerisi = (ust: Partial<ProjeKartiVerisi['ust']> = {}): ProjeKartiVerisi => {
  const veriler = yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI)
  veriler.genel.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Ürün A'
  const dosyalar = Object.fromEntries(Object.entries(veriler).map(([d, veri]) => [d, { dayanak: `${d}_r1_00000000.dat`, veri }]))
  return { ust: { ...UST, ...ust }, dosyalar, bolumler: bilgiBolumleriniOku(veriler), okunamayanVar: false, cakismaVar: false }
}

let durum: ProgramDurumu
let durumDegisti: () => void
let projeKarti: ReturnType<typeof vi.fn<(kimlik: string) => Promise<ArayuzProjeKarti>>>
let projeAcildi: ReturnType<typeof vi.fn<(kimlik: string) => Promise<void>>>
let cakismalar: ReturnType<typeof vi.fn<ArgeKopru['cakismalar']>>

beforeEach(() => {
  degisiklik.mockClear()
  durum = DURUM
  projeKarti = vi.fn(async () => kartVerisi())
  projeAcildi = vi.fn(async () => undefined)
  cakismalar = vi.fn(async () => [])
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
    ozetler: async () => [satir('P-0001', 'Ürün A'), satir('P-0002', 'Ürün B')],
    programDurumu: async () => durum,
    projeAyrintisi: async () => ({ hata: 'yok' }),
    filtreSecenekleri: async () => ({ turler: ['Jenerik', 'Lansman'], kisiler: ['Kişi A', 'Kişi B'] }),
    ozetlerDegisti: () => () => undefined,
    durumDegisti: (f) => ((durumDegisti = f), () => undefined),
    projeKarti,
    projeAcildi,
    cakismalar,
    bilgiDegistir: async (istek) => bilgiDegistir({ degisiklik } as unknown as OtomatikKayit, istek)
  }
})
afterEach(cleanup)

const bekle = (): Promise<void> => act(async () => undefined)
async function kartiAc(ad = 'Ürün A'): Promise<void> {
  if (screen.queryByRole('grid') === null) {
    render(<Uygulama />)
    await bekle()
  }
  fireEvent.mouseDown(screen.getByRole('rowheader', { name: new RegExp(ad) }))
  fireEvent.mouseUp(document.body)
  await bekle()
  fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ }))
  await bekle()
}
const bolge = (ad: string): string => screen.getByRole('region', { name: ad }).textContent!

describe('proje kartı (F2-33)', () => {
  it('Bitti: üst bölümde köprüden gelen değerler; eşleştirilmemiş adım sayısı PM kartının alt yazısında', async () => {
    await kartiAc()
    expect(projeKarti).toHaveBeenLastCalledWith('P-0001')
    expect(projeAcildi.mock.calls).toEqual([['P-0001']])
    expect(cakismalar.mock.calls).toEqual([['P-0001']])
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ürün A')
    expect(screen.getByRole('navigation', { name: 'Konum' }).textContent).toBe('Projeler / Ürün A')
    const ust = screen.getByRole('heading', { level: 1 }).closest('header')!
    expect(ust.textContent).toContain('Devam ediyor')
    expect(ust.textContent).toContain('Öncelik 1')
    expect(ust.querySelector('p')!.textContent).toBe('Madde A, Madde B · 10 mg film tablet · Başlangıç 10.09.2025 · Hedef bitiş 15.03.2027')
    expect(bolge('Genel ilerleme')).toBe('Genel ilerleme%7818 / 23 uygulanabilir görev tamamlandı · 9 görev uygulanamaz')
    expect(bolge('PM ilerleme')).toBe("PM ilerleme%8113 / 16 Milestone adımı tamamlandı2 adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar")
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adımCTD hazırlanmasıPlanlanan bitiş 30.12.2026')
  })

  it('Eşleştirilmemiş adım yoksa yazı yok; uygulanabilir görev yoksa ve Milestone tanımı okunamadıysa "—"; boş bilgiler özet satırında yazılmıyor', async () => {
    projeKarti.mockResolvedValue(kartVerisi({ oncelik: null, etkinMaddeler: [], doz: null, baslangicTarihi: null, pmIlerlemesi: { tamamlanan: 16, uygulanabilir: 16, yuzde: 100, eslestirilmemis: 0 }, siradakiAdim: null }))
    await kartiAc()
    expect(bolge('PM ilerleme')).toBe('PM ilerleme%10016 / 16 Milestone adımı tamamlandı')
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adım—')
    expect(screen.getByRole('heading', { level: 1 }).closest('header')!.querySelector('p')!.textContent).toBe('film tablet · Hedef bitiş 15.03.2027')
    projeKarti.mockResolvedValue(kartVerisi({ genelIlerleme: { tamamlanan: 0, uygulanabilir: 0, uygulanamaz: 32, yuzde: null }, pmIlerlemesi: null, siradakiAdim: null }))
    durum = { ...DURUM, sonYenileme: '2026-12-23T09:00:00.000Z' }
    await act(async () => durumDegisti()) // düzenli yenilemede kart yeniden okunur
    expect(bolge('Genel ilerleme')).toBe('Genel ilerleme—Uygulanabilir görev yok · 32 görev uygulanamaz')
    expect(bolge('PM ilerleme')).toBe('PM ilerleme—Milestone tanımı okunamadı')
  })

  it('Bitti: yedi sekme arasında geçiliyor; henüz yapılmamış sekme boş durum gösteriyor', async () => {
    await kartiAc()
    const sekmeler = within(screen.getByRole('tablist', { name: 'Proje bölümleri' })).getAllByRole('tab')
    expect(sekmeler.map((s) => s.textContent)).toEqual(['Bilgiler', 'Etkin Madde', 'Görevler', 'Milestone', 'Tedarik', 'Dokümanlar', 'Geçmiş'])
    for (const s of sekmeler) {
      fireEvent.click(s)
      expect(screen.getByRole('tab', { selected: true })).toBe(s)
      expect(screen.getByRole('tabpanel', { name: s.textContent! })).toBeTruthy()
    }
    expect(screen.getByRole('tabpanel').textContent).toBe('Bu sekme henüz hazır değil.')
  })

  it('"Projeler" bağlantısı ve menü listeye döndürüyor; arama ve seçim korunuyor; kart açıkken tablo gizli', async () => {
    render(<Uygulama />)
    await bekle()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'Ürün B' } })
    await kartiAc('Ürün B')
    expect(screen.queryByRole('grid', { name: 'Projeler' })).toBeNull()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Konum' })).getByRole('button', { name: 'Projeler' }))
    await bekle()
    expect((screen.getByRole('searchbox', { name: 'Ara' }) as HTMLInputElement).value).toBe('Ürün B')
    expect(screen.queryByRole('tablist')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ })) // seçim duruyor
    await bekle()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Ana menü' })).getByText('Projeler'))
    expect(screen.queryByRole('tablist')).toBeNull()
  })

  it('Proje okunamadıysa uyarı; daha önce okunduysa ekrandaki bilgiler kalıyor', async () => {
    projeKarti.mockResolvedValueOnce({ hata: 'ENOENT' }).mockResolvedValueOnce({ hata: 'ENOENT' })
    await kartiAc()
    expect(screen.getByText('Proje okunamadı.')).toBeTruthy()
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Ürün A') // tablodaki adı
    for (const [i, yanit] of [kartVerisi(), { hata: 'ENOENT' }].entries()) {
      projeKarti.mockResolvedValue(yanit)
      durum = { ...DURUM, sonYenileme: `2026-12-23T09:00:0${i}.000Z` }
      await act(async () => durumDegisti())
      expect(screen.queryByText('Proje okunamadı.')).toBeNull()
      expect(bolge('Genel ilerleme')).toContain('%78')
    }
  })
})

describe('Bilgiler sekmesi (F2-34)', () => {
  const BOLUMLER = VARSAYILAN_BILGI_BOLUMLERI.map((b) => b.ad)
  const liste = (): HTMLElement => screen.getByRole('navigation', { name: 'Bölümler' })
  const alan = (ad: string): HTMLElement => screen.getByRole('button', { name: new RegExp(`^${ad}( \\*)? `) })
  const yaz = async (ad: string, deger: string): Promise<void> => {
    fireEvent.click(alan(ad))
    const kutu = screen.queryByRole('combobox', { name: ad }) ?? screen.getByRole('textbox', { name: ad })
    fireEvent.change(kutu, { target: { value: deger } })
    fireEvent.keyDown(kutu, { key: 'Enter' })
    await bekle()
  }
  const kaydirilan: { kart: string; secenek: unknown }[] = []
  beforeEach(() => {
    kaydirilan.length = 0
    HTMLElement.prototype.scrollIntoView = function (this: HTMLElement, secenek?: unknown) {
      kaydirilan.push({ kart: this.querySelector('h2')?.textContent ?? '', secenek })
    }
  })
  afterEach(() => {
    vi.restoreAllMocks()
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
  })

  it('Bitti: solda bölüm listesi, sağda kartlar; seçilen bölüm ortalanıyor ve listede vurgulanıyor; ekrandan uzun bölüm baştan gösteriliyor', async () => {
    await kartiAc()
    expect(within(liste()).getAllByRole('button').map((d) => d.textContent)).toEqual(BOLUMLER)
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual(BOLUMLER)
    const secili = (): string[] => within(liste()).getAllByRole('button').filter((d) => d.getAttribute('aria-current') === 'true').map((d) => d.textContent!)
    expect(secili()).toEqual([BOLUMLER[0]])
    for (const ad of ['Patent Bilgileri', 'Proje Durumu ve Açıklamalar']) {
      fireEvent.click(within(liste()).getByRole('button', { name: ad }))
      expect(kaydirilan.at(-1)).toEqual({ kart: ad, secenek: { block: 'center', behavior: 'smooth' } })
      expect(secili()).toEqual([ad])
    }
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(window.innerHeight + 1)
    fireEvent.click(within(liste()).getByRole('button', { name: BOLUMLER[0] }))
    expect(kaydirilan.at(-1)).toMatchObject({ kart: BOLUMLER[0], secenek: { block: 'start' } })
  })

  it('Bitti: tıklanan değer yerinde düzenleniyor ve otomatik kayda gidiyor; art arda değişiklikler birbirini ezmiyor; üst bölüm de değişiyor', async () => {
    await kartiAc()
    await yaz('Doz', '20 mg')
    await yaz('Durum', 'Beklemede')
    await yaz('Öncelik', '3')
    await yaz('Proje türü', 'Lansman')
    await yaz('Hedef bitiş tarihi', '01.02.2027')
    await yaz('Analist', 'Kişi B')
    const istekler = degisiklik.mock.calls.map((c) => (c as unknown as [{ kimlik: string; bolum: string; dayanak: string; onceki: BilgiDosyasiVerisi; veri: BilgiDosyasiVerisi }])[0])
    expect(istekler.map((i) => [i.kimlik, i.bolum, i.dayanak])).toEqual(Array(6).fill(['P-0001', 'genel', 'genel_r1_00000000.dat']))
    expect(istekler.map((i) => farkliAlanlar(i.onceki, i.veri))).toEqual([['genel', 'doz'], ['genel', 'durum'], ['genel', 'oncelik'], ['genel', 'proje_turu'], ['genel', 'hedef_bitis_tarihi'], ['sorumlular', 'analist']].map(([b, a]) => [`bilgiBolumleri.${b}.alanlar.${a}.deger`]))
    const son = istekler.at(-1)!.veri.bilgiBolumleri
    expect(['doz', 'durum', 'oncelik', 'proje_turu', 'hedef_bitis_tarihi'].map((a) => son.genel.alanlar[a].deger)).toEqual(['20 mg', 'Beklemede', 3, 'Lansman', '2027-02-01'])
    expect(alan('Doz').textContent).toBe('20 mg')
    const ust = screen.getByRole('heading', { level: 1 }).closest('header')!.textContent
    for (const m of ['Beklemede', 'Öncelik 3', '20 mg']) expect(ust).toContain(m)
    await yaz('Doz', '')
    expect(alan('Doz').textContent).toBe('—')
  })

  // DEN-127: A4 çizimindeki görünüş.
  const kartDegeriyle = (alanlar: Record<string, unknown>): ProjeKartiVerisi => {
    const k = kartVerisi()
    for (const a of k.bolumler[0].alanlar) if (a.kimlik in alanlar) a.deger = alanlar[a.kimlik]
    return k
  }

  it('A4: Durum alanında renkli durum etiketi var; düzenleme kutusunda yalnızca durumun adı yazıyor', async () => {
    projeKarti.mockResolvedValue(kartDegeriyle({ durum: 'Beklemede' }))
    await kartiAc()
    const { container } = render(<ProjeDurumuEtiketi durum="Beklemede" alcak />)
    expect(alan('Durum').innerHTML).toBe(container.innerHTML)
    fireEvent.click(alan('Durum'))
    expect((screen.getByRole('combobox', { name: 'Durum' }) as HTMLInputElement).value).toBe('Beklemede')
  })

  it('A4: Öncelik alanında "Öncelik 1" yazıyor, öncelik girilmemişse "Belirlenmedi"; düzenleme kutusunda yalnızca "1" yazıyor', async () => {
    projeKarti.mockResolvedValue(kartDegeriyle({ oncelik: 1 }))
    await kartiAc()
    expect(alan('Öncelik').textContent).toBe('Öncelik 1')
    fireEvent.click(alan('Öncelik'))
    expect((screen.getByRole('combobox', { name: 'Öncelik' }) as HTMLInputElement).value).toBe('1')
    cleanup()
    projeKarti.mockResolvedValue(kartVerisi())
    await kartiAc()
    expect(alan('Öncelik').textContent).toBe('Belirlenmedi')
  })

  it('A4: Formülasyon ve Üretim bölümündeki tablonun üstünde "Birim formül" yazıyor; yalnızca tablosu olan bölümlerde tablo adı ayrıca yazılmıyor', async () => {
    await kartiAc()
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Birim formül'])
    const bolum = screen.getByRole('region', { name: 'Formülasyon ve Üretim' })
    const baslik = within(bolum).getByRole('heading', { level: 3 })
    expect(baslik.compareDocumentPosition(within(bolum).getByRole('grid', { name: 'Birim formül' })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('Bitti: ürün adı boş bırakılamıyor', async () => {
    await kartiAc()
    await yaz('Ürün adı', '')
    expect(screen.getByRole('alert').textContent).toBe('Bu alan boş bırakılamaz.')
    expect(degisiklik).not.toHaveBeenCalled()
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Ürün adı' }), { key: 'Escape' })
    expect(alan('Ürün adı').textContent).toBe('Ürün A')
  })

  it('Okuma sürerken düzenlenen değer, geç gelen eski okumayla geri dönmüyor; kart yeniden okunuyor', async () => {
    await kartiAc()
    let yanitla: (k: ArayuzProjeKarti) => void = () => undefined
    projeKarti.mockImplementationOnce(() => new Promise((r) => (yanitla = r)))
    durum = { ...DURUM, sonYenileme: '2026-12-23T09:00:00.000Z' }
    await act(async () => durumDegisti())
    await yaz('Doz', '20 mg')
    const once = projeKarti.mock.calls.length
    projeKarti.mockImplementation(() => new Promise(() => undefined))
    await act(async () => yanitla(kartVerisi()))
    expect(alan('Doz').textContent).toBe('20 mg')
    expect(projeKarti).toHaveBeenCalledTimes(once + 1)
  })

  it('Kart açıkken çakışma oluşursa bir kez ele alınıyor ve kart yeniden okunuyor; süren (sonraya bırakılmış) çakışma yeniden sorulmuyor', async () => {
    await kartiAc()
    const oku = async (cakismaVar: boolean, i: number): Promise<void> => {
      projeKarti.mockResolvedValue({ ...kartVerisi(), cakismaVar })
      durum = { ...DURUM, sonYenileme: `2026-12-23T09:00:0${i}.000Z` }
      await act(async () => durumDegisti())
      await bekle()
    }
    expect(cakismalar).toHaveBeenCalledTimes(1)
    await oku(true, 1)
    expect(cakismalar).toHaveBeenCalledTimes(2)
    await oku(true, 2)
    expect(cakismalar).toHaveBeenCalledTimes(2)
    await oku(false, 3)
    await oku(true, 4)
    expect(cakismalar).toHaveBeenCalledTimes(3)
  })

  it('Değişiklik alınmazsa uyarı çıkıyor ve eski değer kalıyor; bakımda alanlar salt okunur; ana proje ve açıklama kutuları salt okunur', async () => {
    await kartiAc()
    degisiklik.mockReturnValueOnce({ durum: 'geçersiz istek', hata: 'KAPANIS' } as never)
    await yaz('Doz', '20 mg')
    expect(screen.getByText('Son değişiklik yazılamadı; değer eski halinde duruyor.')).toBeTruthy()
    expect(alan('Doz').textContent).toBe('—')
    expect(screen.getByText('— (bu proje bir ana projedir)').tagName).toBe('SPAN')
    durum = { ...DURUM, bakim: 'açık' }
    await act(async () => durumDegisti())
    expect(screen.queryByRole('button', { name: /^Doz / })).toBeNull()
    expect(screen.getByText('Doz')).toBeTruthy()
  })
})
