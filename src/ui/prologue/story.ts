// Time in seconds on the finished mix. The prologue has its own clock and setting.
export const duration = 66
const shots = [
  [0, 'tower'],
  [6.28, 'meeting'],
  [9.36, 'director'],
  [13.82, 'question'],
  [17.58, 'lanyard'],
  [20.26, 'badge'],
  [22.5, 'crossing'],
  [25.55, 'door'],
  [29.16, 'team'],
  [33.32, 'monitor'],
  [37.66, 'winter'],
  [40.83, 'spring'],
  [44.8, 'mail'],
  [48.65, 'reply'],
  [50.8, 'rematch'],
  [53.83, 'board'],
  [58.65, 'seat'],
] as const

const captions: [number, number, string][] = [
  [0.58, 3.31, '2024 年夏天，中关谷。'],
  [3.35, 6.28, '我刚进 CloseAI 时，大家都谈开放。'],
  [6.36, 9.32, '“让每个人都能用上我们的模型。”'],
  [9.41, 13.79, '后来，权重不发了，论文也隐去了训练细节。'],
  [13.9, 15.91, '研究立项，只看利润。'],
  [16.04, 17.55, '“那说好的开放呢？”'],
  [17.73, 20.91, '我气得一把扯下工牌，拍在桌上。'],
  [21, 22.32, '“我辞职！”'],
  [22.9, 25.46, '离开那栋楼，我就过了条马路。'],
  [25.82, 28.8, '在街对面，我创办了自己的公司。'],
  [29.23, 31.57, '筹钱，招人，租算力。'],
  [31.63, 34.2, '入秋，我们跑完了第一次训练。'],
  [34.25, 37.63, '跟主流模型做盲测，胜率只有两成。'],
  [37.72, 40.81, '一整个冬天，我们都在筛数据、做微调。'],
  [40.94, 44.74, '开春，我们公开了模型权重，谁都能下载。'],
  [44.94, 47.35, '有封邮件，我一直留着。'],
  [47.51, 50.76, '“用你们的模型，我们做了个藏汉翻译工具。”'],
  [50.9, 53.75, '再跟同一个模型盲测，胜率过半。'],
  [53.94, 58.54, '公司满一岁那天，榜单上第一次有了我们的名字。'],
  [58.85, 62.06, '我们终于坐上了主流模型的牌桌。'],
]

const fade = (n: number) => Math.min(1, Math.max(0, n))

export function frameAt(time: number) {
  const index = shots.findLastIndex(([start]) => time >= start)
  const [start, scene] = shots[index]!
  const end = shots[index + 1]?.[0] ?? duration
  const caption = captions.find(([from, to]) => from <= time && time < to)?.[2] ?? ''
  const location = scene === 'tower' ? 'CloseAI 总部' : scene === 'board' ? '一年后' : ''
  return {
    scene,
    age: time - start,
    ratio: (time - start) / (end - start),
    caption,
    location,
    brightness: Math.min(fade(time), fade(duration - time)),
    title: fade((time - 62) / 1.05),
  }
}

export type Frame = ReturnType<typeof frameAt>
