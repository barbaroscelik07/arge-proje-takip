// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArayuzProjeKarti, ArgeKopru, OzetSatiri, ProgramDurumu, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { farkliAlanlar, kartBilgiBolumleri, kartGorunumu, projeGorevleri, VARSAYILAN_BILGI_BOLUMLERI, VARSAYILAN_SABLON_V1, yeniProjeBilgiVerileri, type BilgiDosyasiVerisi } from '@arge/veri'
import { bilgiDegistir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { CanliDegerler } from '../../../kullanici_programi/src/main/canliDegerler'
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
  const veriler = { ...yeniProjeBilgiVerileri(VARSAYILAN_BILGI_BOLUMLERI) }
  veriler.genel.bilgiBolumleri.genel.alanlar.urun_adi.deger = 'Ürün A'
  const dosyalar = Object.fromEntries(Object.entries({ ...veriler, etkin_madde: {}, tedarik: {} }).map(([d, veri]) => [d, { dayanak: `${d}_r1_00000000.dat`, veri }]))
  return { ust: { ...UST, ...ust }, dosyalar, ...kartGorunumu(veriler, null, '2026-12-23'), okunamayanVar: false, cakismaVar: false }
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
    filtreSecenekleri: async () => ({ turler: ['Jenerik', 'Lansman'], kisiler: ['Kişi A', 'Kişi B'], roller: { formulasyon_sorumlusu: ['Kişi A', 'Kişi B'], analitik_sorumlusu: ['Kişi A', 'Kişi B'], analist: [] } }),
    ozetlerDegisti: () => () => undefined,
    durumDegisti: (f) => ((durumDegisti = f), () => undefined),
    projeKarti,
    projeAcildi,
    cakismalar,
    gecmis: async () => ({ yil: 2026, eskiYil: null, satirlar: [] }),
    bilgiDegistir: async (istek) => bilgiDegistir({ degisiklik, canli: new CanliDegerler() } as unknown as OtomatikKayit, istek)
  }
})
afterEach(cleanup)

const bekle = (): Promise<void> => act(async () => undefined)
async function kartiAc(ad = 'Ürün A'): Promise<void> {
  if (screen.queryByRole('grid') === null) {
    render(<Uygulama />)
    await bekle()
  }
  fireEvent.click(screen.getByRole('rowheader', { name: new RegExp(ad) }))
  await bekle()
  fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ }))
  await bekle()
}
const bolge = (ad: string): string => screen.getByRole('region', { name: ad }).textContent!

