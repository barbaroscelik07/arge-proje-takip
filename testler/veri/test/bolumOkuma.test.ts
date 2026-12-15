import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { atalar, bolumuOku, kayitMetni, kayitYaz, VERI_SEMA_SURUMU, type Kayit } from '../../../ortak/veri/src/index'

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown = { n }): Kayit => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-15T09:00:00.000Z',
  veri,
  degisenAlanlar: []
})

describe('bölüm okuma (F1-05; yerel geçici klasör)', () => {
  let klasor: string

  // r1–r<son> zinciri yazar; her kayıt bir öncekine dayanır. Yazılan adları döndürür.
  async function zincirYaz(bolum: string, son: number): Promise<string[]> {
    const adlar: string[] = []
    for (let n = 1; n <= son; n++) adlar.push(await kayitYaz(klasor, kayit(bolum, n, n === 1 ? [] : [adlar[n - 2]])))
    return adlar
  }

  beforeEach(() => {
    klasor = mkdtempSync(join(tmpdir(), 'arge-veri-'))
  })

  afterEach(() => {
    rmSync(klasor, { recursive: true, force: true })
  })

  it('Bitti: r1–r5 zincirinde r5 esas alınır; zincir doğru kurulur', async () => {
    const [r1, r2, r3, r4, r5] = await zincirYaz('genel', 5)
    const s = await bolumuOku(klasor, 'genel')
    expect(s.esas?.ad).toBe(r5)
    expect(s.esas?.kayit.veri).toEqual({ n: 5 })
    expect(s.kayitlar.size).toBe(5)
    expect(s.kokler).toEqual([r1])
    expect([...s.cocuklar.entries()].sort()).toEqual([[r1, [r2]], [r2, [r3]], [r3, [r4]], [r4, [r5]]].sort())
    expect(s.cocuklar.has(r5)).toBe(false) // r5 yaprak
    expect(atalar(s, r5)).toEqual([r4, r3, r2, r1])
    expect(atalar(s, r1)).toEqual([])
    expect(s.eksikDayanaklar).toEqual([])
    expect(s.bozuklar).toEqual([])
  })

  it('yalnızca bu bölümün kayıt dosyaları okunur; başka bölümler ve biçime uymayan adlar yok sayılır', async () => {
    const [, r2] = await zincirYaz('genel', 2)
    await zincirYaz('gorevler', 3)
    await zincirYaz('genel_ek', 4) // "genel" ile başlayan başka bölüm
    writeFileSync(join(klasor, 'genel.json'), '{}')
    writeFileSync(join(klasor, 'genel_r9.dat'), '{}')
    writeFileSync(join(klasor, 'genel_r9_aaaaaaaa.dat.tmp'), '{}')
    const s = await bolumuOku(klasor, 'genel')
    expect(s.kayitlar.size).toBe(2)
    expect(s.esas?.ad).toBe(r2)
    expect(s.bozuklar).toEqual([])
  })

  it('en üstteki kayıt bozuksa (yarım yazılmış) atlanır; bir önceki geçerli kayıt esas olur (D2)', async () => {
    const [, , r3] = await zincirYaz('genel', 3)
    const tam = kayitMetni(kayit('genel', 4, [r3]))
    writeFileSync(join(klasor, 'genel_r4_bbbbbbbb.dat'), tam.slice(0, tam.length / 2))
    mkdirSync(join(klasor, 'genel_r5_cccccccc.dat')) // okunamaz
    writeFileSync(join(klasor, 'genel_r6_dddddddd.dat'), kayitMetni(kayit('genel', 7, [r3]))) // içerikteki n adla uyuşmuyor
    const s = await bolumuOku(klasor, 'genel')
    expect(s.esas?.ad).toBe(r3)
    expect(s.bozuklar).toEqual(['genel_r4_bbbbbbbb.dat', 'genel_r5_cccccccc.dat', 'genel_r6_dddddddd.dat'])
    expect(s.kayitlar.size).toBe(3)
  })

  it('aynı n\'de iki kayıt (iki yazar): ikisi de ağaçta aynı dayanağın çocuğu; esas her seferinde aynı', async () => {
    const [, r2] = await zincirYaz('genel', 2)
    const a = await kayitYaz(klasor, kayit('genel', 3, [r2], { yazan: 'A' }), { ekUret: () => 'eeeeeeee' })
    const b = await kayitYaz(klasor, kayit('genel', 3, [r2], { yazan: 'B' }), { ekUret: () => '11111111' })
    const s = await bolumuOku(klasor, 'genel')
    expect(s.cocuklar.get(r2)).toEqual([b, a]) // ada göre
    expect(s.esas?.ad).toBe(b)
    expect((await bolumuOku(klasor, 'genel')).esas?.ad).toBe(b)
  })

  it('birleştirme kaydı iki dayanak taşır; ataları iki dalı da kapsar', async () => {
    const [r1, r2] = await zincirYaz('genel', 2)
    const a3 = await kayitYaz(klasor, kayit('genel', 3, [r2]))
    const b3 = await kayitYaz(klasor, kayit('genel', 3, [r2]))
    const a4 = await kayitYaz(klasor, kayit('genel', 4, [a3]))
    const m5 = await kayitYaz(klasor, kayit('genel', 5, [a4, b3]))
    const s = await bolumuOku(klasor, 'genel')
    expect(s.esas?.ad).toBe(m5)
    expect(new Set(atalar(s, m5))).toEqual(new Set([a4, a3, b3, r2, r1]))
    expect(atalar(s, m5)[0]).toBe(a4) // n'e göre büyükten küçüğe
    expect(s.cocuklar.get(a4)).toEqual([m5])
    expect(s.cocuklar.get(b3)).toEqual([m5])
  })

  it('dayanağı klasörde olmayan kayıt (eski kayıt silinmiş) köktür; eksik dayanak bildirilir, zincir orada durur', async () => {
    const [r1, r2, r3] = await zincirYaz('genel', 3)
    rmSync(join(klasor, r1))
    const s = await bolumuOku(klasor, 'genel')
    expect(s.kokler).toEqual([r2])
    expect(s.eksikDayanaklar).toEqual([r1])
    expect(atalar(s, r3)).toEqual([r2])
  })

  it('boş klasörde esas yok; klasör yoksa hata verilir', async () => {
    const s = await bolumuOku(klasor, 'genel')
    expect(s.esas).toBeNull()
    expect(s.kayitlar.size).toBe(0)
    await expect(bolumuOku(join(klasor, 'yok'), 'genel')).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
