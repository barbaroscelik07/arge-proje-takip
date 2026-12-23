import { DurumEtiketi, type DurumGorunusu } from '@arge/arayuz'

// F2-36: Bilgiler tablolarındaki renkli değerler: DMF / CEP değerlendirmesi, patent inceleme durumu (TASARIM.md "Bilgiler
// tabloları, Etkin Madde ve Tedarik ayrıntıları" 3). Listede olmayan değer gri ve eğik yazılıdır.
const GORUNUSLER: Readonly<Record<string, DurumGorunusu>> = {
  Uygun: 'tamamlandi',
  İnceleniyor: 'suruyor',
  'Uygun değil': 'bekliyor',
  İncelendi: 'tamamlandi',
  'Cevap bekleniyor': 'bekliyor'
}

export function DegerEtiketi({ metin }: { metin: string }) {
  return <DurumEtiketi alcak gorunus={Object.hasOwn(GORUNUSLER, metin) ? GORUNUSLER[metin] : 'serbest'} metin={metin} />
}
