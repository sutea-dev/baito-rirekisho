import type { HistoryRow, Resume } from './types.ts'

/*
 * 履歴書 (A4 縦・1ページ) のレイアウト計算。
 * 何をどこに描くかを「描画命令」の並びとして返すだけで、PDF にも画面にも依存しない。
 * PDF (pdf.ts) とプレビュー (Preview.tsx) が同じ結果を描くので、見た目がずれない。
 * 位置は mm (原点は用紙の左上)、文字サイズと線の太さは pt。
 * 項目の並びは厚生労働省の履歴書様式例を参考にしている。
 */

export const MM = 72 / 25.4
export const PAGE_W = 210
export const PAGE_H = 297

export type Op =
  | { t: 'line'; x1: number; y1: number; x2: number; y2: number; w: number; dash?: number[] }
  | { t: 'rect'; x: number; y: number; w: number; h: number; sw: number }
  /** x は文字列の左端、y は文字の上下中央 */
  | { t: 'text'; s: string; x: number; y: number; size: number; gray?: boolean }
  | { t: 'image'; src: string; x: number; y: number; w: number; h: number }

/** フォントの文字幅 (1em を 1 とした送り幅) と、その文字を持っているか */
export type Measure = { charW(ch: string): number; has(codePoint: number): boolean }

export type Layout = {
  pages: Op[][]
  warnings: string[]
  /** フォントに無い文字があり、省いた */
  dropped: boolean
  /** 描いた文字 (フォントの切り出しに使う) */
  used: number[]
}

const L = 15
const R = 195
const THICK = 1.1
const THIN = 0.4

const COL_YEAR = 33
const COL_MONTH = 44
const HEAD_H = 6.5
const LABEL_H = 6.5
const GAP = 4
const BODY_TOP = 87 // 氏名・住所ブロックの下。ここから下を 4 つの欄で分け合う
const BODY_BOTTOM = 285
/** 学歴・職歴と免許・資格の行に使える高さの上限 (残りは志望動機と本人希望に回す) */
const ROWS_MM = 104
const ROW_H_MAX = 7.5
const ROW_H_MIN = 6
const HISTORY_ROWS_DEFAULT = 9
const LICENSE_ROWS_DEFAULT = 2
/** 2 つの表を合わせた行数の上限 */
export const TOTAL_ROWS_MAX = Math.floor(ROWS_MM / ROW_H_MIN)

const NO_LINE_START = '、。，．,.)）」』】〕］｝〉》ー・：；！？!?ゃゅょっャュョッ々ぁぃぅぇぉァィゥェォ…‥％%'
const NO_LINE_END = '（「『【〔［｛〈《('

type Align = 'left' | 'center' | 'right'
type TableLine = { year?: string; month?: string; text: string; align: Align; size?: number }

