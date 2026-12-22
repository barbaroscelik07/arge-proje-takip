// F2-24: Ağa yazılamayıp bekleyen kayıt varsa "Kaydedilmeyi bekliyor" yazısı (TASARIM.md "Kayıt kuralları" 1; F1-21).
// Bekleyen kaydı olan projeler program durumundan gelir. Görünüşü ve yeri ekran adımlarında tasarıma göre yapılır.
export const KAYDEDILMEYI_BEKLIYOR = 'Kaydedilmeyi bekliyor'

export function KayitDurumu({ bekleyenProjeler }: { bekleyenProjeler: string[] }) {
  if (bekleyenProjeler.length === 0) return null
  return (
    <div role="status" data-kayit-durumu="bekliyor">
      {KAYDEDILMEYI_BEKLIYOR}
    </div>
  )
}
