import { existsSync, mkdirSync, mkdtempSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { BAKIM_BOLUMU, bekleyenleriGonder, bekleyenleriListele, kayitYaz, VERI_SEMA_SURUMU, bellektekiBekleyenler, bolumuOku, cakismalariBul, gecmisiOku, klasorYapisiniKur, type GecmisGirisi } from '@arge/veri'
import { kapanistaKaydet, kopruyuKur } from '../../../kullanici_programi/src/main/kurulum'
import { OtomatikKayit } from '../../../kullanici_programi/src/main/otomatikKayit'
import { ProgramDurumuIzleyici } from '../../../kullanici_programi/src/main/programDurumu'
import { izlenenKayit, sonKayitlariUnut, veriIsleyicileri, yeniProje, type VeriOrtami } from '../../../kullanici_programi/src/main/veriIsleyicileri'
import type { DegisiklikIstegi, KaydetIstegi } from '../../../kullanici_programi/src/kopru'

// F2-24: Otomatik kayıt ve geçmiş. Gerçek dosya işlemleriyle, geçici klasörde. Ağın kopması, ağ klasörünün adı geçici
// olarak değiştirilerek taklit edilir. Gecikmeler testte kısaltılır (gerçekte 2 sn ve 15 sn).

const GECIKME = 40
const bekle = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms))

async function bitene(oto: OtomatikKayit): Promise<void> {
  for (let i = 0; i < 200 && oto.bekleyenDegisiklikVar(); i++) await bekle(10)
  await bekle(GECIKME) // son kaydın geçmişi ve özeti de bitsin
}

