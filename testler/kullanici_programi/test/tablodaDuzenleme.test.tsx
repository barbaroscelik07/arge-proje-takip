// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ArgeKopru, CakismaSorusu, HucreIstegi, HucreSonucu, OzetSatiri, ProgramDurumu, ProjeOzeti } from '../../../kullanici_programi/src/kopru'
import { CIFT_TIKLAMA_MS } from '../../../kullanici_programi/src/renderer/src/TopluDegistirme'
import { Uygulama } from '../../../kullanici_programi/src/renderer/src/Uygulama'
import { degerOku, panoOku, panoYaz } from '../../../kullanici_programi/src/renderer/src/tabloPanosu'
import { usttekileriSuz, USTTE_KALMA_MS } from '../../../kullanici_programi/src/renderer/src/tabloAlanlari'

// F2-P11: Projeler tablosunda Excel benzeri kullanımın ekran tarafı; köprü taklit edilir, projeler uydurmadır.

const SUTUNLAR = ['Proje', 'Durum', 'Öncelik', 'Tür', 'Genel ilerleme', 'Milestone ilerleme', 'Formülasyon', 'Analitik', 'Hedef bitiş']
const DURUM: ProgramDurumu = { baglanti: 'hazır', bakim: 'kapalı', yerelDiskHatasi: null, guncellemeGerekiyor: false, bozukDosyaOlanProjeler: [], bekleyenProjeler: [], kaydediliyor: false, sonYenileme: null }

function ozet(i: number, ek: Partial<ProjeOzeti> = {}): OzetSatiri {
  return {
    kimlik: `P-000${i}`,
    cakismaVar: false,
    bozukDosyaVar: false,
    ozet: {
      urun_adi: `Ürün ${i}`,
      farmasotik_form: null,
      etkin_maddeler: [],
      durum: 'Devam ediyor',
      oncelik: i,
      proje_turu: 'Lansman',
      genel_ilerleme: { tamamlanan: 1, uygulanabilir: 4, yuzde: 25 },
      pm_ilerlemesi: { tamamlanan: 1, uygulanabilir: 16, yuzde: 6 },
      formulasyon_sorumlusu: 'Kişi F1',
      analitik_sorumlusu: 'Kişi A1',
      analist: null,
      hedef_bitis_tarihi: '2099-01-01',
      copte: null,
      ...ek
    } satisfies ProjeOzeti
  }
}

let ozetler: OzetSatiri[]
let durum: ProgramDurumu
let ozetlerDegisti: () => void
let durumDegisti: () => void
let hucreleriDegistir: ReturnType<typeof vi.fn<(istek: HucreIstegi) => Promise<HucreSonucu>>>
let cakismalar: ReturnType<typeof vi.fn<(kimlik: string) => Promise<CakismaSorusu[]>>>

beforeEach(() => {
  ozetler = [1, 2, 3, 4].map((i) => ozet(i))
  durum = DURUM
  hucreleriDegistir = vi.fn(async () => ({ cakisma: [], yazilmayan: [] }))
  cakismalar = vi.fn(async () => [])
  ;(window as unknown as { arge: Partial<ArgeKopru> }).arge = {
    ozetler: vi.fn(async () => ozetler),
    programDurumu: vi.fn(async () => durum),
    projeAyrintisi: vi.fn(async () => ({ etkinMaddeler: [], doz: null, farmasotikForm: null, baslangicTarihi: null, hedefBitisTarihi: null, oncelik: null, fazlar: null, siradakiAdimlar: null })),
    filtreSecenekleri: vi.fn(async () => ({ turler: ['Pasif', 'Lansman', 'Jenerik', 'Yeni Ürün'], kisiler: ['Kişi A1', 'Kaan Örnek', 'Deneme Kişi', 'Işıl Örnek'], roller: { formulasyon_sorumlusu: ['Kişi A1', 'Kaan Örnek'], analitik_sorumlusu: ['Kamer Deneme'], analist: ['Kaya Analist'] } })),
    hucreleriDegistir,
    cakismalar,
    ozetlerDegisti: (f) => ((ozetlerDegisti = f), () => undefined),
    durumDegisti: (f) => ((durumDegisti = f), () => undefined)
  }
})
afterEach(cleanup)

