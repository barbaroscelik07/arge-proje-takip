import { mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriListele, bolumuOku, cakismalariBul, gecmisiOku, kayitYaz, klasorYapisiniKur, tabloAlaniDegeri, VERI_SEMA_SURUMU, type TabloAlani } from '@arge/veri'
import { cakismalariGetir } from '../../../kullanici_programi/src/main/cakismalar'
import { hucreDuzenleyici } from '../../../kullanici_programi/src/main/hucreDuzenleme'
import { kapanistaKaydet } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { projeAyrintisiniGetir } from '../../../kullanici_programi/src/main/projelerEkraniVerisi'
import { izlenenKayit, sonKayitlariUnut, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import { oturumdaYazilanlariUnut } from '../../../kullanici_programi/src/main/yazilanKayitlar'
import type { HucreIstegi, HucreSonucu, TabloDegeri } from '../../../kullanici_programi/src/kopru'

// F2-29: Projeler tablosunda düzenlemenin ana süreç tarafı. İki bilgisayar (A, B) aynı ortak klasörü kullanır; gerçek
// dosya işlemleriyle, geçici klasörde.

const GECIKME = 40
const ALINDI: HucreSonucu = { cakisma: [], yazilmayan: [] }
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

interface Bilgisayar {
  o: VeriOrtami
  oto: OtomatikKayit
  degistir: (istek: HucreIstegi) => Promise<HucreSonucu>
}

describe('tabloda düzenleme (F2-29; iki bilgisayar)', () => {
  let tmp: string
  let ag: string
  let klasor: string
  let saat: number
  let A: Bilgisayar
  let B: Bilgisayar

  function bilgisayar(ad: string): Bilgisayar {
    const o: VeriOrtami = { agYolu: ag, yerelKok: join(tmp, ad), simdi: () => new Date((saat += 60_000)) }
    const oto = new OtomatikKayit({ ...izlenenKayit(o), gecikme: GECIKME, yenidenDeneme: GECIKME })
    return { o, oto, degistir: hucreDuzenleyici(o, oto) }
  }
  const h = (alan: TabloAlani, gorulen: unknown, yeni: TabloDegeri): HucreIstegi['hucreler'][number] => ({ alan, gorulen, yeni })
  const yaz = (b: Bilgisayar, ...hucreler: HucreIstegi['hucreler']): Promise<HucreSonucu> => b.degistir({ kimlik: 'P-0001', hucreler })
  async function bitene(b: Bilgisayar): Promise<void> {
    for (let i = 0; i < 300 && b.oto.bekleyenDegisiklikVar(); i++) await bekle(10)
    await bekle(GECIKME)
  }
  const oku = () => bolumuOku(klasor, 'genel')
  const deger = async (alan: TabloAlani): Promise<unknown> => tabloAlaniDegeri((await oku()).esas!.kayit.veri, alan)
  const dalSayisi = async (): Promise<number> => cakismalariBul(await oku()).dalUclari.length

  beforeEach(async () => {
    sonKayitlariUnut()
    oturumdaYazilanlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-hucre-'))
    ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-22T09:00:00.000Z')
    A = bilgisayar('A')
    B = bilgisayar('B')
    await yeniProje(A.o, 'Ürün X')
    klasor = join(ag, 'projeler', 'P-0001')
  })
  afterEach(() => rmSync(tmp, { recursive: true, force: true }))

  it('Bitti: altı alan tek kayıtta kaydediliyor, geçmişe yazılıyor; öteki alanlar değişmiyor', async () => {
    const once = structuredClone((await oku()).esas!.kayit.veri)
    const yeni: Record<TabloAlani, TabloDegeri> = { durum: 'Beklemede', oncelik: 2, proje_turu: 'Ortak geliştirme', formulasyon_sorumlusu: 'Örnek Kişi A', analitik_sorumlusu: 'Örnek Kişi B', hedef_bitis_tarihi: '2027-03-15' }
    expect(await yaz(A, ...Object.entries(yeni).map(([alan, d]) => h(alan as TabloAlani, null, d)))).toEqual(ALINDI)
    await bitene(A)
    const s = await oku()
    expect(s.kayitlar.size).toBe(2)
    for (const [alan, d] of Object.entries(yeni)) expect(await deger(alan as TabloAlani)).toBe(d)
    expect((await gecmisiOku(klasor, 2026)).filter((g) => g.bolum === 'genel').map((g) => g.yeni)).toEqual(expect.arrayContaining(Object.values(yeni)))
    const geri = structuredClone(s.esas!.kayit.veri) as { bilgiBolumleri: Record<string, { alanlar: Record<string, { deger: unknown }> }> }
    for (const alan of Object.keys(yeni)) (geri.bilgiBolumleri.genel.alanlar[alan] ?? geri.bilgiBolumleri.sorumlular.alanlar[alan]).deger = null
    expect(geri).toEqual(once)
  })

  it('Kaydı yapılmadan yeniden düzenlenen ve eski haline dönülen hücre doğru kalıyor (ekran yeniden okunmadan)', async () => {
    await Promise.all([yaz(A, h('durum', null, 'Devam ediyor')), yaz(A, h('durum', 'Devam ediyor', 'Beklemede')), yaz(A, h('oncelik', null, 3))])
    await yaz(A, h('oncelik', 3, null))
    await bitene(A)
    expect([await deger('durum'), await deger('oncelik'), await dalSayisi()]).toEqual(['Beklemede', null, 0])
  })

  it('Kaydı henüz yapılmamış değer, seçilen projenin özetinde görünüyor', async () => {
    await yaz(A, h('oncelik', null, 4))
    expect(await projeAyrintisiniGetir(A.o, 'P-0001', A.oto)).toMatchObject({ oncelik: 4 })
    await bitene(A)
  })

  it('Başkası başka bir alanı değiştirdiyse ikisi de kalıyor; dal ve soru yok', async () => {
    await yaz(B, h('oncelik', null, 5))
    await bitene(B)
    expect(await yaz(A, h('durum', null, 'Tamamlandı'))).toEqual(ALINDI)
    await bitene(A)
    expect([await deger('durum'), await deger('oncelik'), await dalSayisi()]).toEqual(['Tamamlandı', 5, 0])
  })

  it('D12: ekranda görülen değeri başkası değiştirmişse ezilmiyor; çakışma sorusu çıkıyor', async () => {
    await yaz(A, h('durum', null, 'Devam ediyor'))
    await bitene(A)
    await yaz(B, h('durum', 'Devam ediyor', 'Beklemede'))
    await bitene(B)
    expect(await yaz(A, h('durum', 'Devam ediyor', 'Tamamlandı'))).toEqual({ cakisma: ['durum'], yazilmayan: [] })
    const sorular = await cakismalariGetir(A.o, 'P-0001')
    expect(sorular).toHaveLength(1)
    const a = sorular[0].alanlar
    expect(a).toHaveLength(1)
    expect([a[0].esasDeger, a[0].dalDeger].sort()).toEqual(['Beklemede', 'Tamamlandı'])
    expect(a[0].sizinTaraf === 'esas' ? a[0].esasDeger : a[0].dalDeger).toBe('Tamamlandı')
  })

  it('F2-32: Geri alma yeni bir kayıt olarak yazılıyor; eski kayıtlar duruyor, iki değişiklik de geçmişte', async () => {
    await yaz(A, h('durum', null, 'Beklemede'), h('hedef_bitis_tarihi', null, '2027-03-15'))
    await bitene(A)
    const once = new Map((await oku()).kayitlar)
    expect(await yaz(A, h('durum', 'Beklemede', null), h('hedef_bitis_tarihi', '2027-03-15', null))).toEqual(ALINDI)
    await bitene(A)
    const s = await oku()
    expect(s.kayitlar.size).toBe(once.size + 1)
    for (const [ad, k] of once) expect(s.kayitlar.get(ad)).toEqual(k)
    expect([await deger('durum'), await deger('hedef_bitis_tarihi')]).toEqual([null, null])
    expect((await gecmisiOku(klasor, 2026)).filter((g) => g.bolum === 'genel' && [g.onceki, g.yeni].includes('Beklemede')).map((g) => g.yeni)).toEqual(['Beklemede', null])
  })

  it('D12: arada kendi başka kaydı olsa da (o kayıt başkasının değerini taşıyor) geri alma başkasının değerini ezmiyor', async () => {
    await yaz(A, h('durum', null, 'Devam ediyor'))
    await bitene(A)
    await yaz(B, h('durum', 'Devam ediyor', 'Beklemede'))
    await bitene(B)
    expect(await yaz(A, h('oncelik', null, 1))).toEqual(ALINDI) // başkasının kaydının üstüne
    await bitene(A)
    expect(await yaz(A, h('durum', 'Devam ediyor', null))).toEqual({ cakisma: ['durum'], yazilmayan: [] })
    const sorular = await cakismalariGetir(A.o, 'P-0001')
    expect(sorular.flatMap((s) => s.alanlar.map((x) => [x.esasDeger, x.dalDeger]))).toEqual([['Beklemede', null]])
    expect([await deger('durum'), await deger('oncelik')]).toEqual(['Beklemede', 1])
  })

  it('Dal, kaydı bekleyen başka bir değişiklikle birleşmiyor; ikisi de duruyor', async () => {
    await yaz(B, h('durum', null, 'Beklemede'))
    await bitene(B)
    void yaz(A, h('oncelik', null, 2)) // kaydı bekliyor
    expect(await yaz(A, h('durum', null, 'Tamamlandı'))).toEqual({ cakisma: ['durum'], yazilmayan: [] })
    await bitene(A)
    expect([await deger('durum'), await deger('oncelik'), await dalSayisi()]).toEqual(['Beklemede', 2, 1])
  })

  it('Birlikte yazılan hücrelerden çakışan ya da projede olmayan, ötekilerin yazılmasını engellemiyor', async () => {
    await yaz(B, h('durum', null, 'Beklemede'))
    await bitene(B)
    const s = (await oku()).esas!
    const veri = structuredClone(s.kayit.veri) as { bilgiBolumleri: { sorumlular: { alanlar: Record<string, unknown> } } }
    delete veri.bilgiBolumleri.sorumlular.alanlar.analitik_sorumlusu
    await kayitYaz(klasor, { ...s.kayit, n: s.kayit.n + 1, dayanak: [s.ad], veri })
    expect(await yaz(A, h('durum', null, 'Tamamlandı'), h('oncelik', null, 2), h('analitik_sorumlusu', null, 'X'))).toEqual({ cakisma: ['durum'], yazilmayan: [{ alan: 'analitik_sorumlusu', hata: 'ALAN_YOK' }] })
    expect([await deger('durum'), await deger('oncelik'), await dalSayisi()]).toEqual(['Beklemede', 2, 1])
    expect((await cakismalariGetir(A.o, 'P-0001')).flatMap((x) => x.alanlar.map((a) => a.esasDeger))).toEqual(['Beklemede'])
  })

  it('Başkası aynı değeri yazmışsa yeni kayıt yok; görülen değer hiçbir kayıtta yoksa hiçbir şey yazılmıyor', async () => {
    await yaz(B, h('durum', null, 'Beklemede'))
    await bitene(B)
    const once = readdirSync(klasor).length
    expect(await yaz(A, h('durum', null, 'Beklemede'))).toEqual(ALINDI)
    expect(await yaz(A, h('durum', 'Yarım kaldı', 'Tamamlandı'))).toEqual({ cakisma: [], yazilmayan: [{ alan: 'durum', hata: 'DEGISTI' }] })
    await bitene(A)
    expect(readdirSync(klasor)).toHaveLength(once)
  })

  it('Uygun olmayan değer, alan ve proje kabul edilmiyor; projede olmayan alan yazılmıyor', async () => {
    for (const x of [h('durum', null, 'Bitti'), h('oncelik', null, 6), h('oncelik', null, '1'), h('hedef_bitis_tarihi', null, '15.03.2027'), h('proje_turu', null, ' '), h('urun_adi' as TabloAlani, null, 'X')]) {
      expect(await yaz(A, x)).toEqual({ cakisma: [], yazilmayan: [{ alan: x.alan, hata: 'GECERSIZ_DEGER' }] })
    }
    expect(await A.degistir({ kimlik: '../sistem', hucreler: [h('oncelik', null, 1)] })).toMatchObject({ yazilmayan: [{ alan: 'oncelik' }] })
    const s = (await oku()).esas!
    const veri = structuredClone(s.kayit.veri) as { bilgiBolumleri: { genel: { alanlar: Record<string, unknown> } } }
    delete veri.bilgiBolumleri.genel.alanlar.oncelik
    await kayitYaz(klasor, { ...s.kayit, n: s.kayit.n + 1, dayanak: [s.ad], veri })
    expect(await yaz(A, h('oncelik', null, 1))).toEqual({ cakisma: [], yazilmayan: [{ alan: 'oncelik', hata: 'ALAN_YOK' }] })
    expect(A.oto.bekleyenDegisiklikVar()).toBe(false)
  })

  it('Düzenlemenin hemen ardından program kapanırsa değer kaybolmuyor', async () => {
    const sonuc = yaz(A, h('durum', null, 'Tamamlandı')) // okuma sürüyor
    const izleyici = new ProgramDurumuIzleyici(A.o, 'hazır')
    await kapanistaKaydet(Promise.resolve({ okuyucu: null, izleyici, otomatik: A.oto, ortam: A.o }), A.o.yerelKok)
    expect(await sonuc).toEqual(ALINDI)
    const b = (await bekleyenleriListele(join(A.o.yerelKok, 'bekleyen'))).bekleyenler
    expect(b.map((x) => tabloAlaniDegeri(x.kayit.veri, 'durum'))).toEqual(['Tamamlandı'])
    expect(await yaz(A, h('oncelik', null, 1))).toEqual({ cakisma: [], yazilmayan: [{ alan: 'oncelik', hata: 'KAPANIS' }] })
  })

  it('Ağ yokken düzenleme yerel kopyadan yapılıyor ve bekletiliyor; ağ gelince gönderiliyor', async () => {
    await yaz(A, h('oncelik', null, 1))
    await bitene(A)
    await projeAyrintisiniGetir(A.o, 'P-0001')
    renameSync(ag, `${ag}_x`)
    expect(await yaz(A, h('durum', null, 'Beklemede'))).toEqual(ALINDI)
    await bitene(A)
    renameSync(`${ag}_x`, ag)
    await new ProgramDurumuIzleyici(A.o, 'hazır').denetle()
    expect([await deger('durum'), await deger('oncelik'), await dalSayisi()]).toEqual(['Beklemede', 1, 0])
  })

  it('Bakım açıkken alınan değişiklik ağa yazılmıyor, kaybolmuyor; bakım bitince kaydediliyor', async () => {
    const bakim = (acik: boolean, dayanak: string[]) =>
      kayitYaz(join(ag, 'sistem'), { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: dayanak.length + 1, dayanak, tarih: '2026-12-22T10:00:00.000Z', veri: { acik }, degisenAlanlar: [] })
    const ad = await bakim(true, [])
    await yaz(A, h('durum', null, 'Beklemede'))
    await bekle(3 * GECIKME)
    expect(await deger('durum')).toBeNull()
    await bakim(false, [ad])
    await bitene(A)
    expect(await deger('durum')).toBe('Beklemede')
  })
})
