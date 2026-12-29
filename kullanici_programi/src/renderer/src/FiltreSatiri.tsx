import { CopIkonu, Dugme, FiltreCubugu, FiltreMenusu, SekmeSatiri, type FiltreSecenegi } from '@arge/arayuz'
import { BOS_FILTRE, OLCUTLER, secimVar, type Filtre, type Olcut } from './projeFiltresi'

export interface FiltreSatiriOzellikleri {
  filtre: Filtre
  menuler: Record<Olcut, FiltreSecenegi[]>
  onDegis: (f: Filtre) => void
  sayi: number | null // listede görünen proje; null: liste henüz bilinmiyor
  copAcik: boolean // yalnızca çöp kutusundaki projeler gösteriliyor
  copSayisi: number
  onCop: (acik: boolean) => void
}

// F4-26: Tablonun hemen üstündeki satır: beş açılır menü, "Temizle", proje sayısı ve "Çöp kutusu" düğmesi. Çöp kutusu açıkken
// altında "Çöp kutusu · 2 proje" ve "Projelere dön".
export function FiltreSatiri({ filtre, menuler, onDegis, sayi, copAcik, copSayisi, onCop }: FiltreSatiriOzellikleri) {
  return (
    <>
      <FiltreCubugu
        sayi={sayi === null ? '' : `${sayi} proje`}
        onTemizle={secimVar(filtre) ? () => onDegis(BOS_FILTRE) : undefined}
        sag={
          <Dugme ikon={<CopIkonu />} tur={copAcik ? 'ana' : undefined} onTikla={() => onCop(!copAcik)}>
            {copSayisi === 0 ? 'Çöp kutusu' : `Çöp kutusu (${copSayisi})`}
          </Dugme>
        }
      >
        {OLCUTLER.map((o) => (
          <FiltreMenusu key={o} ad={o} secenekler={menuler[o]} secili={filtre[o]} onDegis={(d) => onDegis({ ...filtre, [o]: d })} />
        ))}
      </FiltreCubugu>
      {copAcik && (
        <SekmeSatiri aciklama={`Çöp kutusu · ${copSayisi} proje`}>
          <Dugme onTikla={() => onCop(false)}>Projelere dön</Dugme>
        </SekmeSatiri>
      )}
    </>
  )
}
