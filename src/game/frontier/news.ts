export type FrontierSource = readonly [title: string, url: string]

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
    date: '2026-12-12',
    topic: 'abc',
    field: '数学',
    kind: '形式核验',
    org: 'OpenAI',
    short: 'abc 的四项核验，红灯亮在哪里？',
    title: '经典 abc 通过核验，另一道特例为何亮了红灯？',
    report:
      'MIT 的 Andrew Sutherland 核验了 OpenAI 公开的四项形式化挑战。其中经典 abc 等三项通过全部检查，另一项四项特例在两个比对工具中出现差异。检查记录将差异定位到辅助证明项。核验对象是文件里的命题，论文原文是否完全对应要单独判断。',
    links: [['MIT · Andrew Sutherland 的核验记录', 'https://math.mit.edu/~drew/abc/']],
    impact: '评测团队反复解释「哪一项通过了」。你们准备联合发稿，记者要求看每一张核验单。',
    prompt: '审查我们的联合发布稿',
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
    date: '2026-09-24',
    topic: 'kakeya',
    field: '数学',
    kind: '手稿日期',
    org: 'OpenAI',
    short: '四维挂谷，满维意味着什么？',
    title: '每个方向一条线，四维空间还藏得下多少空白？',
    report:
      'OpenAI 一份署期 9 月 24 日的预印本提出四维挂谷猜想的证明。它处理的是豪斯多夫维数。即使一个集合有完整的四个维度，也不能仅凭这一点推出它占有正的四维体积。',
    links: [
      [
        'OpenAI · 四维挂谷预印本',
        'https://github.com/openai/math/blob/main/preprints/Every-four-dimensional-Kakeya-set-has-full-Hausdorff-dimension-September-24-2026/paper.pdf',
      ],
    ],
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
      ['Annals of Mathematics · 第 141 卷第 3 期', 'https://annals.math.princeton.edu/1995/141-3'],
    ],
    impact: '投资人都在问一行代码能不能赢一千三百万行。巧了，你们的模型刚交了一份一行的答案。',
    prompt: '审查这行代码',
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
  {
    date: '2018-12-01',
    topic: 'robot',
    field: '人工智能',
    kind: '论文回顾',
    org: '中关谷编辑部',
    short: '重读《Attention Is All You Need》',
    title: '一句话里的词，能不能同时看见彼此？',
    report:
      '去年，Vaswani 等人提出了 Transformer。翻译一句话时，模型可以用注意力机制直接联系相隔很远的两个词。论文还展示了这种架构的另一个好处，训练时能把更多计算并行起来。',
    links: [['Attention Is All You Need · 2017', 'https://arxiv.org/abs/1706.03762']],
    impact:
      '中关谷的一家新公司已经租下了办公室。创始人想知道，机器读懂了「把左边那杯咖啡递给我」，能不能真的把杯子递过来？',
    prompt: '去咖啡吧试一试',
  },
]

export const newsByDate = (day: string): FrontierNewsItem[] => news.filter((n) => n.date <= day)
export const headline = (day: string): string => newsByDate(day)[0]?.short || '前沿日报'
