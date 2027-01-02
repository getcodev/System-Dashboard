import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useTheme } from '@/context/theme-provider'

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()
  const sonnerTheme = resolvedTheme as ToasterProps['theme']

  return (
    <>
      {/* 默认全局 Message 通道（顶部居中 top: 18px，默认垂直平铺队列间距 10px） */}
      <Sonner
        theme={sonnerTheme}
        position='top-center'
        expand={true}
        gap={10}
        visibleToasts={5}
        offset={{ top: 18 }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'flex w-auto justify-center pointer-events-auto',
          },
        }}
        {...props}
      />

      {/* 可选 stack: true 视差层叠展开 Message 通道（鼠标悬停扇形展开并暂停倒计时） */}
      <Sonner
        id='message-stack'
        theme={sonnerTheme}
        position='top-center'
        expand={false}
        gap={9}
        visibleToasts={5}
        offset={{ top: 18 }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'flex w-auto justify-center pointer-events-auto',
          },
        }}
      />

      {/* 右上角 Notification 通知卡片通道（top: 68px, right: 20px，定宽 364px 视差叠放） */}
      <Sonner
        id='notify'
        theme={sonnerTheme}
        position='top-right'
        expand={false}
        gap={10}
        visibleToasts={5}
        offset={{ top: 68, right: 20 }}
        toastOptions={{
          unstyled: true,
          classNames: {
            toast: 'w-[364px] pointer-events-auto',
          },
        }}
      />
    </>
  )
}

export { Toaster }
