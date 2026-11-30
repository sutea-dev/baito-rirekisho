# 同梱している他者のデータ・フォントと、その利用条件

このリポジトリのコード(`src/`、`scripts/` など)は MIT License です(`LICENSE`)。
下のファイルは他者の著作物、またはそれを加工した物で、MIT ではなくそれぞれの条件に従います。

## フォント: Noto Serif JP

- ファイル: `src/assets/NotoSerifJP-common.ttf`
  - Noto Serif JP Regular から、よく使う文字(英数字・かな・記号・JIS 第1/第2水準の漢字)だけを切り出した物です。作り方は `scripts/make-font.ts`。
  - 全体のフォントは npm の `@expo-google-fonts/noto-serif-jp` から読み込みます(リポジトリには入っていません)。
- 著作権表示(フォントの中に書かれている物): `(c) 2017-2024 Adobe (http://www.adobe.com/).`
- 商標(同): `Noto is a trademark of Google Inc.`
- ライセンス: SIL Open Font License, Version 1.1。全文は `public/OFL.txt`(サイトでも `/OFL.txt` で配っています)。
  - `public/OFL.txt` は `@expo-google-fonts/noto-serif-jp` に入っている `LICENSE_FONT` をそのまま写した物です。

## 漢字の読み: KANJIDIC2

- ファイル: `src/assets/kanji-readings.json`
  - KANJIDIC2 から、常用漢字・人名用漢字(と一部の異体字)の音読み・訓読み・名乗りだけを抜き出し、ひらがなにそろえ、名前で使う活用形を足した物です。作り方は `scripts/make-kanji.ts`。
- 元データ: KANJIDIC2 — © Electronic Dictionary Research and Development Group
  - https://www.edrdg.org/wiki/index.php/KANJIDIC_Project
  - 利用条件: https://www.edrdg.org/edrdg/licence.html
- ライセンス: Creative Commons Attribution-ShareAlike 4.0 International(CC BY-SA 4.0)
  - https://creativecommons.org/licenses/by-sa/4.0/
  - 加工したこのファイルも、同じ CC BY-SA 4.0 で配ります。
- アプリの画面の一番下にも出典を表示しています。

## 郵便番号: 日本郵便の郵便番号データ

- ファイル: `public/zip/*.json`
  - 日本郵便「住所の郵便番号(1レコード1行、UTF-8形式)」全国一括データ(2026-11-20 取得)から、郵便番号ごとの住所(都道府県・市区町村・町域)を作った物です。作り方は `scripts/make-zip.ts`。
- 元データ: https://www.post.japanpost.jp/service/search/zipcode/download/utf-zip.html
- 利用条件: 日本郵便の説明に「郵便番号データに限っては日本郵便株式会社は著作権を主張しません。自由に配布していただいて結構です。」とあります。
  - https://www.post.japanpost.jp/service/search/zipcode/download/readme.html

## ライブラリ

`package.json` の依存ライブラリ(React、pdf-lib、@pdf-lib/fontkit、harfbuzzjs、Tailwind CSS、Vite など)は、それぞれのライセンス(主に MIT)に従います。リポジトリには入っておらず、`npm install` で取得します。

## 免許・資格の名称

`src/licenses.ts` の名称は、各実施団体の公式の頁と法令を見て書いた物です。根拠の URL は `reports/` にあります。名称は各団体の商標である場合があります。
