import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ProjeFiltresi, Tercihler } from '../kopru'
import { jsonYaz } from './yerelBilgi'

// F4-26: Kişisel tercihler yalnızca bu bilgisayarda, C:\ARGE_Takip\tercihler.json dosyasında saklanır (TASARIM.md "Diğer"; D7).
// Ortak klasöre bağlı değildir: klasör değişince taşınmaz, silinmez. Okunamayan dosya boş sayılır.
export const TERCIHLER_DOSYASI = 'tercihler.json'

const filtreMi = (v: unknown): v is ProjeFiltresi => typeof v === 'object' && v !== null && !Array.isArray(v) && Object.values(v).every((d) => Array.isArray(d) && d.every((x) => typeof x === 'string'))

export class TercihDeposu {
  private sira: Promise<unknown> = Promise.resolve()
  constructor(private readonly yerelKok: string) {}

  private async dosyadan(): Promise<Record<string, unknown>> {
    try {
      const v = JSON.parse(await readFile(join(this.yerelKok, TERCIHLER_DOSYASI), 'utf8')) as unknown
      return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {}
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT' || e instanceof SyntaxError) return {}
      throw e // okunamadı: üstüne yazılmaz
    }
  }

  async oku(): Promise<Tercihler> {
    await this.sira
    const { projeFiltresi } = await this.dosyadan().catch((): Record<string, unknown> => ({}))
    return filtreMi(projeFiltresi) ? { projeFiltresi } : {}
  }

  // Yalnızca verilen tercihler değişir; dosyadaki ötekiler (daha yeni sürümün yazdığı da) kalır.
  yaz(t: Tercihler): Promise<void> {
    if (!filtreMi(t?.projeFiltresi)) return Promise.resolve()
    const { projeFiltresi } = t
    const bu = this.sira.then(async () => jsonYaz(this.yerelKok, TERCIHLER_DOSYASI, { ...(await this.dosyadan()), projeFiltresi }))
    this.sira = bu.catch(() => undefined)
    return bu
  }

  bitti(): Promise<unknown> {
    return this.sira
  }
}
