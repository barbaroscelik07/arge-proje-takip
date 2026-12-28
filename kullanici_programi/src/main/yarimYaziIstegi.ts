import type { YaziIstegi } from '../kopru'

// F3-42: Kutuda yarım kalan yazının ekrandan istenmesi (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1). Ortak klasör
// değişmeden ve projeye Excel'den aktarım başlamadan hemen önce istenir: yazı, değişiklikler hâlâ alınırken verilmiş olur ve öteki
// bekleyen değişikliklerle birlikte yazılır. Ekran yanıt vermezse (ör. donmuş) YAZI_BEKLEME_MS sonra beklenmez.
export const YAZI_BEKLEME_MS = 2_000

export class YarimYaziIstegi {
  private sonNo = 0
  private readonly bekleyen = new Map<number, (yanit: boolean) => void>()

  // iste verilmezse ekran yoktur (ör. test): beklenmez.
  constructor(
    private readonly iste?: (istek: YaziIstegi) => void,
    private readonly sure = YAZI_BEKLEME_MS
  ) {}

  // true: ekran yanıt verdi.
  async al(proje: string | null = null): Promise<boolean> {
    if (this.iste === undefined) return false
    const no = ++this.sonNo
    let z: ReturnType<typeof setTimeout> | undefined
    const yanit = await new Promise<boolean>((r) => {
      this.bekleyen.set(no, r)
      z = setTimeout(() => r(false), this.sure)
      this.iste!({ no, proje })
    })
    clearTimeout(z)
    this.bekleyen.delete(no)
    return yanit
  }

  verildi(no: number): void {
    this.bekleyen.get(no)?.(true)
  }
}
