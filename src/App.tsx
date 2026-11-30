import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { Preview } from './Preview'
import { TOTAL_ROWS_MAX, ageOf, layoutResume } from './layout'
import type { Measure } from './layout'
import fullFontUrl from '@expo-google-fonts/noto-serif-jp/400Regular/NotoSerifJP_400Regular.ttf?url'
import wasmUrl from 'harfbuzzjs/dist/harfbuzz-subset.wasm?url'
import fontUrl from './assets/NotoSerifJP-common.ttf?url'
import kanjiUrl from './assets/kanji-readings.json?url'
import { applyName, isUncertain, kanaOf, newKanaModel, readingFrom } from './kana'
import type { Dict } from './kana'
import { suggestLicenses } from './licenses'
import { toIdPhoto } from './photo'
import { mirrorSchoolName, schoolPresets } from './school'
import type { SchoolPreset } from './school'
import { clearDraft, clearSaved, hasInput, loadDraft, loadSaved, saveDraft, saveResume } from './storage'
import {
  MAX_HISTORY_ROWS,
  MAX_LICENSE_ROWS,
  MAX_MOTIVATION,
  MAX_REQUESTS,
  emptyResume,
  newRow,
} from './types'
import type { HistoryRow, Resume } from './types'
import { lookupZip, zipDigits } from './zip'

type RowKey = 'education' | 'work' | 'licenses'
type Status =
  | { kind: 'idle' }
  | { kind: 'working' }
  | { kind: 'done'; url: string; fileName: string; notes: string[] }
  | { kind: 'error'; message: string }

const THIS_YEAR = new Date().getFullYear()
// 先の年は「卒業見込み」のため (大学に入った年から数えて 4 年先まで)
const HISTORY_YEARS = Array.from({ length: 86 }, (_, i) => String(THIS_YEAR + 5 - i))
const BIRTH_YEARS = Array.from({ length: 86 }, (_, i) => String(THIS_YEAR - 10 - i))
const MONTHS = Array.from({ length: 12 }, (_, i) => String(i + 1))
const DAYS = Array.from({ length: 31 }, (_, i) => String(i + 1))

const INPUT =
  'block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900'
const SUB_BUTTON =
  'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 active:bg-slate-100 disabled:opacity-40'

async function get(url: string): Promise<ArrayBuffer> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`load failed: ${res.status}`)
  return res.arrayBuffer()
}

/**
 * フォントと切り出し用プログラムは同じサイトから読み、2 回目以降は使い回す。
 * ふだんは軽いフォント (よく使う文字だけ) を使い、そこに無い文字が出たときだけ全体のフォントを読む。
 */
let assets: Promise<{ font: Uint8Array; wasm: ArrayBuffer }> | null = null
function loadAssets() {
  if (!assets) {
    assets = Promise.all([get(fontUrl), get(wasmUrl)]).then(([font, wasm]) => ({ font: new Uint8Array(font), wasm }))
    assets.catch(() => {
      assets = null
    })
  }
  return assets
}
let fullFont: Promise<Uint8Array> | null = null
function loadFullFont() {
  if (!fullFont) {
    fullFont = get(fullFontUrl).then((b) => new Uint8Array(b))
    fullFont.catch(() => {
      fullFont = null
    })
  }
  return fullFont
}

/** 漢字の読みの辞書 (ふりがなの自動入力用)。同じサイトから読む */
let kanjiDict: Dict | null = null
let kanjiLoading: Promise<void> | null = null
function loadKanjiDict() {
  if (!kanjiLoading) {
    kanjiLoading = fetch(kanjiUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`load failed: ${res.status}`)
        return res.json() as Promise<Dict>
      })
      .then((d) => {
        kanjiDict = d
      })
    kanjiLoading.catch(() => {
      kanjiLoading = null
    })
  }
}

function addFace(name: string, url: string) {
  const face = new FontFace(name, `url(${url})`)
  document.fonts.add(face)
  void face.load().catch(() => {})
}

