import { resolve } from 'node:path'
import { defineConfig } from 'electron-vite'
import react from '@vitejs/plugin-react'

// F2-02: Ana süreç, preload ve arayüz ayrı ayrı derlenir. @arge/veri (ana süreç) ve @arge/arayuz ile React (arayüz)
// derlemeye gömülür; paketlenen programda node_modules bulunmaz (bütün paketler devDependencies'te).
export default defineConfig({
  main: {
    // F3-19: exceljs'i ortak/raporlar kullanır; ortak/ altında node_modules olmadığı için bu klasörden bulunur.
    resolve: { alias: { exceljs: resolve(__dirname, 'node_modules/exceljs/lib/exceljs.nodejs.js') } },
    build: {
      lib: { entry: resolve(__dirname, 'src/main/index.ts') }
    }
  },
  preload: {
    build: {
      lib: { entry: resolve(__dirname, 'src/preload/index.ts') }
    }
  },
  renderer: {
    root: resolve(__dirname, 'src/renderer'),
    resolve: { dedupe: ['react', 'react-dom'] },
    build: {
      rollupOptions: {
        input: resolve(__dirname, 'src/renderer/index.html')
      }
    },
    plugins: [react()]
  }
})
