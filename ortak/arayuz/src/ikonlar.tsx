import type { ReactNode } from 'react'

// A4 ekranlarındaki çizgi ikonlar. Renk, bulundukları yazının rengidir. Sonraki fazların menü ikonları kendi
// fazlarında eklenir (G8).
function Cizim({ children, kalinlik = 1.8, boy = 18 }: { children: ReactNode; kalinlik?: number; boy?: number }) {
  return (
    <svg
      width={boy}
      height={boy}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={kalinlik}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      {children}
    </svg>
  )
}

export function AnaSayfaIkonu() {
  return (
    <Cizim>
      <path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </Cizim>
  )
}

export function ProjelerIkonu() {
  return (
    <Cizim>
      <path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z" />
    </Cizim>
  )
}

export function AramaIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </Cizim>
  )
}

export function FiltreIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d="M4 5h16l-6 8v5l-4 2v-7z" />
    </Cizim>
  )
}

export function YukariOkIkonu() {
  return (
    <Cizim kalinlik={2.2} boy={14}>
      <path d="M6 15l6-6 6 6" />
    </Cizim>
  )
}

export function AsagiOkIkonu() {
  return (
    <Cizim kalinlik={2.2} boy={14}>
      <path d="M6 9l6 6 6-6" />
    </Cizim>
  )
}

export function TutamacIkonu() {
  return (
    <Cizim kalinlik={3} boy={16}>
      <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
    </Cizim>
  )
}

export function BilgiIkonu() {
  return (
    <Cizim>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </Cizim>
  )
}

export function UyariIkonu() {
  return (
    <Cizim>
      <path d="M12 4l9 16H3z" />
      <path d="M12 10v4M12 17h.01" />
    </Cizim>
  )
}

export function ArtiIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d="M12 5v14M5 12h14" />
    </Cizim>
  )
}

export function UcNoktaIkonu() {
  return (
    <Cizim kalinlik={3.4} boy={16}>
      <path d="M5 12h.01M12 12h.01M19 12h.01" />
    </Cizim>
  )
}

// Açılıp kapanan bölümün oku: açıkken aşağı, kapalıyken sağa bakar.
export function AcKapaIkonu({ acik }: { acik: boolean }) {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d={acik ? 'M6 9l6 6 6-6' : 'M9 6l6 6-6 6'} />
    </Cizim>
  )
}

export function TamamIkonu() {
  return (
    <Cizim kalinlik={2.4}>
      <path d="M5 12l4.5 4.5L19 7" />
    </Cizim>
  )
}

export function BekliyorIkonu() {
  return (
    <Cizim kalinlik={2}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </Cizim>
  )
}

export function KalemIkonu() {
  return (
    <Cizim boy={16}>
      <path d="M4 20l1-4.5L16 4.5l3.5 3.5L8.5 19z" />
      <path d="M13.5 7l3.5 3.5" />
    </Cizim>
  )
}

export function YuklemeIkonu() {
  return (
    <Cizim kalinlik={1.7} boy={26}>
      <path d="M12 15V4M8 8l4-4 4 4M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
    </Cizim>
  )
}

// Satırı çıkarma düğmesi (Tablo ekle penceresi, F3-25).
export function CarpiIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Cizim>
  )
}

export function CopIkonu() {
  return (
    <Cizim boy={16}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />
    </Cizim>
  )
}

// Kenar menünün Faz 4 ve Faz 6 satırları (F6-01; çizim "Genel Bakış"). Genel Bakış'ın ikonu AnaSayfaIkonu'dur.
export function GorevlerIkonu() {
  return (
    <Cizim>
      <path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8" />
    </Cizim>
  )
}

export function TakvimIkonu() {
  return (
    <Cizim>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </Cizim>
  )
}

export function DokumanlarIkonu() {
  return (
    <Cizim>
      <path d="M6 3h8l4 4v14H6z" />
      <path d="M14 3v4h4M9 12h6M9 16h6" />
    </Cizim>
  )
}

export function RaporlarIkonu() {
  return (
    <Cizim>
      <path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3" />
    </Cizim>
  )
}

export function TedarikIkonu() {
  return (
    <Cizim>
      <path d="M3 7l9-4 9 4-9 4-9-4z" />
      <path d="M3 7v10l9 4 9-4V7" />
    </Cizim>
  )
}

export function ArsivIkonu() {
  return (
    <Cizim>
      <rect x="3" y="4" width="18" height="5" rx="1" />
      <path d="M5 9v10h14V9M10 13h4" />
    </Cizim>
  )
}

export function AyarlarIkonu() {
  return (
    <Cizim>
      <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
      <circle cx="16" cy="6" r="2" />
      <circle cx="10" cy="12" r="2" />
      <circle cx="18" cy="18" r="2" />
    </Cizim>
  )
}

// "PDF al" düğmesi.
export function IndirIkonu() {
  return (
    <Cizim boy={16}>
      <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />
    </Cizim>
  )
}

// Takvimin "Önceki ay" ve "Sonraki ay" düğmeleri.
export function SolOkIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d="M15 6l-6 6 6 6" />
    </Cizim>
  )
}

export function SagOkIkonu() {
  return (
    <Cizim kalinlik={2} boy={16}>
      <path d="M9 6l6 6-6 6" />
    </Cizim>
  )
}
