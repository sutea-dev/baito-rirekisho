// PDF レイアウトの確認用: node scripts/sample-pdf.ts
// 普通の入力・長文と特殊文字・空欄 の 3 通りを out/ に書き出す。
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { buildResumePdf } from '../src/pdf.ts'
import { instantiateSubsetter } from '../src/subset.ts'
import type { Resume } from '../src/types.ts'

const mod = (p: string) => new URL(`../node_modules/${p}`, import.meta.url)
const font = new Uint8Array(readFileSync(mod('@expo-google-fonts/noto-serif-jp/400Regular/NotoSerifJP_400Regular.ttf')))
const subset = await instantiateSubsetter(readFileSync(mod('harfbuzzjs/dist/harfbuzz-subset.wasm')))
const row = (year: string, month: string, text: string) => ({ id: text, year, month, text })

const blank: Resume = {
  date: '', name: '', kana: '', birthY: '', birthM: '', birthD: '', zip: '', address: '',
  phone: '', email: '', photo: '', education: [], work: [], licenses: [], motivation: '', requests: '',
}

const normal: Resume = {
  ...blank,
  date: '2026-11-11',
  name: '山田 花子',
  kana: 'やまだ はなこ',
  birthY: '2008', birthM: '4', birthD: '15',
  zip: '1000001',
  address: '東京都千代田区千代田1-2-3 サンプルハイツ203号室',
  phone: '090-1234-5678',
  email: 'hanako.yamada@example.com',
  education: [
    row('2021', '3', '千代田区立サンプル小学校 卒業'),
    row('2024', '3', '千代田区立サンプル中学校 卒業'),
    row('2024', '4', '東京都立サンプル高等学校 普通科 入学'),
  ],
  work: [row('2025', '7', 'サンプルカフェ 神田店 アルバイト入社（ホール担当）'), row('2026', '3', '同店 退職')],
  licenses: [row('2025', '6', '実用英語技能検定 準2級 合格')],
  motivation:
    '以前から客として利用しており、店員の方々の丁寧な接客に憧れて志望しました。\n前のアルバイトではホールを担当し、混雑時にも落ち着いて対応することを心がけていました。この経験を生かして、早く仕事を覚えて貢献したいです。',
  requests: '週3日（平日は17時以降、土日は終日）勤務を希望します。\n試験期間中はシフトの相談をさせてください。',
}

const long: Resume = {
  ...normal,
  name: '長谷川 エリザベス 真理子クリスティーナ 髙橋',
  kana: 'はせがわ えりざべす まりこくりすてぃーな たかはし',
  zip: '９８７－６５４３',
  address:
    '北海道札幌市中央区北一条西二丁目三番地四号 グランドメゾン札幌大通公園イーストタワー ウエストウイング 1234号室 (山田様方) ' +
    'さらに長い建物名が続く場合の確認用テキスト',
  phone: '+81 (0)90-1234-5678 内線 12345',
  email: 'very.long.mail.address.for.layout.test+baito-resume@subdomain.example-university.ac.jp',
  education: Array.from({ length: 14 }, (_, i) =>
    row(String(2010 + i), String((i % 12) + 1), i === 3
      ? '学校法人サンプル学園 サンプル国際大学附属高等学校 国際教養科 グローバルコミュニケーションコース 特別進学クラス 入学 (長い行の折り返し確認)'
      : `サンプル学校 その${i + 1} 卒業 <&>"'\\ ①㈱～−ｶﾅ`),
  ),
  work: Array.from({ length: 14 }, (_, i) => row(String(2012 + i), String((i % 12) + 1), `株式会社サンプル 第${i + 1}店 入社 😀🎉`)),
  licenses: Array.from({ length: 8 }, (_, i) => row('2025', String(i + 1), `資格その${i + 1} 取得`)),
  motivation: ('志望動機の長文テスト。'.repeat(6) + '\n').repeat(12) + 'emoji 😀 と tab\tと English words wrapping test.',
  requests: '希望欄の長文テスト、句読点「かっこ」の禁則確認。'.repeat(40),
}

mkdirSync(new URL('../out/', import.meta.url), { recursive: true })
for (const [name, data] of Object.entries({ normal, long, blank })) {
  const t = performance.now()
  const { bytes, warnings } = await buildResumePdf(data, font, subset)
  writeFileSync(new URL(`../out/${name}.pdf`, import.meta.url), bytes)
  console.log(name, `${(bytes.length / 1024).toFixed(0)} KB`, `${(performance.now() - t).toFixed(0)} ms`, warnings)
}
