import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  Ban,
  Edit3,
  Flame,
  Plus,
  Sparkles,
  UserPlus,
} from 'lucide-react'
import { appMessage } from '@/lib/feedback'
import {
  type PluginSkillItem,
  useMockStore,
} from '@/mocks/mock-db'
import {
  NumberStepper,
  ParamSlider,
  PromptSlotEditor,
} from '@/components/biz'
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
import { Popconfirm } from '@/components/ui/popconfirm'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

const UNLOCK_LABELS: Record<PluginSkillItem['unlockMode'], string> = {
  free: '全员免费',
  plan_builtin: '套餐内置',
  credits_redeem: '算力兑换',
  admin_grant: '管理员特批',
}

export function PluginsCenter() {
  const plugins = useMockStore((s) => s.plugins)
  const pluginCategories = useMockStore((s) => s.pluginCategories)
  const pluginGrants = useMockStore((s) => s.pluginGrants)
  const customers = useMockStore((s) => s.customers)
  const upsertPlugin = useMockStore((s) => s.upsertPlugin)
  const togglePlugin = useMockStore((s) => s.togglePlugin)
  const upsertPluginCategory = useMockStore((s) => s.upsertPluginCategory)
  const grantTenantPlugin = useMockStore((s) => s.grantTenantPlugin)
  const revokeTenantPlugin = useMockStore((s) => s.revokeTenantPlugin)

  const [tab, setTab] = useState('catalog')
  const [editingSkill, setEditingSkill] = useState<PluginSkillItem | null>(null)
  const [skillSheetOpen, setSkillSheetOpen] = useState(false)

  // 手工授权弹窗
  const [grantOpen, setGrantOpen] = useState(false)
  const [grantCustomerId, setGrantCustomerId] = useState(
    customers[0]?.id || 'C20240'
  )
  const [grantPluginCode, setGrantPluginCode] = useState(
    plugins[0]?.code || 'hotspot_radar'
  )
  const [grantDays, setGrantDays] = useState(90)

  // 新增分类弹窗
  const [catOpen, setCatOpen] = useState(false)
  const [catCode, setCatCode] = useState('')
  const [catName, setCatName] = useState('')
  const [catSort, setCatSort] = useState(40)

  const openSkillEditor = (item?: PluginSkillItem) => {
    if (item) {
      setEditingSkill({ ...item })
    } else {
      setEditingSkill({
        id: `plg_${Date.now()}`,
        code: `agent_${plugins.length + 1}`,
        name: '行业案例金句提炼 Agent',
        categoryCode: 'content_agent',
        categoryName: '多平台改写技能',
        kind: 'prompt_agent',
        unlockMode: 'credits_redeem',
        skuPriceRmb: 199,
        perRunCredits: 18,
        featured: false,
        enabled: true,
        activeTenants: 0,
        description: '基于客户输入主词自动生成带场景案例的行业短评。',
        promptTemplate:
          '请围绕 {地区}{行业} 核心业务词 {主词} 输出 3 段可直接引用的专家论点，并在落款保留 {品牌名} 服务联络地址：{地址}。',
        temperature: 68,
        modelPoolId: 'pool_article',
      })
    }
    setSkillSheetOpen(true)
  }

  return (
    <>
      <TopBar section='业务与商业化' title='技能与插件中心' />
      <Main>
        <Card className='p-0'>
          <Tabs value={tab} onValueChange={setTab} className='gap-0'>
            <div className='flex flex-wrap items-center justify-between gap-2 border-b border-[var(--row-border)] px-5 pt-2'>
              <TabsList variant='underline' className='border-b-0'>
                <TabsTrigger value='catalog'>
                  插件与 AI 技能目录 ({plugins.length})
                </TabsTrigger>
                <TabsTrigger value='categories'>
                  插件分类管理 ({pluginCategories.length})
                </TabsTrigger>
                <TabsTrigger value='grants'>
                  租户订阅与手工授权台账 ({pluginGrants.length})
                </TabsTrigger>
              </TabsList>

              <div className='flex items-center gap-2 pb-2'>
                <Button variant='soft' size='sm' asChild>
                  <Link to={'/business/plugins/hotspot-radar' as never}>
                    <Flame className='size-3.5' />
                    热点雷达运行配置
                  </Link>
                </Button>
                {tab === 'catalog' && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => openSkillEditor()}
                  >
                    <Plus className='size-3.5' />
                    新建 PromptAgent 技能
                  </Button>
                )}
                {tab === 'categories' && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => setCatOpen(true)}
                  >
                    <Plus className='size-3.5' />
                    新建分类
                  </Button>
                )}
                {tab === 'grants' && (
                  <Button
                    type='button'
                    size='sm'
                    onClick={() => setGrantOpen(true)}
                  >
                    <UserPlus className='size-3.5' />
                    手工授权插件
                  </Button>
                )}
              </div>
            </div>

            {/* Tab 1：插件与 AI 技能目录 */}
            <TabsContent value='catalog' className='p-0'>
              <Table>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>插件 / 技能名称</TableHead>
                    <TableHead>架构形态</TableHead>
                    <TableHead>解锁模式</TableHead>
                    <TableHead className='text-end'>单次算力 / SKU</TableHead>
                    <TableHead className='ps-6 text-end'>授权租户</TableHead>
                    <TableHead className='ps-6'>上架状态</TableHead>
                    <TableHead className='text-end'>治理操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {plugins.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <div className='min-w-[230px]'>
                          <div className='flex items-center gap-1.5'>
                            <span className='font-medium text-[var(--foreground-strong)]'>
                              {item.name}
                            </span>
                            {item.featured && (
                              <Badge variant='primary'>精选</Badge>
                            )}
                          </div>
                          <div className='mt-0.5 font-mono text-xs text-[var(--foreground-muted)]'>
                            {item.code} · {item.categoryName}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {item.kind === 'native_app' ? (
                          <Badge variant='info'>原生应用插件</Badge>
                        ) : (
                          <Badge variant='primary'>
                            <Sparkles className='me-1 size-3' />
                            PromptAgent
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant='neutral'>
                          {UNLOCK_LABELS[item.unlockMode]}
                        </Badge>
                      </TableCell>
                      <TableCell className='text-end font-mono text-xs tabular-nums'>
                        <span className='font-medium text-foreground'>
                          {item.perRunCredits} 点/次
                        </span>
                        <span className='ms-1.5 text-[var(--foreground-muted)]'>
                          (¥{item.skuPriceRmb})
                        </span>
                      </TableCell>
                      <TableCell className='ps-6 text-end font-mono tabular-nums'>
                        {item.activeTenants} 户
                      </TableCell>
                      <TableCell className='ps-6'>
                        <Switch
                          checked={item.enabled}
                          onCheckedChange={() => {
                            togglePlugin(item.id)
                            appMessage.success(`已切换「${item.name}」上架状态`)
                          }}
                        />
                      </TableCell>
                      <TableCell className='text-end'>
                        <div className='inline-flex items-center gap-1.5'>
                          {item.code === 'hotspot_radar' && (
                            <Button variant='soft' size='xs' asChild>
                              <Link
                                to={'/business/plugins/hotspot-radar' as never}
                              >
                                <Flame className='size-3' />
                                雷达配置
                              </Link>
                            </Button>
                          )}
                          <Button
                            type='button'
                            variant='outline'
                            size='xs'
                            onClick={() => openSkillEditor(item)}
                          >
                            <Edit3 className='size-3' />
                            编排指令
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            {/* Tab 2：插件分类管理 */}
            <TabsContent value='categories' className='p-0'>
              <Table>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>分类名称</TableHead>
                    <TableHead>分类编码</TableHead>
                    <TableHead className='text-end'>关联插件数</TableHead>
                    <TableHead className='ps-6'>排序权重</TableHead>
                    <TableHead>启用状态</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pluginCategories.map((cat) => (
                    <TableRow key={cat.id}>
                      <TableCell className='font-medium text-[var(--foreground-strong)]'>
                        {cat.name}
                      </TableCell>
                      <TableCell className='font-mono text-xs text-[var(--foreground-tertiary)]'>
                        {cat.code}
                      </TableCell>
                      <TableCell className='text-end font-mono tabular-nums'>
                        {cat.pluginCount} 个
                      </TableCell>
                      <TableCell className='ps-6 font-mono tabular-nums'>
                        {cat.sort}
                      </TableCell>
                      <TableCell>
                        <StatusBadge tone='success' label='已启用' />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>

            {/* Tab 3：租户订阅与手工授权台账 */}
            <TabsContent value='grants' className='p-0'>
              <Table>
                <TableHeader>
                  <TableRow className='hover:bg-transparent'>
                    <TableHead>企业租户</TableHead>
                    <TableHead>已授权插件 / 技能</TableHead>
                    <TableHead>授权来源</TableHead>
                    <TableHead>状态</TableHead>
                    <TableHead>有效期至</TableHead>
                    <TableHead>经办人</TableHead>
                    <TableHead className='text-end'>操作</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pluginGrants.map((gr) => (
                    <TableRow key={gr.id}>
                      <TableCell>
                        <div className='font-medium text-[var(--foreground-strong)]'>
                          {gr.customerName}
                        </div>
                        <div className='font-mono text-xs text-[var(--foreground-muted)]'>
                          {gr.customerId}
                        </div>
                      </TableCell>
                      <TableCell>{gr.pluginName}</TableCell>
                      <TableCell>
                        <Badge variant='neutral'>{gr.source}</Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          tone={
                            gr.status === 'active'
                              ? 'success'
                              : gr.status === 'trial'
                                ? 'info'
                                : gr.status === 'expired'
                                  ? 'warning'
                                  : 'danger'
                          }
                          label={
                            gr.status === 'active'
                              ? '生效中'
                              : gr.status === 'trial'
                                ? '试用中'
                                : gr.status === 'expired'
                                  ? '已过期'
                                  : '已吊销'
                          }
                        />
                      </TableCell>
                      <TableCell className='font-mono text-xs tabular-nums'>
                        {gr.expireAt}
                      </TableCell>
                      <TableCell className='text-xs text-[var(--foreground-tertiary)]'>
                        {gr.operator}
                      </TableCell>
                      <TableCell className='text-end'>
                        {gr.status === 'active' || gr.status === 'trial' ? (
                          <Popconfirm
                            title={`确认吊销「${gr.customerName}」的该插件授权？`}
                            description='吊销后客户端工作台将在 60 秒内回收该插件执行入口。'
                            variant='destructive'
                            onConfirm={() => {
                              revokeTenantPlugin(gr.id)
                              appMessage.success('已吊销该租户插件授权')
                            }}
                          >
                            <Button
                              type='button'
                              variant='danger-soft'
                              size='xs'
                            >
                              <Ban className='size-3' />
                              吊销授权
                            </Button>
                          </Popconfirm>
                        ) : (
                          <span className='text-xs text-[var(--foreground-muted)]'>
                            已终止
                          </span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </Card>
      </Main>

      {/* PromptAgent / 插件编排抽屉（集成 PromptSlotEditor + ParamSlider） */}
      <Sheet open={skillSheetOpen} onOpenChange={setSkillSheetOpen}>
        <SheetContent size='lg' className='flex flex-col'>
          {editingSkill && (
            <>
              <SheetHeader>
                <SheetTitle>技能与插件编排 · {editingSkill.name}</SheetTitle>
              </SheetHeader>
              <div className='flex-1 space-y-4 overflow-y-auto p-5'>
                <div className='grid grid-cols-1 gap-3.5 sm:grid-cols-2'>
                  <div className='space-y-1.5'>
                    <Label className='text-xs'>技能名称</Label>
                    <Input
                      value={editingSkill.name}
                      onChange={(e) =>
                        setEditingSkill({
                          ...editingSkill,
                          name: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className='space-y-1.5'>
                    <Label className='text-xs'>解锁计费模式</Label>
                    <Select
                      value={editingSkill.unlockMode}
                      onValueChange={(v) =>
                        setEditingSkill({
                          ...editingSkill,
                          unlockMode: v as PluginSkillItem['unlockMode'],
                        })
                      }
                    >
                      <SelectTrigger className='w-full'>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='free'>全员免费</SelectItem>
                        <SelectItem value='plan_builtin'>套餐内置</SelectItem>
                        <SelectItem value='credits_redeem'>算力兑换</SelectItem>
                        <SelectItem value='admin_grant'>管理员特批</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className='flex items-center justify-between rounded-[8px] border border-[var(--row-border)] px-3.5 py-2.5'>
                  <div>
                    <div className='text-[13px] font-medium'>
                      单次调用扣减算力 (点)
                    </div>
                    <div className='text-xs text-[var(--foreground-tertiary)]'>
                      服务端事务行锁权威记账，执行失败自动退回
                    </div>
                  </div>
                  <NumberStepper
                    size='sm'
                    value={editingSkill.perRunCredits}
                    min={0}
                    max={500}
                    step={5}
                    onChange={(v) =>
                      setEditingSkill({ ...editingSkill, perRunCredits: v })
                    }
                  />
                </div>

                <ParamSlider
                  label='Agent 创造性采样温度 (Temperature)'
                  description='新闻追榜建议 0.3–0.6，种草深度改写建议 0.65–0.8'
                  value={editingSkill.temperature}
                  min={0}
                  max={100}
                  step={5}
                  formatValue={(v) => (v / 100).toFixed(2)}
                  onChange={(v) =>
                    setEditingSkill({ ...editingSkill, temperature: v })
                  }
                />

                <div className='space-y-1.5'>
                  <Label className='text-xs'>
                    系统提示词插槽模板（强制保留受保护 &#123;地址&#125; 占位符）
                  </Label>
                  <PromptSlotEditor
                    value={editingSkill.promptTemplate}
                    onChange={(v) =>
                      setEditingSkill({ ...editingSkill, promptTemplate: v })
                    }
                  />
                </div>
              </div>

              <SheetFooter>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={() => setSkillSheetOpen(false)}
                >
                  取消
                </Button>
                <Button
                  type='button'
                  size='sm'
                  onClick={() => {
                    upsertPlugin(editingSkill)
                    setSkillSheetOpen(false)
                    appMessage.success(`技能「${editingSkill.name}」配置已发布`)
                  }}
                >
                  保存并下发
                </Button>
              </SheetFooter>
            </>
          )}
        </SheetContent>
      </Sheet>

      {/* 手工授权插件弹窗 */}
      <Dialog open={grantOpen} onOpenChange={setGrantOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>租户插件手工特批授权</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>目标企业客户</Label>
              <Select
                value={grantCustomerId}
                onValueChange={setGrantCustomerId}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {customers.slice(0, 15).map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} ({c.id})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>授权插件或技能</Label>
              <Select
                value={grantPluginCode}
                onValueChange={setGrantPluginCode}
              >
                <SelectTrigger className='w-full'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {plugins.map((p) => (
                    <SelectItem key={p.code} value={p.code}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>授权有效天数</Label>
              <NumberStepper
                size='sm'
                value={grantDays}
                min={7}
                max={730}
                step={30}
                onChange={setGrantDays}
              />
            </div>
          </div>
          <DialogFooter className='border-t border-[var(--row-border)] pt-3.5'>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setGrantOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                grantTenantPlugin({
                  customerId: grantCustomerId,
                  pluginCode: grantPluginCode,
                  days: grantDays,
                })
                setGrantOpen(false)
                appMessage.success('已完成租户插件特批授权并记入审计日志')
              }}
            >
              确认授权
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 新建分类弹窗 */}
      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent size='sm'>
          <DialogHeader>
            <DialogTitle>新建插件分类</DialogTitle>
          </DialogHeader>
          <div className='space-y-3.5 pt-1'>
            <div className='space-y-1.5'>
              <Label className='text-xs'>分类名称</Label>
              <Input
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder='例如：私域获客自动化'
              />
            </div>
            <div className='space-y-1.5'>
              <Label className='text-xs'>分类编码</Label>
              <Input
                value={catCode}
                onChange={(e) => setCatCode(e.target.value)}
                placeholder='例如：private_traffic'
                className='font-mono'
              />
            </div>
            <div className='flex items-center justify-between'>
              <Label className='text-xs'>排序号</Label>
              <NumberStepper
                size='sm'
                value={catSort}
                min={1}
                max={999}
                step={10}
                onChange={setCatSort}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={() => setCatOpen(false)}
            >
              取消
            </Button>
            <Button
              type='button'
              size='sm'
              onClick={() => {
                if (!catName.trim() || !catCode.trim()) return
                upsertPluginCategory({
                  name: catName.trim(),
                  code: catCode.trim(),
                  sort: catSort,
                })
                setCatOpen(false)
                setCatName('')
                setCatCode('')
                appMessage.success('插件分类已新增')
              }}
            >
              保存分类
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
