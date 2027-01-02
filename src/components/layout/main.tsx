import { cn } from '@/lib/utils'

type MainProps = React.HTMLAttributes<HTMLElement> & {
  fixed?: boolean
  fluid?: boolean
  ref?: React.Ref<HTMLElement>
}

export function Main({ fixed, className, fluid, ...props }: MainProps) {
  return (
    <main
      id='content'
      tabIndex={-1}
      data-layout={fixed ? 'fixed' : 'auto'}
      className={cn(
        'gf-page-enter mx-auto flex w-full flex-1 flex-col gap-3.5 px-5 pt-4 pb-8 outline-none',
        !fluid && 'max-w-[var(--content-max)]',
        fixed && 'overflow-hidden',
        className
      )}
      {...props}
    />
  )
}
