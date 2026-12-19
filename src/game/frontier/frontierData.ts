import { moonshots } from '../simulation/challenges'
import type { FrontierSource } from './news'
import { classics, probability } from './projectsClassics'
import { discrete } from './projectsDiscrete'
import { space } from './projectsSpace'

export type { FrontierNewsItem, FrontierSource } from './news'
export { headline, news, newsByDate } from './news'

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
