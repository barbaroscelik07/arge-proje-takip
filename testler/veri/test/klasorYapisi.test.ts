import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { KLASORLER, klasorYapisiniKur } from '../../../ortak/veri/src/index'

describe('klasör yapısı (F1-17; yerel geçici klasör)', () => {
  let kok: string

  beforeEach(() => {
    kok = mkdtempSync(join(tmpdir(), 'arge-yapi-'))
  })

  afterEach(() => {
    rmSync(kok, { recursive: true, force: true })
  })

  it('Bitti: boş bir kökte altı klasör oluşuyor (ozetler\\ F1-19 ile eklendi)', async () => {
    const s = await klasorYapisiniKur(kok)
    expect(s.olusturulanlar).toEqual(['sistem', 'projeler', 'ozetler', 'cop_kutusu', 'yedekler', 'hata_kayitlari'])
    expect(s.varOlanlar).toEqual([])
    expect(s.sorunlar).toEqual([])
    expect(readdirSync(kok).sort()).toEqual([...KLASORLER].sort())
    for (const k of KLASORLER) expect(statSync(join(kok, k)).isDirectory()).toBe(true)
  })

  it('Bitti: var olan klasörlere dokunulmuyor; yalnızca eksikler oluşuyor', async () => {
    mkdirSync(join(kok, 'projeler', 'P-0001'), { recursive: true })
    writeFileSync(join(kok, 'projeler', 'P-0001', 'genel_r1_aaaaaaaa.dat'), 'icerik')
    mkdirSync(join(kok, 'sistem'))
    writeFileSync(join(kok, 'sistem', 'ayarlar.json'), '{"a":1}')
    const once = { projeler: statSync(join(kok, 'projeler')).mtimeMs, sistem: statSync(join(kok, 'sistem')).mtimeMs }

    const s = await klasorYapisiniKur(kok)
    expect(s.varOlanlar).toEqual(['sistem', 'projeler'])
    expect(s.olusturulanlar).toEqual(['ozetler', 'cop_kutusu', 'yedekler', 'hata_kayitlari'])
    expect(s.sorunlar).toEqual([])
    expect(readdirSync(join(kok, 'projeler'))).toEqual(['P-0001'])
    expect(readFileSync(join(kok, 'projeler', 'P-0001', 'genel_r1_aaaaaaaa.dat'), 'utf8')).toBe('icerik')
    expect(readdirSync(join(kok, 'sistem'))).toEqual(['ayarlar.json'])
    expect(readFileSync(join(kok, 'sistem', 'ayarlar.json'), 'utf8')).toBe('{"a":1}')
    expect(statSync(join(kok, 'projeler')).mtimeMs).toBe(once.projeler)
    expect(statSync(join(kok, 'sistem')).mtimeMs).toBe(once.sistem)
  })

  it('İkinci çağrı hiçbir şey oluşturmuyor', async () => {
    await klasorYapisiniKur(kok)
    const s = await klasorYapisiniKur(kok)
    expect(s.olusturulanlar).toEqual([])
    expect(s.varOlanlar).toEqual([...KLASORLER])
    expect(s.sorunlar).toEqual([])
  })

  it('Aynı adda dosya varsa ona dokunulmuyor ve sorun olarak dönüyor; diğer klasörler oluşuyor', async () => {
    writeFileSync(join(kok, 'yedekler'), 'dosya')
    const s = await klasorYapisiniKur(kok)
    expect(s.sorunlar).toEqual([{ klasor: 'yedekler', hata: 'klasör değil' }])
    expect(readFileSync(join(kok, 'yedekler'), 'utf8')).toBe('dosya')
    expect(s.olusturulanlar).toEqual(['sistem', 'projeler', 'ozetler', 'cop_kutusu', 'hata_kayitlari'])
  })

  it('Kök yoksa oluşturulmuyor; her klasör için hata kodu dönüyor, yol içermiyor', async () => {
    const yok = join(kok, 'yok')
    const s = await klasorYapisiniKur(yok)
    expect(existsSync(yok)).toBe(false)
    expect(s.olusturulanlar).toEqual([])
    expect(s.sorunlar).toEqual(KLASORLER.map((klasor) => ({ klasor, hata: 'ENOENT' })))
  })
})
