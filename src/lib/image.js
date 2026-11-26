/** Downscale an image source to a JPEG data URL that is small enough to store. */
export function compressImage(source, maxWidth = 760, quality = 0.72) {
  return new Promise((resolve, reject) => {
    const width = source.videoWidth || source.naturalWidth || source.width
    const height = source.videoHeight || source.naturalHeight || source.height
    if (!width || !height) {
      reject(new Error('That image could not be read.'))
      return
    }
    const scale = Math.min(1, maxWidth / width)
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d')
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height)
    resolve({ dataUrl: canvas.toDataURL('image/jpeg', quality), width, height })
  })
}

/** Load a File into an HTMLImageElement. */
export function fileToImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({ img, url })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That file is not a valid image.'))
    }
    img.src = url
  })
}

export const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
export const MAX_FILE_MB = 12

export function validateImageFile(file) {
  if (!file) return 'No file selected.'
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Please choose a JPG, PNG or WebP image.'
  if (file.size > MAX_FILE_MB * 1024 * 1024) return `Please choose an image under ${MAX_FILE_MB} MB.`
  return null
}
