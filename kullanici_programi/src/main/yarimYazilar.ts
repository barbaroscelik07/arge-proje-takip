import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { SaklananYazi } from '../kopru'
import { jsonYaz } from './yerelBilgi'

// F3-51: Kaydedilemeyen yarım yazılar bu bilgisayarda saklanır, sonraki açılışta şeritte görünür ve "Tamam"a basılınca silinir
// (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 4). Ağa yazılmaz.
// Oturum kapanırken Windows programı beklemeden sonlandırabilir; ekrandan yazı istemeye vakit kalmayabilir. Bu yüzden ekran,
// açık kutulardaki ve pencerelerdeki yazıyı çalışırken de bildirir (acikYazilar; bellekte durur) ve oturum kapanırken önce bunlar
// saklanır. Ekrandan yazı alınabilirse yerlerine kaydedilemeyenler geçer (alindi).
export const YARIM_YAZILAR_DOSYASI = 'yarim_yazilar.json'
type Kayit = SaklananYazi & { gecici?: true }

const gecerli = (v: unknown): v is Kayit => typeof v === 'object' && v !== null && ['no', 'alan', 'metin'].every((a) => typeof (v as Record<string, unknown>)[a] === 'string')

export class YarimYazilar {
  private acik: SaklananYazi[] = []
  private sira: Promise<unknown> = Promise.resolve()
  constructor(private readonly yerelKok: string) {}

  private dosyadan(): Kayit[] {
    try {
      const v = JSON.parse(readFileSync(join(this.yerelKok, YARIM_YAZILAR_DOSYASI), 'utf8')) as unknown
      return Array.isArray(v) ? v.filter(gecerli) : []
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'ENOENT' || e instanceof SyntaxError) return []
      throw e // okunamadı: üstüne yazılmaz
    }
  }

  private degistir(f: (l: Kayit[]) => Kayit[]): Promise<void> {
    const bu = this.sira.then(async () => {
      const once = this.dosyadan()
      const sonra = f(once)
      if (JSON.stringify(sonra) !== JSON.stringify(once)) await jsonYaz(this.yerelKok, YARIM_YAZILAR_DOSYASI, sonra)
    })
    this.sira = bu.catch(() => undefined)
    return bu
  }

  async oku(): Promise<SaklananYazi[]> {
    await this.sira
    return this.dosyadan().map(({ gecici: _, ...y }) => y)
  }
  sakla(yazi: SaklananYazi): Promise<void> {
    return gecerli(yazi) ? this.degistir((l) => (l.some((x) => x.no === yazi.no) ? l : [...l, yazi])) : Promise.resolve()
  }
  sil(no: string): Promise<void> {
    return this.degistir((l) => l.filter((x) => x.no !== no))
  }
  bitti(): Promise<unknown> {
    return this.sira
  }

  acikYazilar(liste: SaklananYazi[]): void {
    this.acik = Array.isArray(liste) ? liste.filter(gecerli) : []
  }
  // Eşzamanlı: işlev dönünce yazılmıştır.
  oturumKapaniyor(): void {
    if (this.acik.length === 0) return
    try {
      const dosya = join(this.yerelKok, YARIM_YAZILAR_DOSYASI)
      mkdirSync(this.yerelKok, { recursive: true })
      writeFileSync(`${dosya}.oturum`, JSON.stringify([...this.dosyadan(), ...this.acik.map((y) => ({ ...y, gecici: true }))]), 'utf8')
      renameSync(`${dosya}.oturum`, dosya)
    } catch {
      // yerel diske yazılamadı: ekrandan alınabilirse kaydedilir
    }
  }
  alindi(): Promise<void> {
    return this.degistir((l) => l.filter((x) => x.gecici !== true)).catch(() => undefined)
  }
}
