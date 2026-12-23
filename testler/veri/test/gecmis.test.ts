import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  bolumuOku,
  cakismalariBul,
  gecmisBirlesimi,
  gecmisBolumAdi,
  gecmiseYaz,
  gecmisGirisleriUret,
  gecmisiOku,
  kayitAdiCoz,
  kayitYaz,
  otomatikBirlestir,
  secimleBirlestir,
  VERI_SEMA_SURUMU,
  type GecmisGirisi,
  type Kayit
} from '../../../ortak/veri/src/index'

// Yıl sınırına yakın olmayan, öğle saatinde tarihler kullanılır; saat dilimi yılı değiştirmez.
const T2026 = '2026-06-15T12:00:00.000Z'
const T2027 = '2027-03-10T12:00:00.000Z'

const veriKaydi = (n: number, dayanak: string[], veri: unknown, degisenAlanlar: string[], tarih = T2026): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n,
  dayanak,
  tarih,
  veri,
  degisenAlanlar
})

describe('değişiklik geçmişi (F1-12; dosya işlemi yok)', () => {
  it('bölüm adı girişin yılından gelir', () => {
    expect(gecmisBolumAdi(T2026)).toBe('gecmis_2026')
    expect(gecmisBolumAdi(new Date(T2027))).toBe('gecmis_2027')
  })

  it('her değişen alan için önceki ve yeni değer ile tarih yazılır; kişi ya da bilgisayar kimliği yazılmaz', () => {
    const k = veriKaydi(2, ['genel_r1_00000000.dat'], { durum: 'Devam ediyor', sorumlu: { ad: 'Y' }, yeni: 1 }, ['durum', 'sorumlu.ad', 'yeni', 'silinen'])
    const g = gecmisGirisleriUret('genel_r2_11111111.dat', k, { durum: 'Başlamadı', sorumlu: { ad: 'X' }, silinen: 'eski' })
    expect(g).toMatchObject([
      { kimlik: 'genel_r2_11111111.dat|durum', tarih: T2026, bolum: 'genel', kayit: 'genel_r2_11111111.dat', alan: 'durum', onceki: 'Başlamadı', yeni: 'Devam ediyor' },
      { kimlik: 'genel_r2_11111111.dat|sorumlu.ad', tarih: T2026, bolum: 'genel', kayit: 'genel_r2_11111111.dat', alan: 'sorumlu.ad', onceki: 'X', yeni: 'Y' },
      { kimlik: 'genel_r2_11111111.dat|yeni', tarih: T2026, bolum: 'genel', kayit: 'genel_r2_11111111.dat', alan: 'yeni', yeni: 1 },
      { kimlik: 'genel_r2_11111111.dat|silinen', tarih: T2026, bolum: 'genel', kayit: 'genel_r2_11111111.dat', alan: 'silinen', onceki: 'eski' }
    ])
    for (const x of g) expect(Object.keys(x).sort()).toEqual(expect.arrayContaining(['alan', 'bolum', 'kayit', 'kimlik', 'tarih']))
  })

  it('birleşimde aynı kimlikli giriş bir kez tutulur; tarih sırasına göre dizilir', () => {
    const g = (k: string, t: string): GecmisGirisi => ({ kimlik: k, tarih: t, bolum: 'genel', kayit: 'x', alan: 'a', yeni: k })
    expect(gecmisBirlesimi([g('b', T2027), g('a', T2026)], [g('a', T2026), g('c', T2026)]).map((x) => x.kimlik)).toEqual(['a', 'c', 'b'])
  })
})

