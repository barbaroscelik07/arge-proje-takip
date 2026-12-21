import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// F1-20: Ağdan yapılan okumaları saymak için node:fs/promises sarılır; ağ klasörünün altındaki readFile ve readdir
// çağrıları kaydedilir. Bu sayım veri katmanının kendi raporundan bağımsızdır (bolumuOku dahil bütün okumaları görür).
const sayac = vi.hoisted(() => ({ ag: '', okunanlar: [] as string[], listelemeler: 0 }))
vi.mock('node:fs/promises', async (gercek) => {
  const m = await gercek<typeof import('node:fs/promises')>()
  const agda = (yol: unknown): boolean => sayac.ag !== '' && typeof yol === 'string' && yol.startsWith(sayac.ag)
  return {
    ...m,
    readFile: (async (yol: unknown, ...geri: unknown[]) => {
      if (agda(yol)) sayac.okunanlar.push((yol as string).slice(sayac.ag.length + 1))
      return (m.readFile as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.readFile,
    readdir: (async (yol: unknown, ...geri: unknown[]) => {
      if (agda(yol)) sayac.listelemeler++
      return (m.readdir as (...a: unknown[]) => Promise<unknown>)(yol, ...geri)
    }) as typeof m.readdir
  }
})

const { bolumuYereldenOku, kayitYaz, yerelKopyayiEsitle, VERI_SEMA_SURUMU } = await import('../../../ortak/veri/src/index')

const kayit = (bolum: string, n: number, dayanak: string[], veri: unknown = { n }) => ({
  sema: VERI_SEMA_SURUMU,
  bolum,
  n,
  dayanak,
  tarih: '2026-12-21T09:00:00.000Z',
  veri,
  degisenAlanlar: [] as string[]
})

describe('yerel kopya ve değişiklik bulma (F1-20; yerel geçici klasörler)', () => {
  let kok: string
  let ag: string
  let yerel: string
  let son: string
  let n: number

  // Ağ klasörüne (sayılmadan) bir sonraki genel kaydını yazar.
  async function agaYaz(adet: number): Promise<string[]> {
    const eski = sayac.ag
    sayac.ag = ''
    const adlar: string[] = []
    try {
      for (let i = 0; i < adet; i++) {
        n++
        son = await kayitYaz(ag, kayit('genel', n, n === 1 ? [] : [son]))
        adlar.push(son)
      }
    } finally {
      sayac.ag = eski
    }
    return adlar
  }

  const sifirla = (): void => {
    sayac.okunanlar = []
    sayac.listelemeler = 0
  }

  beforeEach(() => {
    kok = mkdtempSync(join(tmpdir(), 'arge-yerel-'))
    ag = resolve(kok, 'ag')
    yerel = resolve(kok, 'yerel')
    mkdirSync(ag)
    n = 0
    son = ''
    sayac.ag = ag
    sifirla()
  })

  afterEach(() => {
    sayac.ag = ''
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: ikinci okumada ağdan yalnızca yeni dosyalar okunuyor (okuma sayısı ölçülüyor)', async () => {
    const ilkler = await agaYaz(5)
    const birinci = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar.sort()).toEqual([...ilkler].sort()) // ilk okumada beşi de ağdan
    expect(birinci.esas?.kayit.n).toBe(5)
    expect(readdirSync(yerel).sort()).toEqual([...ilkler].sort())

    const yeniler = await agaYaz(2)
    sifirla()
    const ikinci = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.listelemeler).toBe(1) // ağdan yalnızca klasör listesi
    expect(sayac.okunanlar.sort()).toEqual([...yeniler].sort()) // ağdan yalnızca iki yeni dosya
    expect(ikinci.esitleme!.agdanOkunanlar).toEqual([...yeniler].sort())
    expect(ikinci.esas?.ad).toBe(yeniler[1])
    expect(ikinci.esas?.kayit.n).toBe(7)
    expect(ikinci.kayitlar.size).toBe(7)
  })

  it('Değişiklik yoksa ağdan hiçbir dosya okunmuyor', async () => {
    await agaYaz(3)
    await bolumuYereldenOku(ag, yerel, 'genel')
    sifirla()
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar).toEqual([])
    expect(s.esas?.kayit.n).toBe(3)
  })

  it('Değişme tarihine bakılmıyor: ağdaki bir dosyanın tarihi değişse de yeniden okunmuyor', async () => {
    const [r1] = await agaYaz(2)
    await yerelKopyayiEsitle(ag, yerel)
    utimesSync(join(ag, r1), new Date('2030-01-01'), new Date('2030-01-01'))
    sifirla()
    await yerelKopyayiEsitle(ag, yerel)
    expect(sayac.okunanlar).toEqual([])
  })

  it('Yerel kopya bozuksa o dosya ağdan yeniden okunuyor ve düzeliyor', async () => {
    const [, r2] = await agaYaz(3)
    await yerelKopyayiEsitle(ag, yerel)
    writeFileSync(join(yerel, r2), '{yarım')
    sifirla()
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar).toEqual([r2])
    expect(s.esitleme!.yereldeBozuklar).toEqual([r2])
    expect(s.bozukDosyaVar).toBe(false)
    expect(readFileSync(join(yerel, r2), 'utf8')).toBe(readFileSync(join(ag, r2), 'utf8'))
  })

  it('Yerel kopya eksikse ağdan okunuyor; yerel klasör hiç yoksa hepsi ağdan baştan okunuyor', async () => {
    const adlar = await agaYaz(4)
    await yerelKopyayiEsitle(ag, yerel)
    rmSync(join(yerel, adlar[0]))
    sifirla()
    await yerelKopyayiEsitle(ag, yerel)
    expect(sayac.okunanlar).toEqual([adlar[0]])

    rmSync(yerel, { recursive: true })
    sifirla()
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar.sort()).toEqual([...adlar].sort())
    expect(s.esas?.kayit.n).toBe(4)
  })

  it('Ağda silinen dosyanın yerel kopyası siliniyor', async () => {
    const adlar = await agaYaz(3)
    await yerelKopyayiEsitle(ag, yerel)
    rmSync(join(ag, adlar[0])) // ör. ağda temizlik
    sifirla()
    const s = await yerelKopyayiEsitle(ag, yerel)
    expect(s.silinenler).toEqual([adlar[0]])
    expect(readdirSync(yerel).sort()).toEqual(adlar.slice(1).sort())
    expect(sayac.okunanlar).toEqual([])
  })

  it('Ağdan okunamayan yeni dosya yerele yazılmıyor, bölüm bozuk işaretleniyor; sonraki okumada yeniden deneniyor', async () => {
    await agaYaz(2)
    const sorunlu = 'genel_r3_aaaaaaaa.dat'
    mkdirSync(join(ag, sorunlu)) // dosya olarak okunamaz
    const s = await bolumuYereldenOku(ag, yerel, 'genel')
    expect(s.esitleme!.agdanOkunamayanlar).toEqual([sorunlu])
    expect(s.bozuklar).toEqual([sorunlu])
    expect(s.bozukDosyaVar).toBe(true)
    expect(s.esas?.kayit.n).toBe(2)
    expect(readdirSync(yerel)).not.toContain(sorunlu)
    sifirla()
    await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar).toEqual([sorunlu])
  })

  it('Bölüm verilince yalnızca o bölümün dosyaları; kayıt adına uymayan dosyalar ve alt klasörler kopyalanmıyor', async () => {
    await agaYaz(2)
    const eski = sayac.ag
    sayac.ag = ''
    const t = await kayitYaz(ag, kayit('tedarik', 1, []))
    sayac.ag = eski
    writeFileSync(join(ag, 'not.txt'), 'x')
    mkdirSync(join(ag, 'dokumanlar'))
    await bolumuYereldenOku(ag, yerel, 'genel')
    expect(sayac.okunanlar).not.toContain(t)
    expect(readdirSync(yerel).every((a) => a.startsWith('genel_'))).toBe(true)
    sifirla()
    await yerelKopyayiEsitle(ag, yerel)
    expect(sayac.okunanlar).toEqual([t])
    expect(readdirSync(yerel)).not.toContain('not.txt')
    expect(readdirSync(yerel)).not.toContain('dokumanlar')
  })

  it('Ağdaki dosyalara yazılmıyor ve dokunulmuyor', async () => {
    await agaYaz(3)
    const once = readdirSync(ag).map((a) => [a, readFileSync(join(ag, a), 'utf8')])
    await bolumuYereldenOku(ag, yerel, 'genel')
    writeFileSync(join(yerel, readdirSync(yerel)[0]), 'bozuk')
    await bolumuYereldenOku(ag, yerel, 'genel')
    expect(readdirSync(ag).map((a) => [a, readFileSync(join(ag, a), 'utf8')])).toEqual(once)
  })
})
