import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  adinProjeNumarasi,
  kayitYaz,
  klasorYapisiniKur,
  siradakiProjeNumarasi,
  SON_PROJE_NO_BOLUMU,
  VERI_SEMA_SURUMU,
  yeniProjeOlustur,
  type Kayit
} from '../../../ortak/veri/src/index'
import { projeOlustur } from './yardimci/proje'

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: []
})

describe('proje numarası kuralı (F1-18a; yerel geçici klasör)', () => {
  let kok: string

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-numara-'))
    await klasorYapisiniKur(kok)
  })

  afterEach(() => {
    rmSync(kok, { recursive: true, force: true })
  })

  const projeler = (): string[] => readdirSync(join(kok, 'projeler')).sort()

  it('Bitti: çöp kutusunda en büyük numara olan P-0005 varken yeni proje P-0006 oluyor', async () => {
    mkdirSync(join(kok, 'projeler', 'P-0002'))
    mkdirSync(join(kok, 'cop_kutusu', 'P-0005'))
    mkdirSync(join(kok, 'cop_kutusu', 'P-0003'))
    expect((await projeOlustur(kok)).kimlik).toBe('P-0006')
  })

  it('Bitti: son_proje_no 9 iken yeni proje P-0010 oluyor', async () => {
    mkdirSync(join(kok, 'projeler', 'P-0003'))
    await kayitYaz(join(kok, 'sistem'), kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 9 }))
    expect((await projeOlustur(kok)).kimlik).toBe('P-0010')
  })

  it('Bitti: yalnızca ozetler\\ içinde P-0007 varken yeni proje P-0008 oluyor', async () => {
    await kayitYaz(join(kok, 'ozetler'), kayit('P-0007', 1, [], { ad: 'silinmiş proje' }))
    expect(projeler()).toEqual([])
    expect((await projeOlustur(kok)).kimlik).toBe('P-0008')
  })

  it('Bitti: okunamayan bir kaynak varken proje oluşmuyor (cop_kutusu klasör değil)', async () => {
    rmSync(join(kok, 'cop_kutusu'), { recursive: true })
    writeFileSync(join(kok, 'cop_kutusu'), 'klasör değil') // var ama klasör olarak okunamıyor
    const s = await yeniProjeOlustur(kok)
    expect(s.durum).toBe('okunamadı')
    if (s.durum !== 'okunamadı') throw new Error('beklenmedik')
    expect(s.kaynaklar).toEqual([{ kaynak: 'cop_kutusu', hata: 'ENOTDIR' }])
    expect(projeler()).toEqual([])
  })

  it('Bitti: okunamayan bir kaynak varken proje oluşmuyor (son_proje_no kaydı bozuk)', async () => {
    writeFileSync(join(kok, 'sistem', `${SON_PROJE_NO_BOLUMU}_r1_deadbeef.dat`), '{bozuk')
    const s = await yeniProjeOlustur(kok)
    expect(s).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'son_proje_no', hata: 'KAYIT_OKUNAMADI' }] })
    expect(projeler()).toEqual([])
  })

  it('son_proje_no: okunan en yeni kayıttan daha yeni bir kayıt okunamıyorsa numara verilmiyor; daha yeni geçerli kayıt yazılınca veriliyor', async () => {
    const sistem = join(kok, 'sistem')
    const r1 = await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 4 }))
    writeFileSync(join(sistem, `${SON_PROJE_NO_BOLUMU}_r2_0badf00d.dat`), '{bozuk')
    expect(await siradakiProjeNumarasi(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'son_proje_no', hata: 'EN_YENI_KAYIT_OKUNAMADI' }] })
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 3, [r1], { no: 6 }))
    expect(await siradakiProjeNumarasi(kok)).toMatchObject({ durum: 'bulundu', no: 7 })
  })

  it('son_proje_no: okunan en yeni kayıtla aynı sıra numaralı bir kayıt bozukken numara verilmiyor, proje oluşmuyor; daha yeni geçerli kayıt yazılınca veriliyor', async () => {
    const sistem = join(kok, 'sistem')
    const r1 = await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 4 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 2, [r1], { no: 5 }))
    writeFileSync(join(sistem, `${SON_PROJE_NO_BOLUMU}_r2_0badf00d.dat`), '{bozuk') // aynı n=2, belki daha büyük no
    expect(await yeniProjeOlustur(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'son_proje_no', hata: 'EN_YENI_KAYIT_OKUNAMADI' }] })
    expect(projeler()).toEqual([])
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 3, [r1], { no: 9 }))
    expect((await projeOlustur(kok)).kimlik).toBe('P-0010')
  })

  it('son_proje_no: okunan en yeni kayıtla aynı sıra numaralı bir kayıt geçersiz değer taşırken numara verilmiyor, proje oluşmuyor', async () => {
    const sistem = join(kok, 'sistem')
    const r1 = await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 4 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 2, [r1], { no: 5 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 2, [r1], { no: -1 }))
    expect(await yeniProjeOlustur(kok)).toEqual({ durum: 'okunamadı', kaynaklar: [{ kaynak: 'son_proje_no', hata: 'EN_YENI_KAYIT_OKUNAMADI' }] })
    expect(projeler()).toEqual([])
  })

  it('son_proje_no: daha eski bir kayıt bozuksa numara veriliyor', async () => {
    const sistem = join(kok, 'sistem')
    writeFileSync(join(sistem, `${SON_PROJE_NO_BOLUMU}_r1_0badf00d.dat`), '{bozuk')
    const r1 = await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 2 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 2, [r1], { no: 3 }))
    expect(await siradakiProjeNumarasi(kok)).toMatchObject({ durum: 'bulundu', no: 4 })
  })

  it('son_proje_no: geçersiz değer okunamayan kayıt sayılıyor; çakışan kayıtlarda büyük olan alınıyor', async () => {
    const sistem = join(kok, 'sistem')
    const r1 = await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 2 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 2, [r1], { no: 'on' }))
    expect((await siradakiProjeNumarasi(kok)).durum).toBe('okunamadı')
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 3, [r1], { no: 12 }))
    await kayitYaz(sistem, kayit(SON_PROJE_NO_BOLUMU, 3, [r1], { no: 8 }))
    expect(await siradakiProjeNumarasi(kok)).toMatchObject({ durum: 'bulundu', no: 13 })
  })

  it('Henüz olmayan kaynaklar 0 sayılıyor; dört kaynağın en büyüğü ayrı ayrı dönüyor', async () => {
    const bos = mkdtempSync(join(tmpdir(), 'arge-numara-bos-'))
    try {
      expect(await siradakiProjeNumarasi(bos)).toEqual({ durum: 'bulundu', no: 1, enBuyukler: { projeler: 0, cop_kutusu: 0, ozetler: 0, son_proje_no: 0 }, olmayanlar: ['cop_kutusu', 'ozetler', 'projeler', 'sistem'] })
    } finally {
      rmSync(bos, { recursive: true, force: true })
    }
    mkdirSync(join(kok, 'projeler', 'P-0004'))
    mkdirSync(join(kok, 'cop_kutusu', 'P-0011_2026-12-21')) // çöp kutusunda adın sonuna ek gelse de numara okunuyor
    await kayitYaz(join(kok, 'ozetler'), kayit('P-0006', 1, [], {}))
    await kayitYaz(join(kok, 'sistem'), kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 9 }))
    expect(await siradakiProjeNumarasi(kok)).toEqual({ durum: 'bulundu', no: 12, enBuyukler: { projeler: 4, cop_kutusu: 11, ozetler: 6, son_proje_no: 9 } })
  })

  it('Ad başındaki numara', () => {
    expect(adinProjeNumarasi('P-0005')).toBe(5)
    expect(adinProjeNumarasi('P-0011_2026-12-21')).toBe(11)
    expect(adinProjeNumarasi('P-x12')).toBeNull()
    expect(adinProjeNumarasi('X-0003')).toBeNull()
  })

  it('Kullanıcı programı son_proje_no kaydını yazmıyor: proje oluştururken sistem\\ değişmiyor', async () => {
    await kayitYaz(join(kok, 'sistem'), kayit(SON_PROJE_NO_BOLUMU, 1, [], { no: 3 }))
    const once = readdirSync(join(kok, 'sistem')).sort()
    await projeOlustur(kok)
    await projeOlustur(kok)
    expect(readdirSync(join(kok, 'sistem')).sort()).toEqual(once)
    expect(projeler()).toEqual(['P-0004', 'P-0005'])
  })
})
