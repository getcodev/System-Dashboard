import iconBaijiahao from '@/assets/self-media/baijiahao.png'
import iconSohu from '@/assets/self-media/sohu.png'
import iconToutiao from '@/assets/self-media/toutiao.png'
import iconWechatMp from '@/assets/self-media/wechat_mp.png'
import iconNetease from '@/assets/self-media/netease.png'
import iconBilibili from '@/assets/self-media/bilibili.png'
import iconCtrip from '@/assets/self-media/ctrip.svg'
import iconEastmoney from '@/assets/self-media/eastmoney.svg'
import iconMeipian from '@/assets/self-media/meipian.svg'
import iconZhihu from '@/assets/self-media/zhihu.svg'
import iconXiaohongshu from '@/assets/self-media/xiaohongshu.svg'
import iconKuaishou from '@/assets/self-media/kuaishou.svg'
import iconDouyin from '@/assets/self-media/douyin.svg'
import iconChannels from '@/assets/self-media/channels.svg'

export interface SelfMediaPlatformDef {
  key: string
  name: string
  icon: string
  supported: boolean
  defaultLimit: number
}

export const SELF_MEDIA_PLATFORMS: SelfMediaPlatformDef[] = [
  { key: 'baijiahao', name: '百家号', icon: iconBaijiahao, supported: true, defaultLimit: 15 },
  { key: 'wechat_mp', name: '微信公众号', icon: iconWechatMp, supported: true, defaultLimit: 5 },
  { key: 'toutiao', name: '今日头条', icon: iconToutiao, supported: true, defaultLimit: 10 },
  { key: 'sohu', name: '搜狐号', icon: iconSohu, supported: true, defaultLimit: 5 },
  { key: 'netease', name: '网易号', icon: iconNetease, supported: true, defaultLimit: 6 },
  { key: 'meipian', name: '美篇', icon: iconMeipian, supported: true, defaultLimit: 3 },
  { key: 'xiaohongshu', name: '小红书', icon: iconXiaohongshu, supported: false, defaultLimit: 5 },
  { key: 'zhihu', name: '知乎', icon: iconZhihu, supported: false, defaultLimit: 5 },
  { key: 'bilibili', name: '哔哩哔哩', icon: iconBilibili, supported: false, defaultLimit: 3 },
  { key: 'douyin', name: '抖音图文', icon: iconDouyin, supported: false, defaultLimit: 5 },
  { key: 'channels', name: '微信视频号', icon: iconChannels, supported: false, defaultLimit: 3 },
  { key: 'kuaishou', name: '快手号', icon: iconKuaishou, supported: false, defaultLimit: 5 },
  { key: 'eastmoney', name: '财富号', icon: iconEastmoney, supported: false, defaultLimit: 3 },
  { key: 'ctrip', name: '携程社区', icon: iconCtrip, supported: false, defaultLimit: 2 },
]
