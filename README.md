<p align="center">
  <img src="public/favicon.svg" width="88" height="88" alt="バイト履歴書のアイコン" />
</p>

<h1 align="center">バイト履歴書</h1>

<p align="center">
  登録不要。入力して、PDFにするだけ。<br />
  アルバイト応募用の履歴書を、ブラウザの中だけで作る Web アプリ。
</p>

<p align="center">
  <a href="https://sutea-dev.github.io/baito-rirekisho/"><b>▶ 使ってみる</b></a>
</p>

<p align="center">
  <a href="https://github.com/sutea-dev/baito-rirekisho/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/sutea-dev/baito-rirekisho/ci.yml?branch=main&style=flat-square&label=CI" alt="CI" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="License: MIT" /></a>
  <img src="https://img.shields.io/badge/%E9%80%81%E4%BF%A1-%E3%81%AA%E3%81%97-0f172a?style=flat-square" alt="入力内容の送信なし" />
  <img src="https://img.shields.io/badge/PDF-A4%E3%83%BB1%E3%83%9A%E3%83%BC%E3%82%B8-0f172a?style=flat-square" alt="PDF: A4・1ページ" />
</p>

<p align="center">
  <img src="docs/images/desktop.jpg" alt="入力欄の横に、PDF と同じ見た目のプレビューが出る" width="92%" />
</p>

| スマホの入力画面 | スマホのプレビュー |
| :---: | :---: |
| <img src="docs/images/mobile-form.jpg" alt="スマホ幅の入力画面" width="300" /> | <img src="docs/images/mobile-preview.jpg" alt="スマホ幅のプレビュー" width="300" /> |

<sub>画面の氏名・住所などは、すべて架空のサンプルです。</sub>

## なぜ作ったか

バイトの応募で履歴書が要るとき、多くの作成サービスは会員登録を求めたり、入力した氏名・住所・電話番号をサーバーに送ったりします。
1 枚作りたいだけの人に、それは重すぎます。

- **登録しない。** 開いたらすぐ書けます。ログインも会員登録もありません
- **送らない。** 入力内容・写真・PDF は、ブラウザの外へ出ません。通信するのは、このサイト自身のファイル(画面、フォント、辞書)を取りに行くときだけです。ブラウザ側の通信制限(Content-Security-Policy)でも、外への送信を止めています
- **スマホで作れる。** 項目はアルバイトの応募に要るものだけに絞り、A4・1 ページに収めます
- **打つ量を減らす。** 下の自動入力があります

サーバー側の処理・データベース・広告・解析はありません。

## 自動で入るもの

| 入力 | 自動で入るもの |
| --- | --- |
| 郵便番号 | 住所(都道府県・市区町村・町域) |
| 氏名(かな漢字変換) | ふりがな。字を消して打ち直しても、読みが積み重なりません |
| 生年月日 | 学歴の入学・卒業の年月(「＋ 高校」などのボタンを押したとき) |
| 「えいけん」「原付」などの略称 | 免許・資格の正式名称(259 件) |

どれも外部の API は使わず、同梱した辞書で動きます。

<details>
<summary>English summary</summary>

A web app for writing a Japanese part-time job résumé (履歴書) and saving it as a one-page A4 PDF, entirely in the browser.
No sign-up, no server, no analytics: nothing you type leaves your device. PDFs are generated client-side with pdf-lib and an embedded Noto Serif JP subset.
It auto-fills the address from a postal code, the name reading (furigana) from IME input, school enrollment/graduation dates from the birth date, and official names of licenses and qualifications — all from bundled dictionaries, with no external API calls.

</details>

## 使う技術

- React / TypeScript / Vite / Tailwind CSS
- PDF 生成: pdf-lib(ブラウザ内で実行)
- 日本語フォント: Noto Serif JP(SIL Open Font License)。使った文字だけを HarfBuzz(wasm)で切り出して PDF に埋め込みます

## 起動

Node.js 20 以上。

```bash
npm install
```

```bash
npm run dev
```

## ビルドと確認

```bash
npm run build
```

```bash
npm run preview
```

`npm run preview` は `public/_headers` と同じ Content-Security-Policy をかけて配信します(本番と同じ通信制限で確かめるため)。

PDF のレイアウトだけを確かめるとき(通常・長文と特殊文字・空欄 の 3 通りを `out/` に出力):

```bash
node scripts/sample-pdf.ts
```

答えの分かっている例との照合(仕組みを触ったら流します):

```bash
node scripts/check-layout.ts
```

```bash
node scripts/check-kana.ts
```

```bash
node scripts/check-zip.ts
```

- `check-layout.ts`: 志望動機・本人希望・住所の文字が枠からはみ出さないこと、行頭に置けない字(「ッ」「ー」「。」など)で行が始まらないこと
- `check-kana.ts`: ふりがなの自動入力
- `check-zip.ts`: 郵便番号の辞書