/** プレビューの準備: 軽いフォントを読み、文字幅を測る道具を作る。画面表示用にも同じフォントを登録する */
let previewReady: Promise<Measure> | null = null
function loadPreview() {
  if (!previewReady) {
    previewReady = Promise.all([import('./pdf'), loadAssets()]).then(([{ measureFor }, { font }]) => {
      addFace('ResumeSerif', fontUrl)
      return measureFor(font)
    })
    previewReady.catch(() => {
      previewReady = null
    })
  }
  return previewReady
}
/** 軽いフォントに無い文字が入力されたときの、全体フォント版 */
let previewFullReady: Promise<Measure> | null = null
function loadPreviewFull() {
  if (!previewFullReady) {
    previewFullReady = Promise.all([import('./pdf'), loadFullFont()]).then(([{ measureFor }, font]) => {
      addFace('ResumeSerifFull', fullFontUrl)
      return measureFor(font)
    })
    previewFullReady.catch(() => {
      previewFullReady = null
    })
  }
  return previewFullReady
}

const WIDE = '(min-width: 1024px)'

/**
 * LINE・Instagram などのアプリの中で開かれているか (PDF の保存が効かないことがあるので、案内を出す)。
 * 見分けは User-Agent の目印による。取りこぼしはある
 */
const IN_APP_BROWSER = /\bLine\/|FBAN|FBAV|FB_IAB|Instagram|Twitter|TikTok|musical_ly|MicroMessenger|; wv\)/i.test(
  navigator.userAgent,
)

/** 未入力だと履歴書として困る項目。id は入力欄の id (押すとそこへ移動する) */
function missingFields(d: Resume): { label: string; id: string }[] {
  const out: { label: string; id: string }[] = []
  if (!d.name.trim()) out.push({ label: '氏名', id: 'f-name' })
  if (!d.kana.trim()) out.push({ label: 'ふりがな', id: 'f-kana' })
  if (!d.birthY || !d.birthM || !d.birthD) out.push({ label: '生年月日', id: 'f-birth' })
  if (!d.address.trim()) out.push({ label: '住所', id: 'f-address' })
  if (!d.phone.trim()) out.push({ label: '電話番号', id: 'f-phone' })
  return out
}

function goTo(id: string) {
  const el = document.getElementById(id)
  if (!el) return
  el.scrollIntoView({ block: 'center' })
  el.focus({ preventScroll: true })
}


