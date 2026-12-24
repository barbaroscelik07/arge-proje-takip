// Excel dosyasından okunan ham değerler. Hata değerleri (#REF! gibi) ve formülün boş sonucu null olarak gelir.
export type HamDeger = string | number | boolean | Date | null

// Bir çalışma sayfasının ham hali. Satır ve sütun numaraları 1'den başlar (Excel'deki gibi).
export class Sayfa {
  constructor(
    readonly ad: string,
    readonly satirSayisi: number,
    readonly sutunSayisi: number,
    private readonly izgara: HamDeger[][]
  ) {}

  deger(satir: number, sutun: number): HamDeger {
    return this.izgara[satir]?.[sutun] ?? null
  }
}