## 公開のしかた

### GitHub Pages(このリポジトリの公開先)

`main` に push すると、GitHub Actions(`.github/workflows/ci.yml`)が lint・ビルド・照合を流し、通れば GitHub Pages に公開します。手で上げ直す作業はありません。

- GitHub Pages はヘッダーを付けられないので、Content-Security-Policy はビルドのときに `index.html` の `<meta>` へ入れています(`vite.config.ts`)。元の定義は `public/_headers` の 1 か所です
- `<meta>` では `frame-ancestors`(ほかのサイトへの埋め込みを止める指定)が効きません。通信先を自サイトだけに絞る指定は効きます

### SNS のカード

URL を投稿に貼ったときに出る画像つきのカードは、`index.html` の `og:` の指定と `public/og.png`(1200×630)で出しています。

- 別の場所に公開するときは、`index.html` の `og:url`・`og:image`・`canonical` の URL を書き換えてください(画像は絶対 URL で書く決まりです)
- 画像の元は `scripts/og/og.html`。Edge か Chrome で描いて書き出します(Windows の例):

```powershell
& "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe" --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot="$PWD\public\og.png" "file:///$($PWD -replace '\\','/')/scripts/og/og.html"
```

### Cloudflare Pages

Git 連携の場合、Pages のプロジェクト設定を次のようにします。

| 項目 | 値 |
| --- | --- |
| フレームワーク プリセット | なし(または Vite) |
| ビルド コマンド | `npm run build` |
| ビルド出力ディレクトリ | `dist` |
| 環境変数 | `NODE_VERSION` = `22` |

手元から直接アップロードする場合:

```bash
npm run build
```

```bash
npx wrangler pages deploy dist --project-name baito-rirekisho
```

`public/_headers` がそのまま `dist/_headers` になり、Pages が次のヘッダーを付けます。

- Content-Security-Policy: 通信先・画像・スクリプトを自サイトだけに制限(外部への送信をブラウザ側でも止める)
- `/assets/*` の長期キャッシュ(ファイル名にハッシュが付くため)

Cloudflare 側で Web Analytics などの自動挿入を有効にすると、この CSP に止められます。有効にしないでください。

## プライバシーの扱い

- 入力内容・写真・PDF はどこにも送信しません。通信は、このサイト自身からのファイル取得(画面、フォント、PDF 生成プログラム、郵便番号の辞書)だけです
- 郵便番号から住所を入れるときは、このサイトに置いた辞書のうち上 2 桁ぶんのファイル(例 `zip/53.json`)を読みます。外部の住所検索には問い合わせません。サイトの配信元に伝わるのは上 2 桁だけです
- 端末内保存(localStorage、キー `baito-rirekisho:v1`)は初期状態では無効。利用者が「この端末に入力内容を保存する」を入れたときだけ保存します
- これとは別に、作業中の控えを、そのタブを開いている間だけブラウザに持たせます(sessionStorage、キー `baito-rirekisho:draft:v1`)。再読み込みや、カメラ・別のアプリから戻ったときにタブが作り直されても、入力が消えないようにするためです。タブを閉じると消えます
- 端末内保存をしていない状態で入力があるときは、タブを閉じる前にブラウザの確認が出ます(ブラウザによっては出ません)
- 端末内保存から開き直したとき、作成日は保存した日ではなく今日になります
- 保存をやめる/「保存データを削除」で保存分を消去。「入力をすべて消す」で画面の入力と保存分の両方を消去します
- 写真は端末内で縦 4:横 3 に切り抜いて描き直すため、位置情報などの付帯データは PDF に入りません

## PDF の仕様

- A4 縦・1 ページ。項目は厚生労働省の履歴書様式例を参考に、アルバイト応募に要るものだけに絞っています(JIS などの認定を受けたものではありません)
- 上から: 作成日、氏名、生年月日(満年齢は作成日時点で自動計算)、住所、電話、E-mail、写真、学歴・職歴、免許・資格、志望動機、本人希望
- 表の行数は書いた量に合わせて増え、多いときは行を少し低くして 1 ページに収めます。残りの高さを志望動機と本人希望に回します
- 「学歴」「職歴」の見出し、職歴が空のときの「なし」、末尾の「以上」は自動で入ります
- 日付はすべて西暦
- 長い入力は、文字を縮める → 折り返す → 末尾を「…」で省略、の順で枠内に収め、省略したときは画面に知らせます
- フォントに無い文字(絵文字など)は省き、画面に知らせます

## プレビュー

- PDF と同じレイアウト計算の結果を画面に描くため、見た目は PDF と一致し、入力のたびに更新されます
- 画面幅 1024px 以上: 入力欄の横に常に表示
- それより狭い画面: 上部の「プレビュー」で入力と切り替え(端末の「戻る」でも入力に戻れます)

