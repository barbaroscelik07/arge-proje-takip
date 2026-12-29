// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { useEffect, useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bolumuOku, KART_DOSYALARI, kayitYaz, milestoneTanimiKur, VERI_SEMA_SURUMU } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import type { ArgeKopru, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { OzetOkuyucu } from '../../../kullanici_programi/src/main/ozetOkuyucu'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import { ProjeKarti } from '../../../kullanici_programi/src/renderer/src/ProjeKarti'
import { RAPORSUZ } from './yardimci/kart'
import { kisiListesiYaz } from './yardimci/kisiler'

// F2-52: Proje kartının açılışı yavaş ağda (WebDAV taklidi). Ana süreç işlevleri ve ekran gerçektir; proje uydurmadır.
const P = 'P-0001'
let tmp: string
let ag: string
let A: VeriOrtami // kartı açan bilgisayar
let B: VeriOrtami // öteki bilgisayar
let arge: ArgeKopru
let otoA: OtomatikKayit

// Program açılmış gibi: bellekte önceki oturumdan bir şey kalmaz.
function programiAc(): void {
  sonKayitlariUnut()
  oturumdaYazilanlariUnut()
  A = { ...A }
  otoA = new OtomatikKayit({ ...izlenenKayit(A), gecikme: 10, yenidenDeneme: 10 })
  arge = veriIsleyicileri(A, new OzetOkuyucu(A), undefined, otoA) as unknown as ArgeKopru
  ;(window as unknown as { arge: ArgeKopru }).arge = arge
}
beforeEach(async () => {
  tmp = mkdtempSync(join(tmpdir(), 'arge-acilis-'))
  ag = join(tmp, 'ag')
  mkdirSync(ag)
  ;[A, B] = ['A', 'B'].map((ad) => ({ agYolu: ag, yerelKok: join(tmp, ad) }))
  programiAc()
  await yeniProje(B, 'Deneme Ürün')
  webdav.kur(ag)
})
afterEach(async () => {
  cleanup()
  webdav.ayar.okumaMs = 0
  await new Promise((r) => setTimeout(r, 50))
  webdav.kapat()
  rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
})

const deger = (k: ProjeKartiVerisi, alan: string): unknown => k.bolumler[0].alanlar.find((a) => a.kimlik === alan)!.deger
const oku = async (o: VeriOrtami): Promise<ProjeKartiVerisi> => (await projeKartiniGetir(o, P)) as ProjeKartiVerisi
const hizli = async (): Promise<ProjeKartiVerisi> => (await arge.projeKarti(P, true)) as ProjeKartiVerisi
async function yaz(o: VeriOrtami, alan: string, yeni: string, bolum = 'genel', kimlik = P): Promise<void> {
  const oto = new OtomatikKayit({ ...izlenenKayit(o), gecikme: 1, yenidenDeneme: 10 })
  expect(bilgiDegistir(oto, { kimlik, dosyalar: ((await projeKartiniGetir(o, kimlik)) as ProjeKartiVerisi).dosyalar, islem: { tur: 'deger', bolum, alan, deger: yeni } }).durum).toBe('alındı')
  await vi.waitFor(() => expect(oto.bekleyenDegisiklikVar()).toBe(false))
}
const projedekiler = (): string[] => webdav.islemler.filter((x) => x.yol.startsWith(`projeler/${P}`)).map((x) => `${x.islem} ${x.yol.split('/')[2]?.replace(/_r.*/, '') ?? ''}`.trim())

