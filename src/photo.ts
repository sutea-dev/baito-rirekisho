const OUT_W = 600
const OUT_H = 800

/**
 * 選ばれた画像を、証明写真の比率 (縦4:横3) に中央で切り抜き、JPEG の data URL にする。
 * 処理はすべて端末内。描き直すので位置情報などの付帯データも落ちる。
 */
export function toIdPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      try {
        const sw = img.naturalWidth
        const sh = img.naturalHeight
        if (!sw || !sh) throw new Error('empty image')
        const target = OUT_W / OUT_H
        let cw = sw
        let ch = sh
        if (sw / sh > target) cw = sh * target
        else ch = sw / target
        const canvas = document.createElement('canvas')
        canvas.width = OUT_W
        canvas.height = OUT_H
        const ctx = canvas.getContext('2d')
        if (!ctx) throw new Error('no canvas')
        ctx.fillStyle = '#fff'
        ctx.fillRect(0, 0, OUT_W, OUT_H)
        ctx.drawImage(img, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, OUT_W, OUT_H)
        resolve(canvas.toDataURL('image/jpeg', 0.9))
      } catch (e) {
        reject(e)
      } finally {
        URL.revokeObjectURL(url)
      }
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('decode failed'))
    }
    img.src = url
  })
}
