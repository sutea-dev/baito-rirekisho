/**
 * 氏名からふりがなを導く。
 *
 * かな漢字変換のとき、変換する前に打ったかな (読み) を覚えておき、確定した漢字に 1 字ずつ割り当てる。
 * 字を消せば、その字の読みだけが消える。打ち直しても読みが積み重ならない。
 *
 * 例: もりよしひろ→「森義弘」、弘を消す、かんだい→「寛大」、大を消す → 「森義寛」= もりよしひろ
 *   - 弘を消すと「ひろ」が消える (もりよし)。消した読み「ひろ」は、その場所に覚えておく
 *   - 「寛大」の大を消すと、残った寛は「字を出すために打った言葉の切れ端」と分かる。
 *     寛は「ひろ」と読めるので、覚えておいた「ひろ」を当てる
 *
 * 1 字ずつの割り当てには、漢字の読みの辞書 (src/assets/kanji-readings.json、scripts/make-kanji.ts で作る) を使う。
 * 辞書に無い読みの字 (当て字など) は、その字の並びだけをひとかたまりにし、残りは 1 字ずつ割り当てる
 * (長谷川 = [長谷: はせ] + 川: がわ)。
 */

export type Dict = Record<string, string>

type Ch = {
  ch: string
  /** この字の読み。かたまり (group) の一部なら空 */
  kana: string
  /** 読みを分けられない字の並びの番号。0 は 1 字で読みを持つ字 */
  group: number
  /** 確定 1 回ぶんの番号。0 は読みを知らない字 (貼り付けなど) */
  word: number
}
type Group = {
  kana: string
  /** かたまりの字数 (減っていたら、一部が消された) */
  size: number
  /** 辞書が届く前に作ったかたまり。届いたら割り当て直す */
  pending: boolean
}
type Word = {
  /** この確定の直前に、同じ場所で消された読み */
  ghost: string
  /** 確定した言葉の一部が消された */
  trimmed: boolean
  /** 一部が消されたあと、消してあった読みを当て直せた */
  fixed: boolean
  /** 確定した字数 */
  size: number
  /** すでにある字のすぐ隣 (空白をはさまず) に足した言葉か */
  joined: boolean
}
export type KanaModel = {
  chars: Ch[]
  groups: Map<number, Group>
  words: Map<number, Word>
  next: number
  /** 直前に消した読みと、その場所 */
  ghost: { pos: number; kana: string } | null
}

export function newKanaModel(text = ''): KanaModel {
  return {
    chars: [...text].map((ch) => ({ ch, kana: selfKana(ch), group: 0, word: 0 })),
    groups: new Map(),
    words: new Map(),
    next: 1,
    ghost: null,
  }
}

export const toHiragana = (s: string) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
const isKana = (c: string) => /^[ぁ-ゖァ-ヶー]$/.test(c)
const isSpace = (c: string) => c === ' ' || c === '　'
/** かな・空白は、その字そのものが読み */
const selfKana = (c: string) => (isKana(c) ? toHiragana(c) : isSpace(c) ? c : '')

/**
 * 変換中の表示から、読みを取り出す。読みとして使えなければ null。
 * - ひらがな・カタカナ (半角カナも)・長音・空白だけなら、ひらがなにして返す
 * - ローマ字入力では「ん」が確定前に「じゅｎ」と見える。末尾の n は「ん」として読む
 */
export function readingFrom(data: string): string | null {
  let s = data.normalize('NFKC')
  if (/[^nN][nN]$/.test(s)) s = s.slice(0, -1) + 'ん'
  if (!s || ![...s].every((c) => isKana(c) || isSpace(c))) return null
  return toHiragana(s).replace(/　/g, ' ')
}

const DAKU: Record<string, string[]> = {
  か: ['が'], き: ['ぎ'], く: ['ぐ'], け: ['げ'], こ: ['ご'],
  さ: ['ざ'], し: ['じ'], す: ['ず'], せ: ['ぜ'], そ: ['ぞ'],
  た: ['だ'], ち: ['ぢ', 'じ'], つ: ['づ', 'ず'], て: ['で'], と: ['ど'],
  は: ['ば', 'ぱ'], ひ: ['び', 'ぴ'], ふ: ['ぶ', 'ぷ'], へ: ['べ', 'ぺ'], ほ: ['ぼ', 'ぽ'],
}

/** 1 字の読みの候補。語中なら連濁 (さき→ざき)、語末以外なら促音 (てつ→てっ) も認める */
function readingsOf(ch: string, dict: Dict, first: boolean, last: boolean): string[] {
  const base = dict[ch]?.split(' ') ?? []
  const out = new Set(base)
  for (const r of base) {
    if (!first) for (const d of DAKU[r[0]] ?? []) out.add(d + r.slice(1))
    if (!last && r.length >= 2 && /[つくちき]$/.test(r)) out.add(r.slice(0, -1) + 'っ')
  }
  return [...out].sort((a, b) => b.length - a.length)
}

