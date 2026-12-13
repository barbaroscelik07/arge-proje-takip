import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Uygulama } from './Uygulama'

createRoot(document.getElementById('kok') as HTMLElement).render(
  <StrictMode>
    <Uygulama />
  </StrictMode>
)
