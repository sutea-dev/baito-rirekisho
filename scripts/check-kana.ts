/**
 * ふりがなの自動入力 (src/kana.ts) の照合。答えの分かっている打ち方を流して、ふりがなを比べる。
 * 使い方: node scripts/check-kana.ts
 *
 * 1 つの例は「氏名欄がこう変わった」の並び。[変わったあとの氏名, 変換前に打った読み (変換でなければ null)]
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyName, isUncertain, kanaOf, newKanaModel, readingFrom, split } from '../src/kana.ts'
import type { Dict } from '../src/kana.ts'

const here = dirname(fileURLToPath(import.meta.url))
const dict: Dict = JSON.parse(readFileSync(join(here, '..', 'src', 'assets', 'kanji-readings.json'), 'utf8'))

type Step = [string, string | null]
/** unsure: 「外れていそう」の印が付くべきか (書かなければ調べない) */
const CASES: { name: string; steps: Step[]; want: string; noDict?: boolean; start?: string; unsure?: boolean }[] = [
  { name: '一度で変換', steps: [['森義弘', 'もりよしひろ']], want: 'もりよしひろ', unsure: false },
  {
    name: '本人の例 (12/01): 弘を消し、寛大と打って大を消す',
    steps: [['森義弘', 'もりよしひろ'], ['森義', null], ['森義寛大', 'かんだい'], ['森義寛', null]],
    want: 'もりよしひろ',
    unsure: false,
  },
  {
    name: '読みの違う字に替える: 弘→男',
    steps: [['森義弘', 'もりよしひろ'], ['森義', null], ['森義男', 'お']],
    want: 'もりよしお',
  },
  {
    name: '同じ読みで字だけ替える: 弘→寛',
    steps: [['森義弘', 'もりよしひろ'], ['森義', null], ['森義寛', 'ひろ']],
    want: 'もりよしひろ',
  },
  {
    name: '1 字ずつ消して打ち直す: 義弘→義寛',
    steps: [['森義弘', 'もりよしひろ'], ['森義', null], ['森', null], ['森義寛', 'よしひろ']],
    want: 'もりよしひろ',
  },
  {
    name: '姓と名を分けて打つ、あいだに空白',
    steps: [['山田', 'やまだ'], ['山田 ', null], ['山田 花子', 'はなこ']],
    want: 'やまだ はなこ',
  },
  { name: '連濁: 山崎', steps: [['山崎', 'やまざき']], want: 'やまざき' },
  {
    name: '連濁の字を消す: 山崎→山',
    steps: [['山崎', 'やまざき'], ['山', null]],
    want: 'やま',
  },
  { name: '異体字: 髙橋', steps: [['髙橋', 'たかはし'], ['髙', null]], want: 'たか' },
  { name: '々: 佐々木', steps: [['佐々木', 'ささき']], want: 'ささき' },
  { name: 'かなの名前', steps: [['さくら', 'さくら']], want: 'さくら' },
  { name: 'カタカナの名前', steps: [['マリア', 'まりあ']], want: 'まりあ' },
  {
    name: '全部消す',
    steps: [['森義弘', 'もりよしひろ'], ['', null]],
    want: '',
  },
  {
    name: '全部消して別の名前',
    steps: [['森義弘', 'もりよしひろ'], ['', null], ['田中', 'たなか']],
    want: 'たなか',
  },
  {
    name: '字を出すために別の言葉を打つ (直前に消した読みが無い): 寛大→寛。打った読みのまま残る',
    steps: [['森義', 'もりよし'], ['森義寛大', 'かんだい'], ['森義寛', null]],
    want: 'もりよしかん',
    unsure: true,
  },
  {
    name: '辞書で割り当てられない読み (当て字): ひとかたまりで扱う',
    steps: [['飛鳥', 'あすか']],
    want: 'あすか',
  },
  {
    name: '割り当てられない言葉の一部を消す: 読みは残す (分けられないため)',
    steps: [['森義弘', 'もりよ'], ['森義', null]],
    want: 'もりよ',
    unsure: true,
  },
  {
    name: '割り当てられない言葉を全部消す',
    steps: [['森義弘', 'もりよ'], ['', null]],
    want: '',
  },
  {
    name: '途中の字を替える: 森義弘→森芳弘',
    steps: [['森義弘', 'もりよしひろ'], ['森弘', null], ['森芳弘', 'よし']],
    want: 'もりよしひろ',
  },
  {
    name: '貼り付け (読みを知らない) のあとに変換で足す',
    steps: [['山田', null], ['山田花子', 'はなこ']],
    want: 'はなこ',
    unsure: true,
  },
  {
    name: '辞書がまだ届いていない: 一度で変換した読みはそのまま出る',
    steps: [['森義弘', 'もりよしひろ']],
    want: 'もりよしひろ',
    noDict: true,
  },
  {
    name: '保存してあった氏名に足す: 元の字の読みは分からない',
    start: '森',
    steps: [['森義弘', 'よしひろ']],
    want: 'よしひろ',
  },
  {
    name: 'ローマ字入力の「ん」: 変換直前の表示が「じゅｎ」',
    steps: [['純', 'じゅｎ']],
    want: 'じゅん',
    unsure: false,
  },
  {
    name: 'ローマ字入力の「ん」(半角の n): けn→健',
    steps: [['健', 'けn']],
    want: 'けん',
  },
  {
    name: '半角カナの読み',
    steps: [['森', 'ﾓﾘ']],
    want: 'もり',
  },
  {
    name: '分かる字だけ分ける: 森義弘を「もりよ」で選んだあと、義弘を消す',
    steps: [['森義弘', 'もりよ'], ['森', null]],
    want: 'もり',
    unsure: false,
  },
  {
    name: '難しい読みの名字も 1 字ずつ: 長谷川→長谷',
    steps: [['長谷川', 'はせがわ'], ['長谷', null]],
    want: 'はせ',
  },
  {
    name: '打ち間違いを消すだけ: 森田→森 (印は付かない)',
    steps: [['森田', 'もりた'], ['森', null]],
    want: 'もり',
    unsure: false,
  },
  {
    name: '辞書があとから届く: 届いたあとは 1 字ずつ消せる',
    steps: [['森義弘', 'もりよしひろ']],
    want: 'もりよしひろ',
    noDict: true,
    unsure: false,
  },
]

