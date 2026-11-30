/**
 * 郵便番号 → 住所。辞書はこのサイト自身に置いたファイル (public/zip/NN.json、scripts/make-zip.ts で作る) で、
 * 外部には問い合わせない。読み込むのは上 2 桁ぶんのファイルだけ。
 */

/** 入力から数字だけを取り出す (全角数字とハイフンを受け付ける) */
export function zipDigits(s: string): string {
  return s.replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)).replace(/[^0-9]/g, '')
}

const files = new Map<string, Promise<Record<string, string>>>()

/** 7 桁の郵便番号に当たる住所 (町域まで)。無ければ null */
export async function lookupZip(digits: string): Promise<string | null> {
  if (!/^\d{7}$/.test(digits)) return null
  const key = digits.slice(0, 2)
  let file = files.get(key)
  if (!file) {
    file = fetch(`${import.meta.env.BASE_URL}zip/${key}.json`).then((res) => {
      if (!res.ok) throw new Error(`load failed: ${res.status}`)
      return res.json() as Promise<Record<string, string>>
    })
    files.set(key, file)
    file.catch(() => files.delete(key))
  }
  return (await file)[digits] ?? null
}
