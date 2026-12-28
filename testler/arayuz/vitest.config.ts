import { defineConfig } from 'vitest/config'

// ortak/arayuz/ altında node_modules yoktur; React'i paketi kullanan taraf sağlar. "dedupe", bileşenlerin
// React'i bu klasörden almasını sağlar (React'in iki kopyası yüklenmez).
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { dedupe: ['react', 'react-dom'] },
  test: {
    environment: 'node',
    // Gerçek tarayıcının kapanması da GitHub'ın Windows makinesinde 10 saniyeyi (varsayılan) aşabiliyor.
    hookTimeout: 60_000,
    include: ['test/**/*.test.{ts,tsx}']
  }
})
