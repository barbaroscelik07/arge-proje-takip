import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { describe, it, expect } from 'vitest'
import { projeRaporu } from '../../../ortak/raporlar/src/index.js'
import { VARSAYILAN_MILESTONE_TANIMI } from '../../../ortak/veri/src/index.js'
import { KAYNAKLAR, KIMLIKLER } from './yardimci/kaynaklar.js'
import { ORNEKLER } from './yardimci/ornekProjeler.js'

// Denetimde açılan örnek dosyalar (E 19). ORNEK_KLASORU verilirse dosyalar oraya yazılır:
//   ORNEK_KLASORU=ornekler npx vitest run test/projeRaporuOrnek.test.ts
describe('örnek Proje Raporu dosyaları', () => {
  it.each(ORNEKLER)('%s üretilir', async (ad, veri) => {
    const dosya = await projeRaporu({ veriler: veri(), tanim: VARSAYILAN_MILESTONE_TANIMI, simdi: new Date(), kimlik: KIMLIKLER }, KAYNAKLAR)
    expect(dosya.length).toBeGreaterThan(10_000)
    const klasor = process.env['ORNEK_KLASORU']
    if (klasor === undefined) return
    await mkdir(klasor, { recursive: true })
    await writeFile(join(klasor, `${ad}.xlsx`), dosya)
  })
})