describe('kartın ilk okuması (F2-52)', () => {
  it('Yerel kopya yoksa: proje klasörünün tek listesi ve kartın dosyaları birlikte okunuyor; geçmiş beklenmiyor', async () => {
    await yaz(B, 'doz', '10 mg') // geçmiş dosyası da var
    webdav.kur(ag, { okumaMs: 60 })
    const t = performance.now()
    const k = await hizli()
    const sure = performance.now() - t
    expect(k).toMatchObject({ ilk: true, okunamayanVar: false, ust: { urunAdi: 'Deneme Ürün' } })
    expect(deger(k, 'doz')).toBe('10 mg')
    const p = projedekiler()
    expect(p.filter((x) => x === 'readdir')).toHaveLength(1)
    expect(new Set(p.filter((x) => x.startsWith('readFile')))).toEqual(new Set(KART_DOSYALARI.map((d) => `readFile ${d}`)))
    expect(sure).toBeLessThan(60 * 8) // birbirini bekleseydi en az 12 okuma süresi
  })

  it('Bitti: ikinci açılış (program yeniden açılınca da) ağı hiç beklemiyor; Milestone tanımı da yerel kopyadan', async () => {
    await oku(A)
    await vi.waitFor(() => expect(readdirSync(join(A.yerelKok, 'yerel_kopya', 'projeler', P)).length).toBeGreaterThan(9))
    programiAc()
    webdav.kur(ag, { okumaMs: 5000 })
    const k = await hizli()
    expect(webdav.islemler).toEqual([])
    expect(k).toMatchObject({ ilk: true, ust: { urunAdi: 'Deneme Ürün', pmIlerlemesi: { uygulanabilir: 16 } } })
  })

  it('Ağda kayıtlı Milestone tanımı ilk okumada yerele kopyalanıyor', async () => {
    await milestoneTanimiKur(ag)
    const { milestone } = await oku(A)
    await vi.waitFor(() => expect(readdirSync(join(A.yerelKok, 'yerel_kopya', 'sistem'))).toEqual(readdirSync(join(ag, 'sistem')).filter((a) => a.startsWith('milestone_'))))
    programiAc()
    webdav.kur(ag, { hata: () => 'EIO' })
    expect((await hizli()).milestone).toEqual(milestone)
  })

  it.each(['eksik', 'yarım'])('Yerel kopya %s ise ağdan okunuyor', async (hal) => {
    await oku(A)
    const yerel = join(A.yerelKok, 'yerel_kopya', 'projeler', P)
    const tedarik = join(yerel, readdirSync(yerel).find((a) => a.startsWith('tedarik_'))!)
    if (hal === 'eksik') rmSync(tedarik)
    else writeFileSync(tedarik, '{"sema"')
    webdav.kur(ag)
    expect(await hizli()).toMatchObject({ okunamayanVar: false, ust: { urunAdi: 'Deneme Ürün' } })
    expect(projedekiler()).toEqual(['readdir', 'readFile tedarik'])
  })

  it('Okuma sürerken ağ koparsa yeni dosya bozuk sayılmıyor; kart yerel kopyadan', async () => {
    await oku(A)
    await yaz(B, 'doz', '10 mg')
    let koptu = false
    webdav.kur(ag, { hata: (i) => ((koptu ||= i === 'readFile'), koptu ? 'EIO' : null) })
    const p = await arge.projeOku(P)
    expect(p).toMatchObject({ yereldenOkundu: true, okunamayanBolumler: [] })
    expect(Object.values(p.bolumler).some((b) => b.bozukDosyaVar)).toBe(false)
  })

  it('Kullanıcının ağa henüz yazılmamış değeri ilk gösterimde de var', async () => {
    const k = await oku(A)
    expect(bilgiDegistir(otoA, { kimlik: P, dosyalar: k.dosyalar, islem: { tur: 'deger', bolum: 'genel', alan: 'doz', deger: '30 mg' } }).durum).toBe('alındı')
    expect(deger(await hizli(), 'doz')).toBe('30 mg')
    await vi.waitFor(() => expect(otoA.bekleyenDegisiklikVar()).toBe(false))
    expect(deger(await hizli(), 'doz')).toBe('30 mg')
  })
})