/** 割り当ての 1 区切り。run は「読みを分けられない字の並び」 */
type Part = { len: number; kana: string; run: boolean }
type Solved = { cost: number; parts: Part[] } | null

/**
 * 言葉 text と読み kana を割り当てる。
 * loose でなければ、すべての字が辞書の読みで説明できるときだけ成功する。
 * loose なら、説明できない字の並びをかたまり (run) にしてよい。かたまりの字数が最も少ない割り当てを返す。
 */
function solve(text: string, kana: string, dict: Dict, loose: boolean): Part[] | null {
  const chars = [...text]
  const target = [...toHiragana(kana)]
  const n = chars.length
  const m = target.length
  const plain = (c: string) => !isKana(c) && !isSpace(c)
  const memo = new Map<number, Solved>()
  const better = (a: Solved, cost: number, head: Part | null, rest: Solved): Solved => {
    if (!rest) return a
    const total = cost + rest.cost
    if (a && a.cost <= total) return a
    return { cost: total, parts: head ? [head, ...rest.parts] : rest.parts }
  }
  const go = (i: number, j: number): Solved => {
    if (i === n) return j === m ? { cost: 0, parts: [] } : null
    const key = i * (m + 1) + j
    const hit = memo.get(key)
    if (hit !== undefined) return hit
    let best: Solved = null
    const c = chars[i]
    if (isSpace(c)) {
      // 空白は読みに入っていてもいなくてもよい
      const self: Part = { len: 1, kana: c, run: false }
      if (j < m && isSpace(target[j])) best = better(best, 0, self, go(i + 1, j + 1))
      best = better(best, 0, self, go(i + 1, j))
    } else if (j < m && isSpace(target[j])) {
      best = better(best, 0, null, go(i, j + 1))
    } else if (isKana(c)) {
      const k = toHiragana(c)
      if (target[j] === k) best = better(best, 0, { len: 1, kana: k, run: false }, go(i + 1, j + 1))
    } else {
      // 々 は前の字と同じ読み
      const source = c === '々' && i > 0 ? chars[i - 1] : c
      for (const r of readingsOf(source, dict, i === 0, i === n - 1)) {
        const len = [...r].length
        if (target.slice(j, j + len).join('') !== r) continue
        best = better(best, 0, { len: 1, kana: r, run: false }, go(i + 1, j + len))
        if (best?.cost === 0) break
      }
      if (loose && best?.cost !== 0) {
        for (let k = 1; i + k <= n && plain(chars[i + k - 1]); k++) {
          for (let t = 1; j + t <= m && !isSpace(target[j + t - 1]); t++) {
            best = better(best, k, { len: k, kana: target.slice(j, j + t).join(''), run: true }, go(i + k, j + t))
          }
        }
      }
    }
    memo.set(key, best)
    return best
  }
  return go(0, 0)?.parts ?? null
}

/** 言葉 text の字ごとの読み。すべての字が辞書の読みで説明できなければ null */
export function align(text: string, kana: string, dict: Dict): string[] | null {
  return solve(text, kana, dict, false)?.map((p) => p.kana) ?? null
}

/** 言葉と読みの切り分け (照合・確認用)。かたまりは 2 字以上がまとまって出る */
export function split(text: string, kana: string, dict: Dict): { text: string; kana: string }[] | null {
  const parts = solve(text, kana, dict, true)
  if (!parts) return null
  const chars = [...text]
  let i = 0
  return parts.map((p) => ({ text: chars.slice(i, (i += p.len)).join(''), kana: p.kana }))
}

/** 割り当ての結果を、字の並びに書き込む */
function assign(model: KanaModel, chars: Ch[], parts: Part[]) {
  let i = 0
  for (const p of parts) {
    if (!p.run) {
      chars[i].kana = p.kana
      chars[i].group = 0
    } else {
      const id = model.next++
      model.groups.set(id, { kana: p.kana, size: p.len, pending: false })
      for (let k = 0; k < p.len; k++) {
        chars[i + k].kana = ''
        chars[i + k].group = id
      }
    }
    i += p.len
  }
}

/** 字が 1 つも残っていないかたまりを片づける */
function sweepGroups(model: KanaModel) {
  const alive = new Set(model.chars.map((c) => c.group))
  for (const id of model.groups.keys()) if (!alive.has(id)) model.groups.delete(id)
}

/** いまの氏名に当たるふりがな */
export function kanaOf(model: KanaModel): string {
  let out = ''
  const seen = new Set<number>()
  for (const c of model.chars) {
    const group = model.groups.get(c.group)
    if (group) {
      // かたまり: 最初に残っている字の所で、読みをまとめて出す
      if (!seen.has(c.group)) out += group.kana
      seen.add(c.group)
    } else out += c.kana
  }
  return out
}

