/**
 * レイアウトの照合: 文字が枠からはみ出さないか、行頭に来てはいけない字が行頭に来ていないか。
 * 使い方: node scripts/check-layout.ts [layout.ts の場所 (省けば src/layout.ts)]
 *
 * 行の切れ目に「ョッ」「ー。」「……」「！？」などが来る文を、切れ目の位置を 1 字ずつずらしながら流す。
 * (行頭に置けない字が 2 つ続くと、折り返さずに枠の外まで伸びる不具合があったため)
 */
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { measureFor } from '../src/pdf.ts'
import type { Resume } from '../src/types.ts'

const layoutPath = process.argv[2] ? pathToFileURL(process.argv[2]).href : '../src/layout.ts'
const { layoutResume, MM } = (await import(layoutPath)) as typeof import('../src/layout.ts')

const font = new Uint8Array(readFileSync(new URL('../src/assets/NotoSerifJP-common.ttf', import.meta.url)))
const m = await measureFor(font)

const NO_LINE_START = '、。，．,.)）」』】〕］｝〉》ー・：；！？!?ゃゅょっャュョッ々ぁぃぅぇぉァィゥェォ…‥％%'
const RIGHT = 195 // 外枠の右端 (mm。描画命令の x は mm)
const PHONE_LINE = 133 // 住所欄と電話欄のあいだの縦線 (mm)
const EPS = 0.001

const blank: Resume = {
  date: '2026-12-01', name: '', kana: '', birthY: '', birthM: '', birthD: '', zip: '', address: '',
  phone: '', email: '', photo: '', education: [], work: [], licenses: [], motivation: '', requests: '',
}
const widthOf = (s: string, size: number) => [...s].reduce((w, ch) => w + m.charW(ch), 0) * size

const TRICKY = 'ショップでコーヒー。ちょっとキャッシャー……です！？「はい」、ファッション・チェーン。'
let failed = 0
let checked = 0
const fail = (what: string, detail: string) => {
  failed++
  if (failed <= 8) console.log(`NG  ${what}\n     ${detail}`)
}

for (let pad = 0; pad < 60; pad++) {
  const text = 'あ'.repeat(pad) + TRICKY.repeat(6)

  // ---- 志望動機・本人希望: 外枠の右端を越えない、行頭に置けない字で行が始まらない
  for (const key of ['motivation', 'requests'] as const) {
    const layout = layoutResume({ ...blank, [key]: text }, m)
    for (const op of layout.pages.flat()) {
      if (op.t !== 'text' || !/[あシコち]/.test(op.s)) continue
      checked++
      const right = op.x + widthOf(op.s, op.size) / MM
      if (right > RIGHT + EPS) fail(`${key} ずらし ${pad}: 右の枠を ${(right - RIGHT).toFixed(1)}mm 越える`, op.s)
      if (NO_LINE_START.includes([...op.s][0])) fail(`${key} ずらし ${pad}: 行頭に「${[...op.s][0]}」`, op.s)
    }
  }

  // ---- 住所: 電話欄との縦線を越えない
  const addr = 'あ'.repeat(pad % 30) + '東京都サンプル区コーヒーショップ・ビルヂング1ー2ー3 ファッションハイツ・チェーン203号室'
  const layout = layoutResume({ ...blank, address: addr }, m)
  for (const op of layout.pages.flat()) {
    if (op.t !== 'text' || op.x > PHONE_LINE || !/[東サコフ号]/.test(op.s)) continue
    checked++
    const right = op.x + widthOf(op.s, op.size) / MM
    if (right > PHONE_LINE + EPS) fail(`住所 ずらし ${pad}: 縦線を ${(right - PHONE_LINE).toFixed(1)}mm 越える`, op.s)
  }
}

console.log(failed ? `\n${checked} 行を調べ、${failed} 件が合わない` : `${checked} 行を調べ、すべて合う`)
process.exit(failed ? 1 : 0)
