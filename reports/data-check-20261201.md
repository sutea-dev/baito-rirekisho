# 免許・資格の候補を増やしたときの照合(2026-12-01)

候補を 35 件(24 種類)から 259 件に増やした。
11/20 の照合は `data-check-20261120.md`。この報告は 12/01 に足した分だけを扱う。

## 調べ方

- 足したい資格を Claude が約 100 種類挙げ、3 つの調べ役(サブエージェント)に分野別で照合を頼んだ。
  1. 運転免許・技能講習・工業系・高校の検定
  2. 語学・簿記・事務・ビジネス・IT
  3. 保育・教育・介護・福祉・医療・飲食・接客・救命・武道
- 調べ役は、実施団体の公式の頁、所管官庁の頁、法令(e-Gov)を開いて名称を抜き出した。
- **Claude 自身は公式の頁を開き直していない。** 下の内容は調べ役の報告をそのまま使っている。
- 調べ役の読み取りには、頁を要約する小さいモデルを通した物がある(特に 2 と 3 の団体の頁)。一字一句までは保証されない。

## 全体に言えること

- 「履歴書にはこう書く」と案内する公式の頁は、どの団体でも見つからなかった。語尾は Claude が決めた目安で、公式の指定ではない。
  - 免許・免状・免許状・資格 → 取得
  - 試験・検定 → 合格
  - 講習・研修・特別教育 → 修了
  - 赤十字の認定証 → 認定
- 運転免許は、法令上の名前に「第一種運転」「運転」が入らない(法令は「中型自動車免許」「普通自動車第二種免許」)。11/20 から入っている「普通自動車第一種運転免許」と同じ履歴書の慣用形にそろえた。
- 「全国商業高等学校協会主催」「全国経理教育協会主催」「日本商工会議所主催」「全国珠算教育連盟主催」を頭に付ける書き方は、通例として付けた。公式の案内は見つかっていない。

## 入れた物と根拠

### 運転免許・船舶

| 候補 | 公式の表記 | 根拠 |
|---|---|---|
| 中型自動車第一種運転免許、大型自動車第一種運転免許 | 中型自動車免許、大型自動車免許(慣用形にそろえた) | 道路交通法 84 条 3 項 https://laws.e-gov.go.jp/law/335AC0000000105 |
| 普通自動車第二種運転免許 | 普通自動車第二種免許(慣用形にそろえた) | 同 84 条 4 項 |
| 大型特殊自動車免許、小型特殊自動車免許、牽引免許 | 同じ(牽引は法令が漢字) | 同上 |
| 普通自動二輪車免許(AT限定)、(小型限定) | 免許名は普通自動二輪車免許。括弧書きは慣用で、公式の根拠は無い | 同施行規則 24 条 https://laws.e-gov.go.jp/law/335M50000002060 |
| 二級・一級小型船舶操縦士免許 | 資格名「二級小型船舶操縦士」+ 免許 | 船舶職員及び小型船舶操縦者法 https://laws.e-gov.go.jp/law/326AC0000000149 |

### 技能講習・工業系

| 候補 | 公式の表記 | 根拠 |
|---|---|---|
| 玉掛け、小型移動式クレーン運転、高所作業車運転、ガス溶接 の各技能講習 | 同じ | 労働安全衛生法 別表 https://laws.e-gov.go.jp/law/347AC0000000057 |
| 車両系建設機械(整地・運搬・積込み用及び掘削用)運転技能講習 | 同じ | 労働安全衛生規則 別表 https://laws.e-gov.go.jp/law/347M50002000032 |
| アーク溶接等の業務に係る特別教育 | 同じ | https://www.mhlw.go.jp/web/t_doc?dataId=74085000 |
| 第二種電気工事士免状、第一種電気工事士試験、第一種電気工事士免状 | 免状名・試験名とも法令にある。第一種の免状は合格に加えて実務経験が要るので、「試験 合格」も入れた | 電気工事士法 https://laws.e-gov.go.jp/law/335AC0000000139 |
| 二級ボイラー技士免許 | 同じ | ボイラー及び圧力容器安全規則 https://laws.e-gov.go.jp/law/347M50002000033 |
| 丙種危険物取扱者免状 | 同じ | 消防法 13 条の 2、https://www.shoubo-shiken.or.jp/kikenbutsu/ |
| 乙種第6類消防設備士免状 | 免状の種類は「乙種消防設備士免状」、類は「第六類」。危険物と同じ組み立て | 消防法 17 条の 7、https://www.shoubo-shiken.or.jp/shoubou/ |
| 第二種衛生管理者免許、潜水士免許 | 同じ | 労働安全衛生規則 |
| 第四級・第三級アマチュア無線技士免許、第二級陸上特殊無線技士免許 | 資格名は同じ。「○○技士免許」という一続きの語は法令に無い(資格名 + 免許の形にした) | 電波法 40・41 条 https://laws.e-gov.go.jp/law/325AC0000000131 |
| 甲種防火管理新規講習 | 同じ | 消防法施行規則 2 条の 3 |

