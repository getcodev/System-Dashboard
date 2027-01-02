import * as React from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import {
  ChevronLeft,
  ChevronRight,
  ImageOff,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'

export interface LightboxDocItem {
  title: string
  subtitle?: string
  imageUrl?: string
}

export interface ImageLightboxProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: LightboxDocItem[]
  initialIndex?: number
  watermarkAdmin?: string
}

/**
 * 业务原语 4：实名证照图片核验灯箱（ImageLightbox）
 * 纯净图片 Blob / ObjectURL / DataURI 高清预览器（已彻底剔除一切假身份证/假执照矢量生成逻辑）：
 * 支持滚轮与按钮 50%–200% 缩放、±90° 旋转纠偏、1:1 复位、键盘 ← / → 翻页与 -18° 动态防截屏水印。
 */
export function ImageLightbox({
  open,
  onOpenChange,
  items,
  initialIndex = 0,
  watermarkAdmin = 'admin',
}: ImageLightboxProps) {
  const [index, setIndex] = React.useState(initialIndex)
  const [zoom, setZoom] = React.useState(100)
  const [rotation, setRotation] = React.useState(0)

  React.useEffect(() => {
    if (open) {
      setIndex(
        Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1))
      )
      setZoom(100)
      setRotation(0)
    }
  }, [open, initialIndex, items.length])

  const stepIndex = React.useCallback(
    (delta: number) => {
      if (items.length <= 1) return
      setIndex((prev) => (prev + delta + items.length) % items.length)
      setZoom(100)
      setRotation(0)
    },
    [items.length]
  )

  React.useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        stepIndex(-1)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        stepIndex(1)
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(200, z + 25))
      } else if (e.key === '-') {
        setZoom((z) => Math.max(50, z - 25))
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, stepIndex])

  if (items.length === 0) return null
  const current = items[index] || items[0]!

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className='fixed inset-0 z-[55] bg-slate-950/80 backdrop-blur-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0' />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onWheel={(e) => {
            if (e.deltaY < 0) setZoom((z) => Math.min(200, z + 15))
            else if (e.deltaY > 0) setZoom((z) => Math.max(50, z - 15))
          }}
          className='fixed inset-0 z-[56] flex flex-col text-white outline-none'
        >
          {/* 顶栏 */}
          <div className='relative z-[2] flex h-14 items-center justify-between px-6'>
            <div className='flex min-w-0 items-center gap-3'>
              <DialogPrimitive.Title className='truncate text-[15px] font-medium text-white'>
                {current.title}
              </DialogPrimitive.Title>
              {current.subtitle && (
                <span className='hidden truncate font-mono text-xs text-white/65 sm:inline'>
                  {current.subtitle}
                </span>
              )}
              <span className='shrink-0 rounded-full bg-white/12 px-2.5 py-0.5 font-mono text-xs text-white/80 tabular-nums'>
                {index + 1} / {items.length}
              </span>
            </div>

            <DialogPrimitive.Close
              aria-label='关闭证照灯箱'
              className='grid size-[38px] shrink-0 place-items-center rounded-full border border-white/14 bg-white/12 text-white transition-colors hover:bg-white/22'
            >
              <X className='size-4 stroke-[1.8]' />
            </DialogPrimitive.Close>
          </div>

          {/* 证照图片主舞台 */}
          <div className='relative z-[2] flex flex-1 items-center justify-center overflow-hidden px-16 py-4 max-sm:px-4'>
            {items.length > 1 && (
              <>
                <button
                  type='button'
                  onClick={() => stepIndex(-1)}
                  aria-label='上一页证照'
                  className='absolute start-6 top-1/2 z-[3] grid size-[38px] -translate-y-1/2 place-items-center rounded-full border border-white/14 bg-white/12 text-white transition-colors hover:bg-white/22'
                >
                  <ChevronLeft className='size-5' />
                </button>
                <button
                  type='button'
                  onClick={() => stepIndex(1)}
                  aria-label='下一页证照'
                  className='absolute end-6 top-1/2 z-[3] grid size-[38px] -translate-y-1/2 place-items-center rounded-full border border-white/14 bg-white/12 text-white transition-colors hover:bg-white/22'
                >
                  <ChevronRight className='size-5' />
                </button>
              </>
            )}

            <div
              style={{
                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
              }}
              className='relative overflow-hidden rounded-[12px] bg-white shadow-[0_28px_60px_rgba(0,0,0,0.55)] transition-transform duration-180'
            >
              {current.imageUrl ? (
                <img
                  src={current.imageUrl}
                  alt={current.title}
                  className='block max-h-[74vh] max-w-[80vw] object-contain select-none'
                />
              ) : (
                <div className='flex h-[320px] w-[480px] max-w-[80vw] flex-col items-center justify-center gap-2 bg-slate-100 text-slate-500'>
                  <ImageOff className='size-7 stroke-[1.6]' />
                  <span className='text-xs'>证照图像流暂不可用</span>
                </div>
              )}

              {/* 斜向 -18° 动态防截屏审计水印 */}
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-0 grid place-items-center select-none'
              >
                <div className='-rotate-[18deg] space-y-12 text-center text-[16px] font-medium tracking-[0.08em] text-slate-900/14'>
                  <div>星辰发实名审计受控流 · {watermarkAdmin}</div>
                  <div>星辰发实名审计受控流 · {watermarkAdmin}</div>
                </div>
              </div>
            </div>
          </div>

          {/* 底部悬浮毛玻璃控制胶囊 */}
          <div className='relative z-[2] mx-auto mb-6 inline-flex h-[42px] items-center gap-1 rounded-full border border-white/14 bg-[#121621]/88 px-2.5 backdrop-blur-md'>
            <button
              type='button'
              disabled={zoom <= 50}
              onClick={() => setZoom((z) => Math.max(50, z - 25))}
              aria-label='缩小'
              className='inline-grid size-8 place-items-center rounded-full text-white/86 transition-colors hover:bg-white/14 hover:text-white disabled:opacity-40'
            >
              <ZoomOut className='size-4' />
            </button>

            <span className='min-w-[52px] text-center font-mono text-xs text-white tabular-nums'>
              {zoom}%
            </span>

            <button
              type='button'
              disabled={zoom >= 200}
              onClick={() => setZoom((z) => Math.min(200, z + 25))}
              aria-label='放大'
              className='inline-grid size-8 place-items-center rounded-full text-white/86 transition-colors hover:bg-white/14 hover:text-white disabled:opacity-40'
            >
              <ZoomIn className='size-4' />
            </button>

            <span className='mx-1 h-4 w-px bg-white/16' />

            <button
              type='button'
              onClick={() => setRotation((r) => r - 90)}
              aria-label='逆时针旋转 90°'
              className='inline-grid size-8 place-items-center rounded-full text-white/86 transition-colors hover:bg-white/14 hover:text-white'
            >
              <RotateCcw className='size-4' />
            </button>

            <button
              type='button'
              onClick={() => setRotation((r) => r + 90)}
              aria-label='顺时针旋转 90°'
              className='inline-grid size-8 place-items-center rounded-full text-white/86 transition-colors hover:bg-white/14 hover:text-white'
            >
              <RotateCw className='size-4' />
            </button>

            <span className='mx-1 h-4 w-px bg-white/16' />

            <button
              type='button'
              onClick={() => {
                setZoom(100)
                setRotation(0)
              }}
              className='inline-flex h-8 items-center rounded-full px-2.5 font-mono text-xs text-white/86 transition-colors hover:bg-white/14 hover:text-white'
            >
              1:1 复位
            </button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