describe('değişiklik geçmişi (F1-12; yerel geçici klasör)', () => {
  let klasor: string
  const dosyalar = (bolum: string): string[] => readdirSync(klasor).filter((a) => kayitAdiCoz(a)?.bolum === bolum)

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: geçmiş girişleri doğru yılın bölümüne yazılır; aynı yıla eklenen girişler öncekileri korur', async () => {
    const r1 = await kayitYaz(klasor, veriKaydi(1, [], { durum: 'Başlamadı' }, ['durum']))
    await gecmiseYaz(klasor, gecmisGirisleriUret(r1, veriKaydi(1, [], { durum: 'Başlamadı' }, ['durum']), undefined))
    const k2 = veriKaydi(2, [r1], { durum: 'Devam ediyor' }, ['durum'], T2027)
    const r2 = await kayitYaz(klasor, k2)
    await gecmiseYaz(klasor, gecmisGirisleriUret(r2, k2, { durum: 'Başlamadı' }))
    const k3 = veriKaydi(3, [r2], { durum: 'Bitti' }, ['durum'], '2027-09-01T12:00:00.000Z')
    const r3 = await kayitYaz(klasor, k3)
    await gecmiseYaz(klasor, gecmisGirisleriUret(r3, k3, { durum: 'Devam ediyor' }))

    expect(dosyalar('gecmis_2026')).toHaveLength(1)
    expect(dosyalar('gecmis_2027')).toHaveLength(2) // aynı yönteme göre yeni kayıt dosyası
    expect((await gecmisiOku(klasor, 2026)).map((g) => [g.alan, g.onceki, g.yeni])).toEqual([['durum', undefined, 'Başlamadı']])
    expect((await gecmisiOku(klasor, 2027)).map((g) => [g.kayit, g.onceki, g.yeni])).toEqual([
      [r2, 'Başlamadı', 'Devam ediyor'],
      [r3, 'Devam ediyor', 'Bitti']
    ])
    expect(dosyalar('genel')).toHaveLength(3) // veri bölümü ayrı
  })

  it('aynı girişi ikinci kez yazmak yeni kayıt üretmez', async () => {
    const k = veriKaydi(1, [], { a: 1 }, ['a'])
    const g = gecmisGirisleriUret('genel_r1_00000000.dat', k, undefined)
    expect((await gecmiseYaz(klasor, g)).yazilanlar).toHaveLength(1)
    expect(await gecmiseYaz(klasor, g)).toEqual({ yazilanlar: [], guncellemeGerekiyor: [] })
    expect(dosyalar('gecmis_2026')).toHaveLength(1)
  })

  it('Bitti: iki yazarın geçmişleri birleşince hiçbir giriş kaybolmaz ve soru çıkmaz', async () => {
    const giris = (yazar: string, i: number): GecmisGirisi => ({
      kimlik: `genel_r${i}_${yazar.repeat(8)}.dat|alan`,
      tarih: T2026,
      bolum: 'genel',
      kayit: `genel_r${i}_${yazar.repeat(8)}.dat`,
      alan: 'alan',
      yeni: `${yazar}${i}`
    })
    await gecmiseYaz(klasor, [giris('0', 1)]) // ortak başlangıç
    const temel = await bolumuOku(klasor, 'gecmis_2026')
    // İki yazar aynı esasın üzerine kendi girişlerini aynı anda ekler (birbirini görmeden): elle iki dal yazılır.
    for (const [yazar, nler] of [
      ['a', [2, 3, 4]],
      ['b', [2, 3]]
    ] as const) {
      let dayanak = temel.esas!.ad
      let girisler = [giris('0', 1)]
      for (const i of nler) {
        girisler = [...girisler, giris(yazar, i)]
        dayanak = await kayitYaz(klasor, {
          sema: VERI_SEMA_SURUMU,
          bolum: 'gecmis_2026',
          n: i,
          dayanak: [dayanak],
          tarih: T2026,
          veri: { girisler },
          degisenAlanlar: ['girisler']
        })
      }
    }
    // Üçüncü bir yazarın ayrı başlangıcı (iki ayrı r1) da birleşime girer.
    await kayitYaz(klasor, { sema: VERI_SEMA_SURUMU, bolum: 'gecmis_2026', n: 1, dayanak: [], tarih: T2026, veri: { girisler: [giris('c', 1)] }, degisenAlanlar: ['girisler'] })
    expect(cakismalariBul(await bolumuOku(klasor, 'gecmis_2026')).dalUclari.length).toBe(2)

    // Otomatik birleştirme geçmiş için soru çıkarırdı (aynı alan: girisler); geçmiş birleşimle çözülür.
    const s0 = await bolumuOku(klasor, 'gecmis_2026')
    const c0 = cakismalariBul(s0)
    expect((await otomatikBirlestir(klasor, s0, c0.bagli[0], c0.dalUclari[0])).durum).toBe('soru gerekiyor')

    // Yeni bir giriş eklenirken önce birleşim yapılır.
    await gecmiseYaz(klasor, [giris('d', 9)])
    const s = await bolumuOku(klasor, 'gecmis_2026')
    expect(cakismalariBul(s).cakisanlar).toEqual([])
    const kimlikler = ((s.esas!.kayit.veri as { girisler: GecmisGirisi[] }).girisler).map((g) => g.yeni)
    expect(new Set(kimlikler)).toEqual(new Set(['01', 'a2', 'a3', 'a4', 'b2', 'b3', 'c1', 'd9']))
    expect(kimlikler).toHaveLength(8)
  })

  it('Bitti: F1-09 seçiminde seçilmeyen değer geçmişte var', async () => {
    const temel = { durum: 'Başlamadı', oncelik: 'Orta' }
    const r1 = await kayitYaz(klasor, veriKaydi(1, [], temel, []))
    const a2 = await kayitYaz(klasor, veriKaydi(2, [r1], { ...temel, durum: 'Devam ediyor', oncelik: 'Yüksek' }, ['durum', 'oncelik']))
    const b2 = await kayitYaz(klasor, veriKaydi(2, [r1], { ...temel, durum: 'Beklemede' }, ['durum']))
    const s = await bolumuOku(klasor, 'genel')
    const sonuc = await secimleBirlestir(klasor, s, a2, b2, { durum: 'dal' }, { tarih: new Date(T2026) })
    if (sonuc.durum !== 'birleştirildi') throw new Error(sonuc.durum)
    expect(sonuc.secilmeyenler).toEqual([{ alan: 'durum', ortakDeger: 'Başlamadı', deger: 'Devam ediyor' }])

    await gecmiseYaz(klasor, gecmisGirisleriUret(sonuc.ad, sonuc.kayit, s.kayitlar.get(a2)!.kayit.veri, sonuc.secilmeyenler))
    const g = await gecmisiOku(klasor, 2026)
    expect(g.find((x) => x.secilmeyen)).toMatchObject({
      kimlik: `${sonuc.ad}|durum|secilmeyen`,
      tarih: T2026,
      bolum: 'genel',
      kayit: sonuc.ad,
      alan: 'durum',
      onceki: 'Başlamadı',
      yeni: 'Devam ediyor',
      secilmeyen: true
    })
    // Seçilen değerin değişikliği de geçmişte (esasa göre: Devam ediyor → Beklemede).
    expect(g.find((x) => !x.secilmeyen && x.alan === 'durum')).toMatchObject({ onceki: 'Devam ediyor', yeni: 'Beklemede' })
  })

  it('otomatik birleştirmede seçilmeyen değer yoktur', async () => {
    const r1 = await kayitYaz(klasor, veriKaydi(1, [], { a: 0, b: 0 }, []))
    const a2 = await kayitYaz(klasor, veriKaydi(2, [r1], { a: 1, b: 0 }, ['a']))
    const b2 = await kayitYaz(klasor, veriKaydi(2, [r1], { a: 0, b: 1 }, ['b']))
    const sonuc = await otomatikBirlestir(klasor, await bolumuOku(klasor, 'genel'), a2, b2)
    expect(sonuc).toMatchObject({ durum: 'birleştirildi', secilmeyenler: [] })
  })

  it('bozuk geçmiş kaydı atlanır ve silinmez; girişler korunur', async () => {
    await gecmiseYaz(klasor, gecmisGirisleriUret('genel_r1_00000000.dat', veriKaydi(1, [], { a: 1 }, ['a']), undefined))
    writeFileSync(join(klasor, 'gecmis_2026_r2_bbbbbbbb.dat'), '{"yarım')
    await gecmiseYaz(klasor, gecmisGirisleriUret('genel_r2_00000000.dat', veriKaydi(2, ['genel_r1_00000000.dat'], { a: 2 }, ['a']), { a: 1 }))
    expect(readdirSync(klasor)).toContain('gecmis_2026_r2_bbbbbbbb.dat')
    expect((await gecmisiOku(klasor, 2026)).map((g) => g.yeni)).toEqual([1, 2])
  })
})
