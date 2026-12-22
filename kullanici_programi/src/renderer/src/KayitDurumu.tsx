// F2-24: Ağa yazılamayıp bekleyen kayıt varsa "Kaydedilmeyi bekliyor" yazısı (TASARIM.md "Kayıt kuralları" 1; F1-21).
// Bekleyen kaydı olan projeler program durumundan gelir. Görünüşü ve yeri ekran adımlarında tasarıma göre yapılır.
export const KAYDEDILMEYI_BEKLIYOR = 'Kaydedilmeyi bekliyor'
export const KAYDEDILIYOR = 'Kaydediliyor…' // F2-24 (MIM-53): program kapanırken

// F2-24 (MIM-53): Program kapanırken "Kaydediliyor…" gösterilir; ekran düzenlemeye kapalıdır (duzenlemeAcik).
export function KayitDurumu({ bekleyenProjeler, kaydediliyor = false }: { bekleyenProjeler: string[]; kaydediliyor?: boolean }) {
  if (kaydediliyor)
    return (
      <div role="status" data-kayit-durumu="kaydediliyor">
        {KAYDEDILIYOR}
      </div>
    )
  if (bekleyenProjeler.length === 0) return null
  return (
    <div role="status" data-kayit-durumu="bekliyor">
      {KAYDEDILMEYI_BEKLIYOR}
    </div>
  )
}
