import type { YaziIstegi, YaziYaniti } from '../kopru'

// F3-42: Kutuda yarım kalan yazının ekrandan istenmesi (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1). Ortak klasör
// değişmeden ve projeye Excel'den aktarım başlamadan hemen önce istenir: yazı, değişiklikler hâlâ alınırken verilmiş olur ve öteki
// bekleyen değişikliklerle birlikte yazılır. Ekran yanıt vermezse (ör. donmuş) YAZI_BEKLEME_MS sonra beklenmez.
// F3-51: Program kapatılırken de istenir. Ekranda, içine bir şey yazılmış açık pencere varsa ekran önce sorar ("soruluyor");
// yanıt beklenir. Oturum kapanıyorsa sorulmaz ve daha kısa beklenir.
export const YAZI_BEKLEME_MS = 2_000
export const OTURUM_BEKLEME_MS = 500

export class YarimYaziIstegi {
  private sonNo = 0
  private readonly bekleyen = new Map<number, (yanit: YaziYaniti) => void>()

  // iste verilmezse ekran yoktur (ör. test): beklenmez.
  constructor(
    private readonly iste?: (istek: YaziIstegi) => void,
    private readonly sure = YAZI_BEKLEME_MS
  ) {}

  // null: ekran yanıt vermedi.
  private async gonder(istek: Omit<YaziIstegi, 'no'>, sure: number): Promise<boolean | null> {
    if (this.iste === undefined) return null
    const no = ++this.sonNo
    let z: ReturnType<typeof setTimeout> | undefined
    const yanit = await new Promise<boolean | null>((r) => {
      const sureBaslat = (): void => void (z = setTimeout(() => r(null), sure))
      this.bekleyen.set(no, (y) => {
        if (typeof y === 'boolean') return r(y)
        clearTimeout(z)
        if (y === 'veriliyor') sureBaslat()
      })
      sureBaslat()
      this.iste!({ no, ...istek })
    })
    clearTimeout(z)
    this.bekleyen.delete(no)
    return yanit
  }

  // true: ekran yanıt verdi.
  async al(proje: string | null = null): Promise<boolean> {
    return (await this.gonder({ proje }, this.sure)) !== null
  }

  // F3-51: Program kapatılıyor. kapat: false ise kullanıcı "Geri dön" dedi. alindi: ekran yazıyı verdi.
  async kapanista(oturum = false): Promise<{ kapat: boolean; alindi: boolean }> {
    const yanit = await this.gonder({ proje: null, kapanis: oturum ? 'oturum' : 'sor' }, oturum ? Math.min(OTURUM_BEKLEME_MS, this.sure) : this.sure)
    return { kapat: yanit !== false, alindi: yanit === true }
  }

  verildi(no: number, yanit: YaziYaniti = true): void {
    this.bekleyen.get(no)?.(yanit)
  }
}
