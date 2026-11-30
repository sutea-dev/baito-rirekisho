export type HistoryRow = {
  id: string
  year: string
  month: string
  text: string
}

export type Resume = {
  /** 履歴書作成日 (YYYY-MM-DD) */
  date: string
  name: string
  kana: string
  birthY: string
  birthM: string
  birthD: string
  zip: string
  address: string
  phone: string
  email: string
  /** 証明写真 (JPEG の data URL、縦4:横3 に切り抜き済み)。未設定は空文字 */
  photo: string
  education: HistoryRow[]
  work: HistoryRow[]
  licenses: HistoryRow[]
  motivation: string
  requests: string
}

/** PDF の表に入る行数の上限 (pdf.ts のレイアウトと対応) */
export const MAX_HISTORY_ROWS = 12
export const MAX_LICENSE_ROWS = 4
export const MAX_MOTIVATION = 400
export const MAX_REQUESTS = 300

export function todayString(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function newRow(): HistoryRow {
  const id =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `r${Date.now()}${Math.random().toString(36).slice(2)}`
  return { id, year: '', month: '', text: '' }
}

export function emptyResume(): Resume {
  return {
    date: todayString(),
    name: '',
    kana: '',
    birthY: '',
    birthM: '',
    birthD: '',
    zip: '',
    address: '',
    phone: '',
    email: '',
    photo: '',
    education: [],
    work: [],
    licenses: [],
    motivation: '',
    requests: '',
  }
}