let failed = 0
for (const c of CASES) {
  const model = newKanaModel(c.start ?? '')
  for (const [text, reading] of c.steps) applyName(model, text, reading, c.noDict ? null : dict)
  const got = kanaOf(model)
  const unsure = isUncertain(model)
  const ok = got === c.want && (c.unsure === undefined || c.unsure === unsure)
  if (!ok) failed++
  console.log(
    `${ok ? 'OK ' : 'NG '} ${c.name}${ok ? '' : `
     期待: ${c.want} (印 ${c.unsure ?? '-'})
     結果: ${got} (印 ${unsure})`}`,
  )
}

// ---- 辞書が届く前に打ち、届いてから消す
{
  const model = newKanaModel()
  applyName(model, '森義弘', 'もりよしひろ', null)
  applyName(model, '森義', null, dict)
  const got = kanaOf(model)
  const ok = got === 'もりよし'
  if (!ok) failed++
  console.log(`${ok ? 'OK ' : 'NG '} 辞書が届く前に打ち、届いてから弘を消す${ok ? '' : `
     期待: もりよし
     結果: ${got}`}`)
}

// ---- 変換中の表示から読みを取り出す
const READINGS: [string, string | null][] = [
  ['もりよしひろ', 'もりよしひろ'],
  ['モリ', 'もり'],
  ['じゅｎ', 'じゅん'],
  ['もりｙ', null],
  ['森義弘', null],
  ['', null],
  ['n', null],
]
for (const [data, want] of READINGS) {
  const got = readingFrom(data)
  const ok = got === want
  if (!ok) failed++
  console.log(`${ok ? 'OK ' : 'NG '} 読みの取り出し「${data}」${ok ? '' : `
     期待: ${want}
     結果: ${got}`}`)
}

