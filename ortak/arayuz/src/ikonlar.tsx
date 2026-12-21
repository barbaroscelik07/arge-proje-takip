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

export function SagOkIkonu() {
  return (
    <Cizim kalinlik={2}>
      <path d="M9 6l6 6-6 6" />
    </Cizim>
  )
}

export function SolOkIkonu() {
  return (
    <Cizim kalinlik={2}>
      <path d="M15 6l-6 6 6 6" />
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
