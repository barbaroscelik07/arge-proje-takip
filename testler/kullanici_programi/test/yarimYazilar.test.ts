import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
const ariza = vi.hoisted(() => ({ kod: null as string | null }))
vi.mock('node:fs', async (asil) => {
  const fs = await asil<typeof import('node:fs')>()
  return {
    ...fs,
    readFileSync: (yol: string, ...a: unknown[]) => {
      if (ariza.kod !== null && String(yol).endsWith('yarim_yazilar.json')) throw Object.assign(new Error(ariza.kod), { code: ariza.kod })
      return (fs.readFileSync as (...x: unknown[]) => unknown)(yol, ...a)
    }
  }
})
import { YARIM_YAZILAR_DOSYASI, YarimYazilar } from '../../../kullanici_programi/src/main/yarimYazilar'

// F3-51: Kaydedilemeyen yarım yazıların dosyası (yarimYazilar.ts). Adlar uydurmadır.
let kok: string
const yazi = (no: string): { no: string; proje: string; alan: string; metin: string } => ({ no, proje: 'Deneme Ürün', alan: 'Doz', metin: `yazı ${no}` })
const dosyada = (): { no: string }[] => JSON.parse(readFileSync(join(kok, YARIM_YAZILAR_DOSYASI), 'utf8')) as { no: string }[]

beforeEach(() => {
  kok = mkdtempSync(join(tmpdir(), 'arge-yarim-'))
})
afterEach(() => {
  ariza.kod = null
  rmSync(kok, { recursive: true, force: true })
})

it('Dosya o an okunamıyor (ör. başka bir program tutuyor): üstüne yazılmıyor, eski yazılar kalıyor', async () => {
  const y = new YarimYazilar(kok)
  await y.sakla(yazi('1'))
  ariza.kod = 'EBUSY'
  await expect(y.sakla(yazi('2'))).rejects.toThrow('EBUSY')
  y.acikYazilar([yazi('3')])
  y.oturumKapaniyor()
  await y.alindi()
  ariza.kod = null
  expect(dosyada().map((x) => x.no)).toEqual(['1'])
  await y.sakla(yazi('4'))
  expect((await y.oku()).map((x) => x.no)).toEqual(['1', '4'])
})

it('Dosyanın içeriği bozuk: boş sayılıyor, yeni yazı saklanıyor', async () => {
  writeFileSync(join(kok, YARIM_YAZILAR_DOSYASI), '[{"no":')
  const y = new YarimYazilar(kok)
  expect(await y.oku()).toEqual([])
  await y.sakla(yazi('1'))
  expect(dosyada().map((x) => x.no)).toEqual(['1'])
})
