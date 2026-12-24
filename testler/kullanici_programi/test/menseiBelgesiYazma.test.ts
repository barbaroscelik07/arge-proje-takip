import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
vi.mock('node:fs/promises', async (asil) => (await import('../../veri/test/yardimci/webdav')).webdavTaklidi(await asil()))
import { BAKIM_BOLUMU, bekleyenleriListele, kayitYaz, klasorYapisiniKur, VERI_SEMA_SURUMU } from '@arge/veri'
import { webdav } from '../../veri/test/yardimci/webdav'
import type { KartIslemi, ProjeKartiVerisi } from '../../../kullanici_programi/src/kopru'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { kartiGeriAl } from '../../../kullanici_programi/src/main/kartGeriAlma'
import { kapanistaKaydet, type Kurulum } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { bilgiDegistir, projeKartiniGetir } from '../../../kullanici_programi/src/main/projeKartiVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'

// F2-59 (DENETIM.md D13): "DMF / CEP bilgisi" penceresinin Kaydet'i iki dosyaya yazar: tablo satırı dmf_cep'e, bağ
// etkin_madde'ye. Altı yazma durumunda ikisi de eksiksiz varıyor mu, tek satır mı açılıyor. Ağ WebDAV taklididir.
const P = 'P-0001'
const DMF = { tur: 'bilgi', bolum: 'dmf_cep', tablo: 'ureticiler' } as const
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