export function layoutResume(data: Resume, m: Measure): Layout {
  const warnings: string[] = []
  const used = new Set<number>()
  let dropped = false

  // ---- 文字まわり -------------------------------------------------------
  /** フォントに無い文字 (絵文字など) を落とす。改行は残す */
  const clean = (s: string): string => {
    let out = ''
    for (const ch of s.normalize('NFC').replace(/\r\n?/g, '\n').replace(/\t/g, ' ')) {
      if (ch === '\n') {
        out += ch
        continue
      }
      const cp = ch.codePointAt(0) ?? 0
      if (cp < 0x20 || cp === 0x7f) continue
      // 異体字セレクタ・ゼロ幅接合子は黙って落とす
      if ((cp >= 0xfe00 && cp <= 0xfe0f) || cp === 0x200d || (cp >= 0xe0100 && cp <= 0xe01ef)) continue
      if (m.has(cp)) out += ch
      else dropped = true
    }
    return out
  }
  const clean1 = (s: string) => clean(s).replace(/\n+/g, ' ').trim()

  /** 幅 (pt) */
  const widthOf = (s: string, size: number): number => {
    let w = 0
    for (const ch of s) w += m.charW(ch)
    return w * size
  }
  const fitSize = (s: string, maxW: number, size: number, min: number): number => {
    let z = size
    while (z > min && widthOf(s, z) > maxW) z -= 0.25
    return Math.max(z, min)
  }
  const ellipsize = (s: string, maxW: number, size: number): string => {
    if (widthOf(s, size) <= maxW) return s
    const a = [...s]
    while (a.length && widthOf(a.join('') + '…', size) > maxW) a.pop()
    return a.join('') + '…'
  }
  /** 文字単位の折り返し (行頭・行末の禁則つき) */
  const wrap = (s: string, maxW: number, size: number): string[] => {
    const lines: string[] = []
    for (const para of s.split('\n')) {
      let cur: string[] = []
      let w = 0
      for (const ch of para) {
        const cw = m.charW(ch) * size
        if (cur.length && w + cw > maxW) {
          let carry: string[] = []
          if (NO_LINE_START.includes(ch)) {
            // 行頭に来てはいけない字: はみ出させず、手前の字ごと次の行へ送る (ショップ →「ショッ」を次の行へ)。
            // 手前も行頭に置けない字なら、置ける字までさかのぼる (多くて 3 字)
            let k = cur.length
            while (k > 1 && cur.length - k < 3 && NO_LINE_START.includes(cur[k - 1])) k--
            if (k > 1) k--
            carry = cur.splice(k)
          }
          while (cur.length > 1 && NO_LINE_END.includes(cur[cur.length - 1])) carry.unshift(cur.pop()!)
          lines.push(cur.join(''))
          cur = carry
          w = widthOf(cur.join(''), size)
        }
        cur.push(ch)
        w += cw
      }
      lines.push(cur.join(''))
    }
    return lines
  }

  // ---- 描画命令 ---------------------------------------------------------
  const PT = (mm: number) => mm * MM
  const line = (p: Op[], x1: number, y1: number, x2: number, y2: number, w = THIN, dash?: number[]) =>
    p.push({ t: 'line', x1, y1, x2, y2, w, dash })
  const box = (p: Op[], x1: number, y1: number, x2: number, y2: number, sw = THICK) =>
    p.push({ t: 'rect', x: x1, y: y1, w: x2 - x1, h: y2 - y1, sw })
  /** yc は文字の上下中央 (mm)。x は align に応じて 左端 / 中央 / 右端 */
  const put = (p: Op[], s: string, x: number, yc: number, size: number, align: Align = 'left', gray = false) => {
    if (!s) return
    for (const ch of s) used.add(ch.codePointAt(0) ?? 0)
    const w = widthOf(s, size) / MM
    const left = align === 'left' ? x : align === 'center' ? x - w / 2 : x - w
    p.push({ t: 'text', s, x: left, y: yc, size, gray })
  }
  /** x1..x2 (mm) の枠に 1 行で収める。入らなければ縮め、それでも駄目なら「…」で切る */
  const cell = (p: Op[], s: string, x1: number, x2: number, yc: number, size: number, align: Align = 'left', min = 6.5) => {
    if (!s) return
    const maxW = PT(x2 - x1)
    const z = fitSize(s, maxW, size, min)
    const t = ellipsize(s, maxW, z)
    const x = align === 'left' ? x1 : align === 'center' ? (x1 + x2) / 2 : x2
    put(p, t, x, yc, z, align)
  }

  // ---- 氏名・住所ブロック ------------------------------------------------
  const p1: Op[] = []
  const NAME_R = 155 // 氏名ブロックの右端 (その右が写真)

  put(p1, '履 歴 書', L + 1, 18, 20)
  put(p1, formatDate(data.date) + '現在', NAME_R, 20, 10, 'right')

  // 写真
  const PH = { x1: 160, y1: 14, x2: 190, y2: 54 }
  if (data.photo) {
    p1.push({ t: 'image', src: data.photo, x: PH.x1, y: PH.y1, w: PH.x2 - PH.x1, h: PH.y2 - PH.y1 })
    box(p1, PH.x1, PH.y1, PH.x2, PH.y2, 0.3)
  } else {
    const d = [2, 2]
    line(p1, PH.x1, PH.y1, PH.x2, PH.y1, THIN, d)
    line(p1, PH.x2, PH.y1, PH.x2, PH.y2, THIN, d)
    line(p1, PH.x2, PH.y2, PH.x1, PH.y2, THIN, d)
    line(p1, PH.x1, PH.y2, PH.x1, PH.y1, THIN, d)
    put(p1, '写真をはる位置', 175, 30, 8, 'center', true)
    put(p1, '縦 40mm', 175, 37, 7, 'center', true)
    put(p1, '横 30mm', 175, 41, 7, 'center', true)
  }

  // 外枠 (写真の分だけ欠けた形)
  const T0 = 24
  const T1 = 31 // ふりがな | 氏名
  const T2 = 51 // 氏名 | 生年月日
  const T3 = 61 // 生年月日 | 現住所
  const T4 = 83 // 現住所の下
  line(p1, L, T0, NAME_R, T0, THICK)
  line(p1, NAME_R, T0, NAME_R, T3, THICK)
  line(p1, NAME_R, T3, R, T3, THICK)
  line(p1, R, T3, R, T4, THICK)
  line(p1, R, T4, L, T4, THICK)
  line(p1, L, T4, L, T0, THICK)
  line(p1, L, T1, NAME_R, T1, THIN, [1.5, 1.5])
  line(p1, L, T2, NAME_R, T2)
  line(p1, L, T3, NAME_R, T3)

  // ふりがな・氏名
  put(p1, 'ふりがな', L + 2, (T0 + T1) / 2, 7.5)
  cell(p1, clean1(data.kana), L + 22, NAME_R - 4, (T0 + T1) / 2, 9.5)
  put(p1, '氏　名', L + 2, T1 + 4, 7.5)
  cell(p1, clean1(data.name), L + 22, NAME_R - 4, (T1 + T2) / 2 + 1, 22, 'left', 9)

  // 生年月日
  put(p1, '生年月日', L + 2, (T2 + T3) / 2, 7.5)
  put(p1, formatBirth(data), L + 22, (T2 + T3) / 2, 10.5)

  // 現住所・電話・E-mail
  const CONTACT_X = 133
  const CONTACT_MID = (T3 + T4) / 2
  line(p1, CONTACT_X, T3, CONTACT_X, T4)
  line(p1, CONTACT_X, CONTACT_MID, R, CONTACT_MID)
  put(p1, '現住所', L + 2, T3 + 4, 7.5)
  put(p1, '〒', L + 14, T3 + 4, 9.5)
  cell(p1, formatZip(clean1(data.zip)), L + 19, CONTACT_X - 3, T3 + 4, 9.5)
  {
    const addr = clean1(data.address)
    const maxW = PT(CONTACT_X - L - 6)
    let size = 11.5
    let lines = wrap(addr, maxW, size)
    while (lines.length > 2 && size > 7.5) {
      size -= 0.5
      lines = wrap(addr, maxW, size)
    }
    if (lines.length > 2) {
      lines = lines.slice(0, 2)
      lines[1] = ellipsize(lines[1] + '…', maxW, size)
      warnings.push('住所が長いため、一部を省略しました。')
    }
    const lh = (size * 1.45) / MM
    const mid = T3 + 14
    const y0 = mid - ((lines.length - 1) * lh) / 2
    lines.forEach((ln, i) => put(p1, ln, L + 3, y0 + i * lh, size))
  }
  put(p1, '電話', CONTACT_X + 2, T3 + 3, 7.5)
  cell(p1, clean1(data.phone), CONTACT_X + 3, R - 3, T3 + 7.3, 10.5, 'left', 6)
  put(p1, 'E-mail', CONTACT_X + 2, CONTACT_MID + 3, 7.5)
  cell(p1, clean1(data.email), CONTACT_X + 3, R - 3, CONTACT_MID + 7.3, 9.5, 'left', 4.5)

  // ---- 表 ---------------------------------------------------------------
  const TEXT_W = PT(R - COL_MONTH - 6)
  /** 入力行を表の行へ。長い行は縮め、それでも入らなければ次の行へ折り返す */
  const toLines = (rows: HistoryRow[]): TableLine[] => {
    const out: TableLine[] = []
    for (const r of rows) {
      const text = clean1(r.text)
      const year = clean1(r.year)
      const month = clean1(r.month)
      if (!text && !year && !month) continue
      if (widthOf(text, 8.5) <= TEXT_W) {
        out.push({ year, month, text, align: 'left' })
      } else {
        wrap(text, TEXT_W, 9.5).forEach((ln, i) =>
          out.push({ year: i ? '' : year, month: i ? '' : month, text: ln, align: 'left', size: 9.5 }),
        )
      }
    }
    return out
  }
  const table = (p: Op[], top: number, title: string, rows: number, ROW_H: number, lines: TableLine[]): number => {
    const bottom = top + HEAD_H + rows * ROW_H
    box(p, L, top, R, bottom)
    line(p, COL_YEAR, top, COL_YEAR, bottom)
    line(p, COL_MONTH, top, COL_MONTH, bottom)
    put(p, '年', (L + COL_YEAR) / 2, top + HEAD_H / 2, 9, 'center')
    put(p, '月', (COL_YEAR + COL_MONTH) / 2, top + HEAD_H / 2, 9, 'center')
    put(p, title, (COL_MONTH + R) / 2, top + HEAD_H / 2, 9, 'center')
    for (let i = 0; i < rows; i++) line(p, L, top + HEAD_H + i * ROW_H, R, top + HEAD_H + i * ROW_H)
    lines.slice(0, rows).forEach((ln, i) => {
      const yc = top + HEAD_H + (i + 0.5) * ROW_H
      cell(p, ln.year ?? '', L + 1, COL_YEAR - 1, yc, 10.5, 'center')
      cell(p, ln.month ?? '', COL_YEAR + 1, COL_MONTH - 1, yc, 10.5, 'center')
      if (ln.align === 'center') put(p, ln.text, (COL_MONTH + R) / 2, yc, 10.5, 'center')
      else if (ln.align === 'right') put(p, ln.text, R - 12, yc, 10.5, 'right')
      else cell(p, ln.text, COL_MONTH + 3, R - 3, yc, ln.size ?? 10.5, 'left', 8.5)
    })
    return bottom
  }

  const edu = toLines(data.education)
  const work = toLines(data.work)
  let history: TableLine[] = []
  if (edu.length || work.length) {
    if (edu.length) history.push({ text: '学　歴', align: 'center' }, ...edu)
    history.push({ text: '職　歴', align: 'center' })
    if (work.length) history.push(...work)
    else history.push({ text: 'なし', align: 'left' })
    history.push({ text: '以上', align: 'right' })
  }
  let licenses = toLines(data.licenses)

  // 1 ページに収めるための行数の割り振り。
  // 書いた分だけ表を広げ、多いときは行を少し低くする。それでも入らない分だけ省略する。
  let licRows = Math.max(licenses.length, LICENSE_ROWS_DEFAULT)
  let histRows = Math.max(history.length, HISTORY_ROWS_DEFAULT)
  if (histRows + licRows > TOTAL_ROWS_MAX) licRows = Math.max(licenses.length, 1)
  if (histRows + licRows > TOTAL_ROWS_MAX) {
    licRows = Math.min(licRows, 4)
    if (licenses.length > licRows) {
      licenses = licenses.slice(0, licRows)
      warnings.push('免許・資格が多いため、表に入りきらない行を省略しました。')
    }
  }
  if (histRows + licRows > TOTAL_ROWS_MAX) {
    histRows = TOTAL_ROWS_MAX - licRows
    history = [...history.slice(0, histRows - 1), { text: '以上', align: 'right' }]
    warnings.push('学歴・職歴が多いため、表に入りきらない行を省略しました。')
  }
  const rowH = Math.min(ROW_H_MAX, ROWS_MM / (histRows + licRows))

  let y = table(p1, BODY_TOP, '学歴・職歴', histRows, rowH, history) + GAP
  y = table(p1, y, '免許・資格', licRows, rowH, licenses) + GAP

  /** 見出しつきの自由記入欄。入るまで文字を小さくし、最小でも入らなければ末尾を切る */
  const textBox = (p: Op[], top: number, bottom: number, label: string, raw: string, name: string) => {
    box(p, L, top, R, bottom)
    line(p, L, top + LABEL_H, R, top + LABEL_H)
    put(p, label, L + 3, top + LABEL_H / 2, 9)
    const text = clean(raw).replace(/\n{3,}/g, '\n\n').trim()
    if (!text) return
    const maxW = PT(R - L - 7)
    const bodyTop = top + LABEL_H + 2.5
    const bodyH = PT(bottom - 2.5 - bodyTop)
    let size = 10.5
    let lines = wrap(text, maxW, size)
    while (lines.length * size * 1.6 > bodyH && size > 7) {
      size -= 0.5
      lines = wrap(text, maxW, size)
    }
    const lh = size * 1.6
    const maxLines = Math.floor(bodyH / lh)
    if (lines.length > maxLines) {
      lines = lines.slice(0, maxLines)
      lines[maxLines - 1] = ellipsize(lines[maxLines - 1] + '…', maxW, size)
      warnings.push(`${name}が長いため、枠に入りきらない部分を省略しました。`)
    }
    lines.forEach((ln, i) => put(p, ln, L + 3.5, bodyTop + ((i + 0.5) * lh) / MM, size))
  }
  // 残りの高さを 志望動機 6 : 本人希望 4 で分ける
  const split = y + (BODY_BOTTOM - GAP - y) * 0.6
  textBox(p1, y, split, '志望の動機、アピールポイントなど', data.motivation, '志望動機')
  textBox(p1, split + GAP, BODY_BOTTOM, '本人希望記入欄（勤務日数・時間帯・勤務地など）', data.requests, '本人希望欄')

  if (dropped) warnings.push('絵文字など、PDFに出せない文字は省きました。')
  return { pages: [p1], warnings, dropped, used: [...used] }
}

