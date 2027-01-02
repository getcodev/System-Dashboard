import * as React from 'react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import {
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react'
import { useMockStore } from '@/mocks/mock-db'

export type KycDocPresetKind = 'license' | 'id_front' | 'id_back'

export interface LightboxDocItem {
  title: string
  kind?: KycDocPresetKind
  companyName?: string
  creditCode?: string
  legalPerson?: string
  imageUrl?: string
}

export interface ImageLightboxProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: LightboxDocItem[]
  initialIndex?: number
  watermarkAdmin?: string
}

function KycVectorDocument({ item }: { item: LightboxDocItem }) {
  const company = item.companyName || '杭州云帆智能科技有限公司'
  const creditCode = item.creditCode || '91330106MA2K9F821X'
  const legal = item.legalPerson || '周明远'
  const kind = item.kind || 'license'

  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        className='max-h-[72vh] max-w-[78vw] rounded-[12px] bg-white object-contain select-none'
      />
    )
  }

  if (kind === 'license') {
    return (
      <svg
        width='560'
        height='390'
        viewBox='0 0 560 390'
        className='block max-w-[82vw] rounded-[12px] bg-[#fdfaf2] select-none'
      >
        <rect
          x='12'
          y='12'
          width='536'
          height='366'
          rx='8'
          fill='#fdfaf2'
          stroke='#c8a96a'
          strokeWidth='2.5'
        />
        <rect
          x='20'
          y='20'
          width='520'
          height='350'
          rx='5'
          fill='none'
          stroke='#dfc690'
          strokeWidth='1'
        />
        <circle cx='280' cy='58' r='20' fill='#dc2626' opacity='0.88' />
        <circle
          cx='280'
          cy='58'
          r='14'
          fill='none'
          stroke='#fef08a'
          strokeWidth='1.5'
        />
        <text
          x='280'
          y='104'
          textAnchor='middle'
          fill='#9a6b16'
          fontSize='22'
          fontWeight='500'
          letterSpacing='6'
        >
          营业执照（副本）
        </text>
        <text
          x='280'
          y='126'
          textAnchor='middle'
          fill='#64748b'
          fontSize='11'
          fontFamily='Geist Mono, monospace'
        >
          统一社会信用代码：{creditCode}
        </text>
        <line
          x1='48'
          y1='142'
          x2='512'
          y2='142'
          stroke='#e2d4b7'
          strokeWidth='1'
        />
        <text x='56' y='174' fill='#64748b' fontSize='12'>
          名 称
        </text>
        <text x='144' y='174' fill='#1e293b' fontSize='14' fontWeight='500'>
          {company}
        </text>
        <text x='56' y='204' fill='#64748b' fontSize='12'>
          类 型
        </text>
        <text x='144' y='204' fill='#334155' fontSize='13'>
          有限责任公司（自然人投资或控股）
        </text>
        <text x='56' y='234' fill='#64748b' fontSize='12'>
          法定代表人
        </text>
        <text x='144' y='234' fill='#1e293b' fontSize='13' fontWeight='500'>
          {legal}
        </text>
        <text x='304' y='234' fill='#64748b' fontSize='12'>
          注册资本
        </text>
        <text
          x='374'
          y='234'
          fill='#334155'
          fontSize='13'
          fontFamily='Geist Mono, monospace'
        >
          壹仟万元整
        </text>
        <text x='56' y='264' fill='#64748b' fontSize='12'>
          成立日期
        </text>
        <text
          x='144'
          y='264'
          fill='#334155'
          fontSize='13'
          fontFamily='Geist Mono, monospace'
        >
          2021-06-18
        </text>
        <text x='304' y='264' fill='#64748b' fontSize='12'>
          营业期限
        </text>
        <text x='374' y='264' fill='#334155' fontSize='13'>
          长期有效
        </text>
        <text x='56' y='294' fill='#64748b' fontSize='12'>
          住 所
        </text>
        <text x='144' y='294' fill='#334155' fontSize='12'>
          浙江省杭州市西湖区文三路创智科创园 A 座 1208 室
        </text>
        {/* 红色电子印章与核验二维码框 */}
        <rect
          x='56'
          y='314'
          width='44'
          height='44'
          rx='4'
          fill='#ffffff'
          stroke='#cbd5e1'
        />
        <rect x='64' y='322' width='12' height='12' fill='#334155' />
        <rect x='80' y='322' width='12' height='12' fill='#334155' />
        <rect x='64' y='338' width='12' height='12' fill='#334155' />
        <circle
          cx='446'
          cy='318'
          r='36'
          fill='none'
          stroke='#ef4444'
          strokeWidth='2'
          opacity='0.68'
        />
        <text
          x='446'
          y='322'
          textAnchor='middle'
          fill='#ef4444'
          fontSize='11'
          opacity='0.76'
        >
          市场监督管理局
        </text>
      </svg>
    )
  }

  if (kind === 'id_front') {
    return (
      <svg
        width='500'
        height='316'
        viewBox='0 0 500 316'
        className='block max-w-[82vw] rounded-[14px] bg-[#f5f8ff] select-none'
      >
        <rect
          x='8'
          y='8'
          width='484'
          height='300'
          rx='14'
          fill='#f5f8ff'
          stroke='#cbd5e1'
          strokeWidth='1.5'
        />
        <text x='40' y='56' fill='#3b82f6' fontSize='12'>
          姓 名
        </text>
        <text x='98' y='56' fill='#0f172a' fontSize='16' fontWeight='500'>
          {legal}
        </text>
        <text x='40' y='92' fill='#3b82f6' fontSize='12'>
          性 别
        </text>
        <text x='98' y='92' fill='#1e293b' fontSize='14'>
          男
        </text>
        <text x='168' y='92' fill='#3b82f6' fontSize='12'>
          民 族
        </text>
        <text x='216' y='92' fill='#1e293b' fontSize='14'>
          汉
        </text>
        <text x='40' y='128' fill='#3b82f6' fontSize='12'>
          出 生
        </text>
        <text
          x='98'
          y='128'
          fill='#1e293b'
          fontSize='14'
          fontFamily='Geist Mono, monospace'
        >
          1988 年 09 月 16 日
        </text>
        <text x='40' y='166' fill='#3b82f6' fontSize='12'>
          住 址
        </text>
        <text x='98' y='166' fill='#334155' fontSize='13'>
          杭州市西湖区翠苑街道星辰花园 6 幢
        </text>
        <text x='98' y='188' fill='#334155' fontSize='13'>
          2 单元 1502 室
        </text>
        <rect
          x='344'
          y='44'
          width='112'
          height='142'
          rx='8'
          fill='#e2e8f0'
          stroke='#cbd5e1'
        />
        <circle cx='400' cy='96' r='24' fill='#94a3b8' />
        <path
          d='M360 176c6-24 22-36 40-36s34 12 40 36'
          fill='#94a3b8'
        />
        <text x='40' y='266' fill='#3b82f6' fontSize='12'>
          公民身份号码
        </text>
        <text
          x='146'
          y='266'
          fill='#0f172a'
          fontSize='16'
          fontFamily='Geist Mono, monospace'
          letterSpacing='2'
        >
          33010619880916****
        </text>
      </svg>
    )
  }

  return (
    <svg
      width='500'
      height='316'
      viewBox='0 0 500 316'
      className='block max-w-[82vw] rounded-[14px] bg-[#f8fafc] select-none'
    >
      <rect
        x='8'
        y='8'
        width='484'
        height='300'
        rx='14'
        fill='#f8fafc'
        stroke='#cbd5e1'
        strokeWidth='1.5'
      />
      <circle cx='96' cy='96' r='34' fill='#dc2626' opacity='0.88' />
      <circle
        cx='96'
        cy='96'
        r='24'
        fill='none'
        stroke='#fef08a'
        strokeWidth='2'
      />
      <text
        x='290'
        y='86'
        textAnchor='middle'
        fill='#0f172a'
        fontSize='19'
        letterSpacing='4'
      >
        中华人民共和国
      </text>
      <text
        x='290'
        y='122'
        textAnchor='middle'
        fill='#0f172a'
        fontSize='24'
        fontWeight='500'
        letterSpacing='6'
      >
        居民身份证
      </text>
      <text x='64' y='224' fill='#475569' fontSize='13'>
        签发机关
      </text>
      <text x='152' y='224' fill='#0f172a' fontSize='14' fontWeight='500'>
        杭州市公安局西湖分局
      </text>
      <text x='64' y='262' fill='#475569' fontSize='13'>
        有效期限
      </text>
      <text
        x='152'
        y='262'
        fill='#0f172a'
        fontSize='14'
        fontFamily='Geist Mono, monospace'
      >
        2020.05.12 - 2040.05.12
      </text>
    </svg>
  )
}