### 高校で受ける検定

| 候補 | 今ある級 | 根拠 |
|---|---|---|
| 計算技術検定 | 1〜4 級 | https://zenkoukyo.or.jp/web/content/uploads/kei_yoko_a.pdf |
| 情報技術検定 | 1〜3 級 | https://zenkoukyo.or.jp/web/content/uploads/joho_yoko_a.pdf |
| 基礎製図検定 | 級なし | https://zenkoukyo.or.jp/web/content/uploads/kiso_yoko.pdf |
| 日本農業技術検定 | 1〜3 級(候補は 2・3 級) | https://www.nca.or.jp/support/general/kentei/ |
| 食物調理技術検定、被服製作技術検定、保育技術検定 | 1 級・準 1 級・2 級・3 級(令和 7 年度に改定。4 級は無くなった) | https://www.katei-ed.or.jp/exam.html |

- 家庭科の検定は、令和 6 年度までの合格者が旧い級(4〜1 級)の合格証を持っている。候補は今の級だけ。
- 被服製作技術検定の 1 級・準 1 級は和服/洋服に分かれるので、候補は 2・3 級だけ。

### 語学・学力

| 候補 | 今ある級など | 根拠 |
|---|---|---|
| 実用英語技能検定 1・4・5 級を追加 | 1・準1・2・準2級プラス・準2・3・4・5 級の 8 つ | https://www.eiken.or.jp/eiken/exam/ |
| TOEFL iBT スコア○○ | 2026-01-21 からスコアが 1〜6(0.5 刻み)。2 年間は 0〜120 の換算も併記 | https://toeflaccess.ets.org/help/en/articles/11758616-toefl-ibt-score-scale-update-what-you-need-to-know |
| IELTS オーバーオール・バンド・スコア ○.○ | 1.0〜9.0。公式は「バンド・スコア」と中黒が入る | https://www.eiken.or.jp/ielts/merit/ |
| 日本漢字能力検定 1・準1・4・5 級を追加 | 1・準1・2・準2・3〜10 級 | https://www.kanken.or.jp/kanken/grades/overview/ |
| 実用数学技能検定 | 1・準1・2・準2・3〜11 級(候補は 準1〜3 級) | https://www.su-gaku.net/suken/examination/ |
| 日本語検定 | 1〜7 級(候補は 2・3 級)。公式の言葉は「認定」 | https://www.nihongokentei.jp/exam/ |
| 中国語検定試験 | 準4・4・3・2・準1・1 級 | https://www.chuken.gr.jp/tcp/grade.html |
| HSK | 筆記 1〜6 級(候補は 3・4 級) | https://www.hskj.jp/level/ |
| 「ハングル」能力検定試験 | 1・2・準2・3・4・5 級。かぎ括弧つきが正式 | https://hangul.or.jp/siken-top/level/ |
| 韓国語能力試験(TOPIK) | 1〜6 級 | https://www.kref.or.jp/topik/about/overview/ |
| 実用フランス語技能検定試験 | 1・準1・2・準2・3・4・5 級 | https://apefdapf.org/dapf/info/examens |
| ドイツ語技能検定試験 | 5・4・3・2・準1・1 級 | https://www.dokken.or.jp/about/level.html |
| スペイン語技能検定 | 1〜6 級。「試験」は付かない | https://casa-esp.com/?page_id=1798 |
| 世界遺産検定 | マイスター・1・準1・2・3・4 級。公式の言葉は「認定」 | https://www.sekaken.jp/ |

