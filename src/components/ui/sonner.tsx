import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from 'lucide-react'
import { Toaster as Sonner, type ToasterProps } from 'sonner'
import { useTheme } from '@/context/theme-provider'

const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useTheme()

  return (
    <Sonner
      theme={resolvedTheme as ToasterProps['theme']}
      position='top-right'
      closeButton
      className='toaster group'
      icons={{
        success: (
          <CircleCheckIcon className='size-4 text-[var(--success-fg)]' />
        ),
        info: <InfoIcon className='size-4 text-primary' />,
        warning: (
          <TriangleAlertIcon className='size-4 text-[var(--warning-fg)]' />
        ),
        error: <OctagonXIcon className='size-4 text-[var(--danger-fg)]' />,
        loading: <Loader2Icon className='size-4 animate-spin text-primary' />,
      }}
      toastOptions={{
        classNames: {
          toast:
            'font-sans rounded-[10px] border border-[var(--surface-border)] bg-[var(--overlay)] text-foreground shadow-[var(--shadow-message)]',
          title: 'text-[13px] leading-[20px] font-medium text-foreground',
          description:
            'text-xs leading-[18px] font-normal text-[var(--foreground-tertiary)]',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--overlay)',
          '--normal-text': 'var(--foreground)',
          '--normal-border': 'var(--surface-border)',
          '--border-radius': '10px',
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