const bosta = (): Promise<void> => act(async () => undefined)
async function ac(): Promise<void> {
  render(<Uygulama />)
  await bosta()
}
const hucre = (satir: number, sutun: string): HTMLElement => {
  const s = within(screen.getByRole('grid', { name: 'Projeler' })).getAllByRole('row')[satir]
  return s.children[SUTUNLAR.indexOf(sutun)] as HTMLElement
}
const yazisi = (satir: number, sutun: string): string => hucre(satir, sutun).textContent!
// Hücreyi çift tıklamayla açar, yazar ve Enter ile bitirir.
async function duzenle(satir: number, sutun: string, metin: string): Promise<void> {
  fireEvent.mouseDown(hucre(satir, sutun))
  fireEvent.doubleClick(hucre(satir, sutun))
  const kutu = within(hucre(satir, sutun)).getByRole(sutun === 'Hedef bitiş' ? 'textbox' : 'combobox')
  fireEvent.change(kutu, { target: { value: metin } })
  fireEvent.keyDown(kutu, { key: 'Enter' })
  await bosta()
}
const istekler = (): HucreIstegi[] => hucreleriDegistir.mock.calls.map(([i]) => i)

describe('tabloda hücre düzenleme (F2-29)', () => {
  it('Bitti: altı sütunun her birinde yazılan değer kayda gidiyor ve özet yenilenmeden tabloda görünüyor', async () => {
    await ac()
    const beklenen: [string, string, string, unknown, unknown, string][] = [
      ['Durum', 'beklemede', 'durum', 'Devam ediyor', 'Beklemede', 'Beklemede'],
      ['Öncelik', 'Belirlenmedi', 'oncelik', 1, null, 'Belirlenmedi'],
      ['Tür', 'Ortak geliştirme', 'proje_turu', 'Lansman', 'Ortak geliştirme', 'Ortak geliştirme'],
      ['Formülasyon', 'Yeni Ad', 'formulasyon_sorumlusu', 'Kişi F1', 'Yeni Ad', 'Yeni Ad'],
      ['Analitik', '', 'analitik_sorumlusu', 'Kişi A1', null, '—'],
      ['Hedef bitiş', '15.03.2027', 'hedef_bitis_tarihi', '2099-01-01', '2027-03-15', '15.03.2027']
    ]
    for (const [sutun, metin, alan, gorulen, yeni, gorunen] of beklenen) {
      await duzenle(1, sutun, metin)
      expect(istekler().at(-1)).toEqual({ kimlik: 'P-0001', hucreler: [{ alan, gorulen, yeni }] })
      expect(yazisi(1, sutun)).toBe(gorunen)
    }
    expect(istekler()).toHaveLength(6)
    await duzenle(2, 'Öncelik', '5')
    expect(istekler().at(-1)!.hucreler).toEqual([{ alan: 'oncelik', gorulen: 2, yeni: 5 }]) // sayı olarak
  })

  it('Bitti (F2-51): sorumlu hücresinde "Ka" yazınca yalnızca o rolün kişileri öneriliyor; seçilen öneri yazılıyor; listede olmayan ad da yazılabiliyor', async () => {
    await ac()
    for (const [sutun, kisi] of [['Formülasyon', 'Kaan Örnek'], ['Analitik', 'Kamer Deneme']]) {
      fireEvent.doubleClick(hucre(1, sutun))
      fireEvent.change(within(hucre(1, sutun)).getByRole('combobox'), { target: { value: 'Ka' } })
      expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual([kisi])
      fireEvent.click(screen.getByRole('option'))
      await bosta()
      expect(istekler().at(-1)!.hucreler[0].yeni).toBe(kisi)
    }
    await duzenle(1, 'Analitik', 'Yeni Biri')
    expect(istekler().at(-1)!.hucreler[0].yeni).toBe('Yeni Biri')
  })

  it('Bitti: Proje ve iki ilerleme düzenlenmiyor; bakımda ve kapanışta hiçbir hücre düzenlenmiyor', async () => {
    await ac()
    const saltOkunur = (): string[] => SUTUNLAR.filter((s) => hucre(1, s).getAttribute('aria-readonly') === 'true')
    expect(saltOkunur()).toEqual(['Proje', 'Genel ilerleme', 'Milestone ilerleme'])
    for (const s of saltOkunur()) {
      fireEvent.doubleClick(hucre(1, s))
      fireEvent.keyDown(hucre(1, s), { key: 'x' })
      expect(within(hucre(1, s)).queryByRole('textbox') ?? within(hucre(1, s)).queryByRole('combobox')).toBeNull()
    }
    for (const d of [{ ...DURUM, bakim: 'açık' as const }, { ...DURUM, kaydediliyor: true }]) {
      durum = d
      durumDegisti()
      await bosta()
      expect(saltOkunur()).toEqual(SUTUNLAR)
      fireEvent.doubleClick(hucre(1, 'Durum'))
      expect(within(hucre(1, 'Durum')).queryByRole('combobox')).toBeNull()
    }
  })

  it('Listede olmayan durum ve geçersiz tarih yazılamıyor; değer değişmeden kapatılan hücre yazılmıyor', async () => {
    await ac()
    await duzenle(1, 'Durum', 'Bitti')
    expect(within(hucre(1, 'Durum')).getByRole('combobox').getAttribute('aria-invalid')).toBe('true')
    fireEvent.keyDown(within(hucre(1, 'Durum')).getByRole('combobox'), { key: 'Escape' })
    await duzenle(1, 'Hedef bitiş', '32.01.2027')
    fireEvent.keyDown(within(hucre(1, 'Hedef bitiş')).getByRole('textbox'), { key: 'Escape' })
    await duzenle(1, 'Durum', 'Devam ediyor')
    expect(hucreleriDegistir).not.toHaveBeenCalled()
  })

  it('Geçerli özeti olmayan projenin hücresi düzenlenmiyor; durumu girilmemiş projede görülen değer boş gönderiliyor', async () => {
    ozetler = [{ ...ozet(1), ozet: null }, ozet(2, { durum: null, oncelik: null })]
    await ac()
    fireEvent.doubleClick(hucre(1, 'Durum'))
    await bosta()
    expect(within(hucre(1, 'Durum')).queryByRole('combobox')).toBeNull()
    await duzenle(2, 'Durum', 'Tamamlandı')
    expect(istekler()).toEqual([{ kimlik: 'P-0002', hucreler: [{ alan: 'durum', gorulen: null, yeni: 'Tamamlandı' }] }])
  })

  it('Özet yenilenince özetteki değere geçiliyor; bu değer başkasınınsa o görünüyor', async () => {
    await ac()
    await duzenle(1, 'Durum', 'Beklemede')
    ozetler = [...ozetler] // kayıt özete henüz yansımadı
    ozetlerDegisti()
    await bosta()
    expect(yazisi(1, 'Durum')).toBe('Beklemede')
    ozetler = [ozet(1, { durum: 'Tamamlandı' }), ...ozetler.slice(1)]
    ozetlerDegisti()
    await bosta()
    expect(yazisi(1, 'Durum')).toBe('Tamamlandı')
  })

  it('Özete hiç yansımayan değer tabloda sonsuza dek kalmıyor; kaydı bekleyen projede kalıyor', () => {
    const u = { kimlik: 'P-0001', alan: 'durum' as const, taban: 'Devam ediyor', deger: 'Beklemede', zaman: 1000 }
    const sur = (yenileme: number, bekliyor: boolean): number => usttekileriSuz([u], ozetler, yenileme, () => bekliyor).length
    expect([sur(1000, false), sur(1000 + USTTE_KALMA_MS, false), sur(1000 + USTTE_KALMA_MS, true)]).toEqual([1, 0, 1])
  })

  it('Yazılamayan değer tablodan geri alınıyor; proje, sütun ve değerle uyarı şeridinde; sonraki işlemde uyarı kalkıyor', async () => {
    await ac()
    hucreleriDegistir.mockResolvedValueOnce({ cakisma: [], yazilmayan: [{ alan: 'hedef_bitis_tarihi', hata: 'DEGISTI' }] })
    await duzenle(1, 'Hedef bitiş', '15.03.2027')
    expect(yazisi(1, 'Hedef bitiş')).toBe('01.01.2099')
    expect(screen.getByRole('alert').querySelector('li')!.textContent).toBe('Ürün 1 · Hedef bitiş · 15.03.2027 (bu arada başkası değiştirdi)')
    hucreleriDegistir.mockRejectedValueOnce(new Error('x'))
    await duzenle(1, 'Durum', 'Beklemede')
    expect(screen.getByRole('alert').querySelector('li')!.textContent).toBe('Ürün 1 · Durum · Beklemede')
    await duzenle(1, 'Durum', 'Beklemede')
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('D12: Değeri başkası değiştirmişse çakışma penceresi bu ekranda, proje ve sütun adıyla açılıyor', async () => {
    const soru: CakismaSorusu = {
      kimlik: 'P-0001',
      bolum: 'genel',
      esas: 'genel_r3_aaaaaaaa.dat',
      dal: 'genel_r3_bbbbbbbb.dat',
      zamanlar: { esas: null, dal: null } as never,
      alanlar: [{ alan: 'bilgiBolumleri.genel.alanlar.hedef_bitis_tarihi.deger', esasDeger: '2027-05-01', dalDeger: '2027-03-15', gorunen: { ad: 'Genel Proje Bilgileri · Hedef bitiş tarihi', esas: '01.05.2027', dal: '15.03.2027' }, sizinTaraf: 'dal' }]
    }
    cakismalar.mockResolvedValueOnce([soru])
    await ac()
    hucreleriDegistir.mockResolvedValueOnce({ cakisma: ['hedef_bitis_tarihi'], yazilmayan: [] })
    await duzenle(1, 'Hedef bitiş', '15.03.2027')
    const pencere = screen.getByRole('dialog')
    expect(pencere.textContent).toContain('Ürün 1 · Hedef bitiş alanı')
    expect(within(pencere).getAllByRole('button').slice(0, 2).map((d) => d.textContent)).toEqual(['Sizin değeriniz15.03.2027', 'Diğer değer01.05.2027'])
    fireEvent.click(within(pencere).getByRole('button', { name: 'Sonra karar ver' }))
    await bosta()
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(yazisi(1, 'Hedef bitiş')).toBe('01.01.2099')
  })
})

// Fareyle sürükleyerek seçim.
function sec(r1: number, s1: string, r2 = r1, s2 = s1): void {
  fireEvent.mouseDown(hucre(r1, s1))
  if (r1 !== r2 || s1 !== s2) fireEvent.mouseEnter(hucre(r2, s2), { buttons: 1 })
  fireEvent.mouseUp(hucre(r2, s2))
}
const panoOlayi = (veri: Record<string, string>) => ({ clipboardData: { getData: (t: string) => veri[t] ?? '', setData: (t: string, m: string) => void (veri[t] = m) } })
// Chromium'da olay, odak bir giriş kutusunda değilse sayfanın gövdesine gelir (Electron'da denendi).
const panoHedefi = (): Element => (document.activeElement instanceof HTMLInputElement ? document.activeElement : document.body)
function kopyala(): string {
  const veri: Record<string, string> = {}
  fireEvent.copy(panoHedefi(), panoOlayi(veri))
  return veri['text/plain']
}
async function yapistir(metin: string): Promise<void> {
  fireEvent.paste(panoHedefi(), panoOlayi({ 'text/plain': metin }))
  await bosta()
}
const listelenen = (): string[] => [...(screen.queryByRole('alert')?.querySelectorAll('li') ?? [])].map((l) => l.textContent!)
const yazilanlar = (): unknown[] => istekler().map((i) => [i.kimlik, ...i.hucreler.map((h) => `${h.alan}=${h.yeni}`)])

describe('kopyala ve yapıştır (F2-30)', () => {
  it('Bitti: 2×3 hücre doğru yerlere yazılıyor; her proje ayrı istek; değişmeyen hücre gönderilmiyor', async () => {
    await ac()
    sec(2, 'Formülasyon')
    await yapistir('Ad 1\tAd 2\t01.02.2027\r\nAd 3\tKişi A1\t3.4.2028\r\n')
    expect(yazilanlar()).toEqual([
      ['P-0002', 'formulasyon_sorumlusu=Ad 1', 'analitik_sorumlusu=Ad 2', 'hedef_bitis_tarihi=2027-02-01'],
      ['P-0003', 'formulasyon_sorumlusu=Ad 3', 'hedef_bitis_tarihi=2028-04-03']
    ])
    expect(screen.queryByRole('dialog')).toBeNull() // durum ve öncelik değişmiyor
    expect([yazisi(2, 'Formülasyon'), yazisi(3, 'Hedef bitiş'), yazisi(1, 'Formülasyon'), yazisi(4, 'Formülasyon')]).toEqual(['Ad 1', '03.04.2028', 'Kişi F1', 'Kişi F1'])
    expect(listelenen()).toEqual([])
  })

  it('Kopyalanan aralık görünen yazılarla, Excel biçiminde; tablonun içine yapıştırılınca aynı değerler', async () => {
    ozetler = [ozet(1, { oncelik: null, hedef_bitis_tarihi: null }), ozet(2)]
    await ac()
    sec(1, 'Proje', 2, 'Hedef bitiş')
    expect(panoOku(kopyala())).toEqual([
      ['Ürün 1', 'Devam ediyor', 'Belirlenmedi', 'Lansman', '%25', '1/16', 'Kişi F1', 'Kişi A1', ''],
      ['Ürün 2', 'Devam ediyor', '2', 'Lansman', '%25', '1/16', 'Kişi F1', 'Kişi A1', '01.01.2099']
    ])
    sec(1, 'Öncelik', 1, 'Hedef bitiş')
    const metin = kopyala()
    sec(2, 'Öncelik')
    await yapistir(metin)
    expect(yazilanlar()).toEqual([['P-0002', 'oncelik=null', 'hedef_bitis_tarihi=null']])
    expect(listelenen()).toEqual([]) // salt okunur sütunlardaki yazılar aynıydı
  })

  it('Bitti: uygun olmayan değer yazılmıyor ve proje, sütun, değerle listeleniyor; uygun olanlar yazılıyor', async () => {
    ozetler = [...ozetler.slice(0, 3), { ...ozet(4), ozet: null }]
    await ac()
    sec(3, 'Durum')
    await yapistir('Bitti\t9\tortak\t%50\nbeklemede\t1\tpasif\nTamamlandı')
    expect(yazilanlar()).toEqual([['P-0003', 'proje_turu=ortak']])
    expect(listelenen()).toEqual([
      'Ürün 3 · Durum · Bitti (uygun değer değil)',
      'Ürün 3 · Öncelik · 9 (uygun değer değil)',
      'Ürün 3 · Genel ilerleme · %50 (salt okunur sütun)',
      'P-0004 · Durum · beklemede (proje okunamadı)',
      'P-0004 · Öncelik · 1 (proje okunamadı)',
      'P-0004 · Tür · pasif (proje okunamadı)',
      '— · Durum · Tamamlandı (tablonun dışında)'
    ])
  })

  it('Bitti: iki projenin durumunu değiştiren yapıştırma onay istiyor; Vazgeç denince hiçbir şey değişmiyor, onaylanınca hepsi yazılıyor', async () => {
    await ac()
    const metin = 'Beklemede\t7\r\nTamamlandı\t3\r\nDevam ediyor\t3'
    sec(1, 'Durum')
    await yapistir(metin)
    const pencere = screen.getByRole('dialog')
    expect(pencere.textContent).toContain('2 projede değişecek sütunlar: Durum, Öncelik.') // üçüncü proje zaten öyle
    fireEvent.click(within(pencere).getByRole('button', { name: 'Vazgeç' }))
    await bosta()
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    expect([yazisi(1, 'Durum'), yazisi(2, 'Durum'), listelenen()]).toEqual(['Devam ediyor', 'Devam ediyor', []])
    sec(1, 'Durum') // jsdom'da pencere kapanınca odak hücreye dönmez
    await yapistir(metin)
    fireEvent.click(screen.getByRole('button', { name: '2 projeyi değiştir' }))
    await bosta()
    expect(yazilanlar()).toEqual([
      ['P-0001', 'durum=Beklemede'],
      ['P-0002', 'durum=Tamamlandı', 'oncelik=3']
    ])
    expect(listelenen()).toEqual(['Ürün 1 · Öncelik · 7 (uygun değer değil)'])
  })

  it('Tek projenin durumu değişiyorsa onay yok; tek değer seçili bütün hücrelere yazılıyor', async () => {
    await ac()
    sec(1, 'Durum')
    await yapistir('Beklemede\nDevam ediyor')
    expect(yazilanlar()).toEqual([['P-0001', 'durum=Beklemede']])
    sec(2, 'Formülasyon', 3, 'Analitik')
    await yapistir('kaan örnek')
    expect(yazilanlar().slice(1)).toEqual([
      ['P-0002', 'formulasyon_sorumlusu=Kaan Örnek', 'analitik_sorumlusu=Kaan Örnek'],
      ['P-0003', 'formulasyon_sorumlusu=Kaan Örnek', 'analitik_sorumlusu=Kaan Örnek']
    ])
  })

  it('Sıralama değişince ekranda seçili görünen hücreye yapıştırılıyor; arama kutusuna yapıştırma tabloyu değiştirmiyor', async () => {
    await ac()
    sec(1, 'Formülasyon')
    fireEvent.click(screen.getByRole('button', { name: 'Öncelik' }))
    fireEvent.click(screen.getByRole('button', { name: /Öncelik/ }))
    expect(yazisi(4, 'Proje')).toBe('Ürün 1')
    hucre(4, 'Formülasyon').focus()
    await yapistir('Ad 1')
    expect(yazilanlar()).toEqual([['P-0001', 'formulasyon_sorumlusu=Ad 1']])
    screen.getByRole('searchbox', { name: 'Ara' }).focus()
    await yapistir('Ad 2')
    fireEvent.doubleClick(hucre(4, 'Tür'))
    await yapistir('Ad 3') // düzenleme kutusuna
    expect(hucreleriDegistir).toHaveBeenCalledTimes(1)
  })

  it('Bakımda ve kapanışta yapıştırılamıyor, kopyalanabiliyor; onay penceresi açıkken bakım başlarsa onaylanamıyor', async () => {
    await ac()
    sec(1, 'Durum')
    await yapistir('Beklemede\nBeklemede')
    durum = { ...DURUM, bakim: 'açık' }
    durumDegisti()
    await bosta()
    expect((screen.getByRole('button', { name: '2 projeyi değiştir' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Vazgeç' }))
    sec(1, 'Durum')
    await yapistir('Beklemede')
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    expect(kopyala()).toBe('Devam ediyor')
  })

  it('Pano biçimi: sekme, satır sonu ve tırnak içeren hücreler; Excel ve düz metin satır sonları', () => {
    const h = [['a\tb', 'c "d"', ''], ['"x"', 'iki\r\nsatır', ' son ']]
    expect(panoOku(panoYaz(h))).toEqual(h)
    expect(panoOku('a\tb\r\nc\td\r\n')).toEqual([['a', 'b'], ['c', 'd']])
    expect(panoOku('a\n\nb')).toEqual([['a'], [''], ['b']])
    expect(panoOku('"A" Projesi\t"yarım')).toEqual([['"A" Projesi', '"yarım']])
    expect(panoOku('a\t')).toEqual([['a', '']])
    const s = { turler: ['Yeni Ürün'], kisiler: ['Işıl Örnek'], roller: { formulasyon_sorumlusu: [], analitik_sorumlusu: [], analist: [] } }
    expect([degerOku('formulasyon_sorumlusu', 'ışıl örnek', s), degerOku('proje_turu', 'yeni\nürün', s), degerOku('oncelik', '', s), degerOku('durum', '', s), degerOku('hedef_bitis_tarihi', '2027-01-01', s)]).toEqual(['Işıl Örnek', 'Yeni Ürün', null, undefined, undefined])
  })
})

const topluSatir = (): HTMLElement | null => screen.queryByRole('region', { name: 'Toplu değiştirme' })
const topluAcilsin = async (): Promise<HTMLElement> => screen.findByRole('region', { name: 'Toplu değiştirme' }, { timeout: 2000 })
async function topluSec(alan: string, deger: string): Promise<void> {
  const satir = topluSatir()!
  fireEvent.click(within(satir).getByRole('button', { name: new RegExp(`^${alan}`) }))
  fireEvent.click(within(satir).getByRole('option', { name: deger }))
  await bosta()
}
async function pencerede(dugme: string): Promise<void> {
  fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: dugme }))
  await bosta()
}

describe('toplu değiştirme (F2-31)', () => {
  it('Durum ve Öncelik en az iki proje seçilince görünüyor, tek projede yalnızca "Çöp kutusuna taşı" kalıyor (F3-24); fare basılıyken ve hemen ardından kaymıyor', async () => {
    await ac()
    sec(1, 'Proje')
    expect(topluSatir()).toBeNull()
    fireEvent.mouseDown(hucre(1, 'Proje'))
    fireEvent.mouseEnter(hucre(3, 'Proje'), { buttons: 1 })
    await act(() => new Promise((r) => setTimeout(r, CIFT_TIKLAMA_MS + 50)))
    expect(topluSatir()).toBeNull() // seçim sürüyor
    fireEvent.mouseUp(hucre(3, 'Proje'))
    expect((await topluAcilsin()).textContent).toContain('3 proje seçili')
    fireEvent.mouseDown(hucre(4, 'Proje'), { ctrlKey: true })
    fireEvent.mouseUp(hucre(4, 'Proje'))
    expect(topluSatir()!.textContent).toContain('4 proje seçili')
    expect(topluSatir()!.textContent).toContain('Durum')
    sec(2, 'Proje')
    expect(topluSatir()!.textContent).toContain('Durum') // çift tıklama sürüyor olabilir
    await waitFor(() => expect(topluSatir()!.textContent).toBe('1 proje seçiliÇöp kutusuna taşı'), { timeout: 2000 })
  })

  it('Bitti: onaydan önce ve Vazgeç denince değişmiyor; onaydan sonra seçilenlerin hepsi değişiyor; zaten o değerde olan sayılmıyor', async () => {
    ozetler = [ozet(1), ozet(2, { durum: 'Beklemede' }), ozet(3), ozet(4)]
    await ac()
    sec(1, 'Proje', 4, 'Proje')
    await topluAcilsin()
    await topluSec('Durum', 'Beklemede')
    expect(screen.getByRole('dialog').textContent).toContain('3 projenin durumu Beklemede olacak.')
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    await pencerede('Vazgeç')
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    expect(yazisi(1, 'Durum')).toBe('Devam ediyor')
    await topluSec('Durum', 'Beklemede')
    await pencerede('3 projeyi değiştir')
    expect(yazilanlar()).toEqual([['P-0001', 'durum=Beklemede'], ['P-0003', 'durum=Beklemede'], ['P-0004', 'durum=Beklemede']])
    expect([1, 2, 3, 4].map((i) => yazisi(i, 'Durum'))).toEqual(Array(4).fill('Beklemede'))
    expect(within(topluSatir()!).getByRole('button', { name: /^Durum/ }).textContent).toBe('Beklemede') // ortak değer
    expect(within(topluSatir()!).getByRole('button', { name: /^Öncelik/ }).textContent).toBe('—') // değerler farklı
  })

  it('Tek proje değişecekse de onay isteniyor; hiçbiri değişmeyecekse pencere yok; öncelik Belirlenmedi yapılabiliyor', async () => {
    ozetler = [ozet(1, { oncelik: 5 }), ozet(2, { oncelik: null }), { ...ozet(3), ozet: null }]
    await ac()
    sec(1, 'Proje', 3, 'Proje')
    await topluAcilsin()
    await topluSec('Durum', 'Devam ediyor')
    expect(screen.queryByRole('dialog')).toBeNull()
    await topluSec('Öncelik', 'Belirlenmedi')
    expect(screen.getByRole('dialog').textContent).toContain('1 projenin önceliği Belirlenmedi olacak.')
    await pencerede('1 projeyi değiştir')
    expect(yazilanlar()).toEqual([['P-0001', 'oncelik=null']])
    expect(listelenen()).toEqual(['P-0003 · Öncelik · Belirlenmedi (proje okunamadı)'])
  })

  it('Aramanın gizlediği seçili proje değiştirilmiyor; bakımda satır yok', async () => {
    await ac()
    sec(1, 'Proje', 3, 'Proje')
    await topluAcilsin()
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'Ürün 2' } })
    await waitFor(() => expect(topluSatir()!.textContent).toBe('1 proje seçiliÇöp kutusuna taşı'), { timeout: 2000 }) // yalnızca görünen
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: 'yok böyle' } })
    await waitFor(() => expect(topluSatir()).toBeNull(), { timeout: 2000 })
    fireEvent.change(screen.getByRole('searchbox', { name: 'Ara' }), { target: { value: '' } })
    await topluAcilsin()
    durum = { ...DURUM, bakim: 'açık' }
    durumDegisti()
    await bosta()
    expect(topluSatir()).toBeNull()
  })
})

