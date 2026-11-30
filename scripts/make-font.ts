// 軽いほうのフォントを作る: node scripts/make-font.ts
// Noto Serif JP から、ふだん使う文字 (英数字・かな・記号・JIS 第1/第2水準の漢字と拡張) だけを残す。
// ここに無い文字が入力されたときだけ、アプリは全体のフォントを読み込む。
import { readFileSync, writeFileSync } from 'node:fs'
import { instantiateSubsetter } from '../src/subset.ts'

const mod = (p: string) => new URL(`../node_modules/${p}`, import.meta.url)
const full = new Uint8Array(readFileSync(mod('@expo-google-fonts/noto-serif-jp/400Regular/NotoSerifJP_400Regular.ttf')))
const subset = await instantiateSubsetter(readFileSync(mod('harfbuzzjs/dist/harfbuzz-subset.wasm')))

const cps = new Set<number>()
for (let c = 0x20; c <= 0x7e; c++) cps.add(c)
for (let c = 0xa1; c <= 0xff; c++) cps.add(c)
for (let c = 0xff61; c <= 0xff9f; c++) cps.add(c) // 半角カナ
const euc = new TextDecoder('euc-jp', { fatal: true })
for (let r = 0xa1; r <= 0xfe; r++) {
  for (let c = 0xa1; c <= 0xfe; c++) {
    try {
      for (const ch of euc.decode(new Uint8Array([r, c]))) cps.add(ch.codePointAt(0)!)
    } catch {
      /* 割り当てなし */
    }
  }
}
for (const ch of '𠮟塡剝頰…‥〒々〆ヶヵ–—') cps.add(ch.codePointAt(0)!)
// スマホの日本語入力が出す形の記号 (上の EUC-JP の対応では全角の別の字になり、入らない)。
// 「17時〜22時」の「〜」1 字のために全体のフォント (8 MB) を読ませない
for (const ch of '〜−‖― ') cps.add(ch.codePointAt(0)!)
// 名字でよく見る異体字
for (const ch of '𠮷髙﨑濵邉邊栁桒德') cps.add(ch.codePointAt(0)!)

const out = await subset(full, [...cps])
const dest = new URL('../src/assets/NotoSerifJP-common.ttf', import.meta.url)
writeFileSync(dest, out)
console.log(`${cps.size} 文字 → ${(out.length / 1024 / 1024).toFixed(2)} MB (全体 ${(full.length / 1024 / 1024).toFixed(2)} MB)`)
