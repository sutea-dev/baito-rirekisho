/**
 * 学歴をまとめて足すための型どおりの行 (中学校卒業、高校・大学・専門学校の入学と卒業)。
 * 生年月日が分かれば、留年・浪人・休学なしで進んだ場合の年月を入れる。違うときは本人が年を直す。
 * 行そのものは、ふつうの「年・月・内容」の行として入る (あとから自由に書き換えられる)。
 */
export type SchoolRow = { year: string; month: string; text: string }
export type SchoolPreset = {
  key: string
  /** ボタンに出す名前 */
  label: string
  /** ボタンに添える年月 (生年月日が無いときは空) */
  when: string
  rows: SchoolRow[]
}

type Kind = { key: string; label: string; word: string; used: RegExp; enter: number | null; leave: number }

// enter / leave: 小学校に入る年度の 4 月 1 日時点の満年齢 6 歳を基準にした、入学・卒業の年のずれ
const KINDS: Kind[] = [
  { key: 'chugaku', label: '中学校卒業', word: '中学校', used: /中学/, enter: null, leave: 9 },
  { key: 'koko', label: '高校', word: '高等学校', used: /高等学校|高校/, enter: 9, leave: 12 },
  { key: 'daigaku', label: '大学', word: '大学', used: /大学/, enter: 12, leave: 16 },
  { key: 'senmon', label: '専門学校', word: '専門学校', used: /専門学校/, enter: 12, leave: 14 },
]

/** 小学校に入学する年。4 月 1 日生まれまでは前の学年 (早生まれ) に入る */
export function schoolStartYear(y: number, m: number, d: number): number {
  const early = m < 4 || (m === 4 && d === 1)
  return y + (early ? 6 : 7)
}

/**
 * いま足せる型の一覧。
 * - すでにその学校の行があるものは出さない
 * - 生年月日から見て、まだ入学していないものは出さない
 * - 卒業がこれからなら「卒業見込み」にする
 */
export function schoolPresets(
  birth: { y: string; m: string; d: string },
  existing: string[],
  today: Date = new Date(),
): SchoolPreset[] {
  const known = !!(birth.y && birth.m && birth.d)
  const start = known ? schoolStartYear(Number(birth.y), Number(birth.m), Number(birth.d)) : 0
  const nowY = today.getFullYear()
  const nowM = today.getMonth() + 1
  const isFuture = (y: number, m: number) => y > nowY || (y === nowY && m > nowM)

  const out: SchoolPreset[] = []
  for (const k of KINDS) {
    if (existing.some((t) => k.used.test(t))) continue
    const leaveY = start + k.leave
    const enterY = k.enter === null ? null : start + k.enter
    if (known && isFuture(enterY ?? leaveY - 3, 4)) continue
    const rows: SchoolRow[] = []
    if (k.enter !== null) rows.push({ year: known ? String(enterY) : '', month: '4', text: `${k.word} 入学` })
    rows.push({
      year: known ? String(leaveY) : '',
      month: '3',
      text: `${k.word} ${known && isFuture(leaveY, 3) ? '卒業見込み' : '卒業'}`,
    })
    const when = !known ? '' : enterY === null ? `${leaveY}年3月` : `${enterY}年4月〜${leaveY}年3月`
    out.push({ key: k.key, label: k.label, when, rows })
  }
  return out
}

/**
 * 入学の行の学校名を書き換えたとき、すぐ下の卒業の行が同じ学校名なら、そちらも合わせる。
 * 当てはまらなければ null。
 */
export function mirrorSchoolName(oldText: string, newText: string, nextText: string): string | null {
  const a = /^(.*)入学$/.exec(oldText)
  const b = /^(.*)入学$/.exec(newText)
  if (!a || !b) return null
  if (!nextText.startsWith(a[1])) return null
  const rest = nextText.slice(a[1].length)
  return /^卒業(見込み?)?$/.test(rest) ? b[1] + rest : null
}