async function geriAl(hedef: Element = document.body): Promise<void> {
  fireEvent.keyDown(hedef, { key: 'z', ctrlKey: true })
  await bosta()
}
const gonderilen = (): unknown[] => istekler().map((i) => [i.kimlik, ...i.hucreler.map((h) => `${h.alan}: ${h.gorulen} → ${h.yeni}`)])

describe('geri alma (F2-32)', () => {
  it('Bitti: kendi değişikliği geri alınıyor; işlemler sondan başa; geçmiş bitince hiçbir şey yazılmıyor', async () => {
    await ac()
    await duzenle(1, 'Durum', 'Beklemede')
    await duzenle(2, 'Analitik', 'Yeni Ad')
    hucreleriDegistir.mockClear()
    await geriAl()
    await geriAl()
    await geriAl()
    expect(gonderilen()).toEqual([['P-0002', 'analitik_sorumlusu: Yeni Ad → Kişi A1'], ['P-0001', 'durum: Beklemede → Devam ediyor']])
    expect([yazisi(1, 'Durum'), yazisi(2, 'Analitik')]).toEqual(['Devam ediyor', 'Kişi A1'])
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Bitti: 3 projelik toplu değişiklik tek Ctrl+Z ve onayla geri dönüyor; Vazgeç denince değişmiyor, sonra yine geri alınabiliyor', async () => {
    await ac()
    sec(1, 'Proje', 3, 'Proje')
    await topluAcilsin()
    await topluSec('Öncelik', '5')
    await pencerede('3 projeyi değiştir')
    hucreleriDegistir.mockClear()
    await geriAl()
    expect(screen.getByRole('dialog').textContent).toContain('3 projede eski değerine dönecek sütunlar: Öncelik.')
    await geriAl() // pencere açıkken yok sayılır
    await pencerede('Vazgeç')
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    await geriAl()
    await pencerede('3 projeyi değiştir')
    expect(gonderilen()).toEqual([1, 2, 3].map((i) => [`P-000${i}`, `oncelik: 5 → ${i}`]))
    hucreleriDegistir.mockClear()
    await geriAl()
    expect(hucreleriDegistir).not.toHaveBeenCalled()
  })

  it('Yapıştırma tek işlem; yalnızca öteki sütunlar dönüyorsa onay yok; yazılamayan hücre geri alınmıyor', async () => {
    await ac()
    hucreleriDegistir.mockResolvedValueOnce({ cakisma: [], yazilmayan: [{ alan: 'formulasyon_sorumlusu', hata: 'DEGISTI' }] })
    sec(1, 'Formülasyon')
    await yapistir('A\tB\nC\tD')
    hucreleriDegistir.mockClear()
    await geriAl()
    expect(gonderilen()).toEqual([
      ['P-0001', 'analitik_sorumlusu: B → Kişi A1'],
      ['P-0002', 'formulasyon_sorumlusu: C → Kişi F1', 'analitik_sorumlusu: D → Kişi A1']
    ])
  })

  it('Bitti (D12): başkasının sonradan yazdığı değer sessizce ezilmiyor: istek görülen değer olarak kendi yazdığını taşıyor, çakışma sorusu açılıyor', async () => {
    await ac()
    await duzenle(1, 'Durum', 'Beklemede')
    ozetler = [ozet(1, { durum: 'Tamamlandı' }), ...ozetler.slice(1)]
    ozetlerDegisti()
    await bosta()
    hucreleriDegistir.mockResolvedValueOnce({ cakisma: ['durum'], yazilmayan: [] })
    await geriAl()
    expect(gonderilen().at(-1)).toEqual(['P-0001', 'durum: Beklemede → Devam ediyor'])
    expect(cakismalar).toHaveBeenCalledWith('P-0001')
    expect(yazisi(1, 'Durum')).toBe('Tamamlandı')
  })

  it('Zaten eski değerine dönmüş işlem atlanıyor; giriş kutusunda, bakımda ve Ctrl+Shift+Z ile geri alınmıyor', async () => {
    await ac()
    await duzenle(2, 'Tür', 'Pasif')
    await duzenle(1, 'Durum', 'Beklemede')
    ozetler = [ozet(1, { durum: 'Beklemede' }), ...ozetler.slice(1)]
    ozetlerDegisti()
    await bosta()
    ozetler = [ozet(1), ...ozetler.slice(1)] // başkası eski değere döndürdü
    ozetlerDegisti()
    await bosta()
    hucreleriDegistir.mockClear()
    await geriAl(screen.getByRole('searchbox', { name: 'Ara' }))
    fireEvent.keyDown(document.body, { key: 'Z', ctrlKey: true, shiftKey: true })
    durum = { ...DURUM, bakim: 'açık' }
    durumDegisti()
    await bosta()
    await geriAl()
    expect(hucreleriDegistir).not.toHaveBeenCalled()
    durum = DURUM
    durumDegisti()
    await bosta()
    await geriAl()
    expect(gonderilen()).toEqual([['P-0002', 'proje_turu: Pasif → Lansman']])
  })
})
