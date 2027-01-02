import * as React from 'react'
import {
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  Plus,
  Search as SearchIcon,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { cn } from '@/lib/utils'
import { type SystemMenuNode, useMockStore } from '@/mocks/mock-db'
import { NumberStepper } from '@/components/biz'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface FlatMenuRow {
  node: SystemMenuNode
  depth: number
  hasChildren: boolean
}

function collectExpandableIds(list: SystemMenuNode[]): string[] {
  const out: string[] = []
  for (const n of list) {
    if (n.children && n.children.length > 0) {
      out.push(n.id)
      out.push(...collectExpandableIds(n.children))
    }
  }
  return out
}

export function MenusPermissionTree() {
  const menuTree = useMockStore((s) => s.menuTree)
  const upsertMenuNode = useMockStore((s) => s.upsertMenuNode)

  const allExpandable = React.useMemo(
    () => collectExpandableIds(menuTree),
    [menuTree]
  )
  const [expanded, setExpanded] = React.useState<Set<string>>(
    () => new Set(allExpandable)
  )
  const [query, setQuery] = React.useState('')

  // 新增菜单节点弹窗
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [nodeType, setNodeType] = React.useState<'1' | '2' | '3'>('3')
  const [parentId, setParentId] = React.useState<string>('m_102')
  const [title, setTitle] = React.useState('')
  const [routePath, setRoutePath] = React.useState('')
  const [permission, setPermission] = React.useState('')
  const [sort, setSort] = React.useState(10)

  const flatRows = React.useMemo(() => {
    const q = query.trim().toLowerCase()
    const matchesNode = (n: SystemMenuNode): boolean => {
      if (!q) return true
      const selfHit =
        n.title.toLowerCase().includes(q) ||
        (n.routePath || '').toLowerCase().includes(q) ||
        (n.permission || '').toLowerCase().includes(q)
      if (selfHit) return true
      return Boolean(n.children?.some(matchesNode))
    }

    const rows: FlatMenuRow[] = []
    const walk = (list: SystemMenuNode[], depth: number) => {
      for (const n of list) {
        if (!matchesNode(n)) continue
        const hasChildren = Boolean(n.children && n.children.length > 0)
        rows.push({ node: n, depth, hasChildren })
        if (hasChildren && (q || expanded.has(n.id))) {
          walk(n.children!, depth + 1)
        }
      }
    }
    walk(menuTree, 0)
    return rows
  }, [expanded, menuTree, query])

  const parentCandidates = React.useMemo(() => {
    const list: Array<{ id: string; label: string }> = []
    for (const dir of menuTree) {
      list.push({ id: dir.id, label: `[目录] ${dir.title}` })
      for (const menu of dir.children || []) {
        if (menu.type === 2) {
          list.push({ id: menu.id, label: `  └ [菜单] ${menu.title}` })
        }
      }
    }
    return list
  }, [menuTree])

  return (
    <>
      <TopBar section='权限与超管治理' title='菜单与权限树' />
      <Main>
        {/* 顶卡：即时过滤 + 全部展开/折叠 + 新建节点 */}
        <Card className='flex flex-row flex-wrap items-center justify-between gap-2.5 px-4 py-3'>
          <div className='relative flex w-[280px] items-center max-sm:w-full'>
            <SearchIcon className='pointer-events-none absolute start-2.5 size-3.5 text-[var(--foreground-muted)]' />
            <Input
              size='sm'
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder='搜索菜单名、路由或 system:*:* 权限码...'
              className='ps-8'
            />
          </div>

          <div className='flex flex-wrap items-center gap-2'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setExpanded(new Set(allExpandable))}
            >
              <ChevronsUpDown className='size-3.5' />
              全部展开
            </Button>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setExpanded(new Set())}
            >
              <ChevronsDownUp className='size-3.5' />
              全部折叠
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => setDialogOpen(true)}
            >
              <Plus className='size-3.5' />
              新增权限节点
            </Button>
          </div>
        </Card>

        {/* 三级树形权限表 */}
        <Card className='overflow-hidden p-0'>
          <Table>
            <TableHeader>
              <TableRow className='hover:bg-transparent'>
                <TableHead>菜单 / 权限节点层级</TableHead>
                <TableHead>节点类型</TableHead>
                <TableHead>前端路由路径</TableHead>
                <TableHead>RBAC 权限标识 (system:*:*)</TableHead>
                <TableHead className='text-end'>排序号</TableHead>
                <TableHead className='ps-6'>状态</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flatRows.map(({ node, depth, hasChildren }) => {
                const isOpen = Boolean(query.trim()) || expanded.has(node.id)
                return (
                  <TableRow key={node.id}>
                    <TableCell>
                      <div
                        style={{ paddingLeft: `${depth * 22}px` }}
                        className='flex items-center gap-1.5'
                      >
                        {hasChildren ? (
                          <button
                            type='button'
                            onClick={() =>
                              setExpanded((prev) => {
                                const next = new Set(prev)
                                if (next.has(node.id)) next.delete(node.id)
                                else next.add(node.id)
                                return next
                              })
                            }
                            className='inline-grid size-5 place-items-center rounded-[4px] text-[var(--foreground-tertiary)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                          >
                            {isOpen ? (
                              <ChevronDown className='size-3.5' />
                            ) : (
                              <ChevronRight className='size-3.5' />
                            )}
                          </button>
                        ) : (
                          <span className='inline-block w-5' />
                        )}
                        <span
                          className={cn(
                            node.type === 1
                              ? 'font-medium text-[var(--foreground-strong)]'
                              : node.type === 2
                                ? 'text-foreground'
                                : 'text-[13px] text-[var(--foreground-secondary)]'
                          )}
                        >
                          {node.title}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {node.type === 1 ? (
                        <Badge variant='primary'>目录 (type=1)</Badge>
                      ) : node.type === 2 ? (
                        <Badge variant='info'>菜单 (type=2)</Badge>
                      ) : (
                        <Badge variant='neutral'>按钮 (type=3)</Badge>
                      )}
                    </TableCell>
                    <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                      {node.routePath || '—'}
                    </TableCell>
                    <TableCell>
                      {node.permission ? (
                        <code className='rounded-[4px] border border-[var(--row-border)] bg-[var(--surface-muted)] px-1.5 py-0.5 font-mono text-xs text-primary'>
                          {node.permission}
                        </code>
                      ) : (
                        <span className='text-xs text-[var(--foreground-muted)]'>
                          —
                        </span>
                      )}
                    </TableCell>
                    <TableCell className='text-end font-mono text-xs tabular-nums'>
                      {node.sort}
                    </TableCell>
                    <TableCell className='ps-6'>
                      <StatusBadge tone='success' label='启用' />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </Card>
      </Main>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新增菜单或按钮权限节点</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>节点层级类型</Label>
              <Select
                value={nodeType}
                onValueChange={(v) => setNodeType(v as '1' | '2' | '3')}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='1'>一级目录 (type=1)</SelectItem>
                  <SelectItem value='2'>二级页面菜单 (type=2)</SelectItem>
                  <SelectItem value='3'>三级按钮权限点 (type=3)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {nodeType !== '1' && (
              <div className='space-y-1.5'>
                <Label className='text-xs'>上级父节点</Label>
                <Select value={parentId} onValueChange={setParentId}>
                  <SelectTrigger className='w-full'>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {parentCandidates.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className='space-y-1.5'>
              <Label className='text-xs'>显示名称</Label>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder='例如：导出客户台账'
              />
            </div>

            {nodeType !== '3' ? (
              <div className='space-y-1.5'>
                <Label className='text-xs'>路由路径</Label>
                <Input
                  value={routePath}
                  onChange={(e) => setRoutePath(e.target.value)}
                  placeholder='例如：/business/coupons'
                  className='font-mono'
                />
              </div>
            ) : (
              <div className='space-y-1.5'>
                <Label className='text-xs'>权限标识 (system:*:*)</Label>
                <Input
                  value={permission}
                  onChange={(e) => setPermission(e.target.value)}
                  placeholder='例如：system:user:export'
                  className='font-mono'
                />
              </div>
            )}

            <div className='flex items-center justify-between'>
              <Label className='text-xs'>同级排序号</Label>
              <NumberStepper
                size='sm'
                value={sort}
                min={1}
                max={999}
                onChange={setSort}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setDialogOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                if (!title.trim()) return
                const typeNum = Number(nodeType) as 1 | 2 | 3
                upsertMenuNode({
                  parentId: typeNum === 1 ? null : parentId,
                  title: title.trim(),
                  type: typeNum,
                  routePath: typeNum !== 3 ? routePath.trim() : undefined,
                  permission: typeNum === 3 ? permission.trim() : undefined,
                  sort,
                })
                if (typeNum !== 1) {
                  setExpanded((prev) => new Set([...prev, parentId]))
                }
                setDialogOpen(false)
                setTitle('')
                appMessage.success('新菜单/权限节点已挂载至权限树')
              }}
            >
              保存节点
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
