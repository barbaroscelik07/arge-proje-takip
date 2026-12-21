// Onaylı logo dosyası olduğu gibi kullanılır (G5). Adres, derlemede programın içindeki dosyaya çevrilir.
const LOGO_ADRESI = new URL('../logo/arge_logo.svg', import.meta.url).href

export function Logo({ genislik = 192 }: { genislik?: number }) {
  return <img src={LOGO_ADRESI} alt="ARGE Proje Takip Programı" style={{ width: genislik, height: 'auto', display: 'block' }} />
}
