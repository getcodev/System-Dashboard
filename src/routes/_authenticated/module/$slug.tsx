import { useMemo, useState } from 'react'
import { createFileRoute, Link } from '@tanstack/react-router'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type ColumnVisibilityState,
  type PaginationState,
  type SortingState,
  useTable,
} from '@tanstack/react-table'
import { Plus, SlidersHorizontal } from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'
import {
  DataTableColumnHeader,
  type DataTableFeatures,
  dataTableFeatures,
  DataTableFilterCard,
  DataTablePanel,
} from '@/components/data-table'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge, StatusBadge, type StatusTone } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

interface ModuleRow {
  id: string
  primary: string
  secondary: string
  col3: string
  col4: string
  numericCol: string
  statusTone: StatusTone
  statusText: string
  platformCode?: string
  detailNote: string
}

interface ModuleConfig {
  section: string
  title: string
  primaryAction?: string
  entityLabel: string
  headers: [string, string, string, string, string]
  rows: ModuleRow[]
}

const MODULE_REGISTRY: Record<string, ModuleConfig> = {
  products: {
    section: '业务与运营',
    title: '产品与套餐体系',
    primaryAction: '新建商业套餐',
    entityLabel: '个套餐规格',
    headers: ['套餐名称 / 编码', '销售定价', '站点与自媒体配额', '配套初始算力', '售卖状态'],
    rows: [
      {
        id: 'PLAN-FLAGSHIP',
        primary: '旗舰版',
        secondary: 'flagship · 星辰发全渠道云',
        col3: '¥6,980 / 12个月',
        col4: '20 站 · 50 自媒体号',
        numericCol: '500,000 点',
        statusTone: 'success',
        statusText: '主力在售',
        detailNote: '开放全部 14 大自媒体平台矩阵授权，支持私有大模型密钥与自有 OSS 存储桶。',
      },
      {
        id: 'PLAN-PRO',
        primary: '专业版',
        secondary: 'pro · 星辰发全渠道云',
        col3: '¥2,980 / 12个月',
        col4: '8 站 · 20 自媒体号',
        numericCol: '180,000 点',
        statusTone: 'success',
        statusText: '主力在售',
        detailNote: '面向成长型制造业与企服机构，开放 Web 云端直发与桌面端矩阵发布器。',
      },
      {
        id: 'PLAN-BASIC',
        primary: '基础版',
        secondary: 'basic · 星辰发官网引擎',
        col3: '¥1,280 / 12个月',
        col4: '3 站 · 8 自媒体号',
        numericCol: '60,000 点',
        statusTone: 'success',
        statusText: '在售',
        detailNote: '聚焦企业官网 CMS 持续内容获客与基础图文自媒体同步。',
      },
      {
        id: 'PLAN-TRIAL',
        primary: '试用版',
        secondary: 'trial · 7天转化引导计划',
        col3: '¥0 / 7天',
        col4: '1 站 · 3 自媒体号',
        numericCol: '2,000 点',
        statusTone: 'warning',
        statusText: '限流开放',
        detailNote: '新开户默认体验包，受控限频防止公网批量羊毛调用。',
      },
    ],
  },
  tasks: {
    section: '业务与运营',
    title: '自媒体发布任务',
    entityLabel: '笔分发任务',
    headers: ['目标平台 / 文章标题', '归属客户', '执行器设备租约', '耗用算力', '执行状态'],
    rows: [
      {
        id: 'SM-99241',
        primary: '冬季精密设备维保与五轴选型指南',
        secondary: '百家号 · 图文直发',
        platformCode: 'baijiahao',
        col3: '恒泰精密 (C20240)',
        col4: 'WIN-DESKTOP-8F2A · v1.8.4',
        numericCol: '120 点',
        statusTone: 'success',
        statusText: '已发布回执',
        detailNote: '平台返回远端文章 ID #182049182401，正文 3 张 OSS 高清插图转存成功。',
      },
      {
        id: 'SM-99240',
        primary: '敏感肌屏障修护成分合规解析',
        secondary: '微信公众号 · 草稿同步并群发',
        platformCode: 'wechat_mp',
        col3: '广州南方美业 (C20268)',
        col4: 'MAC-STUDIO-31C0 · v1.8.4',
        numericCol: '86 点',
        statusTone: 'success',
        statusText: '已发布回执',
        detailNote: '公众号富文本样式内联编译完成，封面图裁剪通过微信素材接口校验。',
      },
      {
        id: 'SM-99239',
        primary: '企业股权激励税务合规实务清单',
        secondary: '小红书专业号 · 图文笔记',
        platformCode: 'xiaohongshu',
        col3: '南京紫金企服 (C20317)',
        col4: 'WIN-CLIENT-77A1 · v1.8.3',
        numericCol: '95 点',
        statusTone: 'warning',
        statusText: 'Cookie 待续签',
        detailNote: '小红书登录态过期，桌面端已自动挂起任务并向客户工作台推送重连提醒。',
      },
      {
        id: 'SM-99238',
        primary: '工商业分布式储能并网验收流程',
        secondary: '知乎专栏 · 深度长文',
        platformCode: 'zhihu',
        col3: '杭州云帆科技 (C20240)',
        col4: 'WIN-OFFICE-04D9 · v1.8.4',
        numericCol: '110 点',
        statusTone: 'success',
        statusText: '已发布回执',
        detailNote: '自动注入行业对比表格与目录锚点，耗时 9.6 秒。',
      },
    ],
  },
  sites: {
    section: '业务与运营',
    title: '网站发布批次',
    entityLabel: '个站点批次',
    headers: ['批次标题 / 目标栏目', '目标站点域名', 'CMS 适配器', '批次篇数', '批次状态'],
    rows: [
      {
        id: 'WEB-4081',
        primary: '精密车铣复合加工工艺专栏连发',
        secondary: '栏目：技术支持 / 行业资讯',
        col3: 'https://www.hengtaimfg.cn',
        col4: 'PBootCMS REST v2',
        numericCol: '20 / 20 篇',
        statusTone: 'success',
        statusText: '全部入库',
        detailNote: '内置 SSRF 私网地址拦截校验通过，自动注入 canonical 与 description。',
      },
      {
        id: 'WEB-4080',
        primary: '光伏工商业储能并网技术问答',
        secondary: '栏目：解决方案',
        col3: 'https://www.yunfantech.cn',
        col4: 'WordPress App Password',
        numericCol: '15 / 15 篇',
        statusTone: 'success',
        statusText: '全部入库',
        detailNote: '分类目录与 Tag 标签自动映射成功，平均单篇写入延迟 320ms。',
      },
      {
        id: 'WEB-4079',
        primary: '数字化口腔种植术后科普批次',
        secondary: '栏目：健康百科',
        col3: 'https://www.guanggumed.cn',
        col4: 'EyouCMS 签名接口',
        numericCol: '8 / 10 篇',
        statusTone: 'warning',
        statusText: '退避重试中',
        detailNote: '源站虚拟主机瞬时并发限流，队列已按指数退避策略排入第 2 次重试。',
      },
    ],
  },
  ledger: {
    section: '业务与运营',
    title: '算力流水账本',
    entityLabel: '笔幂等流水',
    headers: ['幂等流水号 (Idempotency Key)', '归属企业客户', '账本事件类型', '算力变动 (点)', '结算状态'],
    rows: [
      {
        id: 'LDG-901',
        primary: 'idem_art_20270102_99241_settle',
        secondary: '关联任务 #SM-99241 · DeepSeek-V3 (2,140 tok)',
        col3: '杭州云帆科技 (C20240)',
        col4: '生成完成实扣',
        numericCol: '-120',
        statusTone: 'success',
        statusText: '行锁已落库',
        detailNote: '服务端事务行锁权威计算 Token 实扣 120 点，严禁采信客户端上报数值。',
      },
      {
        id: 'LDG-902',
        primary: 'idem_admin_grant_20270102_8810',
        secondary: '操作人：林管理员 · 签约赠送',
        col3: '深圳星河传媒 (C20247)',
        col4: '管理员手工调增',
        numericCol: '+50,000',
        statusTone: 'success',
        statusText: '人工入账',
        detailNote: '年度商业合同签约赠送算力包入账，审计回执已永久归档。',
      },
      {
        id: 'LDG-903',
        primary: 'idem_art_20270102_99217_refund',
        secondary: '关联任务 #SM-99217 · 上游超时回滚',
        col3: '成都锦城食品 (C20254)',
        col4: '异常全额解冻退回',
        numericCol: '0 (退冻 90)',
        statusTone: 'warning',
        statusText: '幂等已冲正',
        detailNote: '上游通道触发熔断未产出有效正文，预冻结算力已原子回滚。',
      },
    ],
  },
  settings: {
    section: '系统与安全',
    title: '系统设置编排',
    entityLabel: '项全局配置组',
    headers: ['配置域名称 / 键名', '当前生效策略', '作用域', '最近修订版本', '生效状态'],
    rows: [
      {
        id: 'CFG-PROMPT',
        primary: '行业提示词与动态占位符模板',
        secondary: 'system.prompt.templates · 含保留占位符 {地址}',
        col3: '8 大行业基准 · 广告法极限词强清洗',
        col4: '全端生成引擎',
        numericCol: 'v2027.01',
        statusTone: 'success',
        statusText: '在线生效',
        detailNote: '统一维护 {年份}{地区}{核心词}{企业简称}{地址} 变量编译与合规过滤护栏。',
      },
      {
        id: 'CFG-OSS',
        primary: '全局对象存储与 CDN 边缘分发',
        secondary: 'system.storage.aliyun_oss · HTTPS 强制签发',
        col3: 'oss-cn-hangzhou · getfa-prod-assets',
        col4: '素材中心与正文配图',
        numericCol: '15 MB 上限',
        statusTone: 'success',
        statusText: '探针 26ms',
        detailNote: '支持阿里云 OSS / 腾讯云 COS / S3 兼容协议无缝切换。',
      },
      {
        id: 'CFG-GATE',
        primary: '双域 JWT 隔离与写路由门禁策略',
        secondary: 'system.security.realm_isolation',
        col3: 'Admin / Client 独立签名密钥 + SSRF 拦截',
        col4: '全量 /api 写接口',
        numericCol: '100% 覆盖',
        statusTone: 'success',
        statusText: '强门禁开启',
        detailNote: '通过 verify_gate_coverage 静态校验，代登一次性票据严格限制 30s TTL。',
      },
    ],
  },
  rbac: {
    section: '系统与安全',
    title: '管理员与角色矩阵',
    primaryAction: '新增后台管理员',
    entityLabel: '位后台管理员',
    headers: ['管理员姓名 / 账号', '所属权限角色', '负责治理域', '最近登录 IP', '账号状态'],
    rows: [
      {
        id: 'ADM-01',
        primary: '林管理员 (admin@getfa.cn)',
        secondary: 'Realm: admin · TOTP 双因素已绑定',
        col3: '平台超级管理员',
        col4: '全量系统设置、通道密钥与财务终审',
        numericCol: '115.236.182.42',
        statusTone: 'success',
        statusText: '当前在线',
        detailNote: '拥有总管理后台全部菜单与高危变更操作权限。',
      },
      {
        id: 'ADM-02',
        primary: '陈审计 (audit@getfa.cn)',
        secondary: 'Realm: admin · TOTP 双因素已绑定',
        col3: '财务风控审计员',
        col4: '实名核验、算力调账复核与流水对账导出',
        numericCol: '10.16.0.38',
        statusTone: 'success',
        statusText: '正常',
        detailNote: '仅开放客户与账本审计域，不可查看大模型 API 原始密钥。',
      },
      {
        id: 'ADM-03',
        primary: '周运维 (sre@getfa.cn)',
        secondary: 'Realm: admin · TOTP 双因素已绑定',
        col3: '基础设施运维',
        col4: '大模型通道池权重、CMS 适配器与网关监控',
        numericCol: '10.16.0.45',
        statusTone: 'success',
        statusText: '正常',
        detailNote: '负责上游模型通道容灾巡检与存储桶连通性维护。',
      },
    ],
  },
}