- **11/20 の報告の訂正**: 英検の 6 級・7 級の新設は延期された(協会の 2026-07-31 付の告知)。今ある級は 8 つのまま。https://www.eiken.or.jp/eiken/info/2026/pdf/20260731_info_2026newgrade.pdf
- HSK の 5・6 級は合否の扱いを確かめられなかったので入れていない。

### 簿記・事務・ビジネス

| 候補 | 今ある級など | 根拠 |
|---|---|---|
| 日商簿記検定 1 級を追加 | 1・2・3 級 | https://www.kentei.ne.jp/bookkeeping |
| 全商 簿記実務検定試験 | 1〜3 級 | https://zensho.or.jp/examination/bookkeeping/ |
| 全商 英語検定試験 | 1〜3 級(4 級は令和 3 年に廃止) | https://zensho.or.jp/examination/english/ |
| 全商 ビジネス文書実務検定試験 | 1〜3 級(4 級は令和 3 年に廃止) | https://zensho.or.jp/examination/wp/ |
| 全商 情報処理検定試験(ビジネス情報)/(プログラミング) | 1・2 級(3 級は仕組みが変わった様子で、入れていない) | https://zensho.or.jp/examination/information/ |
| 全商 ビジネス計算実務検定試験 | 1〜3 級。令和 4 年に「珠算・電卓実務検定試験」から改称 | https://zensho.or.jp/examination/calculating/ |
| 全商 商業経済検定試験 | 1〜3 級 | https://zensho.or.jp/examination/economics/ |
| 全経 簿記能力検定試験 | 上級、1 級、2 級商業簿記、2 級工業簿記、3 級 ほか(候補は 2 級商業簿記と 3 級) | https://www.zenkei.or.jp/exam/bookkeeping |
| 日商 珠算能力検定試験 | 1〜3 級 | https://www.shuzan.jp/kentei/shuzan/ |
| 全珠連 珠算検定試験 | 1〜15 級、段位(候補は 1〜3 級) | https://www.soroban.or.jp/exam/ |
| 日商PC検定(文書作成)/(データ活用) | 1・2・3 級・ベーシック(候補は 2・3 級)。「試験」付きの表記は確かめられず、頁の見出しの形にした | https://www.kentei.ne.jp/pc |
| 秘書技能検定 1・準1 級を追加 | 1・準1・2・3 級 | https://jitsumu-ginou-kentei.jp/HS/guide |
| サービス接遇検定 | 1・準1・2・3 級 | https://jitsumu-ginou-kentei.jp/SV/guide |
| ビジネス文書検定 | 1・2・3 級 | https://jitsumu-ginou-kentei.jp/BB/guide |
| ビジネス実務マナー検定 | 1・2・3 級 | https://jitsumu-ginou-kentei.jp/BZ/guide |
| リテールマーケティング(販売士)検定試験 | 1・2・3 級 | https://www.kentei.ne.jp/retailsales |
| ビジネス能力検定ジョブパス | 1・2・3 級 | https://bken.sgec.or.jp/ |
| ビジネス実務法務検定試験 | 1・2・3 級 | https://kentei.tokyo-cci.or.jp/houmu/ |
| 3 級・2 級ファイナンシャル・プランニング技能検定 | 「技能検定 合格」「技能士 取得」のどちらも公式の言葉に合う。前者にした | https://www.jafp.or.jp/exam/about/ |
| 宅地建物取引士資格試験 | 合格だけなら「試験 合格」が正確 | https://www.retio.or.jp/exam/exam_detail/ |
| 医療事務技能審査試験(医科) | 医科・歯科 | https://www.jme.or.jp/exam/mc/outline.html |
| 硬筆書写技能検定、毛筆書写技能検定 | 6・5・4・3・準2・2・準1・1 級(候補は 2・準2・3 級) | https://www.nihon-shosha.or.jp/pen.html |
| 色彩検定 1 級・UC 級を追加 | 1・2・3 級、UC 級 | https://www.aft.or.jp/ |
| カラーコーディネーター検定試験 スタンダード/アドバンス | 級は無い | https://kentei.tokyo-cci.or.jp/color/ |
| 福祉住環境コーディネーター検定試験 | 1・2・3 級 | https://kentei.tokyo-cci.or.jp/fukushi/ |
| 国内旅行業務取扱管理者試験 | — | https://www.mlit.go.jp/kankocho/shiken_kanrisha.html |

