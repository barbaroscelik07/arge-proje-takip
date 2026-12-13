// F0-01: Boş pencere. Faz 0 test programı sade arayüzle yapılır (KARARLAR 13.12.2026);
// "Design by Barbaros ÇELİK" yazısı programda bulunur ve büyük harfe çevrilmez.
export function Uygulama(): JSX.Element {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', fontFamily: 'sans-serif' }}>
      <main style={{ flex: 1 }} />
      <footer style={{ padding: '8px 12px', fontSize: 12, textTransform: 'none', whiteSpace: 'nowrap' }}>
        Design by Barbaros ÇELİK
      </footer>
    </div>
  )
}
