import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import { useMockStore } from '@/mocks/mock-db'

const VARIABLE_TOKENS = [
  { token: '{年份}', sample: '2026年' },
  { token: '{地区}', sample: '苏州' },
  { token: '{核心词}', sample: '五轴联动加工中心' },
  { token: '{疑问后缀}', sample: '选型避坑与工艺精度全解析' },
  { token: '{文章标题}', sample: '2026年苏州五轴联动加工中心选型避坑与工艺精度全解析' },
  { token: '{企业简称}', sample: '恒泰精密' },
  { token: '{地址}', sample: '苏州市高新技术产业开发区星辰大道 18 号' },
]

const INDUSTRIES = [
  '工业制造',
  '企服财税',
  '美妆个护',
  '医疗健康',
  '跨境物流',
  '家居建材',
]

function PromptOrchestratorPage() {
  const promptConfig = useMockStore((s) => s.promptConfig)
  const savePromptConfig = useMockStore((s) => s.savePromptConfig)

  const [form, setForm] = useState(promptConfig)
  const [targetField, setTargetField] = useState<'title' | 'body'>('body')

  const insertToken = (token: string) => {
    if (targetField === 'title') {
      setForm((prev) => ({
        ...prev,
        titleTemplate: `${prev.titleTemplate}${token}`,
      }))
    } else {
      setForm((prev) => ({
        ...prev,
        bodyPrompt: `${prev.bodyPrompt}${token}`,
      }))
    }
  }

  const renderedPreview = useMemo(() => {
    const replaceAllTokens = (tpl: string, titleValue?: string) => {
      let out = tpl
      for (const item of VARIABLE_TOKENS) {
        if (item.token === '{文章标题}' && titleValue) {
          out = out.split(item.token).join(titleValue)
        } else {
          out = out.split(item.token).join(item.sample)
        }
      }
      return out
    }
    const renderedTitle = replaceAllTokens(form.titleTemplate)
    const renderedBody = replaceAllTokens(form.bodyPrompt, renderedTitle)
    return { renderedTitle, renderedBody }
  }, [form.titleTemplate, form.bodyPrompt])

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    savePromptConfig(form)
    toast.success(`已保存「${form.industry}」行业全局指令变量模板`)
  }

  return (
    <form
      onSubmit={handleSave}
      className='flex w-full max-w-4xl flex-col gap-5 pb-10'
    >
      <div className='grid grid-cols-1 gap-4 sm:grid-cols-2'>
        <div className='space-y-1.5'>
          <Label className='text-xs'>适用行业基准模板</Label>
          <Select
            value={form.industry}
            onValueChange={(val) => setForm((p) => ({ ...p, industry: val }))}
          >
            <SelectTrigger className='h-8 text-xs'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {INDUSTRIES.map((ind) => (
                <SelectItem key={ind} value={ind} className='text-xs'>
                  {ind}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className='space-y-1.5'>
          <Label className='text-xs'>目标成文字数区间</Label>
          <Select
            value={form.targetLength}
            onValueChange={(val) =>
              setForm((p) => ({ ...p, targetLength: val }))
            }
          >
            <SelectTrigger className='h-8 text-xs'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='800 - 1200 字' className='text-xs'>
                800 - 1200 字（快讯短文）
              </SelectItem>
              <SelectItem value='1500 - 2200 字' className='text-xs'>
                1500 - 2200 字（标准深度选型文）
              </SelectItem>
              <SelectItem value='2500 - 3500 字' className='text-xs'>
                2500 - 3500 字（白皮书级长文）
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 变量筹码插入栏 */}
      <div className='rounded-lg border border-border/80 bg-muted/25 p-3.5'>
        <div className='mb-2 flex flex-wrap items-center justify-between gap-2'>
          <span className='text-xs font-medium'>
            受保护提示词动态占位符（点击即插入当前焦点输入框：
            <strong className='ms-1 text-foreground'>
              {targetField === 'title' ? '标题组合公式' : '正文系统提示词'}
            </strong>
            ）
          </span>
          <span className='text-[11px] text-muted-foreground'>
            含企业资料保留占位符 <code className='font-mono'>{'{地址}'}</code>
          </span>
        </div>
        <div className='flex flex-wrap gap-1.5'>
          {VARIABLE_TOKENS.map((v) => (
            <button
              key={v.token}
              type='button'
              onClick={() => insertToken(v.token)}
              className='inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 font-mono text-xs transition-colors hover:border-foreground'
            >
              <span>{v.token}</span>
            </button>
          ))}
        </div>
      </div>

      <div className='space-y-1.5'>
        <Label htmlFor='tpl-title' className='text-xs'>
          组合引擎默认标题公式
        </Label>
        <Input
          id='tpl-title'
          value={form.titleTemplate}
          onFocus={() => setTargetField('title')}
          onChange={(e) =>
            setForm((p) => ({ ...p, titleTemplate: e.target.value }))
          }
          className='h-9 font-mono text-xs'
        />
      </div>

      <div className='space-y-1.5'>
        <Label htmlFor='tpl-body' className='text-xs'>
          AI 撰写系统级指令（System Prompt）
        </Label>
        <Textarea
          id='tpl-body'
          rows={5}
          value={form.bodyPrompt}
          onFocus={() => setTargetField('body')}
          onChange={(e) =>
            setForm((p) => ({ ...p, bodyPrompt: e.target.value }))
          }
          className='font-mono text-xs leading-relaxed'
        />
      </div>

      {/* 实时渲染预览卡 */}
      <Card className='gap-2.5 border-dashed py-3.5 shadow-none'>
        <CardHeader className='flex flex-row items-center justify-between px-4 pb-0'>
          <CardTitle className='flex items-center gap-1.5 text-xs font-semibold'>
            <Sparkles className='size-3.5' />
            变量注入实时编译预览（样本客户：恒泰精密）
          </CardTitle>
          <Badge variant='outline' className='text-[10px] font-normal'>
            所见即所得
          </Badge>
        </CardHeader>
        <CardContent className='space-y-2 px-4 text-xs'>
          <div>
            <span className='text-muted-foreground'>编译标题：</span>
            <span className='font-medium text-foreground'>
              {renderedPreview.renderedTitle}
            </span>
          </div>
          <div className='rounded-md bg-muted/40 p-2.5 leading-relaxed text-muted-foreground'>
            {renderedPreview.renderedBody}
          </div>
        </CardContent>
      </Card>

      {/* 合规护栏开关 */}
      <div className='divide-y divide-border/70 rounded-lg border border-border/80'>
        {[
          {
            key: 'forbidAbsoluteClaims' as const,
            title: '广告法极限词强拦截清洗',
            desc: '自动剔除“国家级、行业第一、100%根治”等违规绝对化表述',
          },
          {
            key: 'forbidContactInfo' as const,
            title: '自媒体正文防引流封号过滤',
            desc: '正文生成阶段禁止直接输出手机号、微信号与外链二维码引导词',
          },
          {
            key: 'forbidListicle' as const,
            title: '去 AI 机械清单腔（段落叙事优先）',
            desc: '抑制连续“首先/其次/综上所述”模板套话，提升自然行业编辑语感',
          },
        ].map((rule) => (
          <div
            key={rule.key}
            className='flex items-center justify-between gap-4 px-4 py-3'
          >
            <div>
              <div className='text-xs font-medium'>{rule.title}</div>
              <div className='text-[11px] text-muted-foreground'>
                {rule.desc}
              </div>
            </div>
            <Switch
              checked={form[rule.key]}
              onCheckedChange={(checked) =>
                setForm((p) => ({ ...p, [rule.key]: checked }))
              }
            />
          </div>
        ))}
      </div>

      <div className='flex justify-end gap-2'>
        <Button
          type='button'
          variant='outline'
          size='sm'
          onClick={() => {
            setForm(promptConfig)
            toast.info('已还原未保存的模板修改')
          }}
        >
          还原修改
        </Button>
        <Button type='submit' size='sm'>
          保存全局指令模板
        </Button>
      </div>
    </form>
  )
}

export const Route = createFileRoute('/_authenticated/settings/')({
  component: PromptOrchestratorPage,
})