function parseYmd(s: string): [number, number, number] | null {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s)
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null
}

function formatDate(s: string): string {
  const d = parseYmd(s)
  return d ? `${d[0]}年 ${d[1]}月 ${d[2]}日` : '　　　　年　　月　　日'
}

/** 作成日時点の満年齢。生年月日が未入力・不正なら null */
export function ageOf(data: Resume): number | null {
  const y = Number(data.birthY)
  const m = Number(data.birthM)
  const d = Number(data.birthD)
  if (!y || !m || !d) return null
  const t = new Date()
  const now = parseYmd(data.date) ?? [t.getFullYear(), t.getMonth() + 1, t.getDate()]
  let age = now[0] - y
  if (now[1] < m || (now[1] === m && now[2] < d)) age -= 1
  return age >= 0 && age < 130 ? age : null
}

function formatBirth(data: Resume): string {
  if (!data.birthY || !data.birthM || !data.birthD) return '　　　　年　　月　　日生　（満　　歳）'
  const age = ageOf(data)
  return `${Number(data.birthY)}年 ${Number(data.birthM)}月 ${Number(data.birthD)}日生　（満 ${age ?? '　'} 歳）`
}

function formatZip(s: string): string {
  const digits = s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[^0-9]/g, '')
  return digits.length === 7 ? `${digits.slice(0, 3)}-${digits.slice(3)}` : s
}