describe('DMF / CEP bilgisi: yazma yolları (F2-59, D13)', { timeout: 30_000 }, () => {
  let tmp: string
  let ag: string
  let saat: number
  let em: string
  let mensei: string

  interface Bilgisayar {
    o: VeriOrtami
    izleyici: ProgramDurumuIzleyici
    oto: OtomatikKayit
    kart: ProjeKartiVerisi
  }
  const oku = async (o: VeriOrtami, oto?: OtomatikKayit): Promise<ProjeKartiVerisi> => (await projeKartiniGetir(o, P, oto)) as ProjeKartiVerisi
  async function ac(o: VeriOrtami): Promise<Bilgisayar> {
    const izleyici = new ProgramDurumuIzleyici(o, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(o, izleyici), gecikme: 10, yenidenDeneme: 30 })
    return { o, izleyici, oto, kart: await oku(o, oto) }
  }
  const bilgisayar = (ad: string): Promise<Bilgisayar> => ac({ agYolu: ag, yerelKok: join(tmp, 'kok', ad), simdi: () => new Date((saat += 1000)) })
  function yap(b: Bilgisayar, islem: KartIslemi): string {
    const s = bilgiDegistir(b.oto, { kimlik: P, dosyalar: structuredClone(b.kart.dosyalar), islem }, b.o.simdi!())
    if (s.durum !== 'alındı') throw new Error(s.hata)
    b.kart = { ...b.kart, ...s.gorunum, dosyalar: s.dosyalar }
    return s.eklenen ?? ''
  }
  const bitene = (b: Bilgisayar): Promise<void> => vi.waitFor(() => expect(b.oto.bekleyenDegisiklikVar()).toBe(false), { timeout: 10_000 })
  const belge = (): KartIslemi => ({ tur: 'menseiBelgesi', etkinMadde: em, mensei, kayit: 'yeni', degisen: { dmf: { durum: 'Var', belge_no: 'A-1' } } })
  const kapan = (b: Bilgisayar, sure: number): Promise<void> => kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici: b.izleyici, otomatik: b.oto, ortam: b.o } satisfies Kurulum), b.o.yerelKok, sure)

  // Kapanış biter bitmez program kesilir (klasörlerin kopyası); kopyada yeniden açılır, bekleyenler gönderilir.
  async function yenidenAc(b: Bilgisayar): Promise<VeriOrtami> {
    const kopya = join(tmp, 'kopya')
    cpSync(join(tmp, 'kok'), kopya, { recursive: true })
    webdav.kapat()
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    const o = { ...b.o, agYolu: join(kopya, 'ag'), yerelKok: join(kopya, 'A') }
    await new ProgramDurumuIzleyici(o, 'hazır').denetle()
    const bekleyen = join(o.yerelKok, 'bekleyen')
    expect(existsSync(bekleyen) ? (await bekleyenleriListele(bekleyen)).bekleyenler : []).toEqual([])
    return o
  }
  // Üçüncü bir bilgisayarın gördüğü: tablo ve menşei kartı. Kart her zaman tablodaki tek satıra bağlıdır.
  async function gorulen(o: VeriOrtami): Promise<unknown> {
    const k = await oku({ ...o, yerelKok: join(tmp, 'baska') })
    expect(await cakismalariGetir(o, P)).toEqual([])
    const m = k.etkinMadde.etkinMaddeler[0].menseiler[0]
    return { tablo: k.etkinMadde.ureticiler.map((u) => [u.ad, u.belgeNo, u.degerlendirme]), kart: [m.uretici, m.belgeler?.dmf.belge_no ?? null], bag: k.etkinMadde.ureticiler.map((u) => u.kimlik).indexOf(m.bag ?? '') }
  }
  const TAM = { tablo: [['Üretici A', 'A-1', '']], kart: ['Üretici A', 'A-1'], bag: 0 }
  const ESKI = { tablo: [], kart: ['Üretici A', null], bag: -1 }

  let A: Bilgisayar
  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-dmf-'))
    ag = join(tmp, 'kok', 'ag')
    mkdirSync(ag, { recursive: true })
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-24T09:00:00.000Z')
    const o: VeriOrtami = { agYolu: ag, yerelKok: join(tmp, 'kok', 'A'), simdi: () => new Date((saat += 1000)) }
    await yeniProje(o, 'Ürün X')
    A = await ac(o)
    em = yap(A, { tur: 'etkinMaddeEkle', ad: 'Madde A' })
    mensei = yap(A, { tur: 'menseiEkle', etkinMadde: em, uretici: { ad: 'Üretici A' }, ulke: null })
    await bitene(A)
    A = await ac(o)
    expect(await gorulen(o)).toEqual(ESKI)
  })
  afterEach(async () => {
    webdav.kapat()
    await bekle(400) // süren işler bitsin
    rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  })

  it.each(['dmf_cep', 'etkin_madde'])('(1) %s kaydı ağa ulaştı, yanıtı gelmeden program kapandı', async (dosya) => {
    webdav.kur(ag, { sonHata: (i, yol) => (i === 'writeFile' && yol.includes(`/${dosya}_r`) ? 'ETIMEDOUT' : null) })
    yap(A, belge())
    await bekle(60)
    await kapan(A, 500)
    expect(await gorulen(await yenidenAc(A))).toEqual(TAM)
  })

  it.each([0, 15, 60, 150])('(2) Kaydet\'ten %i ms sonra kapanış; ağ yavaş, süren iş beklenen sürede bitmiyor', async (ms) => {
    webdav.kur(ag, { okumaMs: 30, yazmaMs: 80 })
    yap(A, belge())
    await bekle(ms)
    await kapan(A, 40)
    expect(await gorulen(await yenidenAc(A))).toEqual(TAM)
  })

  it.each([0, 40, 400])('(3) %i ms sonra Ctrl+Z: satır ve bağ birlikte eski haline dönüyor; yeniden kaydedince tek satır', async (ms) => {
    webdav.kur(ag, { okumaMs: 10, yazmaMs: 40 })
    yap(A, belge())
    await bekle(ms)
    const s = await kartiGeriAl(A.o, A.oto, { kimlik: P, dosyalar: structuredClone(A.kart.dosyalar) }, A.o.simdi!())
    if (s.durum !== 'alındı') throw new Error(s.durum)
    A.kart = { ...A.kart, ...s.gorunum, dosyalar: s.dosyalar }
    await bitene(A)
    await vi.waitFor(async () => expect(await gorulen(A.o)).toEqual(ESKI), { timeout: 5000 })
    yap(A, belge())
    await bitene(A)
    expect(await gorulen(A.o)).toEqual(TAM)
  })

  it.each(['dmf_cep', 'etkin_madde'])('(4) Ağ %s dosyasını yazamıyor, sonra yerel disk de dolu: uyarı açık, bilgi kaybolmuyor; düzelince ikisi de varıyor', async (dosya) => {
    const bekleyen = join(A.o.yerelKok, 'bekleyen')
    rmSync(bekleyen, { recursive: true, force: true })
    writeFileSync(bekleyen, 'klasör değil') // yerel diske yazılamıyor
    webdav.kur(ag, { hata: (i, yol) => (i === 'writeFile' && yol.includes(`/${dosya}_r`) ? 'ENOSPC' : null) })
    yap(A, belge())
    await vi.waitFor(() => expect(A.izleyici.durum().yerelDiskHatasi).not.toBeNull(), { timeout: 5000 })
    expect(readFileSync(bekleyen, 'utf8')).toBe('klasör değil')
    rmSync(bekleyen)
    webdav.kur(ag)
    await bitene(A)
    await A.izleyici.denetle()
    expect(A.izleyici.durum().yerelDiskHatasi).toBeNull()
    expect(await gorulen(A.o)).toEqual(TAM)
  })

  it.each([false, true])('(5) Kaydederken bakım açık (program kapanıyor: %s): ağa yazılmıyor; bakım bitince ikisi de varıyor', async (kapaniyor) => {
    const bakim = (n: number, dayanak: string[], agYolu = ag): Promise<string> =>
      kayitYaz(join(agYolu, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n, dayanak, tarih: '2026-12-24T10:00:00.000Z', veri: { acik: n === 1 }, degisenAlanlar: [] })
    const agDosyalari = (): string[] => readdirSync(join(ag, 'projeler'), { recursive: true }).map(String).sort()
    const acik = await bakim(1, [])
    const once = agDosyalari()
    yap(A, belge())
    await bekle(150)
    expect(agDosyalari()).toEqual(once)
    if (kapaniyor) {
      await kapan(A, 500)
      expect(agDosyalari()).toEqual(once)
      await bakim(2, [acik])
      expect(await gorulen(await yenidenAc(A))).toEqual(TAM)
      return
    }
    await bakim(2, [acik])
    await A.izleyici.denetle()
    await bitene(A)
    expect(await gorulen(A.o)).toEqual(TAM)
  })

  it('(6) Öteki bilgisayar aynı anda tabloya başka satır ekliyor, dosyası listede geç görünüyor: ikisi de duruyor, kart kendi satırına bağlı', async () => {
    const B = await bilgisayar('B')
    webdav.kur(ag, { gecListe: true })
    yap(B, { tur: 'satirEkle', yer: DMF, satir: 'b0000009', sutun: 'uretici', deger: 'Üretici B' })
    await bitene(B)
    yap(A, belge()) // A öteki kaydı görmüyor
    await bitene(A)
    webdav.kur(ag) // iki dosya da listede göründü
    expect(await cakismalariGetir(A.o, P)).toEqual([]) // sorusuz birleşti
    await vi.waitFor(async () => {
      const g = (await gorulen(A.o)) as typeof TAM
      expect(g.tablo.map((s) => s[0]).sort()).toEqual(['Üretici A', 'Üretici B'])
      expect([g.kart, g.tablo[g.bag][0]]).toEqual([TAM.kart, 'Üretici A'])
    }, { timeout: 10_000 })
  })
})
