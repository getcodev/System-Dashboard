import iconBaijiahao from '@/assets/self-media/baijiahao.png'
import iconBilibili from '@/assets/self-media/bilibili.png'
import iconChannels from '@/assets/self-media/channels.svg'
import iconCtrip from '@/assets/self-media/ctrip.svg'
import iconDouyin from '@/assets/self-media/douyin.svg'
import iconEastmoney from '@/assets/self-media/eastmoney.svg'
import iconKuaishou from '@/assets/self-media/kuaishou.svg'
import iconMeipian from '@/assets/self-media/meipian.svg'
import iconNetease from '@/assets/self-media/netease.png'
import iconSohu from '@/assets/self-media/sohu.png'
import iconToutiao from '@/assets/self-media/toutiao.png'
import iconWechatMp from '@/assets/self-media/wechat_mp.png'
import iconXiaohongshu from '@/assets/self-media/xiaohongshu.svg'
import iconZhihu from '@/assets/self-media/zhihu.svg'
import {
  ALL_MEDIA_BIND_PLATFORMS,
  type MediaBindPlatformMeta,
} from '@/contracts/admin-dto'

const PLATFORM_ICON_MAP: Record<string, string> = {
  baijiahao: iconBaijiahao,
  sohu: iconSohu,
  toutiao: iconToutiao,
  wechat_mp: iconWechatMp,
  netease: iconNetease,
  meipian: iconMeipian,
  bilibili: iconBilibili,
  ctrip: iconCtrip,
  eastmoney: iconEastmoney,
  zhihu: iconZhihu,
  xiaohongshu: iconXiaohongshu,
  kuaishou: iconKuaishou,
  douyin: iconDouyin,
  channels: iconChannels,
}

export interface MediaPlatformVisual extends MediaBindPlatformMeta {
  icon: string
}

export const MEDIA_PLATFORM_VISUALS: readonly MediaPlatformVisual[] =
  ALL_MEDIA_BIND_PLATFORMS.map((item) => ({
    ...item,
    icon: PLATFORM_ICON_MAP[item.key] || iconBaijiahao,
  }))

export function getPlatformIcon(key: string): string | undefined {
  return PLATFORM_ICON_MAP[key]
}

export function getPlatformName(key: string): string {
  if (key === 'website') return '企业官网 CMS'
  return (
    ALL_MEDIA_BIND_PLATFORMS.find((p) => p.key === key)?.name || key
  )
}
