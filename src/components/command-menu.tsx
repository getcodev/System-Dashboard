import React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { BookOpen, CornerDownRight, Laptop, Moon, RotateCcw, Sun } from 'lucide-react'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { appMessage } from '@/lib/feedback'
import {
  authAdminService,
  checkAdminPermission,
  useAdminSession,
} from '@/services/admin'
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
  const session = useAdminSession()

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <CommandInput placeholder='输入一级菜单或子面板名称（如“热点雷达”“角色”“标题指令”“只读菜单”）直达...' />
      <CommandList>
        <ScrollArea type='hover' className='h-80 pe-1'>
          <CommandEmpty>未找到匹配的菜单、子面板或命令</CommandEmpty>
          {sidebarData.navGroups.map((group) => {
            const visibleLinks = group.items.filter(
              (navItem) =>
                !('items' in navItem && navItem.items) &&
                checkAdminPermission(session, navItem.permissions)
            )
            if (visibleLinks.length === 0) return null

            return (
              <CommandGroup key={group.title} heading={group.title}>
                {visibleLinks.flatMap((navItem) => {
                  if ('items' in navItem && navItem.items) return []
                  const Icon = navItem.icon
                  const entries: React.ReactNode[] = [
                    <CommandItem
                      key={`top-${navItem.url}`}
                      value={`${group.title} ${navItem.title} ${navItem.url}`}
                      onSelect={() => {
                        runCommand(() => navigate({ to: navItem.url as never }))
                      }}
                    >
                      {Icon && (
                        <Icon className='size-4 text-[var(--foreground-tertiary)]' />
                      )}
                      <span>{navItem.title}</span>
                      <span className='ms-auto text-xs text-[var(--foreground-muted)]'>
                        {group.title}
                      </span>
                    </CommandItem>,
                  ]

                  if (navItem.subTabs) {
                    for (const sub of navItem.subTabs) {
                      if (!checkAdminPermission(session, sub.permissions)) {
                        continue
                      }
                      entries.push(
                        <CommandItem
                          key={`sub-${navItem.url}-${sub.tab}`}
                          value={`${group.title} ${navItem.title} ${sub.title} ${sub.tab} ${sub.keywords || ''}`}
                          onSelect={() => {
                            runCommand(() =>
                              navigate({
                                to: navItem.url as never,
                                search: { tab: sub.tab } as never,
                              })
                            )
                          }}
                        >
                          <CornerDownRight className='ms-2 size-3.5 text-[var(--foreground-muted)]' />
                          <span>{sub.title}</span>
                          <span className='ms-auto text-xs text-[var(--foreground-muted)]'>
                            {navItem.title}
                          </span>
                        </CommandItem>
                      )
                    }
                  }
                  return entries
                })}
              </CommandGroup>
            )
          })}

          <CommandSeparator />
          <CommandGroup heading='外观规范与仿真控制'>
            <CommandItem
              value='量化令牌与组件规范 画廊 design-system ToggleGroup HoverCard'
              onSelect={() =>
                runCommand(() => navigate({ to: '/design-system' }))
              }
            >
              <BookOpen className='size-4' />
              <span>打开 UI 设计令牌与组件规范画廊</span>
            </CommandItem>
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
                  authAdminService.resetSimulationData()
                  appMessage.success('已重置全量业务仿真数据')
                })
              }
            >
              <RotateCcw className='size-4' />
              <span>重置全量业务仿真数据</span>
            </CommandItem>
          </CommandGroup>
        </ScrollArea>
      </CommandList>
    </CommandDialog>
  )
}
