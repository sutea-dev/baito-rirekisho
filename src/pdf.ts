import { LineCapStyle, PDFDocument, rgb } from 'pdf-lib'
import fontkit from '@pdf-lib/fontkit'
import { MM, PAGE_H, PAGE_W, layoutResume } from './layout.ts'
import type { Measure } from './layout.ts'
import type { Resume } from './types.ts'

/** フォントから、指定した文字だけを残した小さいフォントを作る関数 */
export type Subsetter = (font: Uint8Array, codePoints: number[]) => Promise<Uint8Array>

/** dropped: 渡したフォントに無い文字があり、省いた (軽いフォントで作ったときは全体フォントで作り直す合図) */
export type PdfResult = { bytes: Uint8Array; warnings: string[]; dropped: boolean }

const BLACK = rgb(0, 0, 0)
const GRAY = rgb(0.35, 0.35, 0.35)

const measures = new WeakMap<Uint8Array, Promise<Measure>>()
/** フォントの文字幅を測る道具を作る (同じフォントなら使い回す)。プレビューも同じものを使う */
export function measureFor(fontBytes: Uint8Array): Promise<Measure> {
  let m = measures.get(fontBytes)
  if (!m) {
    m = (async () => {
      const doc = await PDFDocument.create()
      doc.registerFontkit(fontkit)
      const font = await doc.embedFont(fontBytes)
      const charset = new Set(font.getCharacterSet())
      const advance = new Map<string, number>()
      return {
        has: (cp: number) => charset.has(cp),
        charW: (ch: string) => {
          let v = advance.get(ch)
          if (v === undefined) {
            v = font.widthOfTextAtSize(ch, 1)
            advance.set(ch, v)
          }
          return v
        },
      }
    })()
    measures.set(fontBytes, m)
  }
  return m
}

/**
 * 履歴書 PDF を作る。
 * pdf-lib 内蔵のフォント切り出しは文字が欠けることがあるため使わない。
 * レイアウトで使う文字が決まるので、その文字だけのフォントを作って埋め込む。
 */
export async function buildResumePdf(data: Resume, fontBytes: Uint8Array, subset: Subsetter): Promise<PdfResult> {
  const layout = layoutResume(data, await measureFor(fontBytes))
  const warnings = [...layout.warnings]

  const doc = await PDFDocument.create()
  doc.registerFontkit(fontkit)
  const font = await doc.embedFont(await subset(fontBytes, layout.used))
  const X = (v: number) => v * MM
  const Y = (v: number) => (PAGE_H - v) * MM

  for (const ops of layout.pages) {
    const page = doc.addPage([PAGE_W * MM, PAGE_H * MM])
    for (const op of ops) {
      if (op.t === 'line') {
        page.drawLine({
          start: { x: X(op.x1), y: Y(op.y1) },
          end: { x: X(op.x2), y: Y(op.y2) },
          thickness: op.w,
          color: BLACK,
          dashArray: op.dash,
          lineCap: op.dash ? LineCapStyle.Butt : LineCapStyle.Projecting,
        })
      } else if (op.t === 'rect') {
        page.drawRectangle({
          x: X(op.x),
          y: Y(op.y + op.h),
          width: X(op.w),
          height: X(op.h),
          borderWidth: op.sw,
          borderColor: BLACK,
        })
      } else if (op.t === 'text') {
        page.drawText(op.s, { x: X(op.x), y: Y(op.y) - op.size * 0.36, size: op.size, font, color: op.gray ? GRAY : BLACK })
      } else {
        try {
          const img = await doc.embedJpg(dataUrlBytes(op.src))
          page.drawImage(img, { x: X(op.x), y: Y(op.y + op.h), width: X(op.w), height: X(op.h) })
        } catch {
          warnings.push('写真を読み込めなかったため、写真なしで作成しました。')
        }
      }
    }
  }

  doc.setTitle('履歴書')
  doc.setCreator('')
  doc.setProducer('')
  return { bytes: await doc.save(), warnings, dropped: layout.dropped }
}

function dataUrlBytes(url: string): Uint8Array {
  const bin = atob(url.slice(url.indexOf(',') + 1))
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}
