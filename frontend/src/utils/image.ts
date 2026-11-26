import i18n from 'i18next'

/** Resize images to reduce storage and API size. */
export function imageToDataUrl(file: File, maxSide: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const nw = img.naturalWidth || maxSide
      const nh = img.naturalHeight || maxSide
      const scale = Math.min(1, maxSide / Math.max(nw, nh))
      const w = Math.max(1, Math.round(nw * scale))
      const h = Math.max(1, Math.round(nh * scale))
      const canvas = document.createElement('canvas')
      canvas.width = w
      canvas.height = h
      const ctx = canvas.getContext('2d')
      if (!ctx) return reject(new Error(i18n.t('errors.badImage', 'This file is not a readable image.')))
      const keepAlpha = /png|svg|gif|webp/.test(file.type)
      if (!keepAlpha) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h) }
      ctx.drawImage(img, 0, 0, w, h)
      resolve(canvas.toDataURL(keepAlpha ? 'image/png' : 'image/jpeg', 0.85))
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error(i18n.t('errors.badImage', 'This file is not a readable image.')))
    }
    img.src = url
  })
}
