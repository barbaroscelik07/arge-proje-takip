import { defineConfig } from 'vitest/config'

// Testler Node.js ortamında, ağ olmadan çalışır.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts']
  }
})
