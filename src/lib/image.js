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

/**
 * Longest edge of the canvas the models read. Both models resize their input to
 * about 224 px internally, so handing them a 4000 px camera frame only costs
 * time: the browser has to scale tens of megabytes of pixels per inference.
 * 720 px keeps small detail on the plate while making the upload path and the
 * model pass several times faster.
 */
export const ANALYSIS_MAX_SIDE = 720

/**
 * Draw a source into a canvas capped at ANALYSIS_MAX_SIDE on its longest edge.
 * The same canvas is used for the preview and for detection, so bounding boxes
 * stay aligned with what the user sees.
 */
export function frameCanvas(source, maxSide = ANALYSIS_MAX_SIDE) {
  const width = source.videoWidth || source.naturalWidth || source.width
  const height = source.videoHeight || source.naturalHeight || source.height
  if (!width || !height) throw new Error('That image could not be read.')
  const scale = Math.min(1, maxSide / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  canvas.getContext('2d').drawImage(source, 0, 0, canvas.width, canvas.height)
  return canvas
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
