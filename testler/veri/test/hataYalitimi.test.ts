import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { bolumuOku, kayitYaz, projeleriOku, projeyiOku, eskiKayitlariTemizle, VERI_SEMA_SURUMU, type Kayit } from '../../../ortak/veri/src/index'

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown = { n }): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: []
})

describe('hata yalıtımı (F1-16; yerel geçici klasör)', () => {
  let kok: string

  async function zincirYaz(klasor: string, bolum: string, son: number): Promise<string[]> {
    const adlar: string[] = []
    for (let n = 1; n <= son; n++) adlar.push(await kayitYaz(klasor, kayit(bolum, n, n === 1 ? [] : [adlar[n - 2]])))
    return adlar
  }

  function proje(kimlik: string): string {
    const k = join(kok, 'projeler', kimlik)
    mkdirSync(k, { recursive: true })
    return k
  }

  beforeEach(() => {
    kok = mkdtempSync(join(tmpdir(), 'arge-yalitim-'))
  })

  afterEach(() => {
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: bir projenin bozuk dosyası varken o projenin diğer bölümleri ve öteki projeler okunuyor', async () => {
    const p1 = proje('P-0001')
    const p2 = proje('P-0002')
    const [, g2] = await zincirYaz(p1, 'genel', 2)
    await zincirYaz(p1, 'referans', 3)
    await zincirYaz(p2, 'genel', 2)
    // P-0001 genel bölümünün en yeni kaydı JSON'u bozuk bir dosya
    const bozuk = 'genel_r3_deadbeef.dat'
    writeFileSync(join(p1, bozuk), '{"sema":1,"bolum":"genel",')
    const once = readFileSync(join(p1, bozuk))

    const projeler = await projeleriOku(join(kok, 'projeler'))
    expect(projeler.map((p) => p.kimlik)).toEqual(['P-0001', 'P-0002'])
    const [a, b] = projeler

    // Bozuk dosya atlanır, bir önceki geçerli kayıt kullanılır, bölüm işaretlenir
    const genel = a.bolumler.get('genel')!
    expect(genel.esas?.ad).toBe(g2)
    expect(genel.bozuklar).toEqual([bozuk])
    expect(genel.bozukDosyaVar).toBe(true)
    expect(a.bozukBolumler).toEqual(['genel'])
    expect(a.hata).toBeUndefined()
    expect(a.okunamayanBolumler).toEqual([])
    // Aynı projenin diğer bölümü okunur ve işaretlenmez
    expect(a.bolumler.get('referans')!.esas?.kayit.veri).toEqual({ n: 3 })
    expect(a.bolumler.get('referans')!.bozukDosyaVar).toBe(false)
    // Öteki proje okunur
    expect(b.bolumler.get('genel')!.esas?.kayit.veri).toEqual({ n: 2 })
    expect(b.bozukBolumler).toEqual([])

    // Bozuk dosyaya yazılmaz: yeni kayıt yeni ada yazılır
    const yeni = await kayitYaz(p1, kayit('genel', 3, [g2]))
    expect(yeni).not.toBe(bozuk)
    expect(readFileSync(join(p1, bozuk))).toEqual(once)
  })

  it('Bozuk dosya otomatik silinmez: esastan 10’dan fazla gerideki temizlikten sonra da duruyor', async () => {
    const p1 = proje('P-0001')
    const bozuk = 'genel_r1_00000000.dat'
    writeFileSync(join(p1, bozuk), 'bozuk')
    await zincirYaz(p1, 'genel', 15)
    const t = await eskiKayitlariTemizle(p1, await bolumuOku(p1, 'genel'))
    expect(t.silinenler.length).toBe(4) // r1–r4 geçerli kayıtları
    expect(readdirSync(p1)).toContain(bozuk)
    expect((await bolumuOku(p1, 'genel')).bozukDosyaVar).toBe(true)
  })

  it('Biçimi geçersiz (JSON doğru ama alanları eksik) dosya da bozuk sayılır', async () => {
    const p1 = proje('P-0001')
    await zincirYaz(p1, 'genel', 1)
    writeFileSync(join(p1, 'genel_r2_0badf00d.dat'), JSON.stringify({ sema: 1, bolum: 'genel', n: 2 }))
    const p = await projeyiOku(p1, 'P-0001')
    expect(p.bolumler.get('genel')!.esas?.kayit.n).toBe(1)
    expect(p.bozukBolumler).toEqual(['genel'])
  })

  it('Bütün kayıtları bozuk bir bölüm: esas yok, bölüm işaretli; diğer bölümler okunuyor', async () => {
    const p1 = proje('P-0001')
    writeFileSync(join(p1, 'patent_r1_11111111.dat'), '')
    await zincirYaz(p1, 'genel', 2)
    const p = await projeyiOku(p1, 'P-0001')
    expect(p.bolumler.get('patent')!.esas).toBeNull()
    expect(p.bozukBolumler).toEqual(['patent'])
    expect(p.bolumler.get('genel')!.esas?.kayit.n).toBe(2)
  })

  it('Kayıt adına uymayan dosyalar ve alt klasörler bölüm sayılmaz', async () => {
    const p1 = proje('P-0001')
    await zincirYaz(p1, 'genel', 1)
    mkdirSync(join(p1, 'dokumanlar'))
    writeFileSync(join(p1, 'not.txt'), 'x')
    const p = await projeyiOku(p1, 'P-0001')
    expect([...p.bolumler.keys()]).toEqual(['genel'])
  })

  it('Klasörü okunamayan proje yalnızca kendisi hatalı sayılır; öteki projeler okunuyor', async () => {
    proje('P-0001')
    const p2 = proje('P-0002')
    await zincirYaz(p2, 'genel', 1)
    const yok = await projeyiOku(join(kok, 'projeler', 'P-9999'), 'P-9999')
    expect(yok.hata).toMatch(/ENOENT/)
    expect(yok.bolumler.size).toBe(0)
    // projeler\ altındaki bir girdi dosya ise (klasör değil) proje sayılmaz
    writeFileSync(join(kok, 'projeler', 'rastgele.dat'), 'x')
    const projeler = await projeleriOku(join(kok, 'projeler'))
    expect(projeler.map((p) => p.kimlik)).toEqual(['P-0001', 'P-0002'])
    expect(projeler[1].bolumler.get('genel')!.esas?.kayit.n).toBe(1)
  })
})
