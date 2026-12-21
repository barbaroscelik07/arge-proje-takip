import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-20b: Yerel kopyadaki bir dosyanın okunamaması (ör. başka bir program dosyayı o an kilitledi) taklit edilir:
// node:fs/promises sarılır ve yolu listedeki parçalardan birini içeren readFile çağrıları EBUSY ile reddedilir.
const kilit = vi.hoisted(() => ({ yollar: [] as string[] }))
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  return {
    ...m,
    readFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (typeof yol === 'string' && kilit.yollar.some((k) => yol.includes(k))) throw Object.assign(new Error('kilitli (test)'), { code: 'EBUSY' })
      return (m.readFile as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.readFile
  }
})

const { bolumuYereldenOku, cakismalariBul, kayitYaz, VERI_SEMA_SURUMU } = await import('../../../ortak/veri/src/index')

const kayit = (n: number, dayanak: string[]) => ({
  sema: VERI_SEMA_SURUMU,
  bolum: 'genel',
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri: { n },
  degisenAlanlar: [] as string[]
})

describe('yerel kopya okunamazsa (F1-20b)', () => {
  let kok: string
  let ag: string
  let yerel: string
  let adlar: string[]

  beforeEach(async () => {
    kok = mkdtempSync(join(tmpdir(), 'arge-yerel-okuma-'))
    ag = resolve(kok, 'ag')
    yerel = resolve(kok, 'yerel')
    mkdirSync(ag)
    adlar = []
    for (let n = 1; n <= 5; n++) adlar.push(await kayitYaz(ag, kayit(n, n === 1 ? [] : [adlar[n - 2]])))
    kilit.yollar = []
  })

  afterEach(() => {
    kilit.yollar = []
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: yerel okuma bilerek başarısız yapılınca okuma ağdan doğru sonucu veriyor, kayıt bozuk işaretlenmiyor, çakışma yok', async () => {
    await bolumuYereldenOku(ag, yerel, 'genel') // yerel kopya dolu
    kilit.yollar = [join(yerel, adlar[2])] // yerel r3 o an kilitli
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(s.yerelKopyaHatasi).toBe('EBUSY')
    expect(s.esas?.ad).toBe(adlar[4])
    expect([...s.kayitlar.keys()].sort()).toEqual([...adlar].sort())
    expect(s.bozuklar).toEqual([])
    expect(s.bozukDosyaVar).toBe(false)
    expect(s.eksikDayanaklar).toEqual([])
    const c = cakismalariBul(s)
    expect(c.cakisanlar).toEqual([])
    expect(c.dalUclari).toEqual([])
    // Kilit kalkınca yerel kopyadan okunuyor
    kilit.yollar = []
    const sonra = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sonra.yerelKopyaHatasi).toBeUndefined()
    expect(sonra.kayitlar.size).toBe(5)
  })

  it('İlk okumada (yerel kopya yeni yazılmışken) yerel dosyalar okunamazsa da ağdan doğru sonuç', async () => {
    kilit.yollar = [yerel]
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(s.yerelKopyaHatasi).toBe('EBUSY')
    expect(s.kayitlar.size).toBe(5)
    expect(s.bozukDosyaVar).toBe(false)
    expect(cakismalariBul(s).dalUclari).toEqual([])
  })

  it('Ağdaki dosya da okunamıyorsa hata yalıtımı (F1-16): o kayıt bozuk, bir önceki geçerli kayıt esas', async () => {
    await bolumuYereldenOku(ag, yerel, 'genel')
    kilit.yollar = [adlar[4]] // r5 hem yerelde hem ağda okunamıyor
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(s.bozuklar).toEqual([adlar[4]])
    expect(s.bozukDosyaVar).toBe(true)
    expect(s.esas?.ad).toBe(adlar[3])
    expect(s.kayitlar.size).toBe(4)
  })

  it('İçeriği gerçekten bozuk dosya (ağda da bozuk) bozuk sayılmaya devam ediyor; ağdan baştan okunmuyor', async () => {
    writeFileSync(join(ag, 'genel_r6_deadbeef.dat'), '{bozuk')
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(s.yerelKopyaHatasi).toBeUndefined()
    expect(s.bozuklar).toEqual(['genel_r6_deadbeef.dat'])
    expect(s.esas?.ad).toBe(adlar[4])
  })
})