/**
 * いまのふりがなに、外れていそうな所があるか。
 * - 読みを分けられないかたまりの一部が消された (消した字の読みが残っている)
 * - すでにある字の隣に足した言葉が半分以下に削られ、残った字の読みを当て直せなかった
 *   (字を出すために別の言葉を打った疑い。打ち間違いを少し消しただけなら印を付けない)
 * - 読みを知らない字がある (貼り付けなど)
 */
export function isUncertain(model: KanaModel): boolean {
  const count = new Map<number, number>()
  for (const c of model.chars) if (c.group) count.set(c.group, (count.get(c.group) ?? 0) + 1)
  for (const [id, g] of model.groups) if ((count.get(id) ?? 0) < g.size) return true
  for (const [id, w] of model.words) {
    if (!w.trimmed || w.fixed || !w.joined) continue
    const left = model.chars.filter((c) => c.word === id).length
    if (left * 2 <= w.size) return true
  }
  return model.chars.some((c) => !c.word && !selfKana(c.ch))
}

/** 辞書が届く前に作ったかたまりを、割り当て直す */
function alignPending(model: KanaModel, dict: Dict) {
  for (const [id, group] of [...model.groups]) {
    if (!group.pending) continue
    const mine = model.chars.filter((c) => c.group === id)
    group.pending = false
    if (mine.length !== group.size) continue // 一部が消されたかたまりは、もう割り当てられない
    const parts = solve(mine.map((c) => c.ch).join(''), group.kana, dict, true)
    if (!parts) continue
    model.groups.delete(id)
    assign(model, mine, parts)
  }
}

/**
 * 氏名が text に変わったことを反映する。
 * reading は、この変更が変換の確定によるものなら、変換前に打ってあった読み。そうでなければ null。
 */
export function applyName(model: KanaModel, text: string, reading: string | null, dict: Dict | null): void {
  const next = [...text]
  const old = model.chars
  let p = 0
  while (p < old.length && p < next.length && old[p].ch === next[p]) p++
  let s = 0
  while (s < old.length - p && s < next.length - p && old[old.length - 1 - s].ch === next[next.length - 1 - s]) s++
  const removed = old.slice(p, old.length - s)
  const added = next.slice(p, next.length - s)
  if (dict) alignPending(model, dict)
  if (!removed.length && !added.length) return

  // ---- 消えた字: 読みを覚えておき、切れ端になった言葉を直す
  if (removed.length) {
    const kept = [...old.slice(0, p), ...old.slice(old.length - s)]
    let removedKana = ''
    const counted = new Set<number>()
    for (const c of removed) {
      const group = model.groups.get(c.group)
      if (!group) removedKana += c.kana
      else if (!counted.has(c.group) && !kept.some((k) => k.group === c.group)) removedKana += group.kana
      if (group) counted.add(c.group)
    }
    model.chars = kept
    for (const id of new Set(removed.map((c) => c.word))) {
      const word = model.words.get(id)
      if (!word) continue
      const rest = kept.filter((k) => k.word === id)
      if (!rest.length) {
        model.words.delete(id)
        continue
      }
      // 一部だけ残った = 字を出すために打った言葉の切れ端かもしれない。
      // 直前に同じ場所で消した読みが、残った字の読みとして当てはまるなら、そちらを当てる
      word.trimmed = true
      const parts = word.ghost && dict ? solve(rest.map((k) => k.ch).join(''), word.ghost, dict, false) : null
      if (parts) {
        assign(model, rest, parts)
        word.fixed = true
        word.ghost = ''
      }
    }
    sweepGroups(model)
    // 続けて後ろから消しているなら、消した読みをつなげて覚える
    const chained = model.ghost && model.ghost.pos === p + removed.length ? model.ghost.kana : ''
    model.ghost = { pos: p, kana: removedKana + chained }
  }

  // ---- 入った字
  if (added.length) {
    const ghost = model.ghost && model.ghost.pos === p ? model.ghost.kana : ''
    model.ghost = null
    const kana = reading ? readingFrom(reading) : null
    let fresh: Ch[]
    if (kana) {
      const id = model.next++
      const near = (c: Ch | undefined) => !!c && !isSpace(c.ch)
      const joined = near(model.chars[p - 1]) || near(model.chars[p])
      model.words.set(id, { ghost, trimmed: false, fixed: false, size: added.length, joined })
      fresh = added.map((ch) => ({ ch, kana: '', group: 0, word: id }))
      const parts = dict ? solve(added.join(''), kana, dict, true) : null
      if (parts) assign(model, fresh, parts)
      else {
        // 割り当てられない (辞書がまだ無い、かなの字が読みと合わない等): 言葉まるごとを 1 つのかたまりにする
        const g = model.next++
        model.groups.set(g, { kana, size: fresh.length, pending: !dict })
        for (const c of fresh) c.group = g
      }
    } else fresh = added.map((ch) => ({ ch, kana: selfKana(ch), group: 0, word: 0 }))
    model.chars = [...model.chars.slice(0, p), ...fresh, ...model.chars.slice(p)]
  }
}