### IT

| 候補 | メモ | 根拠 |
|---|---|---|
| 応用情報技術者試験 | 名称は今のままで正しい。IPA が再編を公表済み(2026-03-31)。過去の合格者は今の名称で書く | https://www.ipa.go.jp/pressrelease/2025/press20260331.html |
| 情報セキュリティマネジメント試験 | 新制度でも同じ名前で続く | https://www.ipa.go.jp/shiken/kubun/list.html |
| マイクロソフト オフィス スペシャリスト(PowerPoint) | Excel・Word と同じ形 | https://mos.odyssey-com.co.jp/outline/ |
| 情報処理技能検定試験 表計算 | 4・3・準2・2・準1・1 級・初段(候補は 2・準2・3 級) | https://www.goukaku.ne.jp/test_jyoho.html |
| 情報検定 情報活用試験 | 1・2・3 級 | https://jken.sgec.or.jp/ |
| ウェブデザイン技能検定 | 1・2・3 級(候補は 2・3 級) | https://www.webdesign.gr.jp/ |
| CGクリエイター検定ベーシック/エキスパート | — | https://www.cgarts.or.jp/kentei/ |

### 保育・教育

| 候補 | メモ | 根拠 |
|---|---|---|
| 保育士資格 | 法律は「保育士となる資格を有する」「保育士登録」 | 児童福祉法 18 条の 6・18 条の 18 |
| 幼稚園教諭二種・一種免許状、小学校教諭一種・二種免許状 | 同じ | 教育職員免許法 4 条 |
| 中学校教諭一種免許状(○○)、高等学校教諭一種免許状(○○) | 教科を括弧で後ろに書く。○○ は本人が書き換える | 同上、https://www.mext.go.jp/a_menu/shotou/kyoin/main13_a2.htm |
| 司書資格、学芸員資格 | 同じ | 図書館法 5 条、博物館法 5 条 |
| 放課後児童支援員認定資格研修 | 省令は「研修を修了したもの」まで。研修名は都道府県の頁の検索抜粋だけ | 省令 10 条 3 項(e-Gov 426M60000100063) |
| 認定ベビーシッター資格 | 協会自身がこの形で書いている | https://www.acsa.jp/htm/license/license-exam.htm |

### 介護・福祉・医療

| 候補 | メモ | 根拠 |
|---|---|---|
| 介護福祉士資格 取得/介護福祉士国家試験 合格 | 合格 → 登録の 2 段。登録済みなら前者、合格だけなら後者 | 社会福祉士及び介護福祉士法 39・42 条 |
| 介護福祉士実務者研修 | **公式の語は「実務者研修」だけ。** 頭に「介護福祉士」を付けた形は通称で、公式の頁では確かめられなかった | https://www.sssc.or.jp/kaigo/shikaku/route.html |
| 同行援護従業者養成研修(一般課程) | 同じ | https://www.mhlw.go.jp/content/12201000/001318677.pdf |
| 社会福祉士資格、精神保健福祉士資格 | 介護福祉士と同じ 2 段。候補は「資格 取得」だけ | 各法 4・28 条 |
| 社会福祉主事任用資格 | 同じ | https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/hukushi_kaigo/seikatsuhogo/shakai-kaigo-fukushi1/shakai-kaigo-fukushi9.html |
| 看護師、准看護師、薬剤師、歯科衛生士、栄養士、管理栄養士、柔道整復師、あん摩マッサージ指圧師、美容師、理容師 の各免許 | 各法に「免許」 | 各法(e-Gov) |
| 手話技能検定 | 1〜7 級(準 1 級・準 2 級は公式の頁に無い。候補は 2〜5 級) | https://www.shuwaken.org/first/first.html |

