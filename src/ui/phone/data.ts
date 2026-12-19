import type { GameInfo, GameState, PledgeOffer } from '../../game/simulation/model'
import { monthLabel, openingDate, type Startup, technologies } from '../../game/simulation/startup'
import type { PersonId } from './icons'
import type {
  ChatMessage,
  PersonTuple,
  PhoneEvent,
  PhonePost,
  PhoneSession,
  PhoneSocialDb,
  PhoneState,
  PostPic,
} from './types'

export function buildPeople(s: PhoneState): Record<PersonId, PersonTuple> {
  return {
    me: [
      s.company,
      'founder_zgg',
      '我们在中关谷训练下一代通用模型。',
      'followers' in s ? s.followers : 0,
      1,
    ],
    lab: [
      'AI Index',
      'ai_index',
      '总榜按瘫坐指数排名，智能指数仅作技术参考。数据来自本局模拟。',
      241900,
      1,
    ],
    tip: ['重置哥', 'tibo_reset', '今天给大家重置了吗？', 68100, 1],
    fin: ['Mission Capital', 'mission_vc', '早期投资。San Francisco, CA', 38050, 1],
    leak: ['中关谷小道消息', 'ZGG_leaks', '公司的保密协议保护不了咖啡馆里的对话。', 98220, 1],
    dev: ['Token 水管工', 'pipe_dev', 'Python / CUDA / 偶尔修一下集群。', 6304, 0],
    gong: ['GPU 倒爷', 'rentgpu', '有卡找我，电费自理。', 7031, 0],
    cafe: ['咖啡续杯中', 'latte_sf', '独立开发者。正在跟凌晨三点的 429 和解。', 1172, 0],
    news: ['模型前线', 'model_wire', '在旧金山跟踪全球 AI 圈的发布动态。', 122600, 1],
  }
}

export function hash(text: string): number {
  let h = 17
  for (const c of text) h = (31 * h + c.charCodeAt(0)) >>> 0
  return h
}

export interface FeedSnapshot {
  timeline: PhonePost[]
  cached: Record<string, PhonePost>
  events: PhoneEvent[]
}

function postFactory(s: PhoneState) {
  return (
    id: string,
    user: PersonId,
    age: string,
    body: string,
    metrics: [number, number, number, number],
    pic: PostPic | null,
    comment = '',
  ): PhonePost => ({ id, user, age, body, metrics, pic, date: s.date, comment })
}

function communityPosts(s: PhoneState): PhonePost[] {
  const fixed = postFactory(s)
  return [
    fixed(
      'reset',
      'tip',
      '16分钟',
      '刚给大家重置了额度。\n\n上次重置后没用完的朋友，麻烦解释一下为什么不够努力。 #重置',
      [381, 832, 7602, 315600],
      null,
      '我刚睡醒，怎么又重置了？',
    ),
    fixed(
      'gpu',
      'gong',
      '31分钟',
      `刚接了个${'gpu' in s ? s.gpu : 1024} 张卡的询价。客户说预算不够，能不能买一张，然后多开。 #算力`,
      [88, 149, 1261, 98230],
      null,
      '不装驱动，大家就都有卡用了。',
    ),
    fixed(
      'turn',
      'dev',
      '52分钟',
      '老板问我们离 AGI 还有多远。\n我说还差一个能把机房空调修好的人。',
      [21, 67, 719, 43592],
      null,
      '我司已经实现了。AI 自动给我发加班通知。',
    ),
    fixed(
      'seat',
      'leak',
      '1小时',
      `在中关谷看到 ${s.company} 一口气订了 20 把人体工学椅。\n\n到底是谁准备瘫坐？ #震惊瘫坐`,
      [61, 180, 2325, 172340],
      null,
      '我作证，椅背能直接放平。',
    ),
    fixed(
      'cheap',
      'cafe',
      '2小时',
      `今天的 API 账单。${'current' in s ? s.current + ' 每百万 token ' + s.price + ' 美元。' : '比办公室的电费还高。'}\n\n我只想改个按钮颜色，它重写了整个项目。 #价格战`,
      [89, 376, 3201, 203489],
      null,
      '它还顺手给我改了公司名称。',
    ),
    fixed(
      'cash',
      'fin',
      '3小时',
      '我们看了 42 个 AI 项目。每一个都号称比上一个便宜 90%。\n\n现在轮到电力公司说话了。 #算力',
      [17, 83, 597, 49432],
      null,
      '变压器才是真正的护城河。',
    ),
    fixed(
      'blind',
      'dev',
      '4小时',
      '北美豆包今天表现很好，花了五分钟精心思考，然后问我有没有试过刷新页面。',
      [62, 110, 1826, 70679],
      null,
      '刷新后它让我清缓存。',
    ),
    fixed(
      'reply',
      'leak',
      '6小时',
      '昨晚有个 CEO 连发十条长帖，建议同行暂停训练。今天早上，他的公司开放了新品候补名单。',
      [101, 515, 4902, 288050],
      null,
      '暂停一下，我先发。',
    ),
  ]
}