export default function App() {
  // 端末内保存 (利用者が有効にしたとき) が優先。無ければ、このタブの作業中の控えから戻す
  const [saved] = useState(() => loadSaved())
  const [initial] = useState(() => saved ?? loadDraft())
  const [data, setData] = useState<Resume>(() => initial ?? emptyResume())
  const [saving, setSaving] = useState(saved !== null)
  const [saveFailed, setSaveFailed] = useState(false)
  const [status, setStatus] = useState<Status>({ kind: 'idle' })
  const [photoError, setPhotoError] = useState('')
  const [confirmReset, setConfirmReset] = useState(false)
  const lastUrl = useRef('')

  // ---- プレビュー: 広い画面では入力欄の横に常に出す。狭い画面ではボタンで入力と切り替える
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  const [previewOpen, setPreviewOpen] = useState(false)
  const [measure, setMeasure] = useState<Measure | null>(null)
  const [fullMeasure, setFullMeasure] = useState<Measure | null>(null)
  const [previewFailed, setPreviewFailed] = useState(false)
  const formScroll = useRef(0)

  useEffect(() => {
    const mq = window.matchMedia(WIDE)
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  const previewWanted = wide || previewOpen
  useEffect(() => {
    if (!previewWanted || measure) return
    let alive = true
    loadPreview().then(
      (m) => alive && setMeasure(m),
      () => alive && setPreviewFailed(true),
    )
    return () => {
      alive = false
    }
  }, [previewWanted, measure])

  const shown = useDeferredValue(data)
  const layout = useMemo(() => {
    if (!measure) return null
    const light = layoutResume(shown, measure)
    return light.dropped && fullMeasure ? layoutResume(shown, fullMeasure) : light
  }, [shown, measure, fullMeasure])
  const needFull = !!layout?.dropped && !fullMeasure
  useEffect(() => {
    if (needFull) void loadPreviewFull().then(setFullMeasure, () => {})
  }, [needFull])

  // 狭い画面: スマホの「戻る」でサイトを離れず、入力に戻れるようにする
  useEffect(() => {
    const onPop = () => setPreviewOpen(false)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])
  const openPreview = () => {
    formScroll.current = window.scrollY
    setPreviewFailed(false)
    history.pushState({ preview: true }, '')
    setPreviewOpen(true)
  }
  const closePreview = () => history.back()
  useLayoutEffect(() => {
    window.scrollTo(0, previewOpen ? 0 : formScroll.current)
  }, [previewOpen])

  useEffect(() => {
    // 端末内保存 (外部の仕組み) との同期と、その失敗の表示
    // oxlint-disable-next-line react/set-state-in-effect
    if (saving) setSaveFailed(!saveResume(data))
  }, [data, saving])

  // 作業中の控え: タブを開いている間だけ残す。再読み込みやタブの作り直しで入力が消えないようにする
  useEffect(() => {
    if (hasInput(data)) saveDraft(data)
    else clearDraft()
  }, [data])

  // 端末内保存をしていないのに入力があるとき、タブを閉じる前にブラウザの確認を出す
  const guard = !saving && hasInput(data)
  useEffect(() => {
    if (!guard) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [guard])

  const set = <K extends keyof Resume>(key: K, value: Resume[K]) => setData((d) => ({ ...d, [key]: value }))
  const setRow = (key: RowKey, id: string, patch: Partial<HistoryRow>) =>
    setData((d) => ({ ...d, [key]: d[key].map((r) => (r.id === id ? { ...r, ...patch } : r)) }))
  const addRow = (key: RowKey) => setData((d) => ({ ...d, [key]: [...d[key], newRow()] }))

  // 学歴: 入学の行の学校名を書くと、すぐ下の同じ学校の卒業の行にも写す
  const setSchoolRow = (id: string, patch: Partial<HistoryRow>) =>
    setData((d) => {
      const i = d.education.findIndex((r) => r.id === id)
      const next = d.education[i + 1]
      const mirrored =
        i >= 0 && next && patch.text !== undefined ? mirrorSchoolName(d.education[i].text, patch.text, next.text) : null
      return {
        ...d,
        education: d.education.map((r, j) =>
          j === i ? { ...r, ...patch } : j === i + 1 && mirrored !== null ? { ...r, text: mirrored.slice(0, 80) } : r,
        ),
      }
    })
  // 学歴: 型どおりの行 (入学と卒業) をまとめて足し、学校名を書く位置にカーソルを置く
  const addSchool = (preset: SchoolPreset) => {
    const rows = preset.rows.map((r) => ({ ...newRow(), ...r }))
    // 年が分かっていれば、それより後の行の手前に入れる (高校のあとで中学校卒業を足しても順に並ぶ)
    const ym = (r: { year: string; month: string }) => Number(r.year) * 12 + Number(r.month || 0)
    flushSync(() =>
      setData((d) => {
        const at = rows[0].year ? d.education.findIndex((r) => r.year && ym(r) > ym(rows[0])) : -1
        const i = at < 0 ? d.education.length : at
        return { ...d, education: [...d.education.slice(0, i), ...rows, ...d.education.slice(i)] }
      }),
    )
    const el = document.querySelector<HTMLInputElement>(`input[data-row="${rows[0].id}"]`)
    if (!el) return
    el.focus()
    el.setSelectionRange(0, 0)
  }
  const removeRow = (key: RowKey, id: string) => setData((d) => ({ ...d, [key]: d[key].filter((r) => r.id !== id) }))

  // 氏名を変換で打つと、変換前のかなからふりがなを入れる。本人が書いたふりがなは上書きしない
  const kanaModel = useRef(newKanaModel(initial?.name ?? ''))
  const nameInput = useRef({ composing: false, reading: '' })
  const autoKana = useRef('')
  const [kanaCheck, setKanaCheck] = useState('')
  // 辞書は開いたらすぐ読む (届く前に打った字は、消したときに読みを分けられないため)
  useEffect(loadKanjiDict, [])
  const syncName = (value: string, reading: string | null) => {
    applyName(kanaModel.current, value, reading, kanjiDict)
    const found = kanaOf(kanaModel.current).trim().slice(0, 60)
    const before = autoKana.current
    autoKana.current = found
    // 外れていそうなときだけ、ふりがな欄の下で確認をうながす (その読みのままのあいだ)
    setKanaCheck(found && isUncertain(kanaModel.current) ? found : '')
    setData((d) => {
      const next = d.name === value ? d : { ...d, name: value }
      if (d.kana === found || (d.kana.trim() && d.kana !== before)) return next
      return { ...next, kana: found }
    })
  }

  // 郵便番号が 7 桁そろったら住所 (町域まで) を入れる。本人が書いた住所は上書きしない
  const autoAddress = useRef('')
  const zipNow = useRef('')
  const setZip = (value: string) => {
    set('zip', value)
    const digits = zipDigits(value)
    zipNow.current = digits
    if (digits.length !== 7) return
    void lookupZip(digits).then(
      (found) => {
        // 打ち直す前の番号の結果があとから届いても、何もしない
        if (!found || zipNow.current !== digits) return
        const before = autoAddress.current
        autoAddress.current = found
        setData((d) => {
          if (zipDigits(d.zip) !== digits) return d
          if (d.address.trim() && d.address !== before) return d
          return { ...d, address: found }
        })
      },
      () => {},
    )
  }

  const toggleSaving = (on: boolean) => {
    setSaving(on)
    setSaveFailed(false)
    if (!on) clearSaved()
  }

  const resetAll = () => {
    clearSaved()
    clearDraft()
    setSaving(false)
    setSaveFailed(false)
    setData(emptyResume())
    kanaModel.current = newKanaModel()
    autoKana.current = ''
    setKanaCheck('')
    setConfirmReset(false)
    setPhotoError('')
    setStatus({ kind: 'idle' })
  }

  const pickPhoto = async (file: File | undefined) => {
    if (!file) return
    setPhotoError('')
    try {
      set('photo', await toIdPhoto(file))
    } catch {
      setPhotoError('この画像は読み込めませんでした。JPEG か PNG の写真を選んでください。')
    }
  }

  const makePdf = async () => {
    if (status.kind === 'working') return
    setStatus({ kind: 'working' })
    try {
      const [{ buildResumePdf }, { instantiateSubsetter }, { font, wasm }] = await Promise.all([
        import('./pdf'),
        import('./subset'),
        loadAssets(),
      ])
      const subset = await instantiateSubsetter(wasm)
      let result = await buildResumePdf(data, font, subset)
      if (result.dropped) result = await buildResumePdf(data, await loadFullFont(), subset)
      const { bytes, warnings } = result
      const blob = new Blob([bytes as BlobPart], { type: 'application/pdf' })
      if (lastUrl.current) URL.revokeObjectURL(lastUrl.current)
      const url = URL.createObjectURL(blob)
      lastUrl.current = url
      const safeName = data.name.trim().replace(/[\\/:*?"<>|\s]+/g, '')
      const fileName = safeName ? `履歴書_${safeName}.pdf` : '履歴書.pdf'
      const a = document.createElement('a')
      a.href = url
      a.download = fileName
      document.body.appendChild(a)
      a.click()
      a.remove()

      const notes: string[] = []
      if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()))
        notes.push('メールアドレスの形を確認してください。')
      setStatus({ kind: 'done', url, fileName, notes: [...notes, ...warnings] })
    } catch {
      setStatus({ kind: 'error', message: 'PDFを作成できませんでした。通信状態を確認して、もう一度お試しください。' })
    }
  }

  // 1 ページに収まる行数 (見出しと「以上」の 3 行ぶんを除く) を、3 つの欄で分け合う
  const rowsLeft = TOTAL_ROWS_MAX - 3 - (data.education.length + data.work.length + Math.max(data.licenses.length, 1))
  const historyCount = rowsLeft > 0 ? data.education.length + data.work.length : MAX_HISTORY_ROWS
  const licenseFull = data.licenses.length >= MAX_LICENSE_ROWS || (data.licenses.length >= 1 && rowsLeft <= 0)
  const working = status.kind === 'working'
  const missing = missingFields(data)
  const age = ageOf(data)
  const schoolRoom = rowsLeft > 0 ? Math.min(rowsLeft, MAX_HISTORY_ROWS - data.education.length - data.work.length) : 0
  const presets = schoolPresets(
    { y: data.birthY, m: data.birthM, d: data.birthD },
    data.education.map((r) => r.text),
  )

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2.5 lg:max-w-6xl">
          <h1 className="mr-auto text-base font-bold tracking-wide">バイト履歴書</h1>
          <button
            type="button"
            onClick={previewOpen ? closePreview : openPreview}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 active:bg-slate-100 lg:hidden"
          >
            {previewOpen ? '入力に戻る' : 'プレビュー'}
          </button>
          <button
            type="button"
            onClick={makePdf}
            disabled={working}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-bold text-white active:bg-slate-700 disabled:opacity-60"
          >
            {working ? '作成中…' : 'PDFを保存'}
          </button>
        </div>
        <div aria-live="polite">
          {status.kind === 'done' && (
            <div className="border-t border-slate-200 bg-slate-50">
              <div className="mx-auto flex max-w-2xl items-start gap-2 px-4 py-2 text-sm lg:max-w-6xl">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <p>
                    <span className="font-medium">PDFを作成しました。</span>
                    <a className="ml-2 text-slate-600 underline" href={status.url} download={status.fileName}>
                      保存されないとき
                    </a>
                  </p>
                  {missing.length > 0 && (
                    <p className="flex flex-wrap items-center gap-1.5 text-amber-800">
                      未入力：
                      {missing.map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-amber-900 active:bg-amber-50"
                          onClick={() => {
                            if (previewOpen && !wide) {
                              // 入力画面に戻ってから移動する
                              closePreview()
                              setTimeout(() => goTo(f.id), 80)
                            } else goTo(f.id)
                          }}
                        >
                          {f.label}
                        </button>
                      ))}
                    </p>
                  )}
                  {status.notes.map((n) => (
                    <p key={n} className="text-amber-800">
                      {n}
                    </p>
                  ))}
                </div>
                <button
                  type="button"
                  aria-label="閉じる"
                  className="-mr-2 px-2 text-lg leading-none text-slate-500"
                  onClick={() => setStatus({ kind: 'idle' })}
                >
                  ×
                </button>
              </div>
            </div>
          )}
          {status.kind === 'error' && (
            <p className="border-t border-slate-200 bg-red-50 px-4 py-2 text-center text-sm text-red-700">{status.message}</p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 pb-16 lg:grid lg:max-w-6xl lg:grid-cols-2 lg:gap-8">
        <aside className={`${previewOpen ? 'block' : 'hidden'} pt-3 lg:order-2 lg:block`}>
          <div className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-5rem)] lg:overflow-y-auto lg:pr-1">
            {layout ? (
              <>
                <p className="mb-2 text-xs text-slate-500 lg:hidden">PDFと同じ見た目です。指で広げると拡大できます。</p>
                {layout.warnings.map((w) => (
                  <p key={w} className="mb-2 text-sm text-amber-800">
                    {w}
                  </p>
                ))}
                <Preview layout={layout} />
              </>
            ) : (
              <p className="py-10 text-center text-sm text-slate-500">
                {previewFailed ? 'プレビューを読み込めませんでした。通信状態を確認してください。' : 'プレビューを準備中…'}
              </p>
            )}
          </div>
        </aside>

        <div className={`${previewOpen ? 'hidden' : ''} lg:block`}>
        <p className="py-4 text-sm leading-relaxed text-slate-600">
          登録不要。入力して、PDFにするだけ。
          <br />
          入力内容はどこにも送信されません。途中でもPDFにできます。
        </p>
        {IN_APP_BROWSER && (
          <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-sm leading-relaxed text-amber-900">
            アプリの中のブラウザでは、PDFを保存できないことがあります。Safari や Chrome で開き直してください。
          </p>
        )}

        <form
          className="space-y-5"
          onSubmit={(e) => e.preventDefault()}
          onFocusCapture={() => void loadAssets().catch(() => {})}
        >
          <Section title="基本情報">
            <Field label="氏名">
              <input
                id="f-name"
                className={INPUT}
                value={data.name}
                onChange={(e) => {
                  // 変換の途中は表示だけ追い、確定したときにふりがなへ反映する
                  if (nameInput.current.composing) set('name', e.target.value)
                  else syncName(e.target.value, null)
                }}
                onCompositionStart={() => {
                  nameInput.current = { composing: true, reading: '' }
                }}
                onCompositionUpdate={(e) => {
                  // 漢字に変わる前の、かなだけの状態を読みとして覚える
                  const reading = readingFrom(e.data)
                  if (reading) nameInput.current.reading = reading
                }}
                onCompositionEnd={(e) => {
                  const reading = readingFrom(e.data) ?? nameInput.current.reading
                  nameInput.current = { composing: false, reading: '' }
                  syncName(e.currentTarget.value, reading || null)
                }}
                autoComplete="name"
                placeholder="山田 花子"
                maxLength={40}
              />
            </Field>
            <Field label="ふりがな">
              <input
                id="f-kana"
                className={INPUT}
                value={data.kana}
                onChange={(e) => set('kana', e.target.value)}
                placeholder="やまだ はなこ"
                maxLength={60}
              />
              {kanaCheck && data.kana === kanaCheck && (
                <span className="mt-1.5 block text-xs text-amber-800">自動で入れた読みです。合っているか確かめてください。</span>
              )}
            </Field>
            <Field label="生年月日" group counter={age === null ? undefined : `満 ${age} 歳`}>
              <div className="grid grid-cols-[1.4fr_1fr_1fr] gap-2">
                <Select id="f-birth" label="生まれた年" value={data.birthY} onChange={(v) => set('birthY', v)} options={BIRTH_YEARS} unit="年" autoComplete="bday-year" />
                <Select label="生まれた月" value={data.birthM} onChange={(v) => set('birthM', v)} options={MONTHS} unit="月" autoComplete="bday-month" />
                <Select label="生まれた日" value={data.birthD} onChange={(v) => set('birthD', v)} options={DAYS} unit="日" autoComplete="bday-day" />
              </div>
            </Field>
            <Field label="郵便番号">
              <input
                className={INPUT}
                value={data.zip}
                onChange={(e) => setZip(e.target.value)}
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="1000001"
                maxLength={8}
              />
            </Field>
            <Field label="住所">
              <textarea
                id="f-address"
                className={INPUT}
                rows={2}
                value={data.address}
                onChange={(e) => set('address', e.target.value)}
                autoComplete="street-address"
                placeholder="東京都○○区○○ 1-2-3 ○○ハイツ 203号室"
                maxLength={100}
              />
            </Field>
            <Field label="電話番号">
              <input
                id="f-phone"
                className={INPUT}
                type="tel"
                value={data.phone}
                onChange={(e) => set('phone', e.target.value)}
                autoComplete="tel"
                placeholder="090-1234-5678"
                maxLength={20}
              />
            </Field>
            <Field label="メールアドレス" optional>
              <input
                className={INPUT}
                type="email"
                value={data.email}
                onChange={(e) => set('email', e.target.value)}
                autoComplete="email"
                autoCapitalize="off"
                maxLength={80}
              />
            </Field>
            <div>
              <div className="mb-1.5 text-sm font-medium text-slate-700">
                証明写真 <span className="font-normal text-slate-400">任意</span>
              </div>
              <div className="flex items-center gap-3">
                {data.photo ? (
                  <img src={data.photo} alt="証明写真" className="h-24 w-[4.5rem] rounded border border-slate-300 object-cover" />
                ) : (
                  <div className="flex h-24 w-[4.5rem] items-center justify-center rounded border border-dashed border-slate-300 text-xs text-slate-400">
                    なし
                  </div>
                )}
                <div className="flex flex-col items-start gap-2">
                  <label className={`${SUB_BUTTON} cursor-pointer focus-within:ring-1 focus-within:ring-slate-900`}>
                    {data.photo ? '写真を変える' : '写真を選ぶ'}
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => {
                        void pickPhoto(e.target.files?.[0])
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {data.photo && (
                    <button type="button" className={SUB_BUTTON} onClick={() => set('photo', '')}>
                      写真を外す
                    </button>
                  )}
                </div>
              </div>
              <p className="mt-1.5 text-xs text-slate-500">縦4：横3 に中央で切り抜きます。</p>
              {photoError && <p className="mt-1 text-sm text-red-700">{photoError}</p>}
            </div>
          </Section>

          <Section title="学歴">
            <Rows
              rows={data.education}
              addLabel="学歴を追加"
              placeholder="○○高等学校 入学"
              canAdd={historyCount < MAX_HISTORY_ROWS}
              presets={presets.map((p) => ({
                key: p.key,
                label: p.label,
                when: p.when,
                disabled: p.rows.length > schoolRoom,
                onPick: () => addSchool(p),
              }))}
              onChange={setSchoolRow}
              onAdd={() => addRow('education')}
              onRemove={(id) => removeRow('education', id)}
            />
          </Section>

          <Section title="職歴" note="無ければそのままで。「なし」「以上」は自動で入ります。">
            <Rows
              rows={data.work}
              addLabel="職歴を追加"
              placeholder="○○店 アルバイト 入社"
              canAdd={historyCount < MAX_HISTORY_ROWS}
              onChange={(id, p) => setRow('work', id, p)}
              onAdd={() => addRow('work')}
              onRemove={(id) => removeRow('work', id)}
            />
          </Section>

          <Section title="免許・資格" note="任意">
            <Rows
              rows={data.licenses}
              addLabel="免許・資格を追加"
              placeholder="普通自動車第一種運転免許 取得"
              suggest={suggestLicenses}
              canAdd={!licenseFull}
              onChange={(id, p) => setRow('licenses', id, p)}
              onAdd={() => addRow('licenses')}
              onRemove={(id) => removeRow('licenses', id)}
            />
          </Section>

          <Section title="志望動機・本人希望">
            <Field label="志望動機" counter={`${data.motivation.length} / ${MAX_MOTIVATION}`}>
              <textarea
                className={INPUT}
                rows={5}
                value={data.motivation}
                onChange={(e) => set('motivation', e.target.value)}
                maxLength={MAX_MOTIVATION}
              />
            </Field>
            <Field label="本人希望" counter={`${data.requests.length} / ${MAX_REQUESTS}`}>
              <textarea
                className={INPUT}
                rows={4}
                value={data.requests}
                onChange={(e) => set('requests', e.target.value)}
                placeholder="勤務日数、時間帯など"
                maxLength={MAX_REQUESTS}
              />
            </Field>
          </Section>

          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-bold">入力内容の保存</h2>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                className="mt-0.5 h-5 w-5 accent-slate-900"
                checked={saving}
                onChange={(e) => toggleSaving(e.target.checked)}
              />
              <span className="text-sm leading-relaxed">
                この端末に入力内容を保存する
                <span className="block text-xs text-slate-500">
                  {saving
                    ? '保存中。このブラウザの中だけに保存され、次回は続きから入力できます。'
                    : '保存していません。閉じると入力は消えます。共用の端末ではオフのままに。'}
                </span>
              </span>
            </label>
            {saveFailed && <p className="mt-2 text-sm text-red-700">保存できませんでした。ブラウザの設定や空き容量を確認してください。</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              {saving && (
                <button type="button" className={SUB_BUTTON} onClick={() => toggleSaving(false)}>
                  保存データを削除
                </button>
              )}
              {confirmReset ? (
                <>
                  <button type="button" className={`${SUB_BUTTON} border-red-300 text-red-700`} onClick={resetAll}>
                    すべて消す
                  </button>
                  <button type="button" className={SUB_BUTTON} onClick={() => setConfirmReset(false)}>
                    やめる
                  </button>
                </>
              ) : (
                <button type="button" className={SUB_BUTTON} onClick={() => setConfirmReset(true)}>
                  入力をすべて消す
                </button>
              )}
            </div>
          </section>

          <label className="flex items-center justify-between gap-3 px-1 text-sm text-slate-700">
            作成日
            <input
              className={`${INPUT} w-auto`}
              type="date"
              value={data.date}
              onChange={(e) => set('date', e.target.value)}
            />
          </label>

          <button
            type="button"
            onClick={makePdf}
            disabled={working}
            className="w-full rounded-xl bg-slate-900 px-4 py-4 text-base font-bold text-white active:bg-slate-700 disabled:opacity-60"
          >
            {working ? '作成中…' : 'PDFを保存'}
          </button>

        </form>

        <footer className="mt-8 text-xs leading-relaxed text-slate-500">
          <p>広告・透かしなし。様式は厚生労働省の履歴書様式例を参考にしています。</p>
          <p>
            ふりがなの自動入力には、漢字の読みのデータ{' '}
            <a className="underline" href="https://www.edrdg.org/wiki/index.php/KANJIDIC_Project" target="_blank" rel="noreferrer">
              KANJIDIC2
            </a>
            (© Electronic Dictionary Research and Development Group、CC BY-SA 4.0)を、読みだけ抜き出して使っています。
          </p>
          <p>
            フォントは Noto Serif JP(
            <a className="underline" href={`${import.meta.env.BASE_URL}OFL.txt`} target="_blank" rel="noreferrer">
              SIL Open Font License 1.1
            </a>
            )です。
          </p>
        </footer>
        </div>
      </main>
    </div>
  )
}

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-bold">{title}</h2>
      {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
      <div className="mt-3 space-y-4">{children}</div>
    </section>
  )
}

function Field({
  label,
  optional,
  counter,
  group,
  children,
}: {
  label: string
  optional?: boolean
  counter?: string
  group?: boolean
  children: ReactNode
}) {
  const head = (
    <span className="mb-1.5 flex items-baseline justify-between text-sm font-medium text-slate-700">
      <span>
        {label}
        {optional && <span className="ml-1.5 font-normal text-slate-400">任意</span>}
      </span>
      {counter && <span className="text-xs font-normal text-slate-400">{counter}</span>}
    </span>
  )
  if (group)
    return (
      <div role="group" aria-label={label}>
        {head}
        {children}
      </div>
    )
  return (
    <label className="block">
      {head}
      {children}
    </label>
  )
}

function Select({
  id,
  label,
  value,
  onChange,
  options,
  unit,
  autoComplete,
  disabled,
}: {
  id?: string
  disabled?: boolean
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
  unit: string
  autoComplete?: string
}) {
  return (
    <select
      id={id}
      aria-label={label}
      disabled={disabled}
      className={`${INPUT} px-2 disabled:bg-slate-100 ${value ? '' : 'text-slate-400'}`}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      autoComplete={autoComplete}
    >
      <option value="">{unit}</option>
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
          {unit}
        </option>
      ))}
    </select>
  )
}

