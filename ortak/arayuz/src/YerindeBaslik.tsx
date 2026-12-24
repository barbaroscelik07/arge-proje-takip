import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { KalemIkonu } from './ikonlar'
import { KUCUK_DUGME } from './IslemMenusu'
import { MetinGirisi } from './YaziliGiris'

export interface YerindeBaslikOzellikleri {
  // Ekran okuyucunun okuyacağı ad, ör. "Ürün adı".
  ad: string
  deger: string
  // Boş bırakılamaz: kutu açık kalır ve sebebini gösterir.
  zorunlu?: boolean
  // Adın yanında her zaman görünen kalem düğmesi (F2-11t).
  kalem?: boolean
  // Verilmezse (ör. bakım modu) yalnızca yazı görünür.
  onDegis?: (deger: string) => void
}

const AD_DUGMESI: CSSProperties = { minWidth: 0, padding: 0, border: 'none', background: 'transparent', font: 'inherit', color: 'inherit', textAlign: 'left', overflowWrap: 'anywhere', cursor: 'text' }

// Başlıkta yerinde düzenlenen ad: ada ya da kaleme basınca giriş kutusu açılır. Enter ya da kutudan çıkmak kaydeder,
// Esc vazgeçer. Başlık öğesini (h1, h3) ve yazı boyunu program verir.
export function YerindeBaslik({ ad, deger, zorunlu, kalem = false, onDegis }: YerindeBaslikOzellikleri) {
  const [duzenleniyor, setDuzenleniyor] = useState(false)
  const kap = useRef<HTMLSpanElement>(null)
  const odakIste = useRef(false)
  useLayoutEffect(() => {
    if (duzenleniyor || !odakIste.current) return
    odakIste.current = false
    kap.current?.querySelector('button')?.focus()
  }, [duzenleniyor])
  const kapat = () => {
    odakIste.current = kap.current?.contains(document.activeElement) ?? false // başka yere tıklanarak bittiyse odak dönmez
    setDuzenleniyor(false)
  }
  if (!onDegis) return <>{deger || '—'}</>
  if (duzenleniyor) {
    return (
      <span ref={kap} style={{ display: 'inline-block', width: kalem ? 420 : 220, maxWidth: '100%' }}>
        <MetinGirisi
          ad={ad}
          deger={deger}
          zorunlu={zorunlu}
          onVazgec={kapat}
          onBitir={(yeni) => {
            kapat()
            onDegis(yeni)
          }}
        />
      </span>
    )
  }
  const ac = () => setDuzenleniyor(true)
  return (
    <span ref={kap} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, minWidth: 0, maxWidth: '100%' }}>
      <button type="button" aria-label={`${ad}: ${deger || 'boş'}`} title="Düzenlemek için tıklayın" onClick={ac} style={AD_DUGMESI}>
        {deger || '—'}
      </button>
      {kalem && (
        <button type="button" aria-label={`${ad}: düzenle`} title="Düzenle" onClick={ac} style={{ ...KUCUK_DUGME, flex: 'none' }}>
          <KalemIkonu />
        </button>
      )}
    </span>
  )
}
