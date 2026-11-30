import { readFileSync } from 'node:fs'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import type { Plugin } from 'vite'

// 通信制限 (Content-Security-Policy) の元は public/_headers の 1 か所。
// - Cloudflare Pages: public/_headers がそのままヘッダーになる
// - `npm run preview`: 同じ内容をヘッダーとしてかける (本番と同じ制限で確かめるため)
// - GitHub Pages: ヘッダーを付けられないので、ビルドした index.html の <meta> に入れる
const csp = /Content-Security-Policy:\s*(.+)/.exec(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8'))?.[1]?.trim()

/** ビルドのときだけ、CSP を <meta> として index.html に入れる (開発中は、開発用の仕組みが止まるので入れない) */
function cspMeta(): Plugin {
  return {
    name: 'csp-meta',
    apply: 'build',
    transformIndexHtml() {
      if (!csp) return []
      // frame-ancestors は <meta> では効かない決まりなので外す
      const content = csp
        .split(';')
        .map((s) => s.trim())
        .filter((s) => s && !s.startsWith('frame-ancestors'))
        .join('; ')
      return [{ tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content }, injectTo: 'head-prepend' }]
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), cspMeta()],
  preview: { headers: csp ? { 'Content-Security-Policy': csp } : {} },
  // PDF 生成部分 (pdf-lib) は「PDFを保存」を押したときだけ読み込む別ファイル
  build: { chunkSizeWarningLimit: 1500 },
})
