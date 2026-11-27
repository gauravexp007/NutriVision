import { cx } from '../lib/utils.js'

export default function DetectionOverlay({ src, alt, detections = [], width, height, className, muted = false }) {
  const boxed = detections.filter((det) => Array.isArray(det?.bbox) && det.bbox.length === 4 && det.bbox[2] > 0)
  return (
    <div className={cx('relative overflow-hidden rounded-xl bg-ink/5', className)}>
      <img src={src} alt={alt} className="block h-full w-full object-contain" />
      {width && height
        ? boxed.map((det) => {
            const [x, y, w, h] = det.bbox
            const left = (x / width) * 100
            const top = (y / height) * 100
            const boxW = (w / width) * 100
            const boxH = (h / height) * 100
            const supported = det.supported
            return (
              <div
                key={det.id}
                className="absolute"
                style={{ left: `${left}%`, top: `${top}%`, width: `${boxW}%`, height: `${boxH}%` }}
              >
                <div
                  className={cx(
                    'h-full w-full rounded-md border-2',
                    supported ? 'border-lime' : 'border-[#E9B44C]',
                    muted ? 'opacity-70' : '',
                  )}
                  style={{ boxShadow: '0 0 0 9999px rgba(20, 30, 24, 0.04)' }}
                />
                <div
                  className={cx(
                    'absolute -top-[22px] left-0 flex max-w-full items-center gap-1 whitespace-nowrap rounded px-1.5 py-0.5 text-[10px] font-bold',
                    supported ? 'bg-forest text-cream' : 'bg-[#E9B44C] text-[#3B2A10]',
                  )}
                >
                  <span className="truncate">{det.label}</span>
                  <span className="opacity-70">{det.confidence}%</span>
                </div>
              </div>
            )
          })
        : null}
    </div>
  )
}
