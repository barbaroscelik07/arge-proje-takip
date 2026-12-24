import type { CSSProperties, ReactNode } from 'react'
import { AgDurumu, type AgDurumuBilgisi } from './AgDurumu'
import { Imza } from './Imza'
import { KayitDurumu } from './KayitDurumu'
import { Logo } from './Logo'
import { RENKLER, TEMEL_STIL, YAZI_BOYUTU, YAZI_KALINLIGI } from './tema'

export interface MenuGirisi {
  kimlik: string
  ad: string
  ikon: ReactNode
}

export interface KenarMenuOzellikleri {
  girisler: readonly MenuGirisi[]
  secili: string
  onSec: (kimlik: string) => void
  // İmzanın üstündeki ağ durumu satırı (F2-08); verilmezse görünmez.
  agDurumu?: AgDurumuBilgisi
  // Ağ durumunun hemen üstündeki kayıt satırı (F2-11g), ör. "Kaydediliyor…"; verilmezse ya da boşsa görünmez.
  kayitDurumu?: string
}

const dugmeStili = (secili: boolean): CSSProperties => ({
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  // Seçili girişte soldaki 4 px'lik çizgi ve 12 px aralık, öteki girişlerdeki boşluğun yerini alır.
  padding: secili ? '11px 12px' : '11px 12px 11px 28px',
  border: 'none',
  borderRadius: 10,
  background: secili ? RENKLER.menuSecili : 'transparent',
  color: secili ? RENKLER.beyaz : RENKLER.menuYazisi,
  font: 'inherit',
  fontSize: YAZI_BOYUTU.govde,
  fontWeight: secili ? YAZI_KALINLIGI.yariKalin : YAZI_KALINLIGI.normal,
  textAlign: 'left',
  cursor: 'pointer'
})

// Menü ile ekran bu genişliğin altında yan yana sığmaz; menü ekranın üstüne geçer.
const MENU_GENISLIGI = 248
const EN_AZ_EKRAN = 560

// Yan yanayken menünün içeriği pencere boyundadır ve sayfa kayarken yerinde durur (F2-11s). Dar pencerede çarpım çok
// büyüyüp sınırı kaldırır: menü ekranın üstünde, kendi boyunda durur ve sayfayla birlikte kayar.
const SABIT_ICERIK: CSSProperties = {
  position: 'sticky',
  top: 0,
  flex: '1 1 auto',
  maxHeight: `max(100vh, (${MENU_GENISLIGI + EN_AZ_EKRAN}px - 100vw) * 9999)`,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: 28,
  padding: '24px 16px'
}

// Pencere menüden kısaysa logo ve girişler burada kayar; alttaki ağ durumu ve imza hep görünür. 4 px'lik pay, girişlerin
// odak çerçevesi kenarda kesilmesin diyedir.
const KAYAN_BOLUM: CSSProperties = {
  flex: '0 1 auto',
  minHeight: 0,
  margin: -4,
  padding: 4,
  overflowY: 'auto',
  overscrollBehavior: 'contain',
  scrollbarWidth: 'thin',
  scrollbarColor: `${RENKLER.menuYazisi} transparent`,
  display: 'flex',
  flexDirection: 'column',
  gap: 28
}

// Kenar menü (A4). Girişleri program verir. Her ekranda grafittir; kapalı (dar) hali yoktur (TASARIM.md "Proje
// durumları, öncelik ve menü").
export function KenarMenu({ girisler, secili, onSec, agDurumu, kayitDurumu }: KenarMenuOzellikleri) {
  return (
    <nav
      aria-label="Ana menü"
      style={{ flex: `0 1 ${MENU_GENISLIGI}px`, boxSizing: 'border-box', background: RENKLER.grafit, color: RENKLER.beyaz, display: 'flex', flexDirection: 'column' }}
    >
      <div style={SABIT_ICERIK}>
        <div style={KAYAN_BOLUM}>
          <div style={{ margin: '0 8px' }}>
            <Logo />
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            {girisler.map(({ kimlik, ad, ikon }) => {
              const seciliMi = kimlik === secili
              return (
                <li key={kimlik}>
                  <button type="button" aria-current={seciliMi ? 'page' : undefined} onClick={() => onSec(kimlik)} style={dugmeStili(seciliMi)}>
                    {seciliMi && <span style={{ width: 4, height: 20, borderRadius: 2, background: RENKLER.camgobegi }} />}
                    {ikon}
                    {ad}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
        <div style={{ flex: 'none', marginTop: 'auto', padding: '0 8px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {kayitDurumu ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <KayitDurumu metin={kayitDurumu} />
              {agDurumu && <AgDurumu durum={agDurumu} />}
            </div>
          ) : (
            agDurumu && <AgDurumu durum={agDurumu} />
          )}
          <div style={{ borderTop: `1px solid ${RENKLER.menuCizgisi}`, paddingTop: 16, fontSize: YAZI_BOYUTU.govde }}>
            <Imza vurgulu />
          </div>
        </div>
      </div>
    </nav>
  )
}

// Programın dış çerçevesi (A4): solda menü, sağda ekran. Sayfa kayınca menü yerinde kalır. İkisi yan yana sığmayınca
// (yaklaşık 810 px'in altında) menü ekranın üstüne geçer.
export function ProgramCercevesi({ menu, children }: { menu: ReactNode; children: ReactNode }) {
  return (
    <div style={{ ...TEMEL_STIL, minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}>
      {menu}
      <main
        style={{
          flex: `999 1 ${EN_AZ_EKRAN}px`,
          minWidth: 0,
          boxSizing: 'border-box',
          padding: '28px 32px',
          display: 'flex',
          flexDirection: 'column',
          gap: 24
        }}
      >
        {children}
      </main>
    </div>
  )
}