function startupFeed(s: Startup) {
  const tech = technologies.find((item) => item.id === s.researched.at(-1))
  const headline = postFactory(s)(
    `pulse${s.date}-${s.researched.length}`,
    'lab',
    '3分钟',
    tech
      ? `中关谷研发动态 · ${monthLabel(s.date)}\n\n${s.company} 已完成「${tech.name}」研究，下一步会做什么？ #模型榜`
      : `中关谷 · ${monthLabel(s.date)}\n\n本月的 #模型榜 已更新。有人试过 ${s.company} 的模型吗？`,
    [36, 127, 845, 56880],
    null,
  )
  const feed = communityPosts(s)
  const month = (new Date(s.date).getUTCMonth() - new Date(openingDate).getUTCMonth() + 12) % 12
  const start = month % feed.length
  const events: PhoneEvent[] = [
    ['lab', '发布了中关谷本月动态。', `detail:${headline.id}`],
    ['leak', `在帖子中提到了 ${s.company}。`, 'detail:seat'],
    ['fin', '发来了一条私信。', 'chat:fin'],
  ]
  return {
    headline,
    feed: feed.slice(start).concat(feed.slice(0, start)),
    events,
  }
}

function modelFeed(s: GameState, data: GameInfo) {
  const best = data.board[0]!
  const player = data.board.find((i) => i.player) || best
  const fixed = postFactory(s)
  const fresh = s.news.find(
    (o) => o.date === s.date && !/董事|财务|融资|推文|训练计划|承诺/.test(o.title),
  )
  const upset = data.board.findIndex((item, i) => {
    const next = data.board[i + 1]
    return Boolean(next && item.index > next.index && item.intelligence < next.intelligence)
  })
  const ahead = upset >= 0 ? data.board[upset] : undefined
  const behind = upset >= 0 ? data.board[upset + 1] : undefined
  const aside =
    !ahead || !behind
      ? `听说 ${s.company} 还有新东西没发？👀`
      : `${ahead.name} 的智能指数比 ${behind.name} 低，瘫坐指数却高了 ${(ahead.index - behind.index).toFixed(1)} 点。`
  const topLine = `${best.name} 以瘫坐指数 ${best.index.toFixed(1)} ${best.tied ? '并列第一' : '领跑'}${player === best ? '。' : `，${s.current} 在总榜${player.tied ? '并列' : ''}第 ${player.rank}。`}`
  const headline = fixed(
    'pulse' + s.day,
    'lab',
    '3分钟',
    fresh ? `${fresh.news}\n\n${topLine} #模型榜` : `${topLine}\n\n${aside} #模型榜`,
    [36, 127, 845, 56880],
    { model: best.name, rank: best.rank, score: best.index.toFixed(1) },
    '卷完跑分，能不能顺手把首字延迟也卷一下？',
  )
  const circle = communityPosts(s)
  const start = (s.day - 1) % circle.length
  const newsPosts: PhonePost[] = s.news
    .filter((n) => n !== fresh && !/董事|财务|融资|承诺|公司注册/.test(n.title))
    .slice(0, 8)
    .map((n, i) => ({
      id: 'event' + n.date.replaceAll('-', '') + hash(n.title + n.news),
      user: 'news',
      date: n.date,
      age: 12 + i * 14 + '分钟',
      body: n.title + '\n' + n.news,
      metrics: [31, 66, 307, 32056],
    }))
  const feed = circle.slice(start).concat(circle.slice(0, start))
  if (s.day > 1) {
    feed.splice(
      2,
      0,
      fixed(
        'update' + s.day,
        'news',
        '40分钟',
        `${s.company} 的 ${player.name} 今天瘫坐指数 ${player.index.toFixed(1)}，智能指数 ${player.intelligence.toFixed(1)}。\n\nAPI 每百万 token ${player.price} 美元，舆论好评率 ${player.sentiment}%。你愿意换模型吗？ #模型榜`,
        [14, 27, 140, 10592],
        { model: player.name, rank: player.rank, score: player.index.toFixed(1), night: true },
      ),
    )
  }
  feed.splice(3, 0, ...newsPosts)
  const events: PhoneEvent[] = [
    [
      'lab',
      `${s.current} 瘫坐指数 ${player.index.toFixed(1)}，总榜${player.tied ? '并列' : ''}第 ${player.rank}。`,
      'detail:' + headline.id,
    ],
    ['leak', `在帖子中提到了 ${s.company}。`, 'detail:seat'],
    [
      'fin',
      s.pledge ? `正关注你承诺的智能指数目标 ${s.pledge}。` : '邀请你讨论新一轮融资。',
      'chat:fin',
    ],
  ]
  return { headline, feed, events }
}

