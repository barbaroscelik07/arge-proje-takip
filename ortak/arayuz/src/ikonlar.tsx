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
