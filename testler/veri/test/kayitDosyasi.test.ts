import { describe, expect, it } from 'vitest'
import {
  kayitAdiCoz,
  kayitAdiUret,
  kayitBicimHatasi,
  kayitIceriginiCoz,
  kayitMetni,
  VERI_SEMA_SURUMU,
  yeniRastgeleEk,
  type Kayit
} from '../../../ortak/veri/src/index'

const ornekKayit = (degisiklik: Partial<Kayit> = {}): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n: 3,
  dayanak: ['genel_r2_0a1b2c3d.dat'],
  tarih: '2026-12-15T08:30:00.000Z',
  veri: { ad: 'Örnek proje', durum: 'Devam ediyor' },
  degisenAlanlar: ['durum'],
  ...degisiklik
})

describe('kayıt dosyası biçimi (F1-03)', () => {
  it('Bitti: ad üretilip geri çözülüyor (bölüm, n, rastgele ek)', () => {
    for (const [bolum, n] of [
      ['genel', 1],
      ['etkin_madde', 7],
      ['gecmis_2026', 12],
      ['P-0001', 3],
      ['dmf_cep', 123456]
    ] as const) {
      const rastgele = yeniRastgeleEk()
      const ad = kayitAdiUret(bolum, n, rastgele)
      expect(ad).toBe(`${bolum}_r${n}_${rastgele}.dat`)
      expect(kayitAdiCoz(ad)).toEqual({ bolum, n, rastgele })
    }
  })

  it('rastgele ek 8 küçük harfli onaltılık karakter ve her seferinde farklı', () => {
    const ekler = new Set(Array.from({ length: 200 }, () => yeniRastgeleEk()))
    expect(ekler.size).toBe(200)
    for (const ek of ekler) expect(ek).toMatch(/^[0-9a-f]{8}$/)
    expect(kayitAdiUret('genel', 1)).toMatch(/^genel_r1_[0-9a-f]{8}\.dat$/)
  })

  it('Bitti: biçime uymayan adlar reddediliyor', () => {
    for (const ad of [
      'genel_r3_0a1b2c3d.json', // .json
      'genel_r3_0a1b2c3d', // uzantı yok
      'genel_r3_0a1b2c3d.DAT', // büyük harf uzantı
      'genel_r3_0a1b2c3d.dat.tmp', // ek uzantı
      'genel_r3.dat', // rastgele ek yok
      'genel_0a1b2c3d.dat', // n yok
      'genel_3_0a1b2c3d.dat', // "r" yok
      '_r3_0a1b2c3d.dat', // bölüm yok
      'r3_0a1b2c3d.dat', // bölüm yok
      'genel_r0_0a1b2c3d.dat', // n = 0
      'genel_r03_0a1b2c3d.dat', // başında sıfır
      'genel_r-1_0a1b2c3d.dat', // eksi
      'genel_r3_0a1b2c3.dat', // 7 karakter
      'genel_r3_0a1b2c3d9.dat', // 9 karakter
      'genel_r3_0A1B2C3D.dat', // büyük harf ek
      'genel_r3_0a1b2c3g.dat', // onaltılık değil
      'gen el_r3_0a1b2c3d.dat', // boşluk
      'genel.json', // eski biçim
      'sayac_r30.dat', // Faz 0 biçimi
      'genel_r99999999999999999999_0a1b2c3d.dat' // güvenli tam sayı değil
    ]) {
      expect(kayitAdiCoz(ad), ad).toBeNull()
    }
  })

  it('ad üretme geçersiz bölüm, n ya da ek ile hata verir', () => {
    expect(() => kayitAdiUret('', 1)).toThrow('Geçersiz bölüm adı')
    expect(() => kayitAdiUret('_genel', 1)).toThrow('Geçersiz bölüm adı')
    expect(() => kayitAdiUret('genel/alt', 1)).toThrow('Geçersiz bölüm adı')
    expect(() => kayitAdiUret('gömlek', 1)).toThrow('Geçersiz bölüm adı') // yalnızca ASCII
    expect(() => kayitAdiUret('genel', 0)).toThrow('Geçersiz revizyon numarası')
    expect(() => kayitAdiUret('genel', 1.5)).toThrow('Geçersiz revizyon numarası')
    expect(() => kayitAdiUret('genel', 1, 'ABCDEF12')).toThrow('Geçersiz rastgele ek')
  })

  it('içerik: şema sürümü, bölüm, n, dayanak, tarih, veri, değişen alanlar; yazılıp geri çözülüyor', () => {
    const kayit = ornekKayit()
    const metin = kayitMetni(kayit)
    expect(Object.keys(JSON.parse(metin))).toEqual(['sema', 'bolum', 'n', 'dayanak', 'tarih', 'veri', 'degisenAlanlar'])
    expect(kayitIceriginiCoz('genel_r3_ffffffff.dat', metin)).toEqual(kayit)
  })

  it('dayanak: ilk kayıtta yok; sonra bir ya da iki ad (birleştirme kaydı)', () => {
    expect(kayitBicimHatasi(ornekKayit({ n: 1, dayanak: [] }))).toBeNull()
    expect(kayitBicimHatasi(ornekKayit({ n: 1, dayanak: ['genel_r1_00000000.dat'] }))).toBe('ilk kaydın (n = 1) dayanağı olmaz')
    expect(kayitBicimHatasi(ornekKayit({ n: 5, dayanak: ['genel_r4_00000000.dat', 'genel_r3_11111111.dat'] }))).toBeNull()
    expect(kayitBicimHatasi(ornekKayit({ n: 3, dayanak: [] }))).toBe('dayanak bir ya da iki ad olmalı')
    expect(kayitBicimHatasi(ornekKayit({ n: 5, dayanak: ['genel_r4_00000000.dat', 'genel_r3_11111111.dat', 'genel_r2_22222222.dat'] }))).toBe(
      'dayanak bir ya da iki ad olmalı'
    )
    expect(kayitBicimHatasi(ornekKayit({ n: 5, dayanak: ['genel_r4_00000000.dat', 'genel_r4_00000000.dat'] }))).toBe('iki dayanak aynı')
    expect(kayitBicimHatasi(ornekKayit({ dayanak: ['genel_r2.json'] }))).toBe('dayanak geçersiz: genel_r2.json')
    expect(kayitBicimHatasi(ornekKayit({ dayanak: ['gorevler_r2_00000000.dat'] }))).toBe('dayanak başka bölüme ait: gorevler_r2_00000000.dat')
    expect(kayitBicimHatasi(ornekKayit({ n: 3, dayanak: ['genel_r3_00000000.dat'] }))).toBe("dayanağın n'i kayıttan küçük olmalı: genel_r3_00000000.dat")
  })

  it('bozuk içerik reddediliyor (D2): JSON değil, alan eksik ya da adla uyuşmuyor', () => {
    const metin = kayitMetni(ornekKayit())
    expect(kayitIceriginiCoz('genel_r3_ffffffff.dat', metin.slice(0, 40))).toBeNull() // yarım yazılmış
    expect(kayitIceriginiCoz('genel_r3_ffffffff.dat', '')).toBeNull()
    expect(kayitIceriginiCoz('genel_r4_ffffffff.dat', metin)).toBeNull() // n uyuşmuyor
    expect(kayitIceriginiCoz('tedarik_r3_ffffffff.dat', metin)).toBeNull() // bölüm uyuşmuyor
    expect(kayitIceriginiCoz('genel_r3.json', metin)).toBeNull() // ad geçersiz
    const { degisenAlanlar: _a, ...eksik } = ornekKayit()
    expect(kayitBicimHatasi(eksik)).toBe('değişen alanlar geçersiz')
    const { veri: _v, ...verisiz } = ornekKayit()
    expect(kayitBicimHatasi(verisiz)).toBe('veri yok')
    expect(kayitBicimHatasi(ornekKayit({ sema: 0 }))).toBe('şema sürümü geçersiz')
    expect(kayitBicimHatasi(ornekKayit({ tarih: 'dün' }))).toBe('tarih geçersiz')
    expect(kayitBicimHatasi([])).toBe('içerik bir nesne değil')
    expect(() => kayitMetni(ornekKayit({ n: 0 }))).toThrow('Kayıt biçimi geçersiz: n geçersiz')
  })
})
