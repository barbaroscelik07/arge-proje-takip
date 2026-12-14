import { mkdir, stat } from 'node:fs/promises'
import { join } from 'node:path'

// F0-06: Faz 0 test programı ağ klasöründe yalnızca kendi açtığı faz0_test alt klasörüne yazar (KARARLAR 13.12.2026).
export const TEST_KLASORU_ADI = 'faz0_test'

// Seçilen klasörün var olduğunu kontrol eder, içinde faz0_test alt klasörünü açar ve yolunu döndürür.
export async function testKlasorunuHazirla(secilenYol: string): Promise<string> {
  const bilgi = await stat(secilenYol)
  if (!bilgi.isDirectory()) {
    throw new Error(`Seçilen yol bir klasör değil: ${secilenYol}`)
  }
  const testKlasoru = join(secilenYol, TEST_KLASORU_ADI)
  await mkdir(testKlasoru, { recursive: true })
  return testKlasoru
}
