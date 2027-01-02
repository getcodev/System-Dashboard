import * as React from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Checkbox } from '@/components/ui/checkbox'

export interface PermissionNode {
  id: string
  label: string
  code?: string
  children?: PermissionNode[]
}

export const DEFAULT_RBAC_PERMISSION_TREE: PermissionNode[] = [
  {
    id: 'mod_users',
    label: '终端客户与会员账本',
    children: [
      {
        id: 'page_users',
        label: '终端客户管理',
        children: [
          { id: 'system:user:list', label: '客户列表查询', code: 'system:user:list' },
          { id: 'system:user:create', label: '新建与编辑客户', code: 'system:user:create' },
          { id: 'system:membership:update', label: '套餐开通与独立权益微调', code: 'system:membership:update' },
          { id: 'system:credits:adjust', label: '算力账本手工调账', code: 'system:credits:adjust' },
          { id: 'system:user:impersonate', label: '客户一键免密代登', code: 'system:user:impersonate' },
          { id: 'system:user:delete', label: '零流水客户清退', code: 'system:user:delete' },
        ],
      },
      {
        id: 'page_approvals',
        label: '实名认证审核',
        children: [
          { id: 'system:authentication:list', label: '查看实名认证', code: 'system:authentication:list' },
          { id: 'system:authentication:review', label: '通过/驳回实名申请', code: 'system:authentication:review' },
          { id: 'system:authentication:return', label: '实名退回重提', code: 'system:authentication:return' },
        ],
      },
    ],
  },
  {
    id: 'mod_commercial',
    label: '商业化产品与插件中心',
    children: [
      {
        id: 'page_products',
        label: '产品与套餐编排',
        children: [
          { id: 'system:product:list', label: '查看产品与套餐', code: 'system:product:list' },
          { id: 'system:product:update', label: '编辑套餐定价与配额', code: 'system:product:update' },
          { id: 'system:product:delete', label: '删除无在用客户产品', code: 'system:product:delete' },
        ],
      },
      {
        id: 'page_plugins',
        label: '技能插件与热点雷达',
        children: [
          { id: 'system:plugins:manage', label: '插件目录与 Agent 配置', code: 'system:plugins:manage' },
          { id: 'system:plugins:grant', label: '租户手工授权与吊销', code: 'system:plugins:grant' },
          { id: 'system:hot-topics:crawl', label: '热点采集源管理与抓榜', code: 'system:hot-topics:crawl' },
        ],
      },
    ],
  },
  {
    id: 'mod_ops_ai',
    label: '任务监控、统计与系统资源',
    children: [
      {
        id: 'page_tasks',
        label: '跨渠道文章任务与统计',
        children: [
          { id: 'system:article-tasks:list', label: '查看自媒体/网站批次与账号', code: 'system:article-tasks:list' },
          { id: 'system:article-tasks:control', label: '暂停/终止任务与异常重放', code: 'system:article-tasks:control' },
          { id: 'system:operations:article-stats', label: '发文与模型成本报表', code: 'system:operations:article-stats' },
        ],
      },
      {
        id: 'page_sys_res',
        label: '大模型池、词库指令与存储',
        children: [
          { id: 'system:platform-model:manage', label: '大模型通道池与汇率编排', code: 'system:platform-model:manage' },
          { id: 'system:article-template:manage', label: '行业词库与标题/正文指令', code: 'system:article-template:manage' },
          { id: 'system:platform-storage:manage', label: '全局对象存储配置', code: 'system:platform-storage:manage' },
          { id: 'system:credits:list', label: '全局算力流水账本审计', code: 'system:credits:list' },
        ],
      },
    ],
  },
  {
    id: 'mod_iam',
    label: '超管权限与安全治理',
    children: [
      {
        id: 'page_iam_core',
        label: '管理员、角色、菜单与 CMS',
        children: [
          { id: 'system:admin:update', label: '管理员维护与个体权限覆盖', code: 'system:admin:update' },
          { id: 'system:role:assign', label: '角色管理与权限矩阵分配', code: 'system:role:assign' },
          { id: 'system:menu:update', label: '菜单与权限节点维护', code: 'system:menu:update' },
          { id: 'system:cms-adapter:upload', label: 'CMS 适配器包上传与上下架', code: 'system:cms-adapter:upload' },
          { id: 'system:operation-log:detail', label: '安全审计日志与报文检视', code: 'system:operation-log:detail' },
        ],
      },
    ],
  },
]

