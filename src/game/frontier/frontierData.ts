import { moonshots } from '../simulation/challenges'
import { abcSource, classics, kakeyaSource, probability } from './projectsClassics'
import { discrete } from './projectsDiscrete'
import { space } from './projectsSpace'

export type FrontierSource = readonly [title: string, url: string]

export type ProjectOption = readonly [
  name: string,
  cost: string,
  headline: string,
  fallout: string,
  outcome: string,
  quote: string,
]

export interface FrontierUpdate {
  readonly date: string
  readonly source: FrontierSource
  readonly note: string
}

export interface FrontierProject {
  readonly field: string
  readonly branch?: string
  readonly art?: string
  readonly title: string
  readonly code: string
  readonly focus: string
  readonly stamp: string
  readonly question?: string
  readonly note?: string
  readonly source?: FrontierSource
  readonly update?: FrontierUpdate
  readonly brief: string
  readonly options: readonly ProjectOption[]
}

export interface FrontierNewsItem {
  readonly date: string
  readonly topic: string
  readonly field: string
  readonly kind: string
  readonly org: string
  readonly short: string
  readonly title: string
  readonly report: string
  readonly links: readonly FrontierSource[]
  readonly impact: string
  readonly prompt: string
}

// Only the dated reports and their sources describe real events. The outlook is fictional.
export const news: FrontierNewsItem[] = [
  {
    date: '2026-12-12',
    topic: 'riemann',
    field: '数学',
    kind: '形式核验',
    org: 'OpenAI',
    short: 'OpenAI 将黎曼猜想推向更广范围',
    title: 'OpenAI 公布扩展黎曼猜想证明，机器核验通过',
    report:
      '这次的目标覆盖所有数域的戴德金 ζ 函数。MIT 数学家 Andrew Sutherland 复核了 OpenAI 公开的 Lean 文件。扩展黎曼猜想这一组检查全部通过。他也指出，形式化命题是否完整对应论文里的主张，还要另行判断。',
    links: [
      [
        'OpenAI 数学手稿',
        'https://github.com/openai/math/blob/main/preprints/The-extended-Riemann-hypothesis-for-Dedekind-zeta-functions-December-11-2026/README.md',
      ],
      ['MIT 核验记录', 'https://math.mit.edu/~drew/erh/'],
    ],
    impact:
      'OpenAI 抢走数学版头条，Claude 仍保有经典命题的首发声望。记者转向你们，问谁能把证明讲给人听。',
    prompt: '重演黎曼首发之争',
  },
  {
    date: '2026-12-10',
    topic: 'goldbach',
    field: '数学',
    kind: '媒体报道',
    org: 'Our Proof',
    short: '民间团队推进哥德巴赫「1 + 2」',
    title: '网友和 AI 组团攻关，哥德巴赫走到哪一步了？',
    report:
      '《中国科学报》报道，两支团队分别把陈氏“1 + 2”推进到每个大于 2 的偶数，并公开了形式化代码。这里的第二项可以是两个素数的乘积。强哥德巴赫猜想要求两项都是素数，二者差了关键的一步。',
    links: [
      ['中国科学报 · 12 月 10 日报道', 'https://news.sciencenet.cn/htmlnews/2026/12/576160.shtm'],
    ],
    impact:
      '开放协作团队吸引了开发者。你们开始收到公开代码的要求，公关稿却把「1 + 2」排成了「1 + 1」。',
    prompt: '审阅哥德巴赫发布稿',
  },
  {
    date: '2026-11-21',
    topic: 'riemann',
    field: '数学',
    kind: '形式核验',
    org: 'Anthropic',
    short: 'Claude 参与的黎曼猜想证明通过核验',
    title: '一千七百万行代码，黎曼猜想证明通过 Lean 核验',
    report:
      '11 月 20 日，数学家 Levent Alpöge 公布与 Claude 合作完成的形式化证明。次日，Lean 与 Mathlib 社区确认经典黎曼猜想的命题表述及证明通过核验。这里记录的是形式化核验，奖项评定另有流程。',
    links: [
      [
        'Lean 社区核验公告',
        'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/',
      ],
      ['滑铁卢大学数学系资料', 'https://www.math.uwaterloo.ca/~mrubinst/alpoge_claude_grh/'],
    ],
    impact:
      'Anthropic 的学术声望上升，数学人才优先考虑对方的邀约。你的模型在一场评测里赢了两分，却没拿到一条采访。',
    prompt: '回到公布前夜，争夺首发',
  },
  {
    date: '2026-11-17',
    topic: 'physics',
    field: '理论物理',
    kind: '研究公告',
    org: 'Anthropic',
    short: 'Claude 挑战黑洞物理的两道难题',
    title: '量子引力研究有新解，Claude 把两个领域连了起来',
    report:
      'Anthropic 报告，Claude Fable 5.2 在一个理论模型中完成了与黑洞形成相变有关的计算，并给出一种检验量子引力理论的方法在简化情形下的精确极限。研究团队已公布两篇预印本。',
    links: [['Anthropic 研究公告', 'https://www.anthropic.com/research/claude-black-hole-physics']],
    impact:
      'Anthropic 获得理论物理实验室的关注。你们的合作方愿意提供一组独立计算结果，条件是双方共同署名。',
    prompt: '评估联合研究邀请',
  },
  {
    date: '2026-11-13',
    topic: 'goldbach',
    field: '数学',
    kind: '条件性结果',
    org: '山东大学',
    short: '强哥德巴赫有了条件性证明',
    title: '哥德巴赫猜想有新进展，标题里两个词不能删',
    report:
      '山东大学公布 Li 和 Liu 的研究。结论针对「充分大」的偶数，并且「有条件」。它依赖狄利克雷 L 函数的广义黎曼假设，以及两个额外谱假设中的一个。即使解决前一道难题，后面的条件仍要单独处理。',
    links: [['山东大学论文摘要', 'https://mrc.sdu.edu.cn/english/info/1018/1514.htm']],
    impact: '数论团队的身价上升。记者开始追问每一个「已解决」背后的前提，你们还有半小时改发布稿。',
    prompt: '审阅哥德巴赫发布稿',
  },
  {
    date: '2026-11-10',
    topic: 'robot',
    field: '具身智能',
    kind: '厂商实测',
    org: 'Google DeepMind',
    short: 'Gemini 进入奔驰零件分拣试验',
    title: '机器人上了产线，剩下的 4% 怎么办？',
    report:
      'Google DeepMind 公开 Gemini Robotics 2.5 的测试结果。在奔驰生产线的一次概念验证中，Apollo 2 执行汽车零件拣选和装盘，厂商报告成功率为 96%。这一数字只对应特定任务及试验环境。',
    links: [
      [
        'Google DeepMind 测试说明',
        'https://deepmind.google/blog/gemini-robotics-2-5-accelerates-real-world-physical-intelligence/',
      ],
    ],
    impact:
      'Google 的工业客户询盘增加。你们的潜在买家取消了视频演示，要求在陌生环境中连续工作，不准剪辑。',
    prompt: '去做一场不剪辑的演示',
  },
  {
    date: '2026-08-10',
    topic: 'riemann',
    field: '数学',
    kind: '阶段进展',
    org: 'Anthropic',
    short: 'Claude 提高零点比例的已知下界',
    title: '从 41.6% 到 67.2%，距离黎曼猜想还有多远？',
    report:
      'Anthropic 宣布，研究版 Claude 提高了已知下界，能证明至少 67.2% 的相关零点落在临界线上。这个比例描述零点分布，无法用作整道问题的完成进度。',
    links: [['Anthropic 研究公告', 'https://www.anthropic.com/research/riemann-zeta']],
    impact: 'Claude 吸引了数论学者。投资人发来截图，问剩下的 32.8% 能不能在下季度做完。',
    prompt: '推演下一次抢发',
  },
]

