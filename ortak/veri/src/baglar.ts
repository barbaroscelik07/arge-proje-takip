import { bilgiBolumleriniOku } from './bilgiBolumleri'
import type { EtkinMaddeVerisi, TedarikVerisi } from './siparis'

// F2-36: Bağlar (BT-026). Tedarik satırı bir referans ürüne (referans_urun), menşei kartı DMF / CEP tablosundaki bir
// üreticiye (dmf_satiri) satır kimliğiyle bağlıdır. Bağlıyken ad o satırdan okunur. Bağlı satır silinirse bağ kaydında
// kalır ama yok sayılır; son bilinen ad kayda yazılır. Satır geri gelirse (Ctrl+Z) bağ da kendiliğinden geri gelir.
type Dosyalar = Record<string, unknown>
export const BAGLI_TABLOLAR = { referans_urunler: { bolum: 'referans', ad: 'referans_urun' }, ureticiler: { bolum: 'dmf_cep', ad: 'uretici' } } as const
export type BagliTablo = keyof typeof BAGLI_TABLOLAR

// Bağlanılan tablonun satırları: kimlik → satır (tablodaki sırayla).
export function bagSatirlari(dosyalar: Dosyalar, tablo: BagliTablo): Map<string, Record<string, unknown> & { ad: string }> {
  const { bolum, ad } = BAGLI_TABLOLAR[tablo]
  const t = bilgiBolumleriniOku(dosyalar).find((b) => b.kimlik === bolum)?.tablolar.find((x) => x.kimlik === tablo)
  return new Map((t?.satirlar ?? []).map((s) => [s.kimlik, { ...s, ad: typeof s[ad] === 'string' ? s[ad].trim() : '' }]))
}

// Silinen satırın adını, ona bağlı kayıtlara yazar; değişen dosyalar döner.
export function adiAktar(dosyalar: Dosyalar, tablo: string, satir: string): Dosyalar {
  if (!Object.hasOwn(BAGLI_TABLOLAR, tablo)) return {}
  const ad = bagSatirlari(dosyalar, tablo as BagliTablo).get(satir)?.ad
  if (!ad) return {}
  if (tablo === 'referans_urunler') {
    const veri = structuredClone(dosyalar.tedarik) as TedarikVerisi | undefined
    const bagli = Object.values(veri?.satirlar ?? {}).filter((s) => s.referans_urun === satir)
    for (const s of bagli) s.malzeme = ad
    return bagli.length > 0 ? { tedarik: veri } : {}
  }
  const veri = structuredClone(dosyalar.etkin_madde) as EtkinMaddeVerisi | undefined
  const bagli = Object.values(veri?.etkinMaddeler ?? {})
    .flatMap((em) => Object.values(em.menseiler ?? {}))
    .filter((m) => m.dmf_satiri === satir)
  for (const m of bagli) m.uretici = ad
  return bagli.length > 0 ? { etkin_madde: veri } : {}
}

// F2-36: DMF ve CEP hücresi (TASARIM.md "Bilgiler tabloları, Etkin Madde ve Tedarik ayrıntıları" 1). "Yok" seçilince öteki
// bilgiler silinmez, yalnızca gösterilmez. CEP'te versiyon kullanılmaz.
export interface BelgeDurumu {
  durum: 'Var' | 'Yok' | null
  belge_no: string | null
  versiyon: string | null
}