/**
 * 业务原语 4：实名证照图片核验灯箱（ImageLightbox）
 * 基于 Radix Dialog Portal 全屏毛玻璃遮罩，支持滚轮/按钮 50%–200% 缩放、±90° 旋转纠偏、
 * 1:1 复位、键盘 ← / → 切换，内置高保真矢量证照渲染与 -18° 动态管理员防截屏水印。
 */
export function ImageLightbox({
  open,
  onOpenChange,
  items,
  initialIndex = 0,
  watermarkAdmin,
}: ImageLightboxProps) {
  const currentUser = useMockStore((s) => s.currentUser)
  const [index, setIndex] = React.useState(initialIndex)
  const [zoom, setZoom] = React.useState(100)
  const [rotation, setRotation] = React.useState(0)

  React.useEffect(() => {
    if (open) {
      setIndex(Math.min(Math.max(0, initialIndex), Math.max(0, items.length - 1)))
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
  const current = items[index] || items[0]
  const adminLabel = watermarkAdmin || currentUser.name || '林管理员'

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className='fixed inset-0 z-[55] bg-slate-950/78 backdrop-blur-md data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0' />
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
            <div className='flex items-center gap-3'>
              <DialogPrimitive.Title className='text-[15px] font-medium text-white'>
                {current.title}
              </DialogPrimitive.Title>
              <span className='rounded-full bg-white/12 px-2.5 py-0.5 font-mono text-xs text-white/80 tabular-nums'>
                {index + 1} / {items.length}
              </span>
            </div>

            <DialogPrimitive.Close
              aria-label='关闭证照灯箱'
              className='grid size-[38px] place-items-center rounded-full border border-white/14 bg-white/12 text-white transition-colors hover:bg-white/22'
            >
              <X className='size-4 stroke-[1.8]' />
            </DialogPrimitive.Close>
          </div>

          {/* 证照主舞台 */}
          <div className='relative z-[2] flex flex-1 items-center justify-center overflow-hidden px-16 py-4 max-sm:px-4'>
            {items.length > 1 && (
              <>
                <button
                  type='button'
                  onClick={() => stepIndex(-1)}
                  aria-label='上一张证照'
                  className='absolute start-6 top-1/2 z-[3] grid size-[38px] -translate-y-1/2 place-items-center rounded-full border border-white/14 bg-white/12 text-white transition-colors hover:bg-white/22'
                >
                  <ChevronLeft className='size-5' />
                </button>
                <button
                  type='button'
                  onClick={() => stepIndex(1)}
                  aria-label='下一张证照'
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
              className='relative overflow-hidden rounded-[12px] shadow-[0_28px_60px_rgba(0,0,0,0.55)] transition-transform duration-180'
            >
              <KycVectorDocument item={current} />

              {/* 斜向 -18° 动态防截屏审计水印 */}
              <div
                aria-hidden='true'
                className='pointer-events-none absolute inset-0 grid place-items-center select-none'
              >
                <div className='-rotate-[18deg] space-y-12 text-center text-[17px] font-medium tracking-[0.08em] text-slate-900/12'>
                  <div>星辰发 KYC 审计专用 · {adminLabel}</div>
                  <div>星辰发 KYC 审计专用 · {adminLabel}</div>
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