### 飲食・接客・美容・救命・武道

| 候補 | メモ | 根拠 |
|---|---|---|
| 製菓衛生師免許 | 同じ | 製菓衛生師法 2・3 条 |
| 食生活アドバイザー検定試験 | 公式は「食生活アドバイザー®検定試験」。2・3 級 | http://flanet.jp/ |
| レストランサービス技能検定 | 1〜3 級(候補は 2・3 級) | http://www.hrs.or.jp/ |
| 接客サービスマナー検定 | 3・2・準1・1 級 | https://www.japan-service.org/examination/ |
| ネイリスト技能検定試験 | 1・2・3 級。頭に JNEC は付かない | https://www.nail-kentei.or.jp/ |
| 日本化粧品検定 | 3・準2・2・1 級、特級(候補は 1・2・3 級) | https://cosme-ken.org/about/ |
| アロマテラピー検定 | 1・2 級 | https://www.aromakankyo.or.jp/licences/aroma/ |
| 上級救命講習 | 同じ | https://www.fdma.go.jp/laws/tutatsu/items/20261023_kyuuki_02.pdf |
| 赤十字救急法救急員 認定 | 交付物は「赤十字救急法救急員認定証」 | https://www.jrc.or.jp/study/kind/emergency/ |
| 赤十字水上安全法救助員Ⅰ 認定 | Ⅰ・Ⅱ に分かれる | https://www.jrc.or.jp/study/kind/water/ |
| 剣道初段・二段・三段 | 表記は「初段、二段、三段…」 | https://www.kendo.or.jp/wp/wp-content/uploads/2026/03/AJKF-Shogo-and-Dan-Examination-Regulations-comparison-table.pdf |
| 弓道初段・弐段・参段 | 規程の字は「弐段」「参段」 | https://www.kyudo.jp/pdf/documents/probation_rules.pdf |

## 入れなかった物と、その理由

| 物 | 理由 |
|---|---|
| ICTプロフィシエンシー検定試験(P検) | 公式サイトが機能しておらず、今の状況を確かめられなかった |
| 全商 珠算・電卓実務検定試験 | 令和 4 年に改称済み。新しい名前(ビジネス計算実務検定試験)を入れた。古い名前の合格者は手で書く |
| 診療報酬請求事務能力認定試験 | 実施団体が 2026-03-31 に解散(公式サイトの告知で確認)。名称と区分を公式で確かめられなかった |
| 二種外務員資格 | 日本証券業協会の頁を開けなかった(429) |
| 三級自動車整備士 | この名前の資格は今は無い(4 種類の個別名)。2027-01-01 に改称される予定 |
| 交通誘導警備業務検定、施設警備業務検定 | 短い呼び名の公式の形を確かめられなかった |
| 柔道の段位 | 講道館の公式の頁を開けなかった |
| 空手道・合気道・書道・珠算の段位 | 団体が複数あり、団体名込みでないと何の段か分からない。候補が増えすぎる |
| 日本スポーツ協会 水泳指導員 | 「水泳コーチ 1」に改称されたという情報が二次情報だけ |
| 日本ライフセービング協会の資格 | 中黒の有無を原文で確かめ切れていない |
| 野菜ソムリエ | 語尾の書き方に根拠が無い |
| GTEC、TOEIC Speaking & Writing Tests | タイプや技能ごとに点が分かれ、1 行の候補にしにくい |
| 全国高等学校家庭科 ○○検定 という冠付きの名前 | 公式の頁で確かめられなかった。個別の検定名(食物調理技術検定 など)で入れた |

## 確かめていないこと

- Claude 自身は公式の頁を 1 つも開き直していない。
- 免許証・合格証書・修了証の実物に書かれている表記。
- 語尾(取得・合格・修了・認定)が履歴書で一般的かどうか。
- 「主催」を頭に付ける書き方、運転免許の「第一種運転」、二輪の「(AT限定)」「(小型限定)」は慣用形で、公式の根拠は無い。
- 検索結果の抜粋・二次情報だけが根拠の物: 放課後児童支援員認定資格研修という研修名、応用情報の再編後の名称と時期。
