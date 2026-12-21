import { mkdirSync, mkdtempSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-20a: Yerel kopyaya yazmayı bilerek başarısız yapmak için node:fs/promises sarılır: "yerelDolu" iken yerel
// klasörün altındaki writeFile ve mkdir çağrıları ENOSPC (disk dolu) ile reddedilir.
const yerelDisk = vi.hoisted(() => ({ kok: '', dolu: false }))
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  const yerelde = (yol: unknown): boolean => yerelDisk.dolu && yerelDisk.kok !== '' && typeof yol === 'string' && yol.startsWith(yerelDisk.kok)
  const dolu = (): never => {
    throw Object.assign(new Error('disk dolu (test)'), { code: 'ENOSPC' })
  }
  return {
    ...m,
    writeFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (yerelde(yol)) dolu()
      return (m.writeFile as (...a: unknown[]) => Promise<void>)(yol, ...geri)
    }) as typeof m.writeFile,
    mkdir: (async (yol: unknown, ...geri: unknown[]) => {
      if (yerelde(yol)) dolu()
      return (m.mkdir as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.mkdir
  }
})

const { bolumuYereldenOku, cakismalariBul, kayitYaz, VERI_SEMA_SURUMU } = await import('../../../ortak/veri/src/index')
type Sonuc = Awaited<ReturnType<typeof bolumuYereldenOku>>

const kayit = (bolum: string, n: number, dayanak: string[]) => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri: { n },
  degisenAlanlar: [] as string[]
})

describe('yerel kopya: okuma sırası ve yerel yazma hatası (F1-20a)', () => {
  let kok: string
  let ag: string
  let yerel: string
  let adlar: string[]

  async function zincir(son: number): Promise<void> {
    for (let n = adlar.length + 1; n <= son; n++) adlar.push(await kayitYaz(ag, kayit('genel', n, n === 1 ? [] : [adlar[n - 2]])))
  }

  // Okunan sonuç tam mı: esasın n'ine kadar her kayıt var, eksik dayanak yok, çakışma yok, bozuk yok.
  function tam(s: Sonuc): void {
    const n = s.esas?.kayit.n ?? 0
    expect(s.kayitlar.size).toBe(n)
    expect([...s.kayitlar.keys()].sort()).toEqual(adlar.slice(0, n).sort())
    expect(s.eksikDayanaklar).toEqual([])
    expect(s.bozuklar).toEqual([])
    const c = cakismalariBul(s)
    expect(c.cakisanlar).toEqual([])
    expect(c.dalUclari).toEqual([])
  }

  beforeEach(() => {
    kok = mkdtempSync(join(tmpdir(), 'arge-yerel-sira-'))
    ag = resolve(kok, 'ag')
    yerel = resolve(kok, 'yerel')
    mkdirSync(ag)
    adlar = []
    yerelDisk.kok = yerel
    yerelDisk.dolu = false
  })

  afterEach(() => {
    yerelDisk.kok = ''
    yerelDisk.dolu = false
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: aynı bölümün yüzlerce eşzamanlı okumasında hiçbir okuma kayıt eksik göstermiyor ve çakışma bulmuyor', async () => {
    await zincir(30)
    const ilk = await Promise.all(Array.from({ length: 200 }, () => bolumuYereldenOku(ag, yerel, 'genel'))) // boş yerel kopyayla; toplam 300 eşzamanlı okuma
    for (const s of ilk) {
      tam(s)
      expect(s.esas?.kayit.n).toBe(30)
    }
    // Okumalar sürerken ağa yeni kayıtlar ekleniyor
    const okumalar: Promise<Sonuc>[] = []
    for (let tur = 0; tur < 10; tur++) {
      await zincir(30 + (tur + 1) * 3)
      for (let i = 0; i < 10; i++) okumalar.push(bolumuYereldenOku(ag, yerel, 'genel'))
    }
    const sonuclar = await Promise.all(okumalar)
    for (const s of sonuclar) tam(s)
    expect(sonuclar.at(-1)?.esas?.kayit.n).toBe(60)
  }, 120_000)

  it('Bitti: yerel yazma bilerek başarısız yapılınca okuma ağdan doğru sonucu veriyor (yerel klasör hiç yok)', async () => {
    await zincir(5)
    yerelDisk.dolu = true
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    tam(s)
    expect(s.esas?.kayit.n).toBe(5)
    expect(s.yerelKopyaHatasi).toBe('ENOSPC')
    expect(s.esitleme).toBeNull()
  })

  it('Yerel kopya varken yeni dosya yerele yazılamazsa okuma ağdan doğru sonucu veriyor; disk düzelince yerel kopya tamamlanıyor', async () => {
    await zincir(4)
    await bolumuYereldenOku(ag, yerel, 'genel')
    await zincir(7)
    yerelDisk.dolu = true
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    tam(s)
    expect(s.esas?.kayit.n).toBe(7)
    expect(s.yerelKopyaHatasi).toBe('ENOSPC')
    yerelDisk.dolu = false
    const sonra = await bolumuYereldenOku(ag, yerel, 'genel')
    tam(sonra)
    expect(sonra.yerelKopyaHatasi).toBeUndefined()
    expect(readdirSync(yerel).sort()).toEqual([...adlar].sort())
  })

  it('Ağ klasörü okunamıyorsa okuma yine hata veriyor (yerel yazma hatası değil)', async () => {
    await expect(bolumuYereldenOku(join(kok, 'yok'), yerel, 'genel')).rejects.toMatchObject({ code: 'ENOENT' })
  })
})
