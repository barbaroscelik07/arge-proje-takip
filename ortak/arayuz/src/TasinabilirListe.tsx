import { useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { TutamacIkonu } from './ikonlar'
import { KUCUK_DUGME } from './IslemMenusu'
import { RENKLER } from './tema'

export interface TasinabilirListeOzellikleri<T> {
  ogeler: readonly T[]
  kimlik: (oge: T) => string
  // Öğe bırakılınca kimliği ve yeni sırası bildirilir; sırayı program değiştirir. Verilmezse (ör. bakım modu) tutamaç
  // yoktur ve öğeler taşınamaz.
  onTasi?: (kimlik: string, yeniSira: number) => void
  // Öğelerin dizilişi: alt alta liste ya da alt satıra geçen ızgara.
  stil?: CSSProperties
  // Öğeyi çizer. tutamac öğenin içinde istenen yere konur; taşınamıyorsa undefined'dır.
  children: (oge: T, tutamac: ReactNode) => ReactNode
}

interface Birakma {
  sira: number
  sonrasina: boolean
  yanYana: boolean
}

// Bırakma çizgisi öğenin kenarındaki boşlukta durur; Tablo'dakiyle aynı renk ve kalınlıktadır.
function cizgiStili({ sonrasina, yanYana }: Birakma): CSSProperties {
  const kenar = sonrasina ? (yanYana ? 'right' : 'bottom') : yanYana ? 'left' : 'top'
  return {
    position: 'absolute',
    zIndex: 1,
    background: RENKLER.camgobegi,
    pointerEvents: 'none',
    ...(yanYana ? { top: 0, bottom: 0, width: 2 } : { left: 0, right: 0, height: 2 }),
    [kenar]: yanYana ? -8 : -2
  }
}

// Tablo dışındaki öğelerin sırasını sürükleyerek değiştirir (F2-11o; Bilgiler'de bölüm listesi ve bölümün alanları).
// Öğe yalnızca kendi listesinde taşınır. Klavyede aynı iş "⋯" menüsündeki "Yukarı/Aşağı taşı" ile yapılır.
export function TasinabilirListe<T>({ ogeler, kimlik, onTasi, stil, children }: TasinabilirListeOzellikleri<T>) {
  const liste = useRef<HTMLDivElement>(null)
  const [suruklenen, setSuruklenen] = useState<string | null>(null)
  const [birakma, setBirakma] = useState<Birakma | null>(null)

  // Farenin yanındaki öğe ve onun önü mü, sonu mu. Aralarda ve ızgaranın boş yerinde önce en yakın satır, sonra o
  // satırdaki en yakın öğe alınır.
  const birakmaYeri = (x: number, y: number): Birakma | null => {
    const kutular = [...(liste.current?.children ?? [])].map((o) => o.getBoundingClientRect())
    if (kutular.length === 0) return null
    const yanYana = kutular.some((k, i) => i > 0 && k.left >= kutular[i - 1].right)
    const uzaklik = (k: DOMRect) => [Math.max(k.top - y, 0, y - k.bottom), Math.max(k.left - x, 0, x - k.right)]
    const sira = kutular.reduce((enYakin, k, i) => {
      const [[dy, dx], [eskiDy, eskiDx]] = [uzaklik(k), uzaklik(kutular[enYakin])]
      return dy < eskiDy || (dy === eskiDy && dx < eskiDx) ? i : enYakin
    }, 0)
    const k = kutular[sira]
    return { sira, yanYana, sonrasina: yanYana ? x > k.left + k.width / 2 : y > k.top + k.height / 2 }
  }
  const bitti = () => {
    setSuruklenen(null)
    setBirakma(null)
  }
  const uzerinde = (o: DragEvent) => {
    if (suruklenen === null) return // başka bir listeden ya da programın dışından gelen sürükleme
    o.preventDefault()
    const yeni = birakmaYeri(o.clientX, o.clientY)
    if (yeni?.sira !== birakma?.sira || yeni?.sonrasina !== birakma?.sonrasina) setBirakma(yeni)
  }
  const birak = (o: DragEvent) => {
    if (suruklenen === null) return
    o.preventDefault()
    const eski = ogeler.findIndex((x) => kimlik(x) === suruklenen)
    const yer = birakmaYeri(o.clientX, o.clientY)
    if (yer !== null && eski >= 0) {
      const hedef = yer.sira + (yer.sonrasina ? 1 : 0)
      const yeniSira = hedef > eski ? hedef - 1 : hedef
      if (yeniSira !== eski) onTasi?.(suruklenen, yeniSira)
    }
    bitti()
  }

  return (
    <div
      ref={liste}
      style={stil}
      onDragOver={uzerinde}
      onDrop={birak}
      onDragLeave={(o) => {
        if (!o.currentTarget.contains(o.relatedTarget as Node | null)) setBirakma(null)
      }}
    >
      {ogeler.map((oge, i) => {
        const k = kimlik(oge)
        const tutamac = onTasi && (
          <span
            data-tutamac
            draggable
            aria-hidden="true" // ekran okuyucuda ve klavyede taşıma "⋯" menüsündedir
            title="Sürükleyerek taşıyın"
            onDragStart={(o) => {
              o.dataTransfer.effectAllowed = 'move'
              o.dataTransfer.setData('text/plain', '')
              setSuruklenen(k)
            }}
            onDragEnd={bitti}
            style={{ ...KUCUK_DUGME, flex: 'none', width: 20, cursor: 'grab' }}
          >
            <TutamacIkonu />
          </span>
        )
        return (
          <div key={k} style={{ position: 'relative', minWidth: 0, opacity: suruklenen === k ? 0.5 : undefined }}>
            {children(oge, tutamac)}
            {birakma?.sira === i && <span data-birakma style={cizgiStili(birakma)} />}
          </div>
        )
      })}
    </div>
  )
}
