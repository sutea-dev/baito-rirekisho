import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// `npm run preview` でも本番 (Cloudflare Pages の public/_headers) と同じ CSP をかけて確かめられるようにする
const csp = /Content-Security-Policy:\s*(.+)/.exec(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8'))?.[1]

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  preview: { headers: csp ? { 'Content-Security-Policy': csp.trim() } : {} },
  // PDF 生成部分 (pdf-lib) は「PDFを保存」を押したときだけ読み込む別ファイル
  build: { chunkSizeWarningLimit: 1500 },
})