## 自動入力

- 郵便番号が 7 桁そろうと、住所欄に都道府県・市区町村・町域を入れます。すでに書いてある住所は上書きしません。1 つの番号に複数の町域があるときは市区町村までです
- 氏名をかな漢字変換で打つと、変換前に打ったかながふりがな欄に入ります。打ったかなを漢字 1 字ずつに割り当てているので、字を消して打ち直しても読みが積み重なりません。すでに書いてあるふりがなは上書きしません
  - 漢字の読みのデータは KANJIDIC2(© Electronic Dictionary Research and Development Group、CC BY-SA 4.0)から、常用漢字・人名用漢字と一部の異体字の読みだけを抜き出したものです(`src/assets/kanji-readings.json`)。作り直すとき: `node scripts/make-kanji.ts <kanjidic2.xml の場所>`
  - 読みが外れていそうなとき(字を出すために別の言葉を打って一部を消した、貼り付けた字がまじっている、など)だけ、ふりがな欄の下に確認をうながす一言を出します
  - 仕組みの照合: `node scripts/check-kana.ts`(打ち方の例と、よくある名字・名前 171 件)
- 学歴は「＋ 高校」などのボタンで、入学と卒業の 2 行をまとめて足せます。生年月日が入っていれば年月も入ります(留年・浪人・休学なしの場合の年。違うときは直せます)。入学の行に書いた学校名は卒業の行にも写ります
- 免許・資格の内容欄は、打ち始めると正式名称の候補が出ます(「えいけん」「原付」などの略称・ひらがな・カタカナでも出ます。「えいけん2」のように級を続けると、その級が先頭に出ます)。当たった候補は全部出て、枠の中をスクロールして選べます。候補は 259 件で、名称の根拠は `reports/` にあります
- 郵便番号の辞書は、日本郵便の「住所の郵便番号(1レコード1行、UTF-8形式)」全国一括データから作ります(2026-11-20 取得分、約 12 万件)。作り直すとき:

```bash
node scripts/make-zip.ts <utf_ken_all.csv の場所>
```

## 主なファイル

| ファイル | 内容 |
| --- | --- |
| `src/App.tsx` | 入力画面 |
| `src/layout.ts` | 履歴書のレイアウト計算(何をどこに描くか。PDF とプレビューで共通) |
| `src/pdf.ts` | レイアウト結果を PDF に描く |
| `src/Preview.tsx` | レイアウト結果を画面に描く(プレビュー) |
| `src/subset.ts` | フォントの切り出し(HarfBuzz wasm) |
| `src/photo.ts` | 写真の切り抜き |
| `src/storage.ts` | 端末内保存 |
| `src/kana.ts` | 氏名からふりがなを導く |
| `src/school.ts` | 学歴をまとめて足すときの年月と行 |
| `src/zip.ts` | 郵便番号から住所を引く |
| `src/licenses.ts` | 免許・資格名の候補 |
| `public/zip/` | 郵便番号の辞書(上 2 桁ごとに 100 ファイル、合計約 5.2 MB) |
| `scripts/make-zip.ts` | 郵便番号の辞書を作る |
| `public/_headers` | Cloudflare Pages 用のヘッダー |
| `scripts/sample-pdf.ts` | PDF レイアウト確認用のサンプル出力 |

## ライセンス

- コード: MIT License(`LICENSE`)
- 同梱しているフォント・漢字の読みのデータ・郵便番号のデータは、それぞれ別の条件です(`THIRD_PARTY_NOTICES.md`)
  - フォント Noto Serif JP: SIL Open Font License 1.1(`public/OFL.txt`)
  - 漢字の読み(KANJIDIC2 から作った `src/assets/kanji-readings.json`): CC BY-SA 4.0
  - 郵便番号: 日本郵便のデータ(同社は著作権を主張していません)

## 既知の制約

- LINE・Instagram などのアプリの中のブラウザでは、PDF を保存できないことがあります。それらしいブラウザで開かれたときは、Safari や Chrome で開き直すよう案内を出します(見分けは User-Agent によるもので、取りこぼしはあります)

- 初めて PDF を作るとき、軽いフォント(約 3.3 MB。英数字・かな・記号・JIS 第1/第2水準の漢字)を読み込みます。入力を始めた時点で先読みし、2 回目以降はブラウザのキャッシュを使います
- 軽いフォントに無い文字(珍しい漢字など)が入力されたときだけ、全体のフォント(約 8 MB)を追加で読み込みます
- 軽いフォント `src/assets/NotoSerifJP-common.ttf` は `node scripts/make-font.ts` で作り直せます
- 1 ページに収めるため、学歴・職歴・免許資格は合わせて 14 行まで(免許・資格は 4 行まで)
