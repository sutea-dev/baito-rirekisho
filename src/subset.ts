/*
 * HarfBuzz (hb-subset.wasm) でフォントを切り出す。端末内で動き、通信はしない。
 */

type Hb = {
  memory: WebAssembly.Memory
  malloc(size: number): number
  free(ptr: number): void
  hb_blob_create(data: number, length: number, mode: number, userData: number, destroy: number): number
  hb_blob_destroy(blob: number): void
  hb_blob_get_data(blob: number, length: number): number
  hb_blob_get_length(blob: number): number
  hb_face_create(blob: number, index: number): number
  hb_face_destroy(face: number): void
  hb_face_reference_blob(face: number): number
  hb_set_add(set: number, codePoint: number): void
  hb_subset_input_create_or_fail(): number
  hb_subset_input_destroy(input: number): void
  hb_subset_input_unicode_set(input: number): number
  hb_subset_or_fail(face: number, input: number): number
}

export async function instantiateSubsetter(wasm: BufferSource) {
  const { instance } = await WebAssembly.instantiate(wasm)
  const hb = instance.exports as unknown as Hb

  return async (font: Uint8Array, codePoints: number[]): Promise<Uint8Array> => {
    const fontPtr = hb.malloc(font.byteLength)
    new Uint8Array(hb.memory.buffer).set(font, fontPtr)
    const blob = hb.hb_blob_create(fontPtr, font.byteLength, 2, 0, 0)
    const face = hb.hb_face_create(blob, 0)
    hb.hb_blob_destroy(blob)
    const input = hb.hb_subset_input_create_or_fail()
    if (!input) {
      hb.hb_face_destroy(face)
      hb.free(fontPtr)
      throw new Error('subset input failed')
    }
    const set = hb.hb_subset_input_unicode_set(input)
    for (const cp of codePoints) hb.hb_set_add(set, cp)
    const subset = hb.hb_subset_or_fail(face, input)
    hb.hb_subset_input_destroy(input)
    if (!subset) {
      hb.hb_face_destroy(face)
      hb.free(fontPtr)
      throw new Error('subset failed')
    }
    const result = hb.hb_face_reference_blob(subset)
    const offset = hb.hb_blob_get_data(result, 0)
    const length = hb.hb_blob_get_length(result)
    // メモリが伸びている場合があるので、ここで改めてバッファを取り直す
    const out = new Uint8Array(hb.memory.buffer).slice(offset, offset + length)
    hb.hb_blob_destroy(result)
    hb.hb_face_destroy(subset)
    hb.hb_face_destroy(face)
    hb.free(fontPtr)
    if (!out.length) throw new Error('subset empty')
    return out
  }
}