function Rows({
  rows,
  addLabel,
  placeholder,
  suggest,
  presets,
  canAdd,
  onChange,
  onAdd,
  onRemove,
}: {
  rows: HistoryRow[]
  addLabel: string
  placeholder: string
  /** 打ちかけの内容から候補を出す (免許・資格の正式名称) */
  suggest?: (text: string) => string[]
  /** 型どおりの行をまとめて足すボタン (学歴の「高校」など) */
  presets?: { key: string; label: string; when: string; disabled: boolean; onPick: () => void }[]
  canAdd: boolean
  onChange: (id: string, patch: Partial<HistoryRow>) => void
  onAdd: () => void
  onRemove: (id: string) => void
}) {
  const [focused, setFocused] = useState('')
  return (
    <div className="space-y-3">
      {rows.map((r, i) => {
        const options = suggest && focused === r.id ? suggest(r.text) : []
        return (
        <div key={r.id} className="grid grid-cols-[1.3fr_1fr_auto] gap-2 sm:grid-cols-[6.5rem_5rem_1fr_auto]">
          <Select label={`${i + 1}行目の年`} value={r.year} onChange={(v) => onChange(r.id, { year: v })} options={HISTORY_YEARS} unit="年" />
          <Select label={`${i + 1}行目の月`} value={r.month} onChange={(v) => onChange(r.id, { month: v })} options={MONTHS} unit="月" />
          <div className="relative col-span-3 row-start-2 sm:col-span-1 sm:col-start-3 sm:row-start-1">
            <input
              aria-label={`${i + 1}行目の内容`}
              data-row={r.id}
              className={INPUT}
              value={r.text}
              onChange={(e) => onChange(r.id, { text: e.target.value })}
              onFocus={() => setFocused(r.id)}
              onBlur={() => setFocused((f) => (f === r.id ? '' : f))}
              placeholder={placeholder}
              maxLength={80}
            />
            {options.length > 0 && (
              <ul className="absolute inset-x-0 top-full z-10 mt-1 max-h-64 overflow-y-auto overscroll-contain rounded-lg border border-slate-300 bg-white shadow-lg">
                {options.map((o) => (
                  <li key={o}>
                    <button
                      type="button"
                      className="block w-full px-3 py-2.5 text-left text-sm text-slate-800 active:bg-slate-100"
                      // 入力欄からフォーカスを外さない (外れると候補が消えて押せない)
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => onChange(r.id, { text: o })}
                    >
                      {o}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            aria-label={`${i + 1}行目を削除`}
            className={`${SUB_BUTTON} col-start-3 row-start-1 sm:col-start-4`}
            onClick={() => onRemove(r.id)}
          >
            削除
          </button>
        </div>
        )
      })}
      <div className="flex flex-wrap gap-2">
        {presets?.map((p) => (
          <button key={p.key} type="button" className={`${SUB_BUTTON} text-left`} onClick={p.onPick} disabled={p.disabled}>
            ＋ {p.label}
            {p.when && <span className="ml-1.5 text-xs text-slate-500">{p.when}</span>}
          </button>
        ))}
        <button type="button" className={SUB_BUTTON} onClick={onAdd} disabled={!canAdd}>
          ＋ {addLabel}
        </button>
      </div>
    </div>
  )
}