// D13: Eski yerel kopya ekrandayken değişiklik yapılıyor; öteki bilgisayar o sırada başka alanı değiştirmiş.
describe('eski yerel kopyadan yapılan değişikliğin yazılması (F2-52, D13)', { timeout: 20_000 }, () => {
  let izleyici: ProgramDurumuIzleyici
  let oto: OtomatikKayit
  let kart: ProjeKartiVerisi
  const kodYaz = (deger: string): void => {
    const s = bilgiDegistir(oto, { kimlik: P, dosyalar: structuredClone(kart.dosyalar), islem: { tur: 'deger', bolum: 'genel', alan: 'proje_kodu', deger } })
    if (s.durum !== 'alındı') throw new Error(s.hata)
    kart = { ...kart, dosyalar: s.dosyalar }
  }
  const bakim = (n: number, dayanak: string[]): Promise<string> => kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: '2026-12-24T10:00:00.000Z', veri: { acik: n === 1 }, degisenAlanlar: [] })
  // Öteki bilgisayarın gördüğü son hal; çakışma sorusu yok.
  const son = async (kod: string): Promise<void> => {
    webdav.kur(ag)
    await vi.waitFor(async () => {
      expect(await cakismalariGetir(A, P)).toEqual([])
      const k = await oku(B)
      expect([deger(k, 'proje_kodu'), deger(k, 'doz')]).toEqual([kod, '10 mg'])
    }, { timeout: 8000, interval: 100 })
  }

  beforeEach(async () => {
    await yaz(B, 'proje_kodu', 'PRJ-0')
    await oku(A)
    await vi.waitFor(() => expect(readdirSync(join(A.yerelKok, 'yerel_kopya', 'projeler', P)).length).toBeGreaterThan(9))
    await yaz(B, 'doz', '10 mg')
    programiAc()
    izleyici = new ProgramDurumuIzleyici(A, 'hazır')
    oto = new OtomatikKayit({ ...izlenenKayit(A, izleyici), gecikme: 10, yenidenDeneme: 30 })
    webdav.kur(ag, { okumaMs: 40, yazmaMs: 40 })
    kart = await hizli()
    expect([deger(kart, 'proje_kodu'), deger(kart, 'doz')]).toEqual(['PRJ-0', null]) // ekranda eski yerel kopya
  })

  it.each([0, 30, 120])('Değişiklikten %i ms sonra program kapanıyor: iki bilgisayarın değeri de duruyor', async (ms) => {
    kodYaz('PRJ-1')
    await new Promise((r) => setTimeout(r, ms))
    await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: oto, ortam: A } satisfies Kurulum), A.yerelKok, 5000)
    programiAc()
    await new ProgramDurumuIzleyici(A, 'hazır').denetle() // yeniden açılınca bekleyenler gönderilir
    await son('PRJ-1')
  })

  it('Bakım açılıyor, bitince iki bilgisayarın değeri de duruyor; bakımda ağa yazılmıyor', async () => {
    const dosyalar = (): string[] => readdirSync(join(ag, 'projeler', P)).sort()
    const acik = await bakim(1, [])
    const once = dosyalar()
    kodYaz('PRJ-1')
    await new Promise((r) => setTimeout(r, 300))
    expect(dosyalar()).toEqual(once)
    expect(oto.bekleyenDegisiklikVar()).toBe(true)
    await bakim(2, [acik])
    await izleyici.denetle()
    await vi.waitFor(() => expect(oto.bekleyenDegisiklikVar()).toBe(false), { timeout: 8000 })
    await son('PRJ-1')
  })

  it.each([0, 60, 600])('Değer %i ms sonra eski haline döndürülüyor: eski değer kalıyor, öteki bilgisayarın değeri ezilmiyor', async (ms) => {
    kodYaz('PRJ-1')
    await new Promise((r) => setTimeout(r, ms))
    kodYaz('PRJ-0')
    await vi.waitFor(() => expect(oto.bekleyenDegisiklikVar()).toBe(false), { timeout: 8000 })
    await son('PRJ-0')
  })
})