// ---- よくある名字・名前が、1 字ずつに切り分けられるか (漢字 + 読み)
const NAMES =
  '佐藤さとう 鈴木すずき 高橋たかはし 田中たなか 伊藤いとう 渡辺わたなべ 山本やまもと 中村なかむら 小林こばやし 加藤かとう 吉田よしだ 山田やまだ 佐々木ささき 山口やまぐち 松本まつもと 井上いのうえ 木村きむら 林はやし 斎藤さいとう 清水しみず 山崎やまざき 森もり 池田いけだ 橋本はしもと 阿部あべ 石川いしかわ 山下やました 中島なかじま 石井いしい 小川おがわ 前田まえだ 岡田おかだ 長谷川はせがわ 藤田ふじた 後藤ごとう 近藤こんどう 村上むらかみ 遠藤えんどう 青木あおき 坂本さかもと 斉藤さいとう 福田ふくだ 太田おおた 西村にしむら 藤井ふじい 金子かねこ 岡本おかもと 藤原ふじわら 三浦みうら 中野なかの 原田はらだ 松田まつだ 竹内たけうち 小野おの 田村たむら 中山なかやま 和田わだ 石田いしだ 森田もりた 上田うえだ 服部はっとり 五十嵐いがらし 東海林しょうじ 渡邊わたなべ 髙橋たかはし 菅原すがわら 久保くぼ 木下きのした 野口のぐち 菊地きくち 佐野さの 大塚おおつか 千葉ちば 河野こうの 新井あらい 武田たけだ 上野うえの 杉山すぎやま 小島こじま 工藤くどう 酒井さかい 宮崎みやざき 横山よこやま 宮本みやもと 内田うちだ 高木たかぎ 安藤あんどう 谷口たにぐち 大野おおの 丸山まるやま 今井いまい 河合かわい 柴田しばた 増田ますだ 小山こやま 平野ひらの 翔太しょうた 蓮れん 陽翔はると 大翔ひろと 悠真ゆうま 湊みなと 結衣ゆい 陽菜ひな 美咲みさき 葵あおい 凛りん 花子はなこ 太郎たろう 一郎いちろう 健太けんた 大輔だいすけ 拓也たくや 直樹なおき 美穂みほ 由美ゆみ 恵めぐみ 愛あい 優ゆう 翼つばさ 颯太そうた 結愛ゆあ 心愛ここあ 陽葵ひまり 大和やまと 樹いつき 悠人ゆうと 颯はやて 莉子りこ 紬つむぎ 芽依めい 杏あん 咲良さくら 純じゅん 健けん 誠まこと 茂しげる 薫かおる 勝まさる 弘ひろし 寛ひろし 彩花あやか 美優みゆ 七海ななみ 千尋ちひろ 真央まお 優奈ゆうな 沙織さおり 智子ともこ 裕子ゆうこ 洋平ようへい 達也たつや 雄太ゆうた 亮りょう 隼人はやと 駿しゅん 一輝かずき 光ひかる 望のぞみ 遥はるか 楓かえで 凜りん 琴音ことね 柚子ゆず 陸りく 新あらた 律りつ 朝陽あさひ 蒼あおい 伊織いおり 奏かなで'.split(
    ' ',
  )
const lumped: string[] = []
for (const entry of NAMES) {
  const m = /^([^ぁ-ゖ]+)([ぁ-ゖー]+)$/.exec(entry)!
  const parts = split(m[1], m[2], dict)
  if (!parts || parts.some((p) => [...p.text].length !== 1)) lumped.push(entry)
}
if (lumped.length) failed++
console.log(
  `${lumped.length ? 'NG ' : 'OK '} 名字・名前 ${NAMES.length} 件のうち ${NAMES.length - lumped.length} 件が 1 字ずつに分かれる${lumped.length ? `
     分かれない: ${lumped.join(' ')}` : ''}`,
)

console.log('')
console.log(failed ? `${failed} 件が合わない` : 'すべて合う')
process.exit(failed ? 1 : 0)
