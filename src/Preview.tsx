import { MM, PAGE_H, PAGE_W } from './layout'
import type { Layout, Op } from './layout'

/** プレビュー用に読み込んだ履歴書フォントの名前 (App.tsx で登録する) */
export const PREVIEW_FONT = 'ResumeSerif, ResumeSerifFull, "Yu Mincho", "Hiragino Mincho ProN", serif'

function draw(op: Op, i: number) {
  if (op.t === 'line')
    return (
      <line
        key={i}
        x1={op.x1}
        y1={op.y1}
        x2={op.x2}
        y2={op.y2}
        stroke="#000"
        strokeWidth={op.w / MM}
        strokeDasharray={op.dash?.map((d) => d / MM).join(' ')}
        strokeLinecap={op.dash ? 'butt' : 'square'}
      />
    )
  if (op.t === 'rect')
    return <rect key={i} x={op.x} y={op.y} width={op.w} height={op.h} fill="none" stroke="#000" strokeWidth={op.sw / MM} />
  if (op.t === 'text')
    return (
      <text key={i} x={op.x} y={op.y + (op.size * 0.36) / MM} fontSize={op.size / MM} fill={op.gray ? '#595959' : '#000'}>
        {op.s}
      </text>
    )
  return <image key={i} href={op.src} x={op.x} y={op.y} width={op.w} height={op.h} preserveAspectRatio="none" />
}

/** レイアウト結果を、PDF と同じ見た目で画面に描く (1 ページ = 1 枚の SVG) */
export function Preview({ layout }: { layout: Layout }) {
  return (
    <div className="space-y-3">
      {layout.pages.map((ops, n) => (
        <svg
          key={n}
          viewBox={`0 0 ${PAGE_W} ${PAGE_H}`}
          role="img"
          aria-label={`履歴書 ${n + 1}ページ目`}
          className="block w-full bg-white shadow-sm ring-1 ring-slate-200"
          style={{ fontFamily: PREVIEW_FONT, whiteSpace: 'pre', fontKerning: 'none' }}
        >
          {ops.map(draw)}
        </svg>
      ))}
    </div>
  )
}
