// Excel dosyasından okunan ham değerler. Hata değerleri (#REF! gibi) ve formülün boş sonucu null olarak gelir.
export type HamDeger = string | number | boolean | Date | null

// Bir çalışma sayfasının ham hali. Satır ve sütun numaraları 1'den başlar (Excel'deki gibi).
export class Sayfa {
  constructor(
    readonly ad: string,
    readonly satirSayisi: number,
    readonly sutunSayisi: number,
    private readonly izgara: HamDeger[][],
    // Hücre sayı biçimi (ör. "0%"); bilinmiyorsa boş. Yüzde kuralı için kullanılır.
    private readonly bicimIzgarasi: Array<Array<string | undefined>> = [],
    // Formül hücreleri ("satır:sütun"). Programın kendi hesapladığı sütunlarda formül sonucu bilgi sayılmaz.
    private readonly formuller: ReadonlySet<string> = new Set()
  ) {}

  deger(satir: number, sutun: number): HamDeger {
    return this.izgara[satir]?.[sutun] ?? null
  }

  formulMu(satir: number, sutun: number): boolean {
    return this.formuller.has(`${satir}:${sutun}`)
  }

  bicim(satir: number, sutun: number): string | undefined {
    return this.bicimIzgarasi[satir]?.[sutun]
  }
}
