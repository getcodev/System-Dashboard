import { useMemo, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { Check, Plus, RefreshCw, Search as SearchIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Main } from '@/components/layout/main'
import { TopBar } from '@/components/layout/top-bar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import { SELF_MEDIA_PLATFORMS } from '@/mocks/platforms'

interface ModuleRow {
  id: string
  primary: string
  secondary: string
  col3: string
  col4: string
  col5: string
  status: 'ok' | 'warn' | 'err' | 'muted'
  statusText: string
  platformCode?: string
  detailNote: string
}

interface ModuleConfig {
  section: string
  title: string
  subtitle: string
  primaryAction?: string
  metrics: Array<{ label: string; value: string; sub: string }>
  headers: [string, string, string, string, string]
  rows: ModuleRow[]
}

const MODULE_REGISTRY: Record<string, ModuleConfig> = {
  products: {
    section: '平台经营管理',
    title: '产品与套餐体系',
    subtitle: '定义标准商业化订阅版本、站点配额、单日发文上限与配套算力基准。',
    primaryAction: '新建商业套餐',
    metrics: [
      { label: '在售套餐版本', value: '4 个', sub: '含 1 个 7 天体验计划' },
      { label: '主力签约套餐', value: '专业增长版', sub: '占付费客户 48.2%' },
      { label: '年度客单均价', value: '¥3,460', sub: '续费净留存 NRR 108%' },
      { label: '自定义特批客户', value: '6 家', sub: '单客覆写门禁实时生效' },
    ],
    headers: ['套餐名称 / 编码', '销售定价', '站点与日发文配额', '配套初始算力', '售卖状态'],
    rows: [
      {
        id: 'PLAN-FLAGSHIP',
        primary: '旗舰矩阵版',
        secondary: 'flagship · 星辰发全渠道云',
        col3: '¥6,980 / 12个月',
        col4: '30 站 · 日发文不限',
        col5: '500,000 点',
        status: 'ok',
        statusText: '主力在售',
        detailNote: '开放全部 14 大自媒体平台矩阵授权，支持私有大模型密钥与自有 OSS 存储桶。',
      },
      {
        id: 'PLAN-PRO',
        primary: '专业增长版',
        secondary: 'pro · 星辰发全渠道云',
        col3: '¥2,980 / 12个月',
        col4: '10 站 · 500 篇/日',
        col5: '180,000 点',
        status: 'ok',
        statusText: '主力在售',
        detailNote: '面向成长型制造业与企服机构，开放 Web 云端直发与桌面端矩阵发布器。',
      },
      {
        id: 'PLAN-STD',
        primary: '标准企宣版',
        secondary: 'standard · 星辰发官网引擎',
        col3: '¥1,280 / 12个月',
        col4: '3 站 · 150 篇/日',
        col5: '60,000 点',
        status: 'ok',
        statusText: '在售',
        detailNote: '聚焦企业官网 CMS 持续内容获客与基础图文自媒体同步。',
      },
      {
        id: 'PLAN-TRIAL',
        primary: '体验试用版',
        secondary: 'trial · 7天转化引导计划',
        col3: '¥0 / 7天',
        col4: '1 站 · 30 篇/日',
        col5: '3,000 点',
        status: 'warn',
        statusText: '限流开放',
        detailNote: '新开户默认体验包，仅开放桌面端受控体验，防止公网批量羊毛调用。',
      },
    ],
  },
  authentication: {
    section: '平台经营管理',
    title: '企业实名认证审核',
    subtitle: '核验终端客户营业执照统一社会信用代码与主体一致性，通过后解锁外链直发门禁。',
    metrics: [
      { label: '待审核队列', value: '6 单', sub: '承诺 2 小时内响应' },
      { label: '累计已认证主体', value: '312 家', sub: '审核通过率 94.6%' },
      { label: '今日已办结', value: '14 单', sub: '平均耗时 18 分钟' },
      { label: '异常驳回补件', value: '2 单', sub: '证照模糊或主体不符' },
    ],
    headers: ['申报企业主体', '统一社会信用代码', '关联客户账号', '提交时间', '审核状态'],
    rows: [
      {
        id: 'KYC-20261231-01',
        primary: '厦门青禾餐饮连锁管理有限公司',
        secondary: '法人：吴昊 · 餐饮连锁',
        col3: '91350203MA8T92K17X',
        col4: '@qinghe_food',
        col5: '2026-12-31 21:14',
        status: 'warn',
        statusText: '待人工复核',
        detailNote: '营业执照 OCR 工商比对一致，待管理员确认开通正式外链发布权限。',
      },
      {
        id: 'KYC-20261231-02',
        primary: '南京蓝海工业软件科技有限公司',
        secondary: '法人：沈哲 · 企业软件',
        col3: '91320115MA27K8104B',
        col4: '@lanhai_soft',
        col5: '2026-12-31 20:42',
        status: 'warn',
        statusText: '待人工复核',
        detailNote: '高新技术企业主体认证申请，附带软件著作权登记辅助材料。',
      },
      {
        id: 'KYC-20261231-03',
        primary: '宁波云帆灵活用工服务有限公司',
        secondary: '法人：邵佳 · 企服财税',
        col3: '91330212MA2J59C81L',
        col4: '@yunfan_hr',
        col5: '2026-12-31 19:55',
        status: 'warn',
        statusText: '待人工复核',
        detailNote: '人力资源服务许可证与营业执照双证齐全。',
      },
      {
        id: 'KYC-20261230-19',
        primary: '苏州恒泰精密机械有限公司',
        secondary: '法人：周建明 · 工业制造',
        col3: '91320594MA1W83D09Q',
        col4: '@hengtai_mfg',
        col5: '2026-12-30 16:20',
        status: 'ok',
        statusText: '已认证通过',
        detailNote: '旗舰矩阵版签约主体，工商四要素核验通过。',
      },
    ],
  },
  plugins: {
    section: '平台经营管理',
    title: '技能与插件市场治理',
    subtitle: '管理面向客户工作台分发的行业写作技能包、排版预设与第三方 Webhook 扩展。',
    primaryAction: '上架新技能包',
    metrics: [
      { label: '已上架官方插件', value: '18 款', sub: '全部通过沙箱安全审计' },
      { label: '客户累计启用次数', value: '1,482 次', sub: '工业与企服插件最受欢迎' },
      { label: '付费增值技能包', value: '5 款', sub: '支持按套餐自动解锁' },
      { label: '待灰度测试版本', value: '2 款', sub: 'GEO 问答结构化增强 v1.4' },
    ],
    headers: ['插件 / 技能名称', '插件编码与版本', '授权范围', '启用客户数', '运行状态'],
    rows: [
      {
        id: 'PLG-GEO-QA',
        primary: 'GEO 生成式引擎问答结构优化器',
        secondary: 'plugin.geo-qa-booster · v2.1.0',
        col3: '专业版及以上免额开放',
        col4: '218 家企业启用',
        col5: '今日调用 4,190 次',
        status: 'ok',
        statusText: '正式上架',
        detailNote: '自动在文章首段注入核心结论摘要与 FAQ 结构化锚点，提升 AI 搜索引用率。',
      },
      {
        id: 'PLG-SPEC-TABLE',
        primary: '工业设备参数对比表自动排版',
        secondary: 'plugin.mfg-spec-table · v1.3.2',
        col3: '全量套餐开放',
        col4: '164 家企业启用',
        col5: '今日调用 1,820 次',
        status: 'ok',
        statusText: '正式上架',
        detailNote: '从客户知识库抽取型号公差、功率与材质数据，自动渲染干净 HTML 技术参数表。',
      },
      {
        id: 'PLG-RADAR',
        primary: '全网行业热榜雷达跟写引擎',
        secondary: 'plugin.hot-radar-sync · v1.1.0',
        col3: '旗舰矩阵版专享',
        col4: '68 家企业启用',
        col5: '每 30 分钟增量巡检',
        status: 'ok',
        statusText: '正式上架',
        detailNote: '聚合行业政策动态与采购热点，一键结合企业产品主张生成解读长文。',
      },
    ],
  },
  'self-media-tasks': {
    section: '内容发布调度',
    title: '自媒体矩阵发布任务流',
    subtitle: '实时追踪桌面执行器回传的 14 大自媒体平台图文推送结果、耗时与异常归因。',
    metrics: [
      { label: '今日派发总任务', value: '6,420 笔', sub: '在线桌面执行器 146 台' },
      { label: '端到端发布成功率', value: '98.7%', sub: '失败自动退回冻结算力' },
      { label: '队列执行中', value: '38 笔', sub: '平均单篇耗时 11.4 秒' },
      { label: 'Cookie 待重登拦截', value: '9 笔', sub: '已向客户工作台推送提醒' },
    ],
    headers: ['目标平台 / 文章标题', '归属客户', '执行器设备租约', '派发时间', '执行状态'],
    rows: [
      {
        id: 'SM-99241',
        primary: '2026年苏州五轴联动加工中心选型与精度保持解析',
        secondary: '百家号 · 图文直发',
        platformCode: 'baijiahao',
        col3: '恒泰精密 (@hengtai_mfg)',
        col4: 'WIN-DESKTOP-8F2A · v1.8.4',
        col5: '22:21:08',
        status: 'ok',
        statusText: '已发布回执',
        detailNote: '平台返回远端文章 ID #182049182401，正文 3 张 OSS 高清插图转存成功。',
      },
      {
        id: 'SM-99240',
        primary: '化妆品功效宣称备案常见合规盲区与检测实务',
        secondary: '微信公众号 · 草稿箱同步并群发',
        platformCode: 'wechat_mp',
        col3: '北岸美妆 (@beian_beauty)',
        col4: 'MAC-STUDIO-31C0 · v1.8.4',
        col5: '22:19:45',
        status: 'ok',
        statusText: '已发布回执',
        detailNote: '公众号富文本样式内联编译完成，封面图裁剪通过微信素材接口校验。',
      },
      {
        id: 'SM-99239',
        primary: '跨境大件海外仓头程海运旺季甩柜应对策略',
        secondary: '今日头条 · 头条号文章',
        platformCode: 'toutiao',
        col3: '华航供应链 (@huahang_cargo)',
        col4: 'WIN-OFFICE-04D9 · v1.8.4',
        col5: '22:18:12',
        status: 'ok',
        statusText: '已发布回执',
        detailNote: '头条号原创声明自动勾选成功，耗时 9.6 秒。',
      },
      {
        id: 'SM-99238',
        primary: '高新技术企业研发费用加计扣除归集口径核查清单',
        secondary: '知乎专栏 · 深度长文',
        platformCode: 'zhihu',
        col3: '瑞德财税 (@ruide_tax)',
        col4: 'WIN-CLIENT-77A1 · v1.8.3',
        col5: '22:15:30',
        status: 'warn',
        statusText: '本地授权续期中',
        detailNote: '知乎站点登录态触发滑块复核，桌面端已挂起任务并提示客户扫码刷新。',
      },
    ],
  },
  'website-tasks': {
    section: '内容发布调度',
    title: '企业网站 CMS 发布批次',
    subtitle: '监控云端执行器向客户独立站（WordPress / PbootCMS / EyouCMS）推送 HTML 正文批次。',
    metrics: [
      { label: '今日已推送站点文章', value: '3,892 篇', sub: '覆盖 264 个在线企业站点' },
      { label: 'Webhook 200 成功率', value: '99.4%', sub: '内置 SSRF 私网地址硬拦截' },
      { label: '平均单站写入延迟', value: '340 ms', sub: '含自动生成 SEO Meta 标签' },
      { label: '站点证书/连接告警', value: '3 站', sub: '目标站 SSL 证书过期' },
    ],
    headers: ['批次标题 / 目标栏目', '目标站点域名', 'CMS 适配器', '推送进度', '批次状态'],
    rows: [
      {
        id: 'WEB-4081',
        primary: '精密车铣复合加工工艺专栏（20 篇连发）',
        secondary: '栏目：技术支持 / 行业资讯',
        col3: 'https://www.hengtaimfg.cn',
        col4: 'PbootCMS REST v2',
        col5: '20 / 20 篇 (100%)',
        status: 'ok',
        statusText: '全部入库',
        detailNote: '自动注入 canonical、keywords 与首段 description，百度快速收录推送已触发。',
      },
      {
        id: 'WEB-4080',
        primary: '光伏工商业储能并网验收技术问答（15 篇）',
        secondary: '栏目：解决方案',
        col3: 'https://www.zhongkesolar.cn',
        col4: 'WordPress Application Key',
        col5: '15 / 15 篇 (100%)',
        status: 'ok',
        statusText: '全部入库',
        detailNote: '分类目录与 Tag 标签自动映射成功。',
      },
      {
        id: 'WEB-4079',
        primary: '口腔数字化种植术后护理科普批次（10 篇）',
        secondary: '栏目：健康百科',
        col3: 'https://www.yikangdental.cn',
        col4: 'EyouCMS 签名接口',
        col5: '8 / 10 篇 (重试中)',
        status: 'warn',
        statusText: '退避重试中',
        detailNote: '客户源站虚拟主机瞬时并发限制，队列已按指数退避策略排入第 2 次重试。',
      },
    ],
  },
  accounts: {
    section: '内容发布调度',
    title: '绑定自媒体账号巡检',
    subtitle: '全局盘点终端客户在桌面端授权绑定的 14 平台矩阵账号健康态与配额占用。',
    metrics: [
      { label: '全平台已绑定账号', value: '1,946 个', sub: '覆盖 14 大主流图文平台' },
      { label: '登录态健康在线', value: '1,884 个', sub: '在线可用率 96.8%' },
      { label: '会话临期需续签', value: '49 个', sub: '桌面端静默保活覆盖中' },
      { label: '风控锁定提醒', value: '13 个', sub: '目标平台要求手机短信复核' },
    ],
    headers: ['自媒体账号昵称', '所属平台', '归属企业客户', '最近保活探测', '授权健康态'],
    rows: [
      {
        id: 'ACC-801',
        primary: '恒泰精密制造研究院',
        secondary: 'UID: bjh_88249102',
        platformCode: 'baijiahao',
        col3: '百家号',
        col4: '恒泰精密 (@hengtai_mfg)',
        col5: '3 分钟前 · 正常',
        status: 'ok',
        statusText: '会话有效',
        detailNote: '日发文余量充足，近 30 天累计成功发布 142 篇零违规。',
      },
      {
        id: 'ACC-802',
        primary: '北岸成分护肤实验室',
        secondary: 'UID: xhs_5910284',
        platformCode: 'xiaohongshu',
        col3: '小红书专业号',
        col4: '北岸美妆 (@beian_beauty)',
        col5: '6 分钟前 · 正常',
        status: 'ok',
        statusText: '会话有效',
        detailNote: '企业蓝 V 专业号授权正常。',
      },
      {
        id: 'ACC-803',
        primary: '华航跨境物流观察',
        secondary: 'UID: wx_gh_91a02f4c',
        platformCode: 'wechat_mp',
        col3: '微信公众号',
        col4: '华航供应链 (@huahang_cargo)',
        col5: '11 分钟前 · 正常',
        status: 'ok',
        statusText: '会话有效',
        detailNote: '已开启桌面端草稿箱与定时群发协同。',
      },
      {
        id: 'ACC-804',
        primary: '谨诚企业法律合规指南',
        secondary: 'UID: sohu_339182',
        platformCode: 'sohu',
        col3: '搜狐号',
        col4: '谨诚律所 (@jincheng_law)',
        col5: '42 分钟前 · Cookie 过期',
        status: 'warn',
        statusText: '待客户重登',
        detailNote: '搜狐号 30 天自然会话周期届满，已在客户端高亮提示重登。',
      },
    ],
  },
  'article-stats': {
    section: '运营遥测中心',
    title: '发文成功率与失败归因',
    subtitle: '按发布渠道、行业模板与客户端版本拆解端到端交付质量，定位外部平台改版影响。',
    metrics: [
      { label: '近 7 日总交付篇数', value: '68,420 篇', sub: '环比上周 +14.6%' },
      { label: '综合一次成功率', value: '98.9%', sub: '含自动重试后达 99.6%' },
      { label: '内容合规预检拦截', value: '186 篇', sub: '有效规避客户账号封禁风险' },
      { label: 'DOM 选择器热修版本', value: 'v2026.12.4', sub: '全部 14 平台选择器绿灯' },
    ],
    headers: ['分发渠道名称', '近 7 日投递量', '一次成功率', '平均端到端耗时', '适配器健康度'],
    rows: [
      {
        id: 'ST-CMS',
        primary: '企业独立站 CMS 云端直发',
        secondary: 'WordPress / PbootCMS / EyouCMS',
        col3: '27,940 篇',
        col4: '99.5%',
        col5: '0.38 秒/篇',
        status: 'ok',
        statusText: '极速稳定',
        detailNote: '服务端队列高并发直推，支持失败自动退避与幂等防重。',
      },
      {
        id: 'ST-BJH',
        primary: '百度百家号矩阵分发',
        secondary: '桌面执行器 Chromium 注入',
        platformCode: 'baijiahao',
        col3: '11,280 篇',
        col4: '99.1%',
        col5: '10.2 秒/篇',
        status: 'ok',
        statusText: '选择器绿灯',
        detailNote: '百度搜索收录权重高，制造业与企服客户首选渠道。',
      },
      {
        id: 'ST-WX',
        primary: '微信公众号图文推送',
        secondary: '富文本内联排版引擎',
        platformCode: 'wechat_mp',
        col3: '9,640 篇',
        col4: '98.8%',
        col5: '12.6 秒/篇',
        status: 'ok',
        statusText: '选择器绿灯',
        detailNote: '自动转存外部图片至微信官方图床，零防盗链破图。',
      },
    ],
  },
  'model-stats': {
    section: '运营遥测中心',
    title: '模型 Token 成本与毛利核算',
    subtitle: '对比平台共享池上游采购人民币成本与客户算力核销收入，实时监控商业化毛利安全垫。',
    metrics: [
      { label: '本月累计消耗 Token', value: '18.4 亿', sub: '输入 6.2 亿 / 输出 12.2 亿' },
      { label: '上游 API 实际采购成本', value: '¥4,826', sub: 'DeepSeek 主力承接降本显著' },
      { label: '对应核销客户算力值', value: '1,420 万点', sub: '综合算力毛利率 78.4%' },
      { label: '自带私有 Key 免扣占比', value: '16.2%', sub: '旗舰版大客户自备密钥流量' },
    ],
    headers: ['模型结算通道', '本月输入/输出量', '上游采购成本 (¥)', '折算核销算力', '毛利安全评级'],
    rows: [
      {
        id: 'COST-DS',
        primary: 'DeepSeek-V3 高速主力池',
        secondary: 'deepseek-chat · 官方企业高并发组',
        col3: '11.6 亿 Tokens',
        col4: '¥2,490.00',
        col5: '912 万点算力',
        status: 'ok',
        statusText: '高毛利主力',
        detailNote: '中文长文逻辑严密且单位千字成本仅约 ¥0.012。',
      },
      {
        id: 'COST-QWEN',
        primary: '通义千问 Qwen-Plus 均衡池',
        secondary: 'qwen-plus-latest · 阿里云百炼',
        col3: '4.9 亿 Tokens',
        col4: '¥1,518.00',
        col5: '386 万点算力',
        status: 'ok',
        statusText: '稳健备路',
        detailNote: '多平台改写与热点摘要低延迟首选。',
      },
      {
        id: 'COST-R1',
        primary: 'DeepSeek-R1 深度推理池',
        secondary: 'deepseek-reasoner · 行业白皮书专供',
        col3: '1.9 亿 Tokens',
        col4: '¥818.00',
        col5: '122 万点算力',
        status: 'ok',
        statusText: '高单价倍率',
        detailNote: '按 2.5 倍算力倍率权威扣费，严禁信任客户端上报字数。',
      },
    ],
  },
  'credit-ledger': {
    section: '运营遥测中心',
    title: '不可篡改算力流水账本',
    subtitle: '服务端事务行锁 + idempotency_key 幂等记账流水，完整追踪冻结、实扣、退回与手工调账。',
    metrics: [
      { label: '今日账本写入笔数', value: '19,482 笔', sub: '幂等防重拦截重复提交 14 次' },
      { label: '今日实扣算力总量', value: '99.1 万点', sub: '零负余额击穿事故' },
      { label: '任务失败自动退回', value: '1.42 万点', sub: '100% 事务级原路解冻退回' },
      { label: '后台财务手工调账', value: '6 笔', sub: '均附带合同编号与操作人签名' },
    ],
    headers: ['幂等流水号 (Idempotency Key)', '归属客户', '账本事件类型', '变动点数 / 变动后余额', '记账时间'],
    rows: [
      {
        id: 'LDG-1',
        primary: 'idem_art_20261231_99241_settle',
        secondary: '关联任务 #SM-99241 · DeepSeek-V3 (2,140 tok)',
        col3: '恒泰精密 (@hengtai_mfg)',
        col4: '生成完成实扣',
        col5: '-32 点 · 余 384,200',
        status: 'ok',
        statusText: '已结算落库',
        detailNote: '预冻结 40 点，按服务端实际 completion_tokens 权威结算实扣 32 点，解冻退差 8 点。',
      },
      {
        id: 'LDG-2',
        primary: 'idem_admin_grant_20261231_8810',
        secondary: '操作人：林管理员 · 合同编号 HT-2026-1209',
        col3: '华航供应链 (@huahang_cargo)',
        col4: '商务合同充值',
        col5: '+50,000 点 · 余 452,000',
        status: 'ok',
        statusText: '人工入账',
        detailNote: '年度旗舰矩阵版续约赠送算力包入账。',
      },
      {
        id: 'LDG-3',
        primary: 'idem_art_20261231_99217_refund',
        secondary: '关联任务 #SM-99217 · 上游超时回滚',
        col3: '北岸美妆 (@beian_beauty)',
        col4: '异常全额解冻退回',
        col5: '+0 点 (退冻 40) · 余 126,500',
        status: 'warn',
        statusText: '幂等已冲正',
        detailNote: '上游通道触发熔断未产出有效正文，预冻结算力已原子回滚。',
      },
    ],
  },
  rbac: {
    section: '超管权限治理',
    title: '平台管理员与角色权限矩阵',
    subtitle: '严格隔离 Admin Realm 与 Client Realm 鉴权令牌，按最小权限原则分配运营、财务与研发职责。',
    primaryAction: '新增后台管理员',
    metrics: [
      { label: '在职后台管理员', value: '8 人', sub: '全部强制开启强口令策略' },
      { label: '内置职责角色组', value: '4 组', sub: '超管 / 客户运营 / 财务审计 / 运维' },
      { label: '写路由门禁覆盖率', value: '100%', sub: 'verify_gate_coverage 自检通过' },
      { label: '跨 Realm 越权拦截', value: '0 漏洞', sub: '双密钥 JWT 物理隔离' },
    ],
    headers: ['管理员姓名 / 账号', '所属权限角色', '负责治理域', '最近登录 IP 与时间', '账号状态'],
    rows: [
      {
        id: 'ADM-01',
        primary: '林管理员 (admin)',
        secondary: 'admin@getfa.cn',
        col3: '平台超级管理员',
        col4: '全量系统设置、通道密钥与财务终审',
        col5: '10.16.0.12 · 在线',
        status: 'ok',
        statusText: '正常在线',
        detailNote: '拥有总管理后台全部菜单与高危变更操作权限。',
      },
      {
        id: 'ADM-02',
        primary: '陈运营 (ops_chen)',
        secondary: 'chen.ops@getfa.cn',
        col3: '客户成功与认证审核专员',
        col4: '客户开户、实名核验、14 平台配额微调',
        col5: '10.16.0.38 · 18 分钟前',
        status: 'ok',
        statusText: '正常',
        detailNote: '仅开放客户服务域，不可查看大模型 API 原始凭据与系统存储密钥。',
      },
      {
        id: 'ADM-03',
        primary: '周财务 (fin_zhou)',
        secondary: 'finance@getfa.cn',
        col3: '财务结算与算力审计员',
        col4: '套餐开通续费、算力调账、流水对账导出',
        col5: '10.16.0.45 · 今日 17:40',
        status: 'ok',
        statusText: '正常',
        detailNote: '具备算力账本只读审计与合同充值复核权限。',
      },
    ],
  },
  'cms-api': {
    section: '超管权限治理',
    title: '企业站点 CMS API 适配器标准库',
    subtitle: '维护主流建站系统免插件入库协议模板，内置私网 IP / 元数据地址 SSRF 防护校验。',
    primaryAction: '注册新适配器',
    metrics: [
      { label: '官方内置适配器', value: '6 种', sub: '覆盖国内 92% 企业建站系统' },
      { label: '关联在线企业站', value: '264 站', sub: '统一 UTF-8 HTML 清洗规范' },
      { label: 'SSRF 恶意地址拦截', value: '100% 开启', sub: '禁连 127.0.0.1 / 169.254.* / 内网段' },
      { label: '签名验签加密标准', value: 'HMAC-SHA256', sub: '防重放时间戳窗口 300s' },
    ],
    headers: ['CMS 系统名称', '协议驱动标识', '鉴权方式', '线上接入站点数', '维护状态'],
    rows: [
      {
        id: 'CMS-PBOOT',
        primary: 'PbootCMS 企业建站免插件直推协议',
        secondary: 'adapter.pbootcms.v2',
        col3: 'AppID + 时间戳 MD5/HMAC 签名',
        col4: '118 个企业站',
        col5: '兼容 v3.0 ~ v3.2.x',
        status: 'ok',
        statusText: '官方主力维护',
        detailNote: '国内制造业官网最常用建站系统，支持栏目自动同步与缩略图直传。',
      },
      {
        id: 'CMS-WP',
        primary: 'WordPress REST API v2 标准连接器',
        secondary: 'adapter.wordpress.rest',
        col3: 'Application Passwords (HTTPS)',
        col4: '86 个企业站',
        col5: '兼容 WP 5.6 ~ 6.7+',
        status: 'ok',
        statusText: '官方主力维护',
        detailNote: '完美适配外贸跨境独立站与 Yoast / RankMath SEO 字段写入。',
      },
      {
        id: 'CMS-EYOU',
        primary: '易优 EyouCMS 政企门户发布适配器',
        secondary: 'adapter.eyoucms.webhook',
        col3: '独立入库密钥 Token',
        col4: '44 个企业站',
        col5: '兼容 v1.6+',
        status: 'ok',
        statusText: '稳定运行',
        detailNote: '支持多城市分站标签与自定义字段映射。',
      },
    ],
  },
  'operation-logs': {
    section: '超管权限治理',
    title: '管理后台高危操作审计日志',
    subtitle: '全量记录超管登录、套餐调价、算力手工入账、通道切换与免密代登录行为，留存 180 天。',
    metrics: [
      { label: '近 30 日审计事件', value: '2,840 条', sub: '只追加写入，禁止篡改删除' },
      { label: '今日敏感权限变更', value: '11 条', sub: '全部匹配工单备注' },
      { label: '免密进入客户台审计', value: '4 次', sub: '单次票据 60 秒即焚' },
      { label: '异常异地登录告警', value: '0 次', sub: '办公网白名单校验正常' },
    ],
    headers: ['审计事件 / 目标对象', '执行管理员', '变更前后快照摘要', '来源 IP', '发生时间'],
    rows: [
      {
        id: 'LOG-904',
        primary: '手工调账充值算力 (+50,000 点)',
        secondary: '目标客户：深圳华航跨境供应链 (@huahang_cargo)',
        col3: '林管理员 (admin)',
        col4: '402,000 → 452,000 点',
        col5: '2026-12-31 22:04:19',
        status: 'ok',
        statusText: '已归档',
        detailNote: '审计事由：年度旗舰矩阵版续约合同 HT-2026-1209 赠送算力包。',
      },
      {
        id: 'LOG-903',
        primary: '调整大模型通道单日熔断预算',
        secondary: '目标通道：DeepSeek-V3 主力高速池',
        col3: '林管理员 (admin)',
        col4: '日限额 ¥1,200 → ¥1,500',
        col5: '2026-12-31 21:32:05',
        status: 'ok',
        statusText: '已归档',
        detailNote: '跨年营销发文高峰扩容主通道日预算上限。',
      },
      {
        id: 'LOG-902',
        primary: '签发客户工作台免密排障票据',
        secondary: '目标客户：成都瑞德财税咨询 (@ruide_tax)',
        col3: '陈运营 (ops_chen)',
        col4: 'TTL 60s 一次性只读排障会话',
        col5: '2026-12-31 20:15:44',
        status: 'warn',
        statusText: '敏感审计',
        detailNote: '协助客户排查 PbootCMS 栏目映射编号配置错误。',
      },
    ],
  },
}

const DOT_MAP = {
  ok: 'bg-emerald-500',
  warn: 'bg-amber-500',
  err: 'bg-rose-500',
  muted: 'bg-zinc-400',
}

function ModuleArchetypePage() {
  const { slug } = Route.useParams()
  const config = MODULE_REGISTRY[slug] ?? MODULE_REGISTRY.products!
  const [keyword, setKeyword] = useState('')
  const [selectedRow, setSelectedRow] = useState<ModuleRow | null>(null)
  const [approvedIds, setApprovedIds] = useState<Record<string, boolean>>({})

  const filteredRows = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    if (!q) return config.rows
    return config.rows.filter(
      (r) =>
        r.primary.toLowerCase().includes(q) ||
        r.secondary.toLowerCase().includes(q) ||
        r.col3.toLowerCase().includes(q) ||
        r.col4.toLowerCase().includes(q)
    )
  }, [config.rows, keyword])

  return (
    <>
      <TopBar section={config.section} title={config.title} />

      <Main className='flex flex-1 flex-col gap-5'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h1 className='text-lg font-semibold tracking-tight'>
              {config.title}
            </h1>
            <p className='text-xs text-muted-foreground'>{config.subtitle}</p>
          </div>
          <div className='flex items-center gap-2'>
            <Button
              variant='outline'
              size='sm'
              className='h-8 text-xs'
              onClick={() => toast.success(`已刷新「${config.title}」最新实时快照`)}
            >
              <RefreshCw className='me-1.5 size-3.5' />
              刷新数据
            </Button>
            {config.primaryAction && (
              <Button
                size='sm'
                className='h-8 text-xs'
                onClick={() =>
                  toast.info(`预览模式：已触发「${config.primaryAction}」交互编排入口`)
                }
              >
                <Plus className='me-1.5 size-3.5' />
                {config.primaryAction}
              </Button>
            )}
          </div>
        </div>

        {/* 4 卡核心指标摘要 */}
        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          {config.metrics.map((m) => (
            <Card key={m.label} className='gap-1.5 py-3.5 shadow-2xs'>
              <CardContent className='px-4'>
                <div className='text-xs text-muted-foreground'>{m.label}</div>
                <div className='mt-1 font-mono text-xl font-semibold tracking-tight text-foreground tabular-nums'>
                  {m.value}
                </div>
                <div className='mt-1 text-[11px] text-muted-foreground'>
                  {m.sub}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* 工具栏与数据表 */}
        <div className='flex flex-col gap-3'>
          <div className='flex flex-wrap items-center justify-between gap-2'>
            <div className='relative w-64'>
              <SearchIcon className='pointer-events-none absolute top-2.5 left-2.5 size-3.5 text-muted-foreground' />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={`检索${config.title}记录...`}
                className='h-8 pl-8 text-xs'
              />
            </div>
            <span className='text-xs text-muted-foreground tabular-nums'>
              当前显示 <strong className='text-foreground'>{filteredRows.length}</strong> 条核心记录
            </span>
          </div>

          <div className='overflow-hidden rounded-lg border border-border/80 bg-card'>
            <Table>
              <TableHeader>
                <TableRow className='bg-muted/30 hover:bg-muted/30'>
                  {config.headers.map((h) => (
                    <TableHead key={h} className='h-9 text-xs font-medium'>
                      {h}
                    </TableHead>
                  ))}
                  <TableHead className='h-9 text-end text-xs font-medium'>
                    操作
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRows.map((row) => {
                  const platform = row.platformCode
                    ? SELF_MEDIA_PLATFORMS.find((p) => p.key === row.platformCode)
                    : undefined
                  const isApproved = approvedIds[row.id]
                  const effectiveStatus = isApproved ? 'ok' : row.status
                  const effectiveText = isApproved ? '已核准通过' : row.statusText

                  return (
                    <TableRow key={row.id} className='h-12'>
                      <TableCell className='py-2'>
                        <div className='flex items-center gap-2.5'>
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
                              onClick={() => setSelectedRow(row)}
                              className='truncate text-start text-xs font-medium text-foreground hover:underline'
                            >
                              {row.primary}
                            </button>
                            <div className='truncate font-mono text-[11px] text-muted-foreground'>
                              {row.secondary}
                            </div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className='py-2 font-mono text-xs tabular-nums'>
                        {row.col3}
                      </TableCell>
                      <TableCell className='py-2 text-xs'>{row.col4}</TableCell>
                      <TableCell className='py-2 font-mono text-xs text-muted-foreground tabular-nums'>
                        {row.col5}
                      </TableCell>
                      <TableCell className='py-2'>
                        <div className='flex items-center gap-1.5 text-xs whitespace-nowrap'>
                          <span
                            className={cn(
                              'size-1.5 rounded-full',
                              DOT_MAP[effectiveStatus]
                            )}
                          />
                          <span>{effectiveText}</span>
                        </div>
                      </TableCell>
                      <TableCell className='py-2 text-end'>
                        <div className='flex items-center justify-end gap-1'>
                          {slug === 'authentication' &&
                            effectiveStatus === 'warn' && (
                              <Button
                                variant='outline'
                                size='sm'
                                className='h-7 px-2 text-xs'
                                onClick={() => {
                                  setApprovedIds((p) => ({
                                    ...p,
                                    [row.id]: true,
                                  }))
                                  toast.success(
                                    `已核准「${row.primary}」企业实名认证`
                                  )
                                }}
                              >
                                <Check className='me-1 size-3' />
                                核准
                              </Button>
                            )}
                          <Button
                            variant='ghost'
                            size='sm'
                            className='h-7 px-2 text-xs'
                            onClick={() => setSelectedRow(row)}
                          >
                            详情
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        </div>
      </Main>

      <Sheet
        open={!!selectedRow}
        onOpenChange={(open) => !open && setSelectedRow(null)}
      >
        <SheetContent className='sm:max-w-[460px]'>
          {selectedRow && (
            <>
              <SheetHeader className='text-start'>
                <div className='flex items-center gap-2'>
                  <Badge variant='outline' className='font-mono text-[10px]'>
                    {selectedRow.id}
                  </Badge>
                  <span className='text-xs text-muted-foreground'>
                    {config.title}
                  </span>
                </div>
                <SheetTitle className='pt-1 text-base font-semibold'>
                  {selectedRow.primary}
                </SheetTitle>
                <SheetDescription className='font-mono text-xs'>
                  {selectedRow.secondary}
                </SheetDescription>
              </SheetHeader>

              <div className='mt-6 space-y-4 px-4 text-xs'>
                <div className='divide-y divide-border/70 rounded-lg border border-border/80'>
                  {[
                    { k: config.headers[1], v: selectedRow.col3 },
                    { k: config.headers[2], v: selectedRow.col4 },
                    { k: config.headers[3], v: selectedRow.col5 },
                    { k: config.headers[4], v: selectedRow.statusText },
                  ].map((pair) => (
                    <div
                      key={pair.k}
                      className='flex items-center justify-between gap-4 px-3.5 py-2.5'
                    >
                      <span className='text-muted-foreground'>{pair.k}</span>
                      <span className='font-mono font-medium text-foreground'>
                        {pair.v}
                      </span>
                    </div>
                  ))}
                </div>

                <div className='rounded-lg border border-border/80 bg-muted/25 p-3.5 leading-relaxed text-foreground/90'>
                  <div className='mb-1 font-semibold text-foreground'>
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
