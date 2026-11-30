/**
 * 漢字 1 字ごとの読みの辞書を src/assets/kanji-readings.json に作る (ふりがなの自動入力用)。
 *
 * 元データ: KANJIDIC2 (Electronic Dictionary Research and Development Group、CC BY-SA 4.0)
 *   http://www.edrdg.org/kanjidic/kanjidic2.xml.gz を展開した kanjidic2.xml
 *
 * 使い方: node scripts/make-kanji.ts <kanjidic2.xml の場所>
 *
 * 入れる字: 常用漢字と人名用漢字 (KANJIDIC2 で grade が付いている字) と、名字でよく見る異体字。
 * 入れる読み: 音読み・訓読み・名乗り。すべてひらがな。訓読みは、名前で使う形も足す
 *   (ひろ.い → ひろ / ひろい / ひろし、かお.る → かお / かおる / かおり、は.れる → は / はれる / はれ)。
 * 出力: { "寛": "かん ひろ ひろい ひろし ...", ... }
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const src = process.argv[2]
if (!src) {
  console.error('使い方: node scripts/make-kanji.ts <kanjidic2.xml>')
  process.exit(1)
}

/** 名字でよく見る異体字 → 読みを借りる字 */
const ALIASES: Record<string, string> = {
  髙: '高',
  﨑: '崎',
  濵: '浜',
  濱: '浜',
  邉: '辺',
  邊: '辺',
  齋: '斎',
  齊: '斉',
  栁: '柳',
  桒: '桑',
  德: '徳',
  廣: '広',
  國: '国',
  澤: '沢',
  嶋: '島',
  嶌: '島',
  冨: '富',
  曻: '昇',
  眞: '真',
  惠: '恵',
  彌: '弥',
  禮: '礼',
  龍: '竜',
  櫻: '桜',
  萬: '万',
  槇: '槙',
  渕: '淵',
  舘: '館',
  檜: '桧',
}

const hira = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const I_ROW: Record<string, string> = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' }

function kunForms(raw: string): string[] {
  const [stem, okuri = ''] = hira(raw).replace(/-/g, '').split('.')
  const out = [stem]
  if (!okuri) return out
  out.push(stem + okuri)
  const last = okuri.slice(-1)
  if (I_ROW[last]) out.push(stem + okuri.slice(0, -1) + I_ROW[last]) // かおる → かおり
  if (last === 'る' && okuri.length >= 2) out.push(stem + okuri.slice(0, -1)) // はれる → はれ
  if (okuri === 'い') out.push(stem + 'し') // ひろい → ひろし
  return out
}

const xml = readFileSync(src, 'utf8')
const all = new Map<string, { graded: boolean; readings: string[] }>()
for (const block of xml.split('<character>').slice(1)) {
  const literal = /<literal>(.+?)<\/literal>/.exec(block)?.[1]
  if (!literal) continue
  const set = new Set<string>()
  for (const m of block.matchAll(/<reading r_type="ja_on">(.+?)<\/reading>/g)) set.add(hira(m[1]).replace(/-/g, ''))
  for (const m of block.matchAll(/<reading r_type="ja_kun">(.+?)<\/reading>/g)) for (const f of kunForms(m[1])) set.add(f)
  for (const m of block.matchAll(/<nanori>(.+?)<\/nanori>/g)) set.add(hira(m[1]).replace(/-/g, ''))
  const readings = [...set].filter((r) => /^[ぁ-ゖー]+$/.test(r))
  all.set(literal, { graded: /<grade>\d+<\/grade>/.test(block), readings })
}

const out: Record<string, string> = {}
for (const [ch, v] of all) if (v.graded && v.readings.length) out[ch] = v.readings.join(' ')
for (const [ch, base] of Object.entries(ALIASES)) {
  const merged = new Set([...(all.get(ch)?.readings ?? []), ...(all.get(base)?.readings ?? [])])
  if (merged.size) out[ch] = [...merged].join(' ')
}

const json = JSON.stringify(out)
const file = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'kanji-readings.json')
writeFileSync(file, json)
console.log(`${Object.keys(out).length} 字、${(Buffer.byteLength(json) / 1024).toFixed(0)} KB`)