describe('proje kartı (F2-33)', () => {
  it('Bitti: üst bölümde köprüden gelen değerler; eşleştirilmemiş adım sayısı Milestone kartının alt yazısında', async () => {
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
    expect(bolge('Milestone ilerleme')).toBe("Milestone ilerleme%8113 / 16 Milestone adımı tamamlandı2 adım eşleştirilmemiş · bağlantıyı yönetici Kontrol Paneli'nden kurar")
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adımCTD hazırlanmasıPlanlanan bitiş 30.12.2026')
  })

  it('Eşleştirilmemiş adım yoksa yazı yok; uygulanabilir görev yoksa ve Milestone tanımı okunamadıysa "—"; boş bilgiler özet satırında yazılmıyor', async () => {
    projeKarti.mockResolvedValue(kartVerisi({ oncelik: null, etkinMaddeler: [], doz: null, baslangicTarihi: null, pmIlerlemesi: { tamamlanan: 16, uygulanabilir: 16, yuzde: 100, eslestirilmemis: 0 }, siradakiAdim: null }))
    await kartiAc()
    expect(bolge('Milestone ilerleme')).toBe('Milestone ilerleme%10016 / 16 Milestone adımı tamamlandı')
    expect(bolge('Sıradaki adım')).toBe('Sıradaki adım—')
    expect(screen.getByRole('heading', { level: 1 }).closest('header')!.querySelector('p')!.textContent).toBe('film tablet · Hedef bitiş 15.03.2027')
    projeKarti.mockResolvedValue(kartVerisi({ genelIlerleme: { tamamlanan: 0, uygulanabilir: 0, uygulanamaz: 32, yuzde: null }, pmIlerlemesi: null, siradakiAdim: null }))
    durum = { ...DURUM, sonYenileme: '2026-12-23T09:00:00.000Z' }
    await act(async () => durumDegisti()) // düzenli yenilemede kart yeniden okunur
    expect(bolge('Genel ilerleme')).toBe('Genel ilerleme—Uygulanabilir görev yok · 32 görev uygulanamaz')
    expect(bolge('Milestone ilerleme')).toBe('Milestone ilerleme—Milestone tanımı okunamadı')
  })

  it('Bitti: yedi sekme arasında geçiliyor', async () => {
    await kartiAc()
    const sekmeler = within(screen.getByRole('tablist', { name: 'Proje bölümleri' })).getAllByRole('tab')
    expect(sekmeler.map((s) => s.textContent)).toEqual(['Bilgiler', 'Etkin Madde', 'Görevler', 'Milestone', 'Tedarik', 'Dokümanlar', 'Geçmiş'])
    for (const s of sekmeler) {
      fireEvent.click(s)
      await bekle()
      expect(screen.getByRole('tab', { selected: true })).toBe(s)
      expect(screen.getByRole('tabpanel', { name: s.textContent! })).toBeTruthy()
    }
  })

  it('"Projeler" bağlantısı ve menü listeye döndürüyor; arama ve açık özet korunuyor; kart açıkken tablo gizli', async () => {
    render(<Uygulama />)
    await bekle()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'Ürün B' } })
    await kartiAc('Ürün B')
    expect(screen.queryByRole('grid', { name: 'Projeler' })).toBeNull()
    fireEvent.click(within(screen.getByRole('navigation', { name: 'Konum' })).getByRole('button', { name: 'Projeler' }))
    await bekle()
    expect((screen.getByRole('searchbox', { name: 'Ara' }) as HTMLInputElement).value).toBe('Ürün B')
    expect(screen.queryByRole('tablist')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: /Proje kartını aç/ })) // özet açık duruyor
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
    await yaz('Farmasötik form', 'Kapsül')
    await yaz('Proje başlangıç tarihi', '01.02.2026')
    await yaz('Analist', 'Kişi B')
    const istekler = degisiklik.mock.calls.map((c) => (c as unknown as [{ kimlik: string; bolum: string; dayanak: string; onceki: BilgiDosyasiVerisi; veri: BilgiDosyasiVerisi }])[0])
    expect(istekler.map((i) => [i.kimlik, i.bolum, i.dayanak])).toEqual(Array(4).fill(['P-0001', 'genel', 'genel_r1_00000000.dat']))
    expect(istekler.map((i) => farkliAlanlar(i.onceki, i.veri))).toEqual([['genel', 'doz'], ['genel', 'farmasotik_form'], ['genel', 'baslangic_tarihi'], ['sorumlular', 'analist']].map(([b, a]) => [`bilgiBolumleri.${b}.alanlar.${a}.deger`]))
    const son = istekler.at(-1)!.veri.bilgiBolumleri
    expect(['doz', 'farmasotik_form', 'baslangic_tarihi'].map((a) => son.genel.alanlar[a].deger)).toEqual(['20 mg', 'Kapsül', '2026-02-01'])
    expect(alan('Doz').textContent).toBe('20 mg')
    const ust = screen.getByRole('heading', { level: 1 }).closest('header')!.textContent
    for (const m of ['20 mg Kapsül', 'Başlangıç 01.02.2026']) expect(ust).toContain(m)
    await yaz('Doz', '')
    expect(alan('Doz').textContent).toBe('—')
  })

  // DEN-127: A4 çizimindeki görünüş.
  const kartDegeriyle = (alanlar: Record<string, unknown>): ProjeKartiVerisi => {
    const k = kartVerisi()
    for (const a of k.bolumler[0].alanlar) if (a.kimlik in alanlar) a.deger = alanlar[a.kimlik]
    return k
  }

  const listeden = (ad: string): HTMLElement => screen.getByRole('button', { name: ad })
  it('A4: Durum alanında renkli durum etiketi var; Öncelik alanında "Öncelik 1", girilmemişse "Belirlenmedi" yazıyor', async () => {
    projeKarti.mockResolvedValue(kartDegeriyle({ durum: 'Beklemede', oncelik: 1 }))
    await kartiAc()
    const { container } = render(<ProjeDurumuEtiketi durum="Beklemede" alcak />)
    expect(listeden('Durum').firstElementChild!.innerHTML).toBe(container.innerHTML)
    expect(listeden('Öncelik').textContent).toBe('Öncelik 1')
    cleanup()
    projeKarti.mockResolvedValue(kartVerisi())
    await kartiAc()
    expect(listeden('Öncelik').textContent).toBe('Belirlenmedi')
  })

  it('F2-64 Bitti: Projeler listesindeki altı bilgi kartta düzenlenemiyor; tıklanınca nereden değiştirileceği yazıyor; öteki alanlar düzenleniyor', async () => {
    projeKarti.mockResolvedValue(kartDegeriyle({ durum: 'Beklemede', proje_turu: 'Lansman', hedef_bitis_tarihi: '2027-03-15' }))
    await kartiAc()
    const YAZI = 'Projeler listesinden değiştirilir.'
    expect(screen.queryByText(YAZI)).toBeNull()
    for (const [ad, deger] of [['Durum', 'Beklemede'], ['Öncelik', 'Belirlenmedi'], ['Proje türü', 'Lansman'], ['Hedef bitiş tarihi', '15.03.2027'], ['Formülasyon sorumlusu', '—'], ['Analitik sorumlusu', '—']]) {
      expect(listeden(ad).textContent).toBe(deger)
      act(() => listeden(ad).focus())
      fireEvent.click(listeden(ad))
      expect(screen.getByText(YAZI)).toBeTruthy()
      expect([screen.queryByRole('combobox', { name: ad }), screen.queryByRole('textbox', { name: ad })]).toEqual([null, null])
      act(() => listeden(ad).blur())
      expect(screen.queryByText(YAZI)).toBeNull()
    }
    // Üst bantta yalnızca ürün adı düzenlenir; sağında projenin işlem menüsü (F3-24)
    expect(within(screen.getByRole('heading', { level: 1 }).closest('header')!).getAllByRole('button').map((d) => d.getAttribute('aria-label') ?? d.textContent)).toEqual(['Projeler', 'Ürün adı: Ürün A', 'Ürün adı: düzenle', 'Rapor al', 'Proje işlemleri'])
    await yaz('Analist', 'Kişi B')
    expect(alan('Analist').textContent).toBe('Kişi B')
  })

  it('A4: Formülasyon ve Üretim bölümündeki tablonun üstünde "Birim formül" yazıyor; yalnızca tablosu olan bölümlerde tablo adı ayrıca yazılmıyor', async () => {
    await kartiAc()
    // Dolu açıklama kutularının adları da üçüncü düzey başlıktır (F2-36); bu projede hepsi boştur, düğmedir (F4-29).
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(['Birim formül'])
    expect(['Formülasyon', 'Analitik', 'Etkin madde siparişi', 'Patent'].map((ad) => screen.queryByRole('button', { name: `+ ${ad}` }) !== null)).toEqual([true, true, true, true])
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
    // F3-54: soru gelmemişti; bu program yeni bir kayıt yazınca bir kez daha isteniyor
    projeKarti.mockImplementation(async () => ({ ...kartVerisi(), cakismaVar: true }))
    durum = { ...durum, yazilanSayisi: { 'P-0002': 1 } }
    await act(async () => durumDegisti())
    await bekle()
    expect(cakismalar).toHaveBeenCalledTimes(3)
    for (let i = 0; i < 2; i++) {
      durum = { ...durum, yazilanSayisi: { 'P-0001': 1 } }
      await act(async () => durumDegisti())
      await bekle()
      expect(cakismalar).toHaveBeenCalledTimes(4)
    }
  })

  it('F3-54: kart açılırken soru gelmedi, okunan kartta çakışma var: bir kez daha isteniyor, sürekli istenmiyor', async () => {
    projeKarti.mockImplementation(async () => ({ ...kartVerisi(), cakismaVar: true }))
    await kartiAc()
    for (let i = 0; i < 5; i++) await bekle()
    expect(cakismalar).toHaveBeenCalledTimes(2)
  })

  it('F3-20c: başlangıçtan önceki bitiş alınmıyor; yazısı alanın altında, üstte ayrıca uyarı yok; geçerli tarihte kalkıyor', async () => {
    const YAZI = 'Planlanan bitiş, başlangıçtan önce olamaz.'
    const gorevler = projeGorevleri(VARSAYILAN_SABLON_V1)
    Object.assign(gorevler.gorevler['1'], { planlanan_baslangic: '2026-10-10', sure: 5 })
    const k = kartVerisi()
    projeKarti.mockResolvedValue({ ...k, dosyalar: { ...k.dosyalar, gorevler: { dayanak: 'gorevler_r1_00000000.dat', veri: gorevler } }, ...kartGorunumu({ gorevler }, null, '2026-12-23') } as ProjeKartiVerisi)
    await kartiAc()
    const bas = async (oge: HTMLElement): Promise<void> => {
      fireEvent.click(oge)
      await bekle()
    }
    await bas(screen.getByRole('tab', { name: 'Görevler' }))
    await bas(within(screen.getAllByRole('region').find((r) => /^1 · /.test(r.getAttribute('aria-label') ?? r.textContent!))!).getAllByRole('button')[0])
    await bas(screen.getAllByRole('rowheader')[0])
    const tarihYaz = async (ad: string, deger: string): Promise<void> => {
      await bas(screen.getByRole('button', { name: new RegExp(`^${ad}`) }))
      const kutu = screen.getByRole('textbox')
      fireEvent.change(kutu, { target: { value: deger } })
      fireEvent.keyDown(kutu, { key: 'Enter' })
      await bekle()
    }
    const alani = (ad: string): string => screen.getByRole('button', { name: new RegExp(`^${ad}`) }).parentElement!.parentElement!.textContent!
    await tarihYaz('Planlanan bitiş', '09.10.2026')
    expect(alani('Planlanan bitiş')).toBe(`Planlanan bitiş14.10.2026hesaplandı${YAZI}`)
    expect(screen.getAllByText(YAZI)).toHaveLength(1)
    expect(screen.queryByText(/yazılamadı/)).toBeNull()
    expect(degisiklik).not.toHaveBeenCalled()
    await tarihYaz('Planlanan bitiş', '20.10.2026')
    expect(screen.queryByText(YAZI)).toBeNull()
    expect(screen.getByRole('button', { name: /^Süre/ }).textContent).toBe('11 gün')
    expect(degisiklik).toHaveBeenCalledTimes(1)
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

describe('alan işlemleri (F2-35a)', () => {
  const bolum = (ad: string): HTMLElement => screen.getByRole('region', { name: ad })
  const alanAdlari = (b: string): string[] => within(bolum(b)).getAllByRole('button', { name: /: alan işlemleri$/ }).map((d) => d.getAttribute('aria-label')!.replace(': alan işlemleri', ''))
  const pencere = (): HTMLElement => screen.getByRole('dialog')
  const dugme = (ad: string): HTMLButtonElement => within(pencere()).getByRole('button', { name: ad }) as HTMLButtonElement
  const bas = async (ad: string): Promise<void> => {
    fireEvent.click(dugme(ad))
    await bekle()
  }
  const menu = (alan: string): HTMLElement[] => {
    fireEvent.click(screen.getByRole('button', { name: `${alan}: alan işlemleri` }))
    return screen.getAllByRole('menuitem')
  }
  const sec = async (alan: string, islem: string): Promise<void> => {
    fireEvent.click(menu(alan).find((m) => m.textContent === islem)!)
    await bekle()
  }
  const FORMUL = 'Formülasyon ve Üretim'
  const alanPenceresi = (): void => {
    fireEvent.click(screen.getByRole('button', { name: `${FORMUL}: ekle` }))
    fireEvent.click(screen.getByRole('menuitem', { name: 'Alan ekle' }))
  }
  const ekle = async (ad: string, tur: string, liste?: string): Promise<void> => {
    alanPenceresi()
    fireEvent.change(screen.getByRole('textbox', { name: 'Alan adı' }), { target: { value: ad } })
    const s = screen.getByRole('combobox', { name: 'Alan türü' }) as HTMLSelectElement
    fireEvent.change(s, { target: { value: [...s.options].find((o) => o.textContent === tur)!.value } })
    if (liste !== undefined) fireEvent.change(screen.getByRole('textbox', { name: /her satıra bir tane/ }), { target: { value: liste } })
    await bas('Ekle')
  }

  it('Bitti: her türden alan ekleniyor, "Bu projeye özel" etiketiyle bölümün sonunda görünüyor ve kendi türünün kutusuyla düzenleniyor', async () => {
    await kartiAc()
    alanPenceresi()
    expect([...(screen.getByRole('combobox', { name: 'Alan türü' }) as HTMLSelectElement).options].map((o) => o.textContent)).toEqual(['Kısa metin', 'Uzun metin', 'Sayı', 'Sayı + birim', 'Tarih', 'Açılır liste', 'Çoklu seçim', 'Onay kutusu', 'Dosya / bağlantı'])
    await bas('Vazgeç')
    const b = within(bolum(FORMUL))
    const deger = (ad: string): HTMLElement => b.getByRole('button', { name: new RegExp(`^${ad} `) })
    const enter = (kutu: HTMLElement): void => void fireEvent.keyDown(kutu, { key: 'Enter', ctrlKey: true })
    const yazVe = (rol: string) => (ad: string, v: string): void => {
      fireEvent.click(deger(ad))
      fireEvent.change(b.getByRole(rol, { name: ad }), { target: { value: v } })
      enter(b.getByRole(rol, { name: ad }))
    }
    const TURLER: [string, string, string | undefined, (ad: string) => void, string][] = [
      ['Kısa metin', 'k', undefined, (ad) => yazVe('textbox')(ad, 'x'), 'x'],
      ['Uzun metin', 'u', undefined, (ad) => yazVe('textbox')(ad, 'bir\niki'), 'bir\niki'],
      ['Sayı', 's', undefined, (ad) => yazVe('textbox')(ad, '2,5'), '2,5'],
      ['Sayı + birim', 'sb', 'N\nkp', (ad) => yazVe('textbox')(ad, '80'), '80 N'],
      ['Tarih', 't', undefined, (ad) => yazVe('textbox')(ad, '23.12.2026'), '23.12.2026'],
      ['Açılır liste', 'l', 'Bir\nİki', (ad) => yazVe('combobox')(ad, 'İki'), 'İki'],
      ['Çoklu seçim', 'c', 'Bir\nİki\nÜç', (ad) => {
        fireEvent.click(deger(ad))
        for (const x of ['Üç', 'Bir']) fireEvent.click(b.getByRole('checkbox', { name: x }))
        enter(b.getByRole('group', { name: ad }))
      }, 'Bir, Üç']
    ]
    for (const [tur, ad, liste, doldur, yazi] of TURLER) {
      await ekle(ad, tur, liste)
      expect(deger(ad).textContent).toBe('—')
      doldur(ad)
      await bekle()
      expect([ad, deger(ad).textContent]).toEqual([ad, yazi])
    }
    await ekle('o', 'Onay kutusu')
    fireEvent.click(b.getByRole('checkbox', { name: 'o' }))
    await bekle()
    expect((b.getByRole('checkbox', { name: 'o' }) as HTMLInputElement).checked).toBe(true)
    expect(alanAdlari(FORMUL)).toEqual(['Üretim yöntemi', 'Üretim formatı', 'k', 'u', 's', 'sb', 't', 'l', 'c', 'o'])
    expect(b.getAllByText('Bu projeye özel')).toHaveLength(8)
    expect(degisiklik).toHaveBeenCalledTimes(16)
    expect(screen.queryByText(/yazılamadı/)).toBeNull()
  })

  it('Bitti: adsız alan ve seçeneksiz liste eklenemiyor', async () => {
    await kartiAc()
    alanPenceresi()
    expect(dugme('Ekle').disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox', { name: 'Alan adı' }), { target: { value: 'X' } })
    expect(dugme('Ekle').disabled).toBe(false)
    for (const [tur, etiket] of [['liste', 'Seçenekler'], ['coklu_secim', 'Seçenekler'], ['sayi_birim', 'Birimler']]) {
      fireEvent.change(screen.getByRole('combobox', { name: 'Alan türü' }), { target: { value: tur } })
      const kutu = screen.getByRole('textbox', { name: new RegExp(etiket) })
      fireEvent.change(kutu, { target: { value: ' \n ' } })
      expect(dugme('Ekle').disabled).toBe(true)
      fireEvent.change(kutu, { target: { value: 'A' } })
      expect(dugme('Ekle').disabled).toBe(false)
    }
  })

  it('F2-35b Bitti: "Seçenekleri / Birimleri düzenle" kutusu dolu açılıyor; değişiklik kaydediliyor, alandaki değer duruyor; son seçenek çıkarılamıyor', async () => {
    await kartiAc()
    await ekle('Basınç', 'Sayı + birim', 'N\nkp')
    fireEvent.click(screen.getByRole('button', { name: /^Basınç / }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Basınç' }), { target: { value: '80' } })
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Basınç' }), { key: 'Enter' })
    await bekle()
    await sec('Basınç', 'Birimleri düzenle')
    expect(within(pencere()).getByRole('heading').textContent).toBe('Birimleri düzenle')
    const kutu = (): HTMLTextAreaElement => within(pencere()).getByRole('textbox', { name: 'Birimler (her satıra bir tane, en az bir)' })
    expect(kutu().value).toBe('N\nkp')
    fireEvent.change(kutu(), { target: { value: ' \n' } })
    expect(dugme('Kaydet').disabled).toBe(true)
    fireEvent.change(kutu(), { target: { value: 'kN\n\nkp\n' } })
    await bas('Kaydet')
    expect(screen.getByRole('button', { name: /^Basınç / }).textContent).toBe('80 N')
    await sec('Basınç', 'Birimleri düzenle')
    expect(kutu().value).toBe('kN\nkp')
    await bas('Vazgeç')
    fireEvent.click(screen.getByRole('button', { name: /^Basınç / }))
    expect([...(screen.getByRole('combobox', { name: 'Basınç: birim' }) as HTMLSelectElement).options].map((o) => o.textContent)).toEqual(['N', 'kN', 'kp'])
    expect(degisiklik).toHaveBeenCalledTimes(3)
    expect(screen.queryByText(/yazılamadı/)).toBeNull()
  })

  it('F2-35b Bitti: seçenek düzenleme yalnızca kullanıcının eklediği liste, çoklu seçim ve sayı + birim alanlarında var', async () => {
    await kartiAc()
    await ekle('l', 'Açılır liste', 'Bir')
    await ekle('c', 'Çoklu seçim', 'Bir')
    await ekle('k', 'Kısa metin')
    const duzenle = (alan: string): (string | null)[] => {
      const m = menu(alan).map((x) => x.textContent).filter((x) => x!.includes('düzenle'))
      fireEvent.click(screen.getByRole('button', { name: `${alan}: alan işlemleri` }))
      return m
    }
    expect(['l', 'c', 'k', 'Durum', 'Proje türü', 'Üretim yöntemi'].map(duzenle)).toEqual([['Seçenekleri düzenle'], ['Seçenekleri düzenle'], [], [], [], []])
  })

  it('Bitti: korunan alanda "Yeniden adlandır" ve "Sil" soluk, taşınabiliyor; şablonun öteki alanı adlandırılıyor', async () => {
    await kartiAc()
    const soluk = (alan: string): string[] => {
      const m = menu(alan).filter((x) => x.getAttribute('aria-disabled') === 'true').map((x) => x.textContent!)
      fireEvent.click(screen.getByRole('button', { name: `${alan}: alan işlemleri` }))
      return m
    }
    expect(soluk('Doz')).toEqual(['Yeniden adlandır', 'Sil'])
    expect(soluk('Ürün adı')).toEqual(['Yeniden adlandır', 'Yukarı taşı', 'Sil'])
    expect(soluk('Üretim yöntemi')).toEqual(['Yukarı taşı'])
    await sec('Doz', 'Yukarı taşı')
    expect(alanAdlari('Genel Proje Bilgileri').slice(0, 3)).toEqual(['Ürün adı', 'Doz', 'Proje kodu'])
    await sec('Üretim yöntemi', 'Yeniden adlandır')
    fireEvent.change(screen.getByRole('textbox', { name: 'Alan adı' }), { target: { value: 'Yöntem' } })
    await bas('Kaydet')
    expect(alanAdlari(FORMUL)).toEqual(['Yöntem', 'Üretim formatı'])
  })

  it('Bitti: dolu alan onayla siliniyor; onayda silinecek bilgi yazıyor; vazgeçilirse alan duruyor', async () => {
    await kartiAc()
    await ekle('Sertlik', 'Kısa metin')
    fireEvent.click(screen.getByRole('button', { name: /^Sertlik / }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Sertlik' }), { target: { value: '80 N' } })
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Sertlik' }), { key: 'Enter' })
    await bekle()
    const once = degisiklik.mock.calls.length
    await sec('Sertlik', 'Sil')
    expect(within(pencere()).getByRole('heading').textContent).toBe('"Sertlik" alanı silinsin mi?')
    expect(within(pencere()).getByText('1 dolu alan silinecek. Silinen bilgi geçmişte durur.')).toBeTruthy()
    await bas('Vazgeç')
    expect(alanAdlari(FORMUL)).toContain('Sertlik')
    expect(degisiklik).toHaveBeenCalledTimes(once)
    await sec('Sertlik', 'Sil')
    await bas('Sil')
    expect(alanAdlari(FORMUL)).toEqual(['Üretim yöntemi', 'Üretim formatı'])
  })

  it('Tablolu bölümde tablonun altındaki "+ Satır ekle" sona boş satır açıyor; değer girilmeden kayıt oluşmuyor', async () => {
    await kartiAc()
    const satirlar = (): HTMLElement[] => within(screen.getByRole('grid', { name: 'Patentler' })).getAllByRole('row').slice(1)
    expect(satirlar()).toHaveLength(0)
    fireEvent.click(within(bolum('Patent Bilgileri')).getByRole('button', { name: '+ Satır ekle' }))
    expect(satirlar()).toHaveLength(1)
    expect(screen.getByRole('combobox')).toBeTruthy() // ilk hücre düzenlemede
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(degisiklik).not.toHaveBeenCalled()
  })
})

describe('bölüm işlemleri (F2-35)', () => {
  beforeEach(() => {
    HTMLElement.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => {
    delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView
  })
  const adlar = (): string[] => screen.getAllByRole('heading', { level: 2 }).filter((h) => h.id.startsWith('bolum-')).map((h) => h.textContent!)
  const menu = (bolum: string): HTMLElement[] => {
    fireEvent.click(screen.getByRole('button', { name: `${bolum}: bölüm işlemleri` }))
    return screen.getAllByRole('menuitem')
  }
  const sec = async (bolum: string, islem: string): Promise<void> => {
    fireEvent.click(menu(bolum).find((m) => m.textContent === islem)!)
    await bekle()
  }
  const pencere = (): HTMLElement => screen.getByRole('dialog')
  const dugme = (ad: string): HTMLButtonElement => within(pencere()).getByRole('button', { name: ad }) as HTMLButtonElement
  const bas = async (ad: string): Promise<void> => {
    fireEvent.click(dugme(ad))
    await bekle()
  }
  const ILK = VARSAYILAN_BILGI_BOLUMLERI.map((b) => b.ad)

  it('Bitti: "+ Bölüm ekle" yalnızca adı soruyor; bölüm en sona boş geliyor, listede seçiliyor ve ekrana getiriliyor', async () => {
    await kartiAc()
    fireEvent.click(screen.getByRole('button', { name: '+ Bölüm ekle' }))
    expect(within(pencere()).getAllByRole('textbox')).toHaveLength(1)
    expect(dugme('Ekle').disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox', { name: 'Bölüm adı' }), { target: { value: 'Stabilite' } })
    await bas('Ekle')
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(adlar()).toEqual([...ILK, 'Stabilite'])
    expect(within(screen.getByRole('region', { name: 'Stabilite' })).getByText('Henüz alan yok.')).toBeTruthy()
    expect(within(screen.getByRole('navigation', { name: 'Bölümler' })).getByRole('button', { current: true }).textContent).toBe('Stabilite')
    expect(HTMLElement.prototype.scrollIntoView).toHaveBeenCalled()
    expect(degisiklik).toHaveBeenCalledTimes(1)
  })

  it('Bitti: yeniden adlandırma ve taşıma; vazgeçilirse bir şey değişmiyor', async () => {
    await kartiAc()
    await sec('Patent Bilgileri', 'Yeniden adlandır')
    expect((screen.getByRole('textbox', { name: 'Bölüm adı' }) as HTMLInputElement).value).toBe('Patent Bilgileri')
    await bas('Vazgeç')
    expect(degisiklik).not.toHaveBeenCalled()
    await sec('Patent Bilgileri', 'Yeniden adlandır')
    fireEvent.change(screen.getByRole('textbox', { name: 'Bölüm adı' }), { target: { value: 'Patentler' } })
    await bas('Kaydet')
    await sec('Patentler', 'Yukarı taşı')
    expect(adlar().slice(0, 4)).toEqual([ILK[0], ILK[1], 'Patentler', ILK[2]])
    await sec('Patentler', 'Aşağı taşı')
    expect(adlar().slice(0, 4)).toEqual([ILK[0], ILK[1], ILK[2], 'Patentler'])
  })

  it('Bitti: korunan bölümde "Sil", ilk bölümde "Yukarı taşı", son bölümde "Aşağı taşı" soluk', async () => {
    await kartiAc()
    const soluk = (bolum: string): string[] => {
      const m = menu(bolum).filter((x) => x.getAttribute('aria-disabled') === 'true').map((x) => x.textContent!)
      fireEvent.click(screen.getByRole('button', { name: `${bolum}: bölüm işlemleri` }))
      return m
    }
    expect(ILK.map(soluk)).toEqual([['Yukarı taşı', 'Sil'], ['Sil'], ['Sil'], [], ['Sil'], [], [], ['Aşağı taşı', 'Sil']])
    await sec(ILK[0], 'Sil')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Bitti: silmeden önce onay soruluyor ve kaç dolu alan ve satır silineceği yazıyor; onaysız silinmiyor', async () => {
    const k = kartVerisi()
    const f = (k.dosyalar.formulasyon.veri as BilgiDosyasiVerisi).bilgiBolumleri.formulasyon
    f.alanlar.uretim_yontemi.deger = 'Yaş granülasyon'
    f.tablolar.birim_formul.satirlar = { a: { madde: 'Laktoz' }, b: { madde: 'Nişasta' } }
    projeKarti.mockResolvedValue({ ...k, bolumler: kartBilgiBolumleri(Object.fromEntries(Object.entries(k.dosyalar).map(([d, x]) => [d, x.veri]))) })
    await kartiAc()
    await sec('Formülasyon ve Üretim', 'Sil')
    expect(within(pencere()).getByRole('heading').textContent).toBe('"Formülasyon ve Üretim" bölümü silinsin mi?')
    expect(within(pencere()).getByText('1 dolu alan ve 2 dolu satır silinecek. Silinen bilgi geçmişte durur.')).toBeTruthy()
    await bas('Vazgeç')
    expect(degisiklik).not.toHaveBeenCalled()
    expect(adlar()).toEqual(ILK)
    await sec('Formülasyon ve Üretim', 'Sil')
    await bas('Sil')
    expect(adlar()).toEqual(ILK.filter((a) => a !== 'Formülasyon ve Üretim'))
    await sec('Patent Bilgileri', 'Sil')
    expect(within(pencere()).getByText('İçinde girilmiş bilgi yok.')).toBeTruthy()
  })

  it('Bakımda "+ Bölüm ekle" ve bölüm menüleri görünmüyor; açık pencerenin onay düğmesi kapanıyor', async () => {
    await kartiAc()
    await sec('Patent Bilgileri', 'Sil')
    durum = { ...DURUM, bakim: 'açık' }
    await act(async () => durumDegisti())
    expect(dugme('Sil').disabled).toBe(true)
    expect(screen.queryByRole('button', { name: '+ Bölüm ekle' })).toBeNull()
    expect(screen.queryByRole('button', { name: /bölüm işlemleri/ })).toBeNull()
  })
})