function collectLeafIds(node: PermissionNode): string[] {
  if (!node.children || node.children.length === 0) {
    return [node.id]
  }
  return node.children.flatMap(collectLeafIds)
}

export interface PermissionTreeProps {
  nodes?: PermissionNode[]
  value: string[]
  onChange: (nextIds: string[]) => void
  baselineIds?: Set<string>
  readOnly?: boolean
  className?: string
}

/**
 * 业务原语 3：RBAC 三级级联权限树与个体差异矩阵（PermissionTree）
 * 模块 → 页面 → 按钮权限三级级联勾选（原生 Radix Checkbox indeterminate 半选态）；
 * 传入 baselineIds 时实时对比并渲染 +特批（绿）与 -禁用（琥珀）个体覆盖徽标。
 */
export function PermissionTree({
  nodes = DEFAULT_RBAC_PERMISSION_TREE,
  value,
  onChange,
  baselineIds,
  readOnly = false,
  className,
}: PermissionTreeProps) {
  const selectedSet = React.useMemo(() => new Set(value), [value])
  const [collapsedMods, setCollapsedMods] = React.useState<
    Record<string, boolean>
  >({})

  const allLeaves = React.useMemo(
    () => nodes.flatMap(collectLeafIds),
    [nodes]
  )

  const toggleLeaves = (leafIds: string[], shouldSelect: boolean) => {
    if (readOnly) return
    const next = new Set(selectedSet)
    for (const id of leafIds) {
      if (shouldSelect) next.add(id)
      else next.delete(id)
    }
    onChange(Array.from(next))
  }

  const getCheckState = (
    leafIds: string[]
  ): boolean | 'indeterminate' => {
    const hit = leafIds.filter((id) => selectedSet.has(id)).length
    if (hit === 0) return false
    if (hit === leafIds.length) return true
    return 'indeterminate'
  }

  const diffStats = React.useMemo(() => {
    if (!baselineIds) return null
    let granted = 0
    let revoked = 0
    for (const id of allLeaves) {
      const has = selectedSet.has(id)
      const base = baselineIds.has(id)
      if (has && !base) granted += 1
      if (!has && base) revoked += 1
    }
    return { granted, revoked }
  }, [allLeaves, baselineIds, selectedSet])

  return (
    <div className={cn('space-y-2.5', className)}>
      <div className='overflow-hidden rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface)]'>
        {nodes.map((mod) => {
          const modLeaves = collectLeafIds(mod)
          const modState = getCheckState(modLeaves)
          const modSelectedCount = modLeaves.filter((id) =>
            selectedSet.has(id)
          ).length
          const isCollapsed = Boolean(collapsedMods[mod.id])

          // Normalized 2-level or 3-level support
          const hasPageLevel = Boolean(
            mod.children?.some((c) => c.children && c.children.length > 0)
          )

          return (
            <div
              key={mod.id}
              className='border-b border-[var(--row-border)] last:border-b-0'
            >
              {/* 一级模块头 */}
              <div className='flex items-center justify-between gap-2 bg-[var(--surface-muted)] px-3.5 py-2.5'>
                <div className='flex min-w-0 items-center gap-2'>
                  <button
                    type='button'
                    onClick={() =>
                      setCollapsedMods((p) => ({
                        ...p,
                        [mod.id]: !p[mod.id],
                      }))
                    }
                    aria-label={isCollapsed ? '展开模块' : '折叠模块'}
                    className='inline-grid size-5 place-items-center rounded-[4px] text-[var(--foreground-tertiary)] hover:bg-[var(--surface-hover)] hover:text-foreground'
                  >
                    {isCollapsed ? (
                      <ChevronRight className='size-3.5' />
                    ) : (
                      <ChevronDown className='size-3.5' />
                    )}
                  </button>
                  <label className='inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-[var(--foreground-strong)] select-none'>
                    <Checkbox
                      checked={modState}
                      disabled={readOnly}
                      onCheckedChange={(checked) =>
                        toggleLeaves(modLeaves, checked === true)
                      }
                    />
                    <span>{mod.label}</span>
                  </label>
                </div>

                <span className='font-mono text-xs text-[var(--foreground-tertiary)] tabular-nums'>
                  {modSelectedCount} / {modLeaves.length}
                </span>
              </div>

              {/* 二级页面 + 三级按钮节点 */}
              {!isCollapsed && mod.children && (
                <div className='divide-y divide-[var(--row-border)] bg-[var(--surface)]'>
                  {hasPageLevel ? (
                    mod.children.map((page) => {
                      const pageLeaves = collectLeafIds(page)
                      const pageState = getCheckState(pageLeaves)
                      return (
                        <div key={page.id} className='px-3.5 py-2.5 ps-8'>
                          <div className='mb-2 flex items-center justify-between'>
                            <label className='inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-foreground select-none'>
                              <Checkbox
                                checked={pageState}
                                disabled={readOnly}
                                onCheckedChange={(checked) =>
                                  toggleLeaves(pageLeaves, checked === true)
                                }
                              />
                              <span>{page.label}</span>
                            </label>
                          </div>

                          <div className='grid grid-cols-1 gap-x-3 gap-y-2 ps-6 sm:grid-cols-2 lg:grid-cols-3'>
                            {(page.children || []).map((leaf) => {
                              const checked = selectedSet.has(leaf.id)
                              const inBase = baselineIds?.has(leaf.id)
                              const isGrant =
                                baselineIds && checked && !inBase
                              const isRevoke =
                                baselineIds && !checked && inBase

                              return (
                                <label
                                  key={leaf.id}
                                  className='inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--foreground-secondary)] select-none hover:text-foreground'
                                >
                                  <Checkbox
                                    checked={checked}
                                    disabled={readOnly}
                                    onCheckedChange={(v) =>
                                      toggleLeaves([leaf.id], v === true)
                                    }
                                  />
                                  <span className='truncate' title={leaf.code || leaf.id}>
                                    {leaf.label}
                                  </span>
                                  {isGrant && (
                                    <span className='inline-flex h-[18px] shrink-0 items-center rounded-[4px] bg-[var(--success-bg)] px-1.5 font-mono text-[11px] text-[var(--success-fg)]'>
                                      +特批
                                    </span>
                                  )}
                                  {isRevoke && (
                                    <span className='inline-flex h-[18px] shrink-0 items-center rounded-[4px] bg-[var(--warning-bg)] px-1.5 font-mono text-[11px] text-[var(--warning-fg)]'>
                                      -禁用
                                    </span>
                                  )}
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      )
                    })
                  ) : (
                    <div className='grid grid-cols-1 gap-x-3 gap-y-2 px-3.5 py-3 ps-8 sm:grid-cols-2'>
                      {mod.children.map((leaf) => {
                        const checked = selectedSet.has(leaf.id)
                        const inBase = baselineIds?.has(leaf.id)
                        const isGrant = baselineIds && checked && !inBase
                        const isRevoke = baselineIds && !checked && inBase
                        return (
                          <label
                            key={leaf.id}
                            className='inline-flex cursor-pointer items-center gap-2 text-[13px] text-[var(--foreground-secondary)] select-none hover:text-foreground'
                          >
                            <Checkbox
                              checked={checked}
                              disabled={readOnly}
                              onCheckedChange={(v) =>
                                toggleLeaves([leaf.id], v === true)
                              }
                            />
                            <span className='truncate'>{leaf.label}</span>
                            {isGrant && (
                              <span className='inline-flex h-[18px] shrink-0 items-center rounded-[4px] bg-[var(--success-bg)] px-1.5 font-mono text-[11px] text-[var(--success-fg)]'>
                                +特批
                              </span>
                            )}
                            {isRevoke && (
                              <span className='inline-flex h-[18px] shrink-0 items-center rounded-[4px] bg-[var(--warning-bg)] px-1.5 font-mono text-[11px] text-[var(--warning-fg)]'>
                                -禁用
                              </span>
                            )}
                          </label>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* 底部汇总统计条 */}
      <div className='flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--foreground-tertiary)]'>
        <span className='tabular-nums'>
          已勾选 <b className='font-mono font-medium text-foreground'>{selectedSet.size}</b> /{' '}
          <span className='font-mono'>{allLeaves.length}</span> 项叶子权限节点
        </span>

        {diffStats && (
          <div className='flex items-center gap-2 tabular-nums'>
            <span>相对基线角色差异：</span>
            <span className='rounded-[4px] bg-[var(--success-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--success-fg)]'>
              +特批 {diffStats.granted} 项
            </span>
            <span className='rounded-[4px] bg-[var(--warning-bg)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--warning-fg)]'>
              -禁用 {diffStats.revoked} 项
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