// Legacy slug aliases mapping
const SLUG_ALIAS: Record<string, string> = {
  'self-media-tasks': 'tasks',
  'website-tasks': 'sites',
  'credit-ledger': 'ledger',
}

function ModuleArchetypePage() {
  const { slug } = Route.useParams()
  const resolvedSlug = SLUG_ALIAS[slug] || slug
  const config = MODULE_REGISTRY[resolvedSlug] ?? MODULE_REGISTRY.products!

  const [selectedRow, setSelectedRow] = useState<ModuleRow | null>(null)
  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] =
    useState<ColumnVisibilityState>({})
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const columns = useMemo<ColumnDef<DataTableFeatures, ModuleRow>[]>(
    () => [
      {
        accessorKey: 'primary',
        header: () => <span>{config.headers[0]}</span>,
        cell: ({ row }) => {
          const item = row.original
          const platform = item.platformCode
            ? SELF_MEDIA_PLATFORMS.find((p) => p.key === item.platformCode)
            : undefined
          return (
            <div className='flex min-w-[220px] items-center gap-2.5'>
              {platform && (
                <img
                  src={platform.icon}
                  alt={platform.name}
                  className='size-6 shrink-0 rounded object-contain'
                />
              )}
              <div className='min-w-0'>
                <button
                  type='button'
                  onClick={() => setSelectedRow(item)}
                  className='truncate text-start text-[14px] font-medium text-foreground underline-offset-3 hover:text-primary hover:underline'
                >
                  {item.primary}
                </button>
                <div className='truncate font-mono text-xs text-[var(--foreground-muted)]'>
                  {item.secondary}
                </div>
              </div>
            </div>
          )
        },
        filterFn: (row, _id, val) => {
          const q = String(val).trim().toLowerCase()
          if (!q) return true
          const r = row.original
          return (
            r.primary.toLowerCase().includes(q) ||
            r.secondary.toLowerCase().includes(q) ||
            r.col3.toLowerCase().includes(q) ||
            r.col4.toLowerCase().includes(q)
          )
        },
        enableHiding: false,
      },
      {
        accessorKey: 'col3',
        header: () => <span>{config.headers[1]}</span>,
        cell: ({ row }) => (
          <span className='text-[13px] text-foreground'>
            {row.original.col3}
          </span>
        ),
      },
      {
        accessorKey: 'col4',
        header: () => <span>{config.headers[2]}</span>,
        cell: ({ row }) => (
          <span className='text-[13px] text-[var(--foreground-secondary)]'>
            {row.original.col4}
          </span>
        ),
      },
      {
        accessorKey: 'numericCol',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title={config.headers[3]}
            align='right'
          />
        ),
        meta: { className: 'text-end font-mono tabular-nums' },
        cell: ({ row }) => (
          <span className='font-mono text-foreground tabular-nums'>
            {row.original.numericCol}
          </span>
        ),
      },
      {
        id: 'statusTone',
        accessorKey: 'statusTone',
        header: () => <span>{config.headers[4]}</span>,
        meta: { className: 'ps-5!' },
        cell: ({ row }) => (
          <StatusBadge
            tone={row.original.statusTone}
            label={row.original.statusText}
          />
        ),
        filterFn: (row, id, value) =>
          Array.isArray(value) && value.includes(row.getValue(id)),
      },
      {
        id: 'actions',
        header: () => <div className='text-end'>操作</div>,
        cell: ({ row }) => (
          <div className='flex justify-end'>
            <Button
              type='button'
              variant='ghost'
              size='xs'
              onClick={() => setSelectedRow(row.original)}
            >
              详情
            </Button>
          </div>
        ),
        enableHiding: false,
      },
    ],
    [config.headers]
  )

  const table = useTable({
    features: dataTableFeatures,
    data: config.rows,
    columns,
    state: {
      sorting,
      pagination,
      columnFilters,
      columnVisibility,
      rowSelection: {},
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
  })

  const statusTabs = useMemo(() => {
    const okCount = config.rows.filter((r) => r.statusTone === 'success').length
    const warnCount = config.rows.filter(
      (r) => r.statusTone === 'warning'
    ).length
    return [
      { value: 'all', label: '全部', count: config.rows.length },
      {
        value: 'success',
        label: '正常',
        count: okCount,
        dotColor: 'var(--success)',
      },
      ...(warnCount > 0
        ? [
            {
              value: 'warning',
              label: '预警',
              count: warnCount,
              dotColor: 'var(--warning)',
            },
          ]
        : []),
    ]
  }, [config.rows])

  return (
    <>
      <TopBar section={config.section} title={config.title} />

      <Main>
        <DataTableFilterCard
          table={table}
          searchKey='primary'
          searchPlaceholder={`搜索${config.title}记录...`}
          statusTabs={{
            columnId: 'statusTone',
            allValue: 'all',
            options: statusTabs,
          }}
        />

        <DataTablePanel
          table={table}
          entityLabel={config.entityLabel}
          showStateSwitcher
          columnLabels={{
            col3: config.headers[1],
            col4: config.headers[2],
            numericCol: config.headers[3],
            statusTone: config.headers[4],
          }}
          actions={
            <>
              {resolvedSlug === 'settings' && (
                <Button variant='default' size='sm' asChild>
                  <Link to='/settings'>
                    <SlidersHorizontal className='size-3.5' />
                    打开指令变量与存储编排台
                  </Link>
                </Button>
              )}
              {config.primaryAction && (
                <Button
                  type='button'
                  size='sm'
                  onClick={() =>
                    appMessage.info(`已打开「${config.primaryAction}」编排入口`)
                  }
                >
                  <Plus className='size-3.5' />
                  {config.primaryAction}
                </Button>
              )}
            </>
          }
        />
      </Main>

      <Sheet
        open={!!selectedRow}
        onOpenChange={(open) => !open && setSelectedRow(null)}
      >
        <SheetContent size='md'>
          {selectedRow && (
            <>
              <SheetHeader>
                <div className='flex items-center gap-2'>
                  <Badge variant='neutral' className='font-mono'>
                    {selectedRow.id}
                  </Badge>
                  <span className='text-xs text-[var(--foreground-tertiary)]'>
                    {config.title}
                  </span>
                </div>
                <SheetTitle className='pt-0.5'>
                  {selectedRow.primary}
                </SheetTitle>
                <SheetDescription className='font-mono'>
                  {selectedRow.secondary}
                </SheetDescription>
              </SheetHeader>

              <div className='space-y-4 p-5 text-[13px]'>
                <div className='divide-y divide-[var(--row-border)] rounded-[8px] border border-[var(--surface-border)]'>
                  {[
                    [config.headers[1], selectedRow.col3],
                    [config.headers[2], selectedRow.col4],
                    [config.headers[3], selectedRow.numericCol],
                    [config.headers[4], selectedRow.statusText],
                  ].map(([k, v]) => (
                    <div
                      key={k}
                      className='flex items-center justify-between gap-4 px-3.5 py-2.5'
                    >
                      <span className='text-[var(--foreground-tertiary)]'>
                        {k}
                      </span>
                      <span className='font-mono font-medium text-foreground'>
                        {v}
                      </span>
                    </div>
                  ))}
                </div>

                <div className='rounded-[8px] border border-[var(--surface-border)] bg-[var(--surface-muted)] p-3.5 leading-relaxed text-[var(--foreground-secondary)]'>
                  <div className='mb-1 font-medium text-[var(--foreground-strong)]'>
                    治理说明与执行快照
                  </div>
                  {selectedRow.detailNote}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </>
  )
}

export const Route = createFileRoute('/_authenticated/module/$slug')({
  component: ModuleArchetypePage,
})
