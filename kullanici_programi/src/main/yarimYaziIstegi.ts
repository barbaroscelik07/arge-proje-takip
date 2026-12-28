import type { YaziIstegi } from '../kopru'

// F3-42: Kutuda yarım kalan yazının ekrandan istenmesi (TASARIM.md "Ekran salt okunur olurken yarım kalan yazı" 1). Ortak klasör
// değişmeden ve projeye Excel'den aktarım başlamadan hemen önce istenir: yazı, değişiklikler hâlâ alınırken verilmiş olur ve öteki
// bekleyen değişikliklerle birlikte yazılır. Ekran yanıt vermezse (ör. donmuş) YAZI_BEKLEME_MS sonra beklenmez.
export const YAZI_BEKLEME_MS = 2_000

export class YarimYaziIstegi {
  private sonNo = 0
  private readonly bekleyen = new Map<number, () => void>()

  // iste verilmezse ekran yoktur (ör. test): beklenmez.
  constructor(
    private readonly iste?: (istek: YaziIstegi) => void,
    private readonly sure = YAZI_BEKLEME_MS
  ) {}

  async al(proje: string | null = null): Promise<void> {
    if (this.iste === undefined) return
    const no = ++this.sonNo
    let z: ReturnType<typeof setTimeout> | undefined
    await new Promise<void>((r) => {
      this.bekleyen.set(no, r)
      z = setTimeout(r, this.sure)
      this.iste!({ no, proje })
    })
    clearTimeout(z)
    this.bekleyen.delete(no)
  }

  verildi(no: number): void {
    this.bekleyen.get(no)?.()
  }
}
