export interface EventEffect {
  cash?: number
  computeGw?: number
  talent?: number
  score?: number
  share?: number
}

export interface EventEffectTag {
  text: string
  positive: boolean
}

export interface EventChoice {
  id: string
  label: string
  desc: string
  effectTags: readonly EventEffectTag[]
  effect?: EventEffect
  outcomeHint: string
}

export interface StoryEvent {
  id: string
  triggerDate: string
  tag: string
  title: string
  subtitle?: string
  body: readonly string[]
  choices: readonly EventChoice[]
}

export const storyEvents: readonly StoryEvent[] = [
  {
    id: 'opening_new_start',
    triggerDate: '2025-06-20',
    tag: '序幕事件 · 创业启程',
    title: '新的开始',
    subtitle: '中关谷 · 2025 年 6 月 20 日',
    body: [
      '晨光掠过中关谷 36 层的落地窗，{company} 的天使与战略轮资金刚刚完成交割。账上躺着 100 亿美元现金、2 GW 预留算力，以及 6 位愿意押注下一代范式的核心研究员。',
      '此刻的全球大模型榜单上，CloseAI 与双子座仍高居山巅，而 {company} 刚刚挤进前十。距离 2026 年 12 月 20 日的行业终局只剩 548 天——董事会把全部路线决定权交给了你。',
      '踏出第一步之前，你决定如何重组公司的初始筹码？',
    ],
    choices: [
      {
        id: 'recruit_core',
        label: '高薪挖角顶尖学者',
        desc: '开出天价签字费与安家期权，从大厂实验室直接签下两位核心研究员，大幅提升科技树与训练并行上限。',
        effectTags: [
          { text: '核心人才 +2 人', positive: true },
          { text: '现金 -$12 亿', positive: false },
        ],
        effect: { talent: 2, cash: -1_200_000_000 },
        outcomeHint: '新的开始：两位顶尖学者加盟（人才 +2 人，现金 -$12 亿）',
      },
      {
        id: 'lock_compute',
        label: '重金锁死集群算力',
        desc: '趁中关谷电力配额尚未全面涨价，预付长期机房押金锁死大片算力集群，为旗舰级 Scaling Law 训练铺路。',
        effectTags: [
          { text: '总算力 +0.8 GW', positive: true },
          { text: '现金 -$15 亿', positive: false },
        ],
        effect: { computeGw: 0.8, cash: -1_500_000_000 },
        outcomeHint: '新的开始：已锁死长期集群配额（总算力 +0.8 GW，现金 -$15 亿）',
      },
      {
        id: 'sublease_cash',
        label: '转租冗余配额，拉满现金弹药',
        desc: '趁外部厂商算力紧缺，将初期闲置的部分机房配额打包转租变现，换取充裕现金储备应对长期烧钱大战。',
        effectTags: [
          { text: '现金 +$18 亿', positive: true },
          { text: '总算力 -0.4 GW', positive: false },
        ],
        effect: { cash: 1_800_000_000, computeGw: -0.4 },
        outcomeHint: '新的开始：冗余配额变现到账（现金 +$18 亿，总算力 -0.4 GW）',
      },
    ],
  },
  {
    id: 'compute_crunch_2025_09',
    triggerDate: '2025-09-15',
    tag: '行业事件 · 算力争夺',
    title: '算力荒与黑市配额',
    subtitle: '中关谷电力与机房全面告急',
    body: [
      '入秋之后，全球头部实验室集体开启新一轮万亿参数军备竞赛，中关谷周边机房电力与高端卡配额一夜之间水涨船高。',
      '一家算力供应商私下联系到 {company}，愿意以 8 亿美元的价格转让 0.8 GW 长期稳定配额；团队内部也有人建议趁高价反手转租闲置节点套现。',
    ],
    choices: [
      {
        id: 'buy_quota',
        label: '果断吃下长期配额',
        desc: '用现金换确定性，大幅拓宽多条科技树路线同时并行研发的算力上限。',
        effectTags: [
          { text: '总算力 +0.8 GW', positive: true },
          { text: '现金 -$8 亿', positive: false },
        ],
        effect: { cash: -800_000_000, computeGw: 0.8 },
        outcomeHint: '已购入 0.8 GW 长期算力配额（现金 -$8 亿）！',
      },
      {
        id: 'sell_quota',
        label: '趁高价转租部分闲置算力',
        desc: '在算力溢价高点套现 6 亿美元，但可用集群规模将随之缩水。',
        effectTags: [
          { text: '现金 +$6 亿', positive: true },
          { text: '总算力 -0.3 GW', positive: false },
        ],
        effect: { cash: 600_000_000, computeGw: -0.3 },
        outcomeHint: '高位转租配额套现（现金 +$6 亿，总算力 -0.3 GW）。',
      },
    ],
  },
  {
    id: 'open_source_wave_2026_01',
    triggerDate: '2026-01-15',
    tag: '行业事件 · 生态博弈',
    title: '2026 开源浪潮',
    subtitle: '全球开发者峰会向 {company} 发出邀请',
    body: [
      '2026 年伊始，开源社区围绕原生稀疏注意力、强化学习推理与新范式展开热烈讨论，开发者们正迫切寻找能够挑战闭源巨头的新星。',
      '顶级全球开发者峰会邀请 {company} 登台发表主题演讲。你可以借机公开阶段性技术报告拉升口碑，也可以趁峰会低调挖角顶尖学者。',
    ],
    choices: [
      {
        id: 'publish_report',
        label: '公开核心技术白皮书',
        desc: '用扎实的实验数据征服开源社区，但筹办开源大会与开放接口需投入一笔专项预算。',
        effectTags: [
          { text: '模型评测 +2 分', positive: true },
          { text: '市占率 +2%', positive: true },
          { text: '现金 -$4 亿', positive: false },
        ],
        effect: { score: 2, share: 2, cash: -400_000_000 },
        outcomeHint: '技术白皮书引发热议：模型评测 +2 分，市占率 +2%（现金 -$4 亿）！',
      },
      {
        id: 'poach_scholars',
        label: '低调招揽顶尖学者',
        desc: '投入 6 亿美元签约费，在峰会后台签下两位前沿方向学术带头人。',
        effectTags: [
          { text: '核心人才 +2 人', positive: true },
          { text: '现金 -$6 亿', positive: false },
        ],
        effect: { cash: -600_000_000, talent: 2 },
        outcomeHint: '两位顶尖学者正式加盟 {company}（总人才 +2 人，现金 -$6 亿）！',
      },
    ],
  },
  {
    id: 'final_sprint_2026_08',
    triggerDate: '2026-08-20',
    tag: '终局事件 · 最后一战',
    title: '终局百日冲刺',
    subtitle: '距离 2026-12-20 终局不足四个月',
    body: [
      '时间指针指向 2026 年 8 月下旬，全球模型榜与市场占有率的终局对决正式打响。{company} 的表现已经引起华尔街与中关谷资本的高度关注。',
      '老股东表示愿意在最后阶段再提供一次战略支援，但也附带了明确的商业或资源交换条件。',
    ],
    choices: [
      {
        id: 'take_funding',
        label: '接受附带条款的战略追投',
        desc: '立刻补充 15 亿美元冲刺弹药，但需向股东合作方开放部分内部算力配额。',
        effectTags: [
          { text: '现金 +$15 亿', positive: true },
          { text: '总算力 -0.3 GW', positive: false },
        ],
        effect: { cash: 1_500_000_000, computeGw: -0.3 },
        outcomeHint: '战略追投到账：现金 +$15 亿，总算力 -0.3 GW！',
      },
      {
        id: 'bring_team',
        label: '高薪引入系统架构小队',
        desc: '花费 9 亿美元引入成建制系统团队并附带合作机房算力，全力加速最后冲刺。',
        effectTags: [
          { text: '核心人才 +2 人', positive: true },
          { text: '总算力 +0.5 GW', positive: true },
          { text: '现金 -$9 亿', positive: false },
        ],
        effect: { talent: 2, computeGw: 0.5, cash: -900_000_000 },
        outcomeHint: '系统架构小队就位：总人才 +2 人，总算力 +0.5 GW（现金 -$9 亿）！',
      },
    ],
  },
]

export function formatEventText(text: string, company: string): string {
  return text.replaceAll('{company}', company)
}
