import { emptyResume, newRow } from './types'
import type { HistoryRow, Resume } from './types'

/** 端末内保存 (利用者が明示的に有効にしたときだけ。ブラウザを閉じても残る) */
const KEY = 'baito-rirekisho:v1'
/**
 * 作業中の控え (そのタブを開いている間だけ。タブを閉じると消える)。
 * 再読み込み、カメラの起動、別のアプリから戻ったときにタブが作り直されても、入力が消えないようにする。
 */
const DRAFT_KEY = 'baito-rirekisho:draft:v1'

function rows(v: unknown): HistoryRow[] {
  if (!Array.isArray(v)) return []
  return v
    .filter((r) => r && typeof r === 'object')
    .map((r) => ({
      ...newRow(),
      year: String(r.year ?? ''),
      month: String(r.month ?? ''),
      text: String(r.text ?? ''),
    }))
}

function parse(raw: string | null): Resume | null {
  if (!raw) return null
  const v = JSON.parse(raw)
  if (!v || typeof v !== 'object') return null
  const base = emptyResume()
  const out: Resume = { ...base }
  for (const k of Object.keys(base) as (keyof Resume)[]) {
    if (k === 'education' || k === 'work' || k === 'licenses') out[k] = rows(v[k])
    else if (typeof v[k] === 'string') out[k] = v[k]
  }
  if (!out.date) out.date = base.date
  return out
}

/**
 * 端末内に保存された入力内容を読む。無ければ null。
 * 作成日は保存した日ではなく、開いた今日にする (後日開き直して古い日付のまま PDF にしないため)。
 */
export function loadSaved(): Resume | null {
  try {
    const out = parse(localStorage.getItem(KEY))
    return out && { ...out, date: emptyResume().date }
  } catch {
    return null
  }
}

/** 保存できたら true (容量不足などで失敗したら false) */
export function saveResume(data: Resume): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function clearSaved(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    /* 何もしない */
  }
}

/** 作業中の控えを読む。無ければ null */
export function loadDraft(): Resume | null {
  try {
    return parse(sessionStorage.getItem(DRAFT_KEY))
  } catch {
    return null
  }
}

/** 作業中の控えを書く。書けなくても黙って続ける (控えなので) */
export function saveDraft(data: Resume): void {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(data))
  } catch {
    /* 何もしない */
  }
}

export function clearDraft(): void {
  try {
    sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    /* 何もしない */
  }
}

/** 何か入力されているか (空のままなら、消えても困らない) */
export function hasInput(d: Resume): boolean {
  const e = emptyResume()
  return (Object.keys(e) as (keyof Resume)[]).some((k) => {
    if (k === 'date') return false
    const v = d[k]
    return Array.isArray(v) ? v.length > 0 : v !== ''
  })
}