describe('kartın ekranda açılışı, yavaş ağ (F2-52)', () => {
  // Rol araması bu kadar büyük ekranda yavaştır ve yoklama sırasında programı durdurur; alan adıyla bulunur.
  const alan = (ad: string): HTMLElement => {
    const b = [...document.querySelectorAll<HTMLElement>('button[aria-labelledby]')].find((x) => document.getElementById(x.getAttribute('aria-labelledby')!.split(' ')[0])?.textContent === ad)
    if (b === undefined) throw new Error(`${ad} alanı yok`)
    return b
  }
  // Programda kart 15 saniyede bir yenilenir; burada 2,5 saniyede bir.
  function Kart() {
    const [surum, setSurum] = useState(0)
    useEffect(() => {
      const z = setInterval(() => setSurum((n) => n + 1), 2500)
      return () => clearInterval(z)
    }, [])
    return <ProjeKarti kimlik={P} ad={P} surum={surum} duzenlemeAcik onProjeler={() => undefined} onCopeTasi={() => undefined} onGeriYukle={() => undefined} raporlar={RAPORSUZ} />
  }
  const goster = (): void => void render(<Kart />)
  const kutu = (ad: string): HTMLInputElement => screen.getByRole('textbox', { name: ad })

  beforeEach(async () => {
    await oku(A) // bu bilgisayarda yerel kopya var
    await yaz(B, 'doz', '10 mg') // sonra öteki bilgisayar değiştirdi
    programiAc()
    webdav.kur(ag, { okumaMs: 200 })
  })

  it('Yerel kopya hemen görünüyor, öteki bilgisayarın yeni kaydı arkadan ekrana geliyor', async () => {
    goster()
    expect(screen.getByText('Proje okunuyor…')).toBeTruthy()
    expect((await screen.findByRole('heading', { level: 1, name: /Deneme Ürün/ }, { timeout: 250 })).textContent).toBe('Deneme Ürün')
    expect(alan('Doz').textContent).toBe('—')
    await vi.waitFor(() => expect(alan('Doz').textContent).toBe('10 mg'), { timeout: 8000, interval: 200 })
    expect(screen.queryByRole('dialog')).toBeNull()
  }, 15_000)

  it('Bitti: o sırada kutuya yazılmakta olan değer arkadan gelen veriyle ezilmiyor', async () => {
    goster()
    fireEvent.click(await vi.waitFor(() => alan('Proje kodu'), { timeout: 250 }))
    fireEvent.change(kutu('Proje kodu'), { target: { value: 'PRJ' } })
    await vi.waitFor(() => expect(alan('Doz').textContent).toBe('10 mg'), { timeout: 8000, interval: 200 })
    expect(kutu('Proje kodu').value).toBe('PRJ')
    fireEvent.change(kutu('Proje kodu'), { target: { value: 'PRJ-1' } })
    fireEvent.keyDown(kutu('Proje kodu'), { key: 'Enter' })
    await vi.waitFor(() => expect(alan('Proje kodu').textContent).toBe('PRJ-1'))
    expect(alan('Doz').textContent).toBe('10 mg')
  }, 15_000)

  it('Ağdaki hali gelmeden kaydedilen değer korunuyor; öteki bilgisayarın başka alandaki değeriyle sorusuz birleşiyor', async () => {
    goster()
    fireEvent.click(await vi.waitFor(() => alan('Proje kodu'), { timeout: 250 }))
    fireEvent.change(kutu('Proje kodu'), { target: { value: 'PRJ-1' } })
    fireEvent.keyDown(kutu('Proje kodu'), { key: 'Enter' })
    await act(async () => undefined)
    expect(alan('Doz').textContent).toBe('—') // ağ henüz yanıtlamadı
    const gorulen = new Set<string>()
    await vi.waitFor(() => {
      gorulen.add(alan('Proje kodu').textContent!)
      expect(alan('Doz').textContent).toBe('10 mg')
    }, { timeout: 20_000, interval: 250 })
    expect([...gorulen]).toEqual(['PRJ-1'])
    expect(screen.queryByRole('dialog')).toBeNull()
    const s = await bolumuOku(join(ag, 'projeler', P), 'genel')
    expect(JSON.stringify(s.esas!.kayit.veri)).toMatch(/PRJ-1/)
    expect(JSON.stringify(s.esas!.kayit.veri)).toMatch(/10 mg/)
  }, 30_000)

  it('Aynı alan iki bilgisayarda değiştiyse değer ezilmiyor, çakışma sorusu çıkıyor', async () => {
    goster()
    fireEvent.click(await vi.waitFor(() => alan('Doz'), { timeout: 250 }))
    fireEvent.change(kutu('Doz'), { target: { value: '20 mg' } })
    fireEvent.keyDown(kutu('Doz'), { key: 'Enter' })
    const soru = await vi.waitFor(() => document.querySelector('dialog') ?? Promise.reject(new Error('soru yok')), { timeout: 20_000, interval: 100 })
    expect(soru.textContent).toContain('10 mg')
    expect(soru.textContent).toContain('20 mg')
  }, 30_000)
})

describe('sorumlu önerileri role göre (F2-51)', () => {
  it('Bitti: rollerin önerileri ayrı; projede yazılmış analist öneriliyor, listede başka rolü olan kişi analistte önerilmiyor', async () => {
    const okuyucu = new OzetOkuyucu(A)
    await kisiListesiYaz(ag)
    await yaz(B, 'analist', 'Deneme Analist', 'sorumlular')
    await yeniProje(B, 'İkinci')
    await yaz(B, 'analist', 'inci örnek', 'sorumlular', 'P-0002') // listede analitik sorumlusu
    await okuyucu.yenile()
    render(<ProjeKarti kimlik={P} ad={P} surum={null} duzenlemeAcik onProjeler={() => undefined} onCopeTasi={() => undefined} onGeriYukle={() => undefined} raporlar={RAPORSUZ} />)
    const oneriler = async (ad: string): Promise<string[]> => {
      fireEvent.click(await screen.findByRole('button', { name: new RegExp(`^${ad} `) }))
      const kutu = screen.getByRole('combobox', { name: ad })
      fireEvent.change(kutu, { target: { value: '' } })
      const s = screen.queryAllByRole('option').map((x) => x.textContent!)
      fireEvent.keyDown(kutu, { key: 'Escape' })
      return s
    }
    await screen.findByRole('heading', { level: 1, name: /Deneme Ürün/ })
    await act(() => new Promise<void>((r) => setTimeout(r, 200)))
    // İki sorumlu Projeler listesinden girilir (F2-64); önerileri aynı kaynaktandır
    const { roller } = await window.arge.filtreSecenekleri()
    expect([roller.formulasyon_sorumlusu, roller.analitik_sorumlusu]).toEqual([['Işıl Deneme', 'Ege Deneme'], ['İnci Örnek']])
    expect(await oneriler('Analist')).toEqual(['Deneme Analist', 'Kaya Analist'])
  }, 15_000)
})
