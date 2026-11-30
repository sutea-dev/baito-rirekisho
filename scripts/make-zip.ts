/**
 * 郵便番号 → 住所 (都道府県 + 市区町村 + 町域) の辞書を public/zip/ に作る。
 *
 * 元データ: 日本郵便「住所の郵便番号(1レコード1行、UTF-8形式)」全国一括 utf_ken_all.csv
 *   https://www.post.japanpost.jp/service/search/zipcode/download/utf-zip.html
 *
 * 使い方: node scripts/make-zip.ts <utf_ken_all.csv の場所>
 *
 * 出力: public/zip/NN.json (NN = 郵便番号の上 2 桁)。中身は { "1000001": "東京都千代田区千代田", ... }
 * 上 2 桁で分けるのは、1 回の読み込みを小さくするため。
 */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = process.argv[2]
if (!src) {
  console.error('使い方: node scripts/make-zip.ts <utf_ken_all.csv>')
  process.exit(1)
}

/** 町域の欄から、住所としてそのまま書けない注記を落とす。落とし切れないものは空 (市区町村まで) にする */
function cleanTown(raw: string): string {
  let t = raw
  if (t === '以下に掲載がない場合') return ''
  // 「境町の次に番地がくる場合」「琴平町の次に４２７番地以降がくる場合（川西）」
  if (/の次に.*がくる場合/.test(t)) return ''
  if (t.endsWith('一円') && t !== '一円') return ''
  t = t.replace(/（.*$/, '') // 「大通西（１〜１９丁目）」→「大通西」
  t = t.replace(/第[０-９]+地割.*$/, '') // 「種市第１５地割〜第２１地割」→「種市」
  // 「穴明２２地割、穴明２３地割」「左草１地割〜左草６地割」→「穴明」「左草」(地割の番号は本人が書く)
  const lots = t.match(/^(.+?)[０-９]+地割(?:[、〜]\1[０-９]+地割)+$/)
  if (lots) return lots[1]
  if (/[、〜「」]/.test(t)) return ''
  return t.trim()
}

/** 市区町村を「郡 + 町村」「政令市 + 区」の単位に分ける (「黒川郡大和町」→ ["黒川郡", "大和町"]) */
function cityUnits(city: string): string[] {
  const gun = city.match(/^(.+?郡)(.+)$/)
  if (gun) return [gun[1], gun[2]]
  const ku = city.match(/^(.+?市)(.+区)$/)
  if (ku) return [ku[1], ku[2]]
  return [city]
}

/** 2 つの住所に共通する所を、都道府県・郡・市・区・町域の切れ目で返す (字の途中では切らない) */
function commonAddr(a: Addr, b: Addr): Addr {
  if (a.pref !== b.pref) return { pref: '', city: '', town: '' }
  if (a.city !== b.city) {
    const ua = cityUnits(a.city)
    const ub = cityUnits(b.city)
    let city = ''
    for (let i = 0; i < ua.length && ua[i] === ub[i]; i++) city += ua[i]
    return { pref: a.pref, city, town: '' }
  }
  return { pref: a.pref, city: a.city, town: a.town === b.town ? a.town : '' }
}

type Addr = { pref: string; city: string; town: string }

const lines = readFileSync(src, 'utf8').split(/\r?\n/)
const addrs = new Map<string, Addr>()
let rows = 0
for (const line of lines) {
  if (!line) continue
  const f = line.split(',').map((s) => s.replace(/^"|"$/g, ''))
  const zip = f[2]
  if (!/^\d{7}$/.test(zip) || f.length < 9) throw new Error(`読めない行: ${line}`)
  rows++
  const addr = { pref: f[6], city: f[7], town: cleanTown(f[8]) }
  const had = addrs.get(zip)
  // 1 つの番号に複数の町域: 町域は決められないので市区町村までにする (市区町村もまたぐなら共通する郡・市まで)
  addrs.set(zip, had === undefined ? addr : commonAddr(had, addr))
}
const byZip = new Map([...addrs].map(([zip, a]) => [zip, a.pref + a.city + a.town]))

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'zip')
mkdirSync(outDir, { recursive: true })
for (const f of readdirSync(outDir)) if (/^\d\d\.json$/.test(f)) rmSync(join(outDir, f))

const groups = new Map<string, Record<string, string>>()
for (const [zip, addr] of [...byZip].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
  const k = zip.slice(0, 2)
  let g = groups.get(k)
  if (!g) groups.set(k, (g = {}))
  g[zip] = addr
}
let bytes = 0
let biggest = 0
for (const [k, g] of groups) {
  const json = JSON.stringify(g)
  writeFileSync(join(outDir, `${k}.json`), json)
  const n = Buffer.byteLength(json)
  bytes += n
  biggest = Math.max(biggest, n)
}
console.log(
  `${rows} 行 → ${byZip.size} 番号、${groups.size} ファイル、合計 ${(bytes / 1024 / 1024).toFixed(2)} MB、最大 ${(biggest / 1024).toFixed(0)} KB`,
)
