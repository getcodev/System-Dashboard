import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { Laptop, Moon, RotateCcw, Sun } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { appMessage } from '@/lib/feedback'
import { useMockStore } from '@/mocks/mock-db'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { ScrollArea } from '@/components/ui/scroll-area'
import { sidebarData } from './layout/data/sidebar-data'

export function CommandMenu() {
  const navigate = useNavigate()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const resetAllMockData = useMockStore((s) => s.resetAllMockData)

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='输入模块名称快速跳转或执行全局命令...' />
      <CommandList>
        <ScrollArea type='hover' className='h-80 pe-1'>
          <CommandEmpty>未找到匹配的模块或命令</CommandEmpty>
          {sidebarData.navGroups.map((group) => (
            <CommandGroup key={group.title} heading={group.title}>
              {group.items.map((navItem, i) => {
                if (!navItem.url) return null
                const Icon = navItem.icon
                return (
                  <CommandItem
                    key={`${navItem.url}-${i}`}
                    value={`${group.title} ${navItem.title}`}
                    onSelect={() => {
                      runCommand(() => navigate({ to: navItem.url }))
                    }}
                  >
                    {Icon && <Icon className='size-4 text-[var(--foreground-tertiary)]' />}
                    <span>{navItem.title}</span>
                    <span className='ms-auto text-xs text-[var(--foreground-muted)]'>
                      {group.title}
                    </span>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          ))}
          <CommandSeparator />
          <CommandGroup heading='外观与演示数据'>
            <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
              <Sun className='size-4' />
              <span>切换为浅色主题</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
              <Moon className='size-4' />
              <span>切换为暗色主题</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => setTheme('system'))}>
              <Laptop className='size-4' />
              <span>跟随系统外观</span>
            </CommandItem>
            <CommandItem
              onSelect={() =>
                runCommand(() => {
                  resetAllMockData()
                  appMessage.success('已重置全部仿真业务数据')
                })
              }
            >
              <RotateCcw className='size-4' />
              <span>重置仿真业务数据</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