describe('otomatik kayıt (F2-24; geçici klasör)', () => {
  let tmp: string
  let ortam: VeriOrtami
  let klasor: string
  let bekleyen: string
  let saat: number
  let esas: string

  const agKoptu = (): void => renameSync(ortam.agYolu, `${ortam.agYolu}_x`)
  const agGeldi = (): void => renameSync(`${ortam.agYolu}_x`, ortam.agYolu)
  const otomatik = (izleyici?: ProgramDurumuIzleyici): OtomatikKayit => new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), gecikme: GECIKME, yenidenDeneme: GECIKME })
  const istek = (dayanak: string | null, veri: unknown): KaydetIstegi => ({ kimlik: 'P-0001', bolum: 'tedarik', dayanak, veri })
  // Otomatik kayıt isteği: ekran değişiklikten önce gösterdiği veriyi de gönderir (MIM-50)
  const degis = (dayanak: string | null, onceki: unknown, veri: unknown): DegisiklikIstegi => ({ kimlik: 'P-0001', bolum: 'tedarik', dayanak, onceki, veri })
  const BASLANGIC = { a: 'A0', b: 'B0', c: 'C0' }
  const gecmis = (): Promise<GecmisGirisi[]> => gecmisiOku(klasor, 2026)
  // "a" alanının geçmişi (kurulumdaki başlangıç kaydının girişi hariç)
  const aGecmisi = async (): Promise<GecmisGirisi[]> => (await gecmis()).filter((x) => x.alan === 'a' && x.yeni !== 'A0')
  const veriKayitlari = async (): Promise<number> => (await bolumuOku(klasor, 'tedarik')).kayitlar.size

  beforeEach(async () => {
    sonKayitlariUnut()
    tmp = mkdtempSync(join(tmpdir(), 'arge-oto-'))
    const ag = join(tmp, 'ag')
    mkdirSync(ag)
    await klasorYapisiniKur(ag)
    saat = Date.parse('2026-12-22T09:00:00.000Z')
    ortam = { agYolu: ag, yerelKok: join(tmp, 'yerel'), simdi: () => new Date((saat += 1000)) }
    await yeniProje(ortam)
    klasor = join(ag, 'projeler', 'P-0001')
    bekleyen = join(ortam.yerelKok, 'bekleyen')
    // Başlangıç değerleri olan bir kayıt (önceki değerler)
    const s = await izlenenKayit(ortam).kaydet(istek((await bolumuOku(klasor, 'tedarik')).esas!.ad, { a: 'A0', b: 'B0', c: 'C0' }))
    esas = (s as { ad: string }).ad
  })

  afterEach(() => {
    if (existsSync(`${ortam.agYolu}_x`)) agGeldi()
    rmSync(tmp, { recursive: true, force: true })
  })

  it('Bitti: art arda üç değişiklik tek kayıt oluyor; geçmişte üç giriş (önceki, yeni değer, tarih)', async () => {
    const oto = otomatik()
    const once = await veriKayitlari()
    oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
    await bekle(GECIKME / 4)
    oto.degisiklik(degis(esas, { a: 'A1', b: 'B0', c: 'C0' }, { a: 'A1', b: 'B1', c: 'C0' }))
    await bekle(GECIKME / 4)
    oto.degisiklik(degis(esas, { a: 'A1', b: 'B1', c: 'C0' }, { a: 'A1', b: 'B1', c: 'C1' }))
    expect(await veriKayitlari()).toBe(once) // süre dolmadan kaydedilmiyor
    await bitene(oto)
    const s = await bolumuOku(klasor, 'tedarik')
    expect(s.kayitlar.size).toBe(once + 1) // tek kayıt
    expect(s.esas!.kayit).toMatchObject({ n: 3, dayanak: [esas], veri: { a: 'A1', b: 'B1', c: 'C1' } })
    const g = (await gecmis()).filter((x) => x.kayit === s.esas!.ad)
    expect(g.map((x) => [x.alan, x.onceki, x.yeni])).toEqual([
      ['a', 'A0', 'A1'],
      ['b', 'B0', 'B1'],
      ['c', 'C0', 'C1']
    ])
    for (const x of g) expect(x.tarih).toBe(s.esas!.kayit.tarih)
    expect(JSON.stringify(await gecmis())).not.toMatch(/kisi|bilgisayar|kullanici/i) // kimlik yazılmıyor (S5)
  })

  it('Bitti: üç ayrı değişiklikten sonra geçmişte üç kayıt var, her biri önceki değer, yeni değer ve tarihi taşıyor (zincir)', async () => {
    const oto = otomatik()
    // Arayüz projeyi yeniden okumuyor: her değişiklik ilk okuduğu kayda dayanıyor; kayıtlar zincir oluyor
    let gosterilen = 'A0'
    for (const deger of ['A1', 'A2', 'A3']) {
      oto.degisiklik(degis(esas, { a: gosterilen, b: 'B0', c: 'C0' }, { a: deger, b: 'B0', c: 'C0' }))
      gosterilen = deger
      await bitene(oto)
    }
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ n: 5, veri: { a: 'A3' } })
    const g = (await aGecmisi())
    expect(g.map((x) => [x.onceki, x.yeni])).toEqual([
      ['A0', 'A1'],
      ['A1', 'A2'],
      ['A2', 'A3']
    ])
    expect(new Set(g.map((x) => x.tarih)).size).toBe(3)
    expect(new Set(g.map((x) => x.kayit)).size).toBe(3)
  })

  it('Bitti: ağ yazması başarısızken değişiklik bekliyor ve sonra kayıpsız yazılıyor; kayıtlar beklerken geçmiş kaybolmuyor', async () => {
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    const oto = otomatik(izleyici)
    agKoptu()
    let gosterilen = 'A0'
    for (const deger of ['A1', 'A2', 'A3']) {
      oto.degisiklik(degis(esas, { a: gosterilen, b: 'B0', c: 'C0' }, { a: deger, b: 'B0', c: 'C0' }))
      gosterilen = deger
      await bitene(oto)
    }
    const b = (await bekleyenleriListele(bekleyen)).bekleyenler
    expect(b.filter((x) => x.kayit.bolum === 'tedarik').map((x) => (x.kayit.veri as { a: string }).a)).toEqual(['A1', 'A2', 'A3'])
    expect(b.flatMap((x) => x.ekler ?? []).filter((x) => x.kayit.bolum === 'gecmis_2026')).toHaveLength(3) // geçmiş de bekliyor (veri kaydıyla aynı birimde; MIM-53)
    expect(b.every((x) => x.kayit.bolum === 'tedarik' && x.ekler?.length === 1)).toBe(true)
    expect(izleyici.durum().bekleyenProjeler).toEqual(['P-0001']) // "kaydedilmeyi bekliyor"
    agGeldi()
    await izleyici.denetle() // bekleyenler gönderildi
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
    expect(izleyici.durum().bekleyenProjeler).toEqual([])
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ n: 5, veri: { a: 'A3' } })
    // Geçmiş: üç giriş; her biri ağdaki veri kaydını anıyor (bekleyen adı ağdaki adla değişti)
    const g = (await aGecmisi())
    expect(g.map((x) => [x.onceki, x.yeni])).toEqual([
      ['A0', 'A1'],
      ['A1', 'A2'],
      ['A2', 'A3']
    ])
    for (const x of g) {
      expect(s.kayitlar.has(x.kayit)).toBe(true)
      expect(x.kimlik.startsWith(`${x.kayit}|`)).toBe(true)
    }
  })

  it('Bitti: kapanışta bellekteki değişiklik bekleyen\\ klasörüne yazılmış (süre dolmadan kapandı)', async () => {
    const oto = otomatik()
    oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
    expect(await oto.kapat()).toBe(0)
    const b = (await bekleyenleriListele(bekleyen)).bekleyenler
    expect(b.filter((x) => x.kayit.bolum === 'tedarik').map((x) => x.kayit)).toMatchObject([{ n: 3, dayanak: [esas], veri: { a: 'A1' } }])
    expect(b.flatMap((x) => x.ekler ?? []).filter((x) => x.kayit.bolum === 'gecmis_2026')).toHaveLength(1)
    // Program yeniden açıldı: bekleyen kayıt gönderiliyor
    sonKayitlariUnut()
    await new ProgramDurumuIzleyici(ortam, 'hazır').denetle()
    expect((await bolumuOku(klasor, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A1', b: 'B0', c: 'C0' })
    expect((await aGecmisi()).map((x) => [x.onceki, x.yeni])).toEqual([['A0', 'A1']])
  })

  it('Kapanış: köprüden gelen değişiklik ve bellekteki kayıtlar klasöre yazılıyor (kapanistaKaydet)', async () => {
    const ipc = new Map<string, (olay: unknown, ...a: unknown[]) => unknown>()
    const kurulum = kopruyuKur({ handle: (k, f) => ipc.set(k, f) }, Promise.resolve({ durum: 'hazır' as const, agYolu: ortam.agYolu, soruldu: false }), ortam.yerelKok, { ozetlerDegisti: () => undefined })
    await kurulum
    expect(await ipc.get('arge:degisiklik')!({}, degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))).toEqual({ durum: 'alındı' })
    await kapanistaKaydet(kurulum, ortam.yerelKok)
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.filter((x) => x.kayit.bolum === 'tedarik').map((x) => (x.kayit.veri as { a: string }).a)).toEqual(['A1'])
    // Bağlantı ayarı hiç hazırlanmazsa kapanış takılmıyor
    const t0 = Date.now()
    await kapanistaKaydet(new Promise(() => undefined), ortam.yerelKok, 50)
    expect(Date.now() - t0).toBeLessThan(1000)
  })

  it('Geçersiz istek hemen bildiriliyor; kaydedilmiyor', async () => {
    const oto = otomatik()
    expect(oto.degisiklik({ kimlik: '../x', bolum: 'tedarik', dayanak: null, onceki: {}, veri: {} })).toEqual({ durum: 'geçersiz istek', hata: 'GECERSIZ_PROJE' })
    expect(oto.degisiklik({ kimlik: 'P-0001', bolum: 'gecmis_2026', dayanak: null, onceki: {}, veri: {} })).toEqual({ durum: 'geçersiz istek', hata: 'GECERSIZ_BOLUM' })
    expect(oto.degisiklik(istek(esas, { a: 'A1' }) as DegisiklikIstegi)).toEqual({ durum: 'geçersiz istek', hata: 'ONCEKI_YOK' }) // MIM-50
    expect(oto.bekleyenDegisiklikVar()).toBe(false)
    expect(await veriIsleyicileri(ortam).degisiklik!(degis(esas, BASLANGIC, { a: 'A1' }))).toEqual({ durum: 'alındı' })
  })

  it('DEN-108 (1): kayıt ağa yazıldıktan hemen sonra ağ koparsa (proje yeniden okunmadan) sonraki değişiklik bekliyor; ağ gelince doğru zincirle, kayıpsız yazılıyor', async () => {
    const kaydet = izlenenKayit(ortam).kaydet
    const k1 = await kaydet(istek(esas, { a: 'A1', b: 'B0', c: 'C0' }))
    expect(k1.durum).toBe('yazıldı')
    const x = (k1 as { ad: string }).ad
    agKoptu()
    // Doğrudan kaydetme (arayüz az önce yazılan kayda dayanıyor) ve otomatik kayıt
    const k2 = await kaydet(istek(x, { a: 'A2', b: 'B0', c: 'C0' }))
    expect(k2.durum).toBe('bekliyor')
    const oto = otomatik()
    oto.degisiklik(degis((k2 as { ad: string }).ad, { a: 'A2', b: 'B0', c: 'C0' }, { a: 'A3', b: 'B0', c: 'C0' }))
    await bitene(oto)
    agGeldi()
    await new ProgramDurumuIzleyici(ortam, 'hazır').denetle()
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ n: 5, veri: { a: 'A3' } })
    const k2Ag = s.kayitlar.get(s.esas!.kayit.dayanak[0])!.kayit
    expect(k2Ag).toMatchObject({ n: 4, dayanak: [x], veri: { a: 'A2' } })
    expect((await aGecmisi()).map((g) => [g.onceki, g.yeni])).toEqual([
      ['A0', 'A1'],
      ['A1', 'A2'],
      ['A2', 'A3']
    ])
  })

  it('DEN-108 (1): ağa yazılan kayıt yerel kopyaya da ekleniyor (program yeniden açılınca ağ yoksa da görünüyor)', async () => {
    const k1 = await izlenenKayit(ortam).kaydet(istek(esas, { a: 'A1', b: 'B0', c: 'C0' }))
    agKoptu()
    sonKayitlariUnut() // program yeniden açıldı
    const p = (await veriIsleyicileri(ortam).projeOku!('P-0001')) as { yereldenOkundu: boolean; bolumler: Record<string, { esas: { ad: string; veri: unknown } }> }
    expect(p.yereldenOkundu).toBe(true)
    expect(p.bolumler.tedarik.esas).toEqual({ ad: (k1 as { ad: string }).ad, veri: { a: 'A1', b: 'B0', c: 'C0' } })
    const k2 = await izlenenKayit(ortam).kaydet(istek(p.bolumler.tedarik.esas.ad, { a: 'A2', b: 'B0', c: 'C0' }))
    expect(k2.durum).toBe('bekliyor')
  })

  it('DEN-108 (2): dayanak bekleyen\\ klasöründeyken klasör okunamaz olursa kayıt kaybolmuyor (bellekte), yerel disk uyarısı açılıyor; disk düzelince doğru zincirle yazılıyor', async () => {
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    const kayit = izlenenKayit(ortam, izleyici)
    agKoptu()
    const k1 = await kayit.kaydet(istek(esas, { a: 'A1', b: 'B0', c: 'C0' }))
    expect(k1.durum).toBe('bekliyor')
    renameSync(bekleyen, `${bekleyen}_x`)
    writeFileSync(bekleyen, 'klasör değil') // klasör okunamıyor (ENOTDIR)
    const k2 = await kayit.kaydet(istek((k1 as { ad: string }).ad, { a: 'A2', b: 'B0', c: 'C0' }))
    expect(k2.durum).toBe('bellekte')
    expect(izleyici.durum().yerelDiskHatasi).not.toBeNull()
    // Disk düzeldi, ağ geldi
    rmSync(bekleyen)
    renameSync(`${bekleyen}_x`, bekleyen)
    agGeldi()
    await izleyici.denetle()
    expect(bellektekiBekleyenler(bekleyen)).toEqual([])
    expect(izleyici.durum().yerelDiskHatasi).toBeNull()
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ n: 4, veri: { a: 'A2' } })
    expect((await aGecmisi()).map((g) => [g.onceki, g.yeni])).toEqual([
      ['A0', 'A1'],
      ['A1', 'A2']
    ])
  })

  it('DEN-108 (2): dayanak bu oturumda bilinmiyor ve bekleyen\\ klasörü okunamıyorsa hata fırlatılmıyor; uyarı açılıyor, değişiklik otomatik kayıtta bekleyip disk düzelince yazılıyor', async () => {
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    agKoptu()
    const k1 = await izlenenKayit(ortam).kaydet(istek(esas, { a: 'A1', b: 'B0', c: 'C0' }))
    sonKayitlariUnut() // program yeniden açıldı; arayüz bekleyen kaydın adını biliyor
    renameSync(bekleyen, `${bekleyen}_x`)
    writeFileSync(bekleyen, 'klasör değil')
    const kayit = izlenenKayit(ortam, izleyici)
    expect(await kayit.kaydet(istek((k1 as { ad: string }).ad, { a: 'A2', b: 'B0', c: 'C0' }))).toEqual({ durum: 'kaydedilemedi', hata: 'ENOTDIR' })
    expect(izleyici.durum().yerelDiskHatasi).toBe('ENOTDIR')
    const oto = otomatik(izleyici)
    oto.degisiklik(degis((k1 as { ad: string }).ad, { a: 'A1', b: 'B0', c: 'C0' }, { a: 'A2', b: 'B0', c: 'C0' }))
    await bekle(GECIKME * 4)
    expect(oto.bekleyenDegisiklikVar()).toBe(true) // kaybolmadı, yeniden deneniyor
    rmSync(bekleyen)
    renameSync(`${bekleyen}_x`, bekleyen)
    await bitene(oto)
    expect(izleyici.durum().yerelDiskHatasi).toBeNull()
    agGeldi()
    await izleyici.denetle()
    const s = await bolumuOku(klasor, 'tedarik')
    expect(cakismalariBul(s).dalUclari).toEqual([])
    expect(s.esas!.kayit).toMatchObject({ n: 4, veri: { a: 'A2' } })
  })

  describe('DEN-110 (1): eski veriye dayanan değişiklik önceki değişikliği geri almıyor', () => {
    type Okunan = { bolumler: Record<string, { esas: { ad: string; veri: Record<string, unknown> } }> }
    const oku = async (): Promise<Okunan> => (await veriIsleyicileri(ortam).projeOku!('P-0001')) as Okunan
    const geriAlmaYok = async (): Promise<void> => {
      const g = await gecmis()
      expect(g.filter((x) => x.alan === 'a' && x.yeni === 'A0' && x.onceki === 'A1')).toEqual([]) // A1 → A0 yok
      expect(g.filter((x) => x.alan === 'a' && x.yeni === 'A1').map((x) => x.onceki)).toEqual(['A0'])
      expect(g.filter((x) => x.alan === 'b' && x.yeni === 'B1').map((x) => x.onceki)).toEqual(['B0'])
    }

    it('ağ yok → A değişir → proje yeniden okunur → dönen veri ve dayanakla B değişir → ağ gelir → A ve B duruyor', async () => {
      const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
      const oto = otomatik(izleyici)
      agKoptu()
      oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
      await bitene(oto)
      const p = await oku()
      expect(p.bolumler.tedarik.esas.veri).toEqual({ a: 'A1', b: 'B0', c: 'C0' }) // okuma bekleyen değişikliği gösteriyor
      oto.degisiklik(degis(p.bolumler.tedarik.esas.ad, p.bolumler.tedarik.esas.veri, { ...p.bolumler.tedarik.esas.veri, b: 'B1' }))
      await bitene(oto)
      agGeldi()
      await izleyici.denetle()
      const s = await bolumuOku(klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual({ a: 'A1', b: 'B1', c: 'C0' })
      await geriAlmaYok()
    })

    it('aynısı, arayüz eski okumayı (eski veri ve eski dayanak) kullanırsa: değişiklik son kaydın üstüne uygulanıyor', async () => {
      const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
      const oto = otomatik(izleyici)
      agKoptu()
      oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
      await bitene(oto)
      oto.degisiklik(degis(esas, BASLANGIC, { a: 'A0', b: 'B1', c: 'C0' })) // ekranda eski değerler vardı
      await bitene(oto)
      agGeldi()
      await izleyici.denetle()
      const s = await bolumuOku(klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit.veri).toEqual({ a: 'A1', b: 'B1', c: 'C0' })
      await geriAlmaYok()
    })

    it('aynısı, ağa yeni yazılan dosya klasör listesinde geç görününce (dosya geçici olarak saklandı)', async () => {
      const oto = otomatik()
      oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
      await bitene(oto)
      const x = (await bolumuOku(klasor, 'tedarik')).esas!.ad
      expect((await bolumuOku(klasor, 'tedarik')).esas!.kayit.veri).toMatchObject({ a: 'A1' })
      const sakli = join(tmp, 'sakli')
      mkdirSync(sakli)
      renameSync(join(klasor, x), join(sakli, x)) // yeni dosya listede henüz yok
      const p = await oku()
      expect(p.bolumler.tedarik.esas).toEqual({ ad: x, veri: { a: 'A1', b: 'B0', c: 'C0' } })
      oto.degisiklik(degis(esas, BASLANGIC, { a: 'A0', b: 'B1', c: 'C0' })) // eski okumayla
      await bitene(oto)
      renameSync(join(sakli, x), join(klasor, x)) // dosya listede göründü
      const s = await bolumuOku(klasor, 'tedarik')
      expect(cakismalariBul(s).dalUclari).toEqual([])
      expect(s.esas!.kayit).toMatchObject({ dayanak: [x], veri: { a: 'A1', b: 'B1', c: 'C0' } })
      await geriAlmaYok()
    })
  })

  it('MIM-48 · Bitti: değişiklik kaydedilmeden bakım açılıp program kapanınca değişiklik bekleyen\\ klasöründe; bakım sürerken ağa hiçbir dosya yazılmıyor; bakım kapanınca ağa gönderiliyor', async () => {
    const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
    const oto = new OtomatikKayit({ ...izlenenKayit(ortam, izleyici), gecikme: 10_000, yenidenDeneme: 10_000 })
    const sistem = join(ortam.agYolu, 'sistem')
    oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' })) // henüz kaydedilmedi
    const bakim = await kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 1, dayanak: [], tarih: '2026-12-22T10:00:00.000Z', veri: { acik: true }, degisenAlanlar: [] })
    const agDosyalari = (): string[] => readdirSync(ortam.agYolu, { recursive: true }).map(String).sort()
    const once = agDosyalari()
    expect(await oto.kapat()).toBe(0) // program kapandı
    const b = (await bekleyenleriListele(bekleyen)).bekleyenler
    expect(b.filter((x) => x.kayit.bolum === 'tedarik').map((x) => x.kayit.veri)).toEqual([{ a: 'A1', b: 'B0', c: 'C0' }])
    expect(b.flatMap((x) => x.ekler ?? []).filter((x) => x.kayit.bolum === 'gecmis_2026')).toHaveLength(1)
    // Program yeniden açıldı; bakım sürüyor: denetim hiçbir şey göndermiyor
    sonKayitlariUnut()
    await izleyici.denetle()
    await izleyici.denetle()
    expect(agDosyalari()).toEqual(once)
    expect((await bekleyenleriListele(bekleyen)).bekleyenler.flatMap((x) => [x.kayit.bolum, ...(x.ekler ?? []).map((e) => e.kayit.bolum)])).toEqual(['tedarik', 'gecmis_2026']) // veri ve geçmişi tek birimde bekliyor (MIM-53)
    // Bakım kapandı: gönderiliyor
    await kayitYaz(sistem, { sema: VERI_SEMA_SURUMU, bolum: BAKIM_BOLUMU, n: 2, dayanak: [bakim], tarih: '2026-12-22T11:00:00.000Z', veri: { acik: false }, degisenAlanlar: [] })
    await izleyici.denetle()
    expect((await bekleyenleriListele(bekleyen)).bekleyenler).toEqual([])
    expect((await bolumuOku(klasor, 'tedarik')).esas!.kayit.veri).toEqual({ a: 'A1', b: 'B0', c: 'C0' })
    expect((await aGecmisi()).map((x) => [x.onceki, x.yeni])).toEqual([['A0', 'A1']])
  })

  describe('MIM-50 (1): ekran yeniden okumadan eski değere dönüş ve satır ekle → sil kaybolmuyor', () => {
    for (const agVar of [true, false]) {
      const durum = agVar ? 'ağ varken' : 'ağ yokken'
      const sonra = async (izleyici: ProgramDurumuIzleyici): Promise<void> => {
        if (!agVar) {
          agGeldi()
          await izleyici.denetle()
        }
      }

      it(`A0 → A1 (kaydedildi) → A0, ${durum}`, async () => {
        const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
        const oto = otomatik(izleyici)
        if (!agVar) agKoptu()
        oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
        await bitene(oto)
        oto.degisiklik(degis(esas, { a: 'A1', b: 'B0', c: 'C0' }, BASLANGIC)) // kullanıcı eski değere döndü
        await bitene(oto)
        await sonra(izleyici)
        const s = await bolumuOku(klasor, 'tedarik')
        expect(cakismalariBul(s).dalUclari).toEqual([])
        expect(s.esas!.kayit.veri).toEqual(BASLANGIC)
        expect((await gecmis()).filter((x) => x.alan === 'a' && x.yeni !== 'A0' ? false : x.alan === 'a' && x.onceki === 'A1').map((x) => [x.onceki, x.yeni])).toEqual([['A1', 'A0']])
      })

      it(`satır ekle (kaydedildi) → sil, ${durum}`, async () => {
        const izleyici = new ProgramDurumuIzleyici(ortam, 'hazır')
        const oto = otomatik(izleyici)
        if (!agVar) agKoptu()
        const bos = { ...BASLANGIC, satirSirasi: [], satirlar: {} }
        const satirli = { ...BASLANGIC, satirSirasi: ['r1'], satirlar: { r1: { x: 1 } } }
        oto.degisiklik(degis(esas, BASLANGIC, bos))
        await bitene(oto)
        oto.degisiklik(degis(esas, bos, satirli)) // satır eklendi
        await bitene(oto)
        oto.degisiklik(degis(esas, satirli, bos)) // satır silindi
        await bitene(oto)
        await sonra(izleyici)
        const s = await bolumuOku(klasor, 'tedarik')
        expect(cakismalariBul(s).dalUclari).toEqual([])
        expect(s.esas!.kayit.veri).toEqual(bos)
      })
    }
  })

  it('MIM-50 (1): bekleyen değişiklikler birleşirken eski değere dönüş korunuyor (süre dolmadan A0 → A1 → A0)', async () => {
    const oto = otomatik()
    const once = await veriKayitlari()
    oto.degisiklik(degis(esas, BASLANGIC, { a: 'A1', b: 'B0', c: 'C0' }))
    oto.degisiklik(degis(esas, { a: 'A1', b: 'B0', c: 'C0' }, { a: 'A1', b: 'B1', c: 'C0' }))
    oto.degisiklik(degis(esas, { a: 'A1', b: 'B1', c: 'C0' }, { a: 'A0', b: 'B1', c: 'C0' }))
    await bitene(oto)
    const s = await bolumuOku(klasor, 'tedarik')
    expect(s.kayitlar.size).toBe(once + 1)
    expect(s.esas!.kayit.veri).toEqual({ a: 'A0', b: 'B1', c: 'C0' })
  })
})