const sample = {
  riemann: {
    field: '数学',
    branch: '数论',
    art: 'riemann',
    title: '黎曼猜想',
    code: 'M–01',
    focus: '首发权',
    stamp: '架空回放　/　11 月 19 日深夜',
    question: '黎曼 ζ 函数的所有非平凡零点，实部是否都等于 1/2？',
    note: '2026 年 11 月 21 日，Lean 与 Mathlib 社区公布命题与证明的形式核验结果。形式核验与千禧年奖评定各有程序。',
    source: [
      'Lean 社区 · 核验公告',
      'https://leanprover-community.github.io/blog/posts/riemann-hypothesis/',
    ],
    brief:
      '你们也找到了一个候选证明。距对手公开只剩一夜，唯一的空闲集群只够再跑一次。研究员怀疑形式化时漏写了一个前提。',
    options: [
      [
        '今夜抢发',
        '不等复核，先把论文送上头条。',
        '你们抢到第一条快讯，没能留下第一份证明',
        '热度暴涨 · 信用下滑',
        '次晨有人发现代码只证明了弱化命题。对手的完整证明随后通过核验。旧帖被转发得比更正多了十倍。',
        '模型没幻觉，标题先幻觉了。',
      ],
      [
        '停训一夜，补齐证明',
        '占用下一代模型的训练卡，先核对命题。',
        '凌晨四点，首份完整证明署上了你们的名字',
        '学术声望上升 · 新模型延期',
        '研究组找到遗漏，修正后把证明交给独立团队核验。你们以两小时优势拿下首发。11 月 20 日，对手照常公布成果，原本的「率先攻克」改成了「独立给出第二份证明」。',
        '全世界的素数都安排明白了，我的 API 还在排队。',
      ],
      [
        '把算力交给复核组',
        '放弃争第一，公开一套独立核验工具。',
        '别人拿走首发，大家却都在用你的工具',
        '开发者信任上升 · 曝光较低',
        '检查工具识别出三份错误的跟进稿。证明史的第一行没有你，后来每篇稿子的致谢里都有你。',
        '别人负责震惊，你们负责让大家坐稳。',
      ],
    ],
  },
  goldbach: {
    field: '数学',
    branch: '数论',
    art: 'goldbach',
    title: '强哥德巴赫猜想',
    code: 'M–02',
    focus: '证明范围',
    stamp: '架空推演　/　发布前 30 分钟',
    question: '每个大于 2 的偶数都能写成两个素数之和吗？',
    note: '有条件的结论、仅对充分大的偶数成立的结论，都需要进一步论证才能覆盖完整题目。',
    source: ['山东大学 · 条件性证明', 'https://mrc.sdu.edu.cn/english/info/1018/1514.htm'],
    brief:
      '你们的新方法允许第二项是两个素数的乘积。发布会海报却写着「所有大于 2 的偶数都能拆成两个素数」。舞台已经亮灯。',
    options: [
      [
        '照稿念',
        '保留「攻克强哥德巴赫」的宣传。',
        '全网只用了一个反问，就让发布会停了下来',
        '首日热度上升 · 合作暂停',
        '台下追问第二项为什么一定是素数。研究负责人承认尚未证明，合作方撤下了联合署名。',
        '研究部做到了 1 + 2，市场部把 2 改成了 1。',
      ],
      [
        '现场改标题',
        '公开「1 + 2」的真实范围和检查代码。',
        '小了一个标题，多了两支合作团队',
        '学术信用上升 · 热度一般',
        '两所大学复核了你们的方法，愿意共同攻下一步。董事会问为什么头条上没有「彻底解决」。',
        '第一次见 CEO 在台上用退格键救公司。',
      ],
      [
        '撤掉海报，再押一轮',
        '取消直播，把团队留给最后一步。',
        '一个月后，最值钱的结果是一条反例',
        '现金减少 · 排除一条错误路线',
        '反例推翻了你们的辅助引理，强猜想依然悬而未决。幸好没有在台上把这条路说成终点。',
        '唯一被彻底解决的，是本季度的预算。',
      ],
    ],
  },
  physics: {
    field: '理论物理',
    title: '黑洞相变',
    code: 'P–01',
    focus: '独立复核',
    stamp: '架空推演　/　联合署名截止前',
    brief:
      '你们用模型推导出一个新结果。大学团队有另一套算法，愿意独立检查。代价是分享署名，并等到下个月。',
    options: [
      [
        '独立发预印本',
        '抢在对手前公开推导和适用范围。',
        '预印本冲上头条，边界条件引发争论',
        '短期曝光上升 · 结论待复核',
        '研究员公开了所有假设，同行指出结论只在更窄范围成立。更正没有摧毁信用，却让一笔合作暂缓。',
        '黑洞不一定吞掉一切，倒是吞了我们的周末。',
      ],
      [
        '联合交叉验证',
        '让出独家署名，等另一套算法。',
        '两组人用不同方法算到了同一个答案',
        '同行信任上升 · 独家曝光减少',
        '两组结果在约定精度内相符。团队公布计算过程和适用范围，获得下期共同研究席位。',
        '第一次见我们两套代码对得上。',
      ],
      [
        '先开源计算工具',
        '暂停论文冲刺，先做别人也能用的工具。',
        '论文还在等，工具先成了新标准',
        '开发者增加 · 论文延后',
        '六个课题组用工具复算旧结果。你们错过了首发，但接到一批科研算力订单。',
        '先卖铲子，后挖黑洞。',
      ],
    ],
  },
  robot: {
    field: '具身智能',
    title: '一杯不洒的咖啡',
    code: 'R–01',
    focus: '真实交付',
    stamp: '架空推演　/　36F 咖啡吧',
    brief:
      '机器人只在固定杯位成功过。客户临时换了一个杯子，又把它往左挪了十厘米。直播马上开始，你要演示什么？',
    options: [
      [
        '只放最佳录像',
        '展示最成功的一次抓取，明确标注录播。',
        '宣传片出圈，采购单还在桌上',
        '关注上升 · 客户要求复测',
        '客户愿意再给你一次机会，条件是下次随机摆杯，连续演示二十次。',
        '视频学会了端咖啡，我还没喝到。',
      ],
      [
        '直播随机杯位',
        '直接面对新杯子，保留全部失败镜头。',
        '第七杯洒了，采购经理却留下了电话',
        '赢得试点 · 维护成本增加',
        '二十次里成功十八次。失败时机器自动停下，客户看中异常记录，批准有人值守的小范围试点。',
        '台上机器人在纠错，台下 CFO 在擦桌。',
      ],
      [
        '暂停演示，回去采数据',
        '借用行政层两周，收集不同杯型与光照。',
        '一张订单丢了，下一场盲测稳了',
        '本月收入下降 · 泛化改善',
        '客户先选了竞争对手。两周后，你们通过新杯型盲测，拿到了另一家工厂的测试资格。',
        '我司所有员工的咖啡都成了训练数据。',
      ],
    ],
  },
} satisfies Record<string, FrontierProject>

