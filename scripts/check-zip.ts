/**
 * public/zip/ の辞書を、答えの分かっている番号で確かめる。辞書を作り直したら流す。
 * 使い方: node scripts/check-zip.ts
 * 答えは日本郵便の元データ (utf_ken_all.csv) の行と、scripts/make-zip.ts の決まりから決めたもの。
 */
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const CASES: [zip: string, want: string, why: string][] = [
  ['1000001', '東京都千代田区千代田', 'ふつうの番号'],
  ['5300001', '大阪府大阪市北区梅田', 'ふつうの番号'],
  ['0600042', '北海道札幌市中央区大通西', '括弧の注記「（１〜１９丁目）」を落とす'],
  ['0600000', '北海道札幌市中央区', '「以下に掲載がない場合」は市区町村まで'],
  ['0040000', '北海道札幌市', '2 つの区にまたがる番号は市まで'],
  ['9813600', '宮城県黒川郡', '2 つの町村にまたがる番号は郡まで (字の途中で切らない)'],
  ['3680000', '埼玉県', '市と郡にまたがる番号は都道府県まで (「秩父」で切らない)'],
  ['4090211', '山梨県北都留郡小菅村', '「の次に６６４番地以降がくる場合」を落とす'],
  ['7660001', '香川県仲多度郡琴平町', '「の次に４２７番地以降がくる場合（川西）」を落とす'],
  ['0295504', '岩手県和賀郡西和賀町槻沢', '「槻沢２５地割〜槻沢２８地割」は字名まで'],
  ['0287914','岩手県九戸郡洋野町種市', '「種市第２２地割〜第２３地割（…）」は字名まで'],
  ['1006990', '東京都千代田区丸の内丸の内パークビルディング', 'ビル専用番号は町名とビル名がつながる (見せ方は本人の決め待ち)'],
]

const dir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'zip')
let bad = 0
for (const [zip, want, why] of CASES) {
  const got = (JSON.parse(readFileSync(join(dir, `${zip.slice(0, 2)}.json`), 'utf8')) as Record<string, string>)[zip]
  const ok = got === want
  if (!ok) bad++
  console.log(`${ok ? 'OK ' : 'NG '} ${zip} ${got}${ok ? '' : ` (期待: ${want})`}  … ${why}`)
}
console.log(bad ? `${bad} 件ちがう` : 'すべて合う')
process.exit(bad ? 1 : 0)
