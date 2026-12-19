export const millennium = [
  'pnp',
  'riemann',
  'navier',
  'hodge',
  'yangMills',
  'birchSwinnertonDyer',
  'poincare',
] as const

export const additions = ['abc', 'kakeya', 'fermatLast'] as const
export const ten = [...millennium, ...additions] as const
export const clayIndex = 'https://www.claymath.org/millennium-problems/'

export const aliases: Record<string, string> = {
  pnp: 'P等于NP P≠NP P=NP P vs NP P和NP P与NP P是否等于NP',
  riemann: 'RH Riemann zeta ζ 黎曼ζ函数',
  hodge: 'Hodge',
  navier: '纳维尔斯托克斯 NS Navier Stokes 流体力学 方程解的存在性与光滑性',
  birchSwinnertonDyer: 'BSD 贝赫 斯维讷通 戴尔 比尔奇 斯温纳顿-戴尔猜想 Birch and Swinnerton-Dyer',
  poincare: 'Poincaré Poincare 庞加莱猜想',
  yangMills: '杨米尔斯 规范场 Yang Mills 质量缺口 质量间隙',
  kakeya: 'Kakeya 4D 4维挂谷 四维挂谷 针',
  fermatLast: 'FLT Fermat 费马最后定理',
  abc: 'abc conjecture ABC猜想',
  goldbach: 'Goldbach 哥猜 1+1',
  collatz: '3n+1 Collatz 科拉兹 冰雹',
  twin: '孪生素数 twin prime',
  brownian: 'Brownian',
  perfect: '完美数',
  bertrand: 'Bertrand',
}

export type MoonshotOutcome = readonly [string, string, string, string, string, string]

export const moonshots: Record<string, MoonshotOutcome> = {
  pnp: [
    '试着证明 P ≠ NP',
    '放弃宿舍订单，给复杂性组整整三年。',
    'P ≠ NP 的证明通过独立审查，宿舍名单依然没排完',
    '历史首发 · 错过三轮产品窗口',
    '团队给出了一个属于 NP 却不在 P 中的判定问题及完整论证。三家机构独立复核后，记者问你下一步做什么。你指着三年前那份住宿申请。',
    '证明了找答案很难以后，找工作也变难了。',
  ],
  riemann: [
    '把证明缩到一场报告能讲完',
    '放弃抢发，让两位数论学者逐行重构。',
    '第一份证明属于别人，第一堂公开课挤满了你的会场',
    '学术传承 · 错失首发',
    '更短的独立论证把关键一步变成了能在黑板上解释的引理。外校开始用你们的讲义授课，董事会却只盯着隔壁的封面。',
    '模型写了一千七百万行，老师说下面这步显然。',
  ],
  navier: [
    '押注有限时间爆破',
    '放弃商业授权，支持团队把候选结构写成严格证明。',
    '奇点出现之前，最后一条误差界合上了',
    '世界级突破 · 现金吃紧',
    '在这条架空时间线里，研究组按问题要求构造了光滑初值，严格证明相应解在有限时间失去光滑性。运维团队提醒你，云服务也即将中断。',
    '方程的解撑不过周五，我们的账也一样。',
  ],
  hodge: [
    '向一般情形进军',
    '集中三组人核查从特殊例子到一般情形的每一步。',
    '模型在例子里百发百中，却在一般情形前停住了',
    '获得关键引理 · 冲顶失败',
    '评审发现一个提升步骤依赖额外条件。你们撤下全解声明，将适用范围写清后，留下一个广泛使用的特例定理。',
    '无穷多个成功案例，离所有还差一个量词。',
  ],
  yangMills: [
    '合并两条证明路线',
    '用下一代模型的训练预算换一个跨校研究中心。',
    '从格点到连续极限，那个间隙终于没有消失',
    '跨校联合突破 · 股东要求缩支',
    '在本局中，构造组与估计组给出符合要求的四维理论，证明真空以上存在严格正的能量间隙。署名长到滚屏结束时全场还在拍照。',
    '有了质量间隙，也有了资金缺口。',
  ],
  birchSwinnertonDyer: [
    '攻克任意秩的情形',
    '把整季算力押在计算样本之外的统一论证上。',
    '排行榜停更一季，数论组带回一座桥',
    '理论突破 · 主力模型掉榜',
    '团队在本局给出从 L 函数零点阶数到有理点群秩的统一证明。独立团队复查了高秩情形，你们却在产品榜上掉了三位。',
    '曲线的秩对上了，公司的排名对不上了。',
  ],
  poincare: [
    '重建一份可检查的完整证明',
    '搁置商业演示，追踪每个引理直到基础公理。',
    '推演结束，机器走通了已有的证明路线',
    '验证工具成熟 · 原创归属不变',
    '独立团队从头运行并复核了证明。你们公开了依赖关系图，逐条保留原作者署名，没有申领历史首解。',
    '把人类读懂的东西，教给了那个声称自己全懂的东西。',
  ],
  abc: [
    '攻下一份可读的独立证明',
    '把发布预算分给两个互不看稿的数论团队。',
    '两份证明在同一个质因数上碰头',
    '独立证明 · 产品线推迟',
    '两组人用不同路线取得相同的整数版结论。合稿保留了对每个 ε 的依赖，没把更强的变体顺手写进摘要。',
    '题目三个字母，附录装了三辆车。',
  ],
  kakeya: [
    '拿一季预算挑战更高维',
    '把四维路线推到五维，放弃本季的巡展。',
    '多了一维，最关键的相交估计失效了',
    '探索受挫 · 找到瓶颈',
    '研究组造出一个绕过旧估计的管束构型。它否定了你们的证明策略，挂谷猜想本身并未被这个例子推翻。',
    '模型说只多一个维度，财务说只剩一个月了。',
  ],
  fermatLast: [
    '追查书页边上的短证明',
    '封存已有证明库，只允许模型寻找独立的初等路线。',
    '三行证明写完了，第四行用掉了整个季度',
    '新路线折戟 · 留下反例库',
    '匿名评审拆解出一条并不总成立的整除断言。你们撤回短证明，转而发布专门检测这类论证漏洞的测试集。',
    '费马说页边太窄，我们说上下文太短。',
  ],
}