news.push(
  {
    date: '2026-12-12',
    topic: 'abc',
    field: '数学',
    kind: '形式核验',
    org: 'OpenAI',
    short: 'abc 的四项核验，红灯亮在哪里？',
    title: '经典 abc 通过核验，另一道特例为何亮了红灯？',
    report:
      'MIT 的 Andrew Sutherland 核验了 OpenAI 公开的四项形式化挑战。其中经典 abc 等三项通过全部检查，另一项四项特例在两个比对工具中出现差异。检查记录将差异定位到辅助证明项。核验对象是文件里的命题，论文原文是否完全对应要单独判断。',
    links: [abcSource],
    impact: '评测团队反复解释「哪一项通过了」。你们准备联合发稿，记者要求看每一张核验单。',
    prompt: '审查我们的联合发布稿',
  },
  {
    date: '2026-09-24',
    topic: 'kakeya',
    field: '数学',
    kind: '手稿日期',
    org: 'OpenAI',
    short: '四维挂谷，满维意味着什么？',
    title: '每个方向一条线，四维空间还藏得下多少空白？',
    report:
      'OpenAI 一份署期 9 月 24 日的预印本提出四维挂谷猜想的证明。它处理的是豪斯多夫维数。即使一个集合有完整的四个维度，也不能仅凭这一点推出它占有正的四维体积。',
    links: [kakeyaSource],
    impact: '展示四维投影的视频刷屏。展会主持人临时改了演讲稿，把「满维」念成「一定有体积」。',
    prompt: '去看四维挂谷的展台',
  },
  {
    date: '2026-09-04',
    topic: 'fermatLast',
    field: '数学',
    kind: '研究公告',
    org: 'Anthropic',
    short: 'Claude 用 Lean 重建费马大定理证明',
    title: '一千三百万行 Lean 代码，重走费马大定理证明之路',
    report:
      '怀尔斯的证明早在 1995 年就已发表。Anthropic 报告，研究员 Tianyi Peng 与 Claude 用 11 天完成了端到端的形式化工作，将数学推导写成能由计算机逐步检查的形式。',
    links: [
      ['Anthropic 研究公告', 'https://www.anthropic.com/research/formalizing-fermats-last-theorem'],
      space.fermatLast.source,
    ],
    impact: '投资人都在问一行代码能不能赢一千三百万行。巧了，你们的模型刚交了一份一行的答案。',
    prompt: '审查这行代码',
  },
)

news.sort((a, b) => b.date.localeCompare(a.date))

const combined: Record<string, FrontierProject> = {
  ...sample,
  ...classics,
  ...space,
  ...discrete,
  ...probability,
}

export const projects: Record<string, FrontierProject> = Object.fromEntries(
  Object.entries(combined)
    .sort((a, b) => a[1].code.localeCompare(b[1].code))
    .map(([id, p]) => {
      const bonus = moonshots[id]
      return [id, bonus ? { ...p, options: [...p.options, bonus] } : p]
    }),
)
