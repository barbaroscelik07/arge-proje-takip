import { defineConfig } from 'vitest/config'
import { fileURLToPath } from 'node:url'

// Testler Node.js ortamında, ağ olmadan çalışır. exceljs bu klasörün node_modules'ünden çözülür
// (ortak/raporlar/src dosyaları kendi klasöründe kütüphane bulmadığı için).
export default defineConfig({
  resolve: {
    alias: {
      exceljs: fileURLToPath(new URL('./node_modules/exceljs', import.meta.url))
    }
  },
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts']
  }
})