export function buildFeedSnapshot(
  session: PhoneSession,
  db: PhoneSocialDb,
  orderedMine: PhonePost[],
): FeedSnapshot {
  const { s, data } = session
  const { headline, feed, events } = data ? modelFeed(s, data) : startupFeed(s)
  const pinned = orderedMine.filter((p) => p.date === s.date)
  const timeline = [...pinned, headline, ...feed, ...orderedMine.filter((p) => p.date !== s.date)]
  const cached: Record<string, PhonePost> = Object.create(null) as Record<string, PhonePost>
  for (const p of [...Object.values(db.archive), ...db.mine, ...timeline]) cached[p.id] = p
  return { timeline, cached, events }
}

export function buildChats(id: PersonId, session: PhoneSession, db: PhoneSocialDb): ChatMessage[] {
  const { s, data } = session
  const greet: Partial<Record<PersonId, string>> = !data
    ? {
        fin: '你好，我们在关注中关谷的创业团队。你们最近在研究什么？',
        dev: '租来的算力月底就到期，记得在电脑上安排本月的科研。',
      }
    : {
        fin: s.pledge
          ? `董事会记下了，智能指数至少 ${s.pledge} 分。发布会见。`
          : `我们有两档融资方案。公开承诺智能指数达到 ${data.offers.map((o) => o.target).join(' 或 ')} 分，发布预告就能打款。`,
        dev: `训练到 ${Math.floor(s.progress)}% 了。按现在的速度，${data.due} 就能跑完。`,
      }
  return [{ text: greet[id] || '嗨，最近在忙什么？' }, ...(db.chats[id] || [])]
}

export function getAutoReply(to: PersonId, s: PhoneState, hasPost: boolean): string {
  if (hasPost) return '看到了，这条我先收藏。'
  const responses: Partial<Record<PersonId, string>> = {
    fin:
      'researched' in s
        ? '收到，等你们有新进展再聊。'
        : s.pledge
          ? '收到。等你的发布会。'
          : '把智能指数目标公开，我们就可以继续谈融资。',
    dev: '收到。我会盯着训练进度和线上负载。',
    tip: '刚给大家重置了，刷新看看？',
    cafe: '说得好，我再点一杯。',
    lab: '收到。发布后我们会跟踪评测。',
  }
  return responses[to] || '谢谢消息，我们保持联系。'
}

export const formatOfferText = (model: string, o: PledgeOffer): string =>
  `我们承诺，下一代 ${model} 的智能指数至少达到 ${o.target} 分。发布会见！ #模型榜`
