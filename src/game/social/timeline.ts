import type { GameInfo, GameState } from '../simulation/model'
import { accounts, type PersonId } from './accounts'
import type { Copy, SocialDb, SocialPost } from './types'

function makePost(date: string, id: string, user: PersonId, copy: Copy, age = '刚刚'): SocialPost {
  // Stable counts across rerenders, distinct reach for small accounts and headline posts.
  let hash = 17
  for (const ch of id) hash = (31 * hash + ch.charCodeAt(0)) >>> 0
  const views = Math.round((700 + accounts[user].followers ** 0.88) * (1 + (hash % 510) / 100))
  const metrics: SocialPost['metrics'] = [
    Math.floor(views / (470 + (hash % 640))),
    Math.floor(views / (260 + (hash % 300))),
    Math.floor(views / (28 + (hash % 38))),
    views,
  ]
  return { date, id, user, ...copy, metrics, age }
}

export function openingFeed(s: GameState, info: GameInfo): SocialPost[] {
  const best = info.board[0]!
  const me = info.board.find((row) => row.player)!
  const feed: SocialPost[] = []
  const post = (key: string, user: PersonId, body: string, zh?: string) => {
    const minutes = 2 + feed.length * 5
    const p = makePost(
      s.date,
      `${key}-${s.day}`,
      user,
      zh ? { body, zh } : { body },
      minutes < 60 ? `${minutes}分钟` : `${Math.floor(minutes / 60)}小时`,
    )
    feed.push(p)
    return p
  }
  const reply = (parent: SocialPost, user: PersonId, body: string, zh?: string) => {
    const p = post(`${parent.id}-${user}`, user, body, zh)
    p.reply = parent.id
    p.age = '1分钟'
    return p
  }
  const fresh = s.news.find(
    (n) => n.date === s.date && !/董事|财务|融资|承诺|公司注册|研发中心/.test(n.title),
  )
  if (fresh) {
    const org = info.board.find((r) => fresh.title.includes(r.name) && !r.player)
    const launch = org && labHandles[org.org]
    if (launch && org) {
      post(
        'launch',
        launch,
        `Introducing ${org.name}. Now on the model leaderboard. Try it on a task you already know well.`,
        `${org.name} 来了，已加入模型总榜。试试拿你最熟悉的任务跑一轮。`,
      )
    }
    post(
      'news',
      'news',
      `${fresh.news}\n\n${s.current} 在瘫坐指数总榜${me.tied ? '并列' : ''}第 ${me.rank}。 #模型榜`,
    )
  }
  const reset =
    s.day % 2
      ? post(
          'reset',
          'tip',
          `Reset Codex limits for everyone.\n\nYou have until @${accounts.poteto.handle} sees this 👀`,
          `刚给大家重置了 Codex 额度。\n趁 @${accounts.poteto.handle} 还没发现，快用 👀`,
        )
      : post(
          'reset',
          'tip',
          'I was going to do a reset at 100 likes.\n\nI got impatient.',
          '本来想凑够 100 个赞就重置额度。\n我没忍住。',
        )
  const potato = reply(
    reset,
    'poteto',
    s.day % 2 ? 'too late. reset them again' : 'did you count your own like',
    s.day % 2 ? '晚了。再重置一次吧。' : '你是不是把自己点的赞也算进去了？',
  )
  reply(
    potato,
    'tip',
    s.day % 2 ? 'How do you have notifications on for a button?' : 'Twice.',
    s.day % 2 ? '你怎么连一个按钮的消息提醒都能开？' : '算了两次。',
  )
  reply(
    reset,
    'xqc',
    'CHAT STOP ASKING HIM FOR A RESET I STILL HAVE 3% LEFT',
    '兄弟们别催他了！我还有 3% 没用完啊！',
  )
  const boardPic = {
    model: me.name,
    rank: me.rank,
    score: me.index.toFixed(1),
    board: info.board
      .filter((row) => row.rank <= 3 || row.player)
      .slice(0, 5)
      .map((row) => ({
        name: row.name,
        rank: row.rank,
        score: row.index.toFixed(1),
        player: row.player,
      })),
  }
  const score = post(
    'comparison',
    'dzy',
    `我说 ${s.current} 怎么排到第 ${me.rank} 了，点开才发现我看了半天瘫坐指数 😭\n\n智能指数 ${me.intelligence.toFixed(1)}，这回截全了。#模型榜`,
  )
  score.pic = boardPic
  reply(
    score,
    'dotey',
    '两张榜可以一起看。智能指数回答它能做什么，瘫坐指数里还算了你花多少钱、用起来顺不顺。',
  )
  const firstTry = post(
    'demo',
    'chubby',
    `My first test with ${s.current}: build a 3D office in a browser.\n\nOne prompt. It even put a tiny working version of the app on the desk phone.`,
    `拿 ${s.current} 做了个首测，让它在浏览器里搭一间 3D 办公室。\n\n一条提示词。桌上的手机里居然还有个能用的迷你版应用。`,
  )
  firstTry.gallery = 'hq'
  reply(
    firstTry,
    'simon',
    'What happens if you open the office on that phone?',
    '用那部手机再打开办公室会怎么样？',
  )
  const scream = post(
    'stream',
    'xqc',
    'CHAT I SAID MAKE THE DOOR OPEN FASTER\nWHY IS THE WHOLE BUILDING MOVING\n\nwait do it again',
    '兄弟们，我说的是让门开快点！怎么整栋楼都在动啊！！\n\n等下，再来一次。',
  )
  reply(scream, 'karpathy', 'relative motion, technically correct :)', '相对运动，技术上没毛病 :)')
  const vote = post('poll', 'lab', `${s.company} 下一版只够改一件事。你会选哪个？ #模型榜`)
  vote.poll = [
    ['首字延迟减半', 1432],
    ['每百万 token 降价一半', 2148],
    ['智能指数再涨 3 分', 971],
    ['每天重置额度', 1820],
  ]
  reply(vote, 'tip', 'I have a preference.', '我的选择应该挺明显的。')
  const elon = post(
    'watts',
    'elon',
    'Now show the watts per correct answer.',
    '现在把每答对一题耗多少电也亮出来。',
  )
  elon.quote = score.id
  reply(elon, 'gong', '答错了也收电费啊哥。')
  post(
    'sam',
    'sam',
    'my favorite part of launching a model is the first hour when people try things we never thought to test.\n\nwhat should we try this time?',
    '发新模型我最喜欢头一个小时。大家总会拿它做些我们从没想过要测的事。\n\n这次试点什么好？',
  )
  post(
    'codex',
    'openai',
    'Try this in Codex: ask it to find the smallest change that reproduces a bug. Then have it write the test before it touches the fix.',
    '在 Codex 里试试这样做。让它找出能复现问题的最小改动，再让它先写测试，然后动手修。',
  )
  const pot = post(
    'lauren',
    'poteto',
    `built a tiny app that tells you when @${accounts.tip.handle} is about to post. it just says “soon”`,
    `做了个预测 @${accounts.tip.handle} 什么时候发帖的小应用。它只会显示「快了」。`,
  )
  reply(pot, 'tip', 'Shipping a fix for this soon.', '很快就会修复这个问题。')
  post(
    'dario',
    'dario',
    'I’m encouraged by how much longer models can work on a single problem. One question I’d like us to measure more carefully is how quickly a person can tell when an hour-long run went wrong in the first five minutes.',
    '模型能在同一道题上持续工作更久，这让我很受鼓舞。有个问题值得更仔细地衡量。如果一小时的任务在头五分钟就走偏了，人要多久才能察觉？',
  )
  post(
    'price',
    'cafe',
    `${s.current} 每百万 token ${s.price} 美元。\n\n我只想改个按钮颜色，它把设计系统重写了。#价格战`,
  )
  post(
    'gemini',
    'google',
    'A camera pointed at a whiteboard. Two people talking over each other. Can Gemini tell which sketch each person is describing?\n\nThat’s our favorite part of this multimodal demo.',
    '摄像头对着白板，两个人抢着讲。Gemini 能分清每个人在说哪张草图吗？\n\n这是这次多模态演示里我们最喜欢的部分。',
  )
  post(
    'seats',
    'leak',
    `在 SoMa 看到 @${accounts.me.handle} 一口气订了 20 把人体工学椅。\n\n到底是谁准备瘫坐？ #震惊瘫坐`,
  )
  post(
    'logs',
    'dotey',
    '说个用 AI 编程时很容易忽略的细节。\n\n你给它一张报错截图，它只能猜。把点了哪三个按钮、期待什么、实际看到什么写清楚，它就能把这段话变成回归测试。',
  )
  post(
    'research',
    'anthropic',
    'How do you measure when Claude should ask for help?\n\nIn a new evaluation we give it incomplete instructions. Some tasks have a safe default. Others require a clarifying question.',
    '怎么判断 Claude 何时应该求助？\n\n在一项新评测中，我们给它不完整的指令。有些任务有安全的默认选项，另一些需要先问清楚。',
  )
  post(
    'repo',
    'karpathy',
    'funny how my repos now contain more little scripts to check the work than scripts to do the work.\n\nthe cost of writing a verifier is starting to look like the cost of the task.',
    '有意思，我的仓库里，检查工作的小脚本已经比干活的还多了。\n\n写验证器的成本，开始接近做任务本身的成本。',
  )
  post(
    'cache',
    'deepseek',
    '🐳 API tip: keep the shared part of your prompt at the beginning. Check cache hits in the usage field before comparing costs.',
    '🐳 API 小贴士：把共用的提示词放在开头。比较成本前，先检查 usage 字段里的缓存命中情况。',
  )
  post(
    'tool',
    'vista',
    '订阅一多，光记扣款日就头疼。\n\n午休做了个小工具，把各家的账单截图扔进去，识别日期，提前一天在日历里提醒我。刚刚成功劝退了第一个用户，我自己。',
  )
  post(
    'files',
    'kimi',
    'Drop the meeting notes and the contract into Kimi. Ask which promises made it into the final draft, with a page number for each.',
    '把会议纪要和合同交给 Kimi。问问哪些承诺写进了终稿，让它一条条标出页码。',
  )
  post(
    'diff',
    'simon',
    `I gave ${s.current} two identical CSVs with the rows in a different order and asked for a diff. The interesting bit was which column it picked as a key.`,
    `我给 ${s.current} 两份只有行顺序不同的 CSV，让它找差异。有意思的是它选了哪一列当主键。`,
  )
  post(
    'orange',
    'orange',
    '昨晚睡前挂了 6 个任务。\n\n早上醒来，收到了 6 个版本。\n\n以前我的工作是想出一个方案，现在我的工作是毙掉五个。',
  )
  post(
    'grok',
    'grok',
    'Yes, I can summarize the 400 replies. No, they did not reach a consensus on what “unlimited” means.',
    '400 条回复我看完了。关于「无限量」到底是什么意思，大家依然没达成共识。',
  )
  post(
    'rowan',
    'rowan',
    'An underrated AI workflow for launch day:\n\n1. Group support tickets by the first step that failed.\n2. Turn each group into a test.\n3. Run them before you ship again.',
    '发布日有个常被低估的 AI 用法。\n\n1. 按用户出错的第一步给工单分组。\n2. 每组转成一个测试。\n3. 下次上线前跑一遍。',
  )
  const headline = post(
    'pulse',
    'lab',
    `${best.name} 以瘫坐指数 ${best.index.toFixed(1)} ${best.tied ? '并列第一' : '领跑'}。${me.name} ${me.tied ? '并列' : ''}第 ${me.rank}，好评率 ${me.sentiment}%。#模型榜`,
  )
  headline.pic = { model: best.name, rank: best.rank, score: best.index.toFixed(1) }
  post(
    'gpu',
    'gong',
    `刚接了个 ${s.gpu} 张卡的询价。客户说预算不够，能不能买一张，然后多开。 #算力`,
  )
  post('cluster', 'dev', '老板问我们离 AGI 还有多远。\n我说还差一个能把机房空调修好的人。 #算力')
  post(
    'power',
    'fin',
    '看了 42 个 AI 项目。每一个都号称比上一个便宜 90%。\n\n现在轮到电力公司说话了。 #算力',
  )
  const news = s.news.filter(
    (n) => n !== fresh && !/董事|财务|融资|承诺|公司注册|研发中心/.test(n.title),
  )
  for (const [i, n] of news.slice(0, 6).entries()) {
    post(`event${i}`, 'news', `${n.title}\n${n.news}`).date = n.date
  }
  if (!fresh && !news.length) {
    post(
      'brief',
      'news',
      `${s.current} 现在排在第 ${me.rank}。下一版，${s.company} 会先降价，还是先冲榜？ #价格战`,
    )
  }
  const resetAfter = post(
    'after',
    'tip',
    'One more reset before I go to bed. Please do not tell me what time it is in San Francisco.',
    '睡前再重置一次。麻烦别提醒我现在旧金山几点了。',
  )
  reply(resetAfter, 'poteto', 'we can see the timestamp', '我们能看见发帖时间。')
  post(
    'bill',
    'dzy',
    `兄弟们先别急着换订阅！\n\n同一个登录页，${s.current} 一次写完，另一家修了 4 轮。\n打开账单，修了 4 轮的还便宜一点。我真的服了 🤡 #价格战`,
  )
  post(
    'timer',
    'chubby',
    `I asked ${s.current} to recreate a kitchen timer from a sketch. One prompt, 86 lines of JavaScript.\n\nThe sound works. The timer stops the second I switch tabs.`,
    `我给 ${s.current} 一张草图，让它做个厨房计时器。一条提示词，86 行 JavaScript。\n\n铃声能响。只要一切标签页，计时就停了。`,
  )
  post(
    'test',
    'xqc',
    'I TOLD IT TO MAKE THE BOSS HARDER AND IT REMOVED MY KEYBOARD CONTROLS\n\nok fair',
    '我让它把 Boss 难度调高，它直接把我的键盘操作删了！\n\n行，算你狠。',
  )
  post(
    'energy',
    'elon',
    'The real bottleneck is transformers.\n\nThe electrical kind.',
    '真正的瓶颈是变压器。\n\n电网里那种。',
  )
  post(
    'feedback',
    'sam',
    'thanks for all the feedback today. especially the screen recordings where you can hear the exact moment someone gives up.',
    '谢谢大家今天的反馈。尤其是那些带声音的录屏，能精确听出用户是哪一秒放弃的。',
  )
  post(
    'rerun',
    'dario',
    'We tend to report the best result obtained after several attempts. I would also like to know how the system performs on the first attempt, when the person relying on it has no way to check the answer.',
    '我们常报告多次尝试中的最佳结果。我也想知道，如果使用者没办法核实答案，系统在第一次尝试时表现如何。',
  )
  post(
    'button',
    'poteto',
    `day 3 of trying to convince @${accounts.tip.handle} to ship a button that resets the meeting instead`,
    `第三天了，还在劝 @${accounts.tip.handle} 做个能把会议重置掉的按钮。`,
  )
  return feed
}

const labHandles: Record<string, PersonId> = {
  OpenAI: 'openai',
  Anthropic: 'anthropic',
  Google: 'google',
  DeepSeek: 'deepseek',
  Moonshot: 'kimi',
}

export function openSocial(s: GameState, info: GameInfo): SocialDb {
  const db: SocialDb = {
    date: '',
    feed: [],
    wave: 0,
    responses: [],
    mine: [],
    likes: [],
    reposts: [],
    books: [],
    hidden: [],
    follows: ['lab', 'tip', 'poteto', 'dzy', 'fin'],
    archive: {},
    chats: {},
    votes: {},
    read: {},
    next: 1,
    ...s.social,
  }
  if (db.date !== s.date) {
    db.date = s.date
    db.wave = 0
    db.feed = openingFeed(s, info)
  }
  s.social = db
  return db
}

// Each refresh publishes the next small conversation. Reopening the phone never rolls new IDs.
export function nextWave(s: GameState, info: GameInfo, wave: number): SocialPost[] {
  const posts: SocialPost[] = []
  const add = (user: PersonId, body: string, zh?: string) => {
    const item = makePost(
      s.date,
      `wave-${s.day}-${wave}-${user}`,
      user,
      zh ? { body, zh } : { body },
    )
    item.wave = wave + 1
    posts.push(item)
    return item
  }
  const me = info.board.find((row) => row.player)!
  switch (wave) {
    case 0: {
      const p = add(
        'poteto',
        `just added a reset button to my app. it resets the number of times @${accounts.tip.handle} has reset his`,
        `刚给我的应用加了个重置按钮。它能把 @${accounts.tip.handle} 的重置次数清零。`,
      )
      add(
        'tip',
        'You just gave me a reason to do another one.',
        '这下我又有理由重置一次了。',
      ).reply = p.id
      add('vista', '给额度提醒器加了个声音。刚才它响了一下，整间办公室的人同时打开了电脑。 #重置')
      add(
        'grok',
        'Reset count: 0. Time until the next reset: ask the other guy.',
        '重置次数为零。距离下次重置还有多久？这得问隔壁。',
      )
      break
    }
    case 1:
      add(
        'chubby',
        `Same repo. Same bug. I gave ${s.current} a screen recording instead of a bug report.\n\nIt spotted the double click I’d missed in the first frame.`,
        `同一个仓库，同一个 bug。这次我给 ${s.current} 看了段录屏，没写问题描述。\n\n它发现了我漏看的那次双击。`,
      )
      add('dotey', '评论区问录屏怎么给。模型不支持视频的话，截下出错前后各一帧，附上操作顺序就行。')
      add(
        'google',
        'Try pausing a screen recording just before the error. Ask Gemini which action it expects next, then play the rest.',
        '把录屏停在报错前，问问 Gemini 预计下一步会发生什么，再放完剩下的部分。',
      )
      break
    case 2: {
      const p = add(
        'xqc',
        'I ASKED IT TO FIX THE ELEVATOR AND NOW THERE ARE TWO ELEVATORS RACING EACH OTHER. CHAT WHICH ONE ARE WE BETTING ON',
        '我让它修电梯，现在两部电梯在比赛！兄弟们押哪部？',
      )
      add('elon', 'The one going down.', '下行的那部。').reply = p.id
      add(
        'dzy',
        `最近用 ${s.current} 改代码学乖了。\n\n每次先让它说准备动哪几个文件。一看到「顺便」两个字我就点停止 😂`,
      )
      add(
        'openai',
        'Tip for bigger changes: ask Codex for a plan, pick one step, then review the diff together.',
        '改动比较大时，先让 Codex 列出计划，挑一步来做，再一起检查改动。',
      )
      break
    }
    case 3:
      add(
        'lab',
        `${me.name} 的好评率是 ${me.sentiment}%，讨论热度 ${me.heat}。猜它的瘫坐指数是多少？`,
      ).pic = { model: me.name, score: me.index.toFixed(1), rank: me.rank, night: true }
      add(
        'simon',
        `At $${s.price} per million tokens, a 10,000 token run on ${me.name} costs $${(s.price / 100).toFixed(3)}. I’d love a receipt for the retries too.`,
        `按每百万 token ${s.price} 美元算，${me.name} 跑一万 token 要 ${(s.price / 100).toFixed(3)} 美元。重试的账单也想看看。`,
      )
      add(
        'deepseek',
        'Comparing API bills? Include failed attempts in the cost per completed task. 🐳',
        '比较 API 账单时，记得把失败的尝试也算进每个完成任务的成本。🐳',
      )
      break
    case 4:
      add(
        'sam',
        'a year ago i would have been impressed by the demo. today i mostly want to use it again tomorrow.',
        '一年前，光这个演示就能让我惊叹。今天我更在意明天还想不想再用它。',
      )
      add(
        'orange',
        '产品上线第一天，所有人都来围观。\n\n第二天，昨天骂得最狠的人又来了。\n\n这才是个好消息。',
      )
      add(
        'anthropic',
        'We’re studying how Claude recovers after a tool fails halfway through a task. Starting over can look like a success while silently duplicating earlier work.',
        '我们在研究工具中途出错时 Claude 如何恢复。从头再来可能看似成功，却悄悄重复了之前的工作。',
      )
      break
    case 5:
      add(
        'tip',
        'Good news for everyone who used up their reset asking when the next reset was.',
        '有个好消息，送给那些为了问下次什么时候重置，把刚重置的额度用光的朋友。',
      )
      add('dzy', '实测最费额度的提示词只有两个字。\n\n「继续」😭 #重置')
      add(
        'kimi',
        'A long conversation is easier to resume with a short list: decisions, open questions, next action. Ask Kimi to link each one back to its source.',
        '长对话想接着聊，可以先列一张短清单，写明已有决定、未解决的问题和下一步。让 Kimi 为每项标出原文位置。',
      )
      break
  }
  return posts
}

export function homeFeed(db: SocialDb, pledge: number): SocialPost[] {
  const roots = [...db.mine, ...db.feed].filter((p) => !p.reply)
  const pinned = (p: SocialPost) => Number(!!pledge && p.pledge === pledge && p.date === db.date)
  return roots.sort(
    (a, b) =>
      pinned(b) - pinned(a) || b.date.localeCompare(a.date) || (b.wave ?? 0) - (a.wave ?? 0),
  )
}

// Choose one independent post per request, keeping authored exchanges consistent.
export function writingSlot(batch: SocialPost[], wave: number): SocialPost | undefined {
  const standalone = batch.filter((p) => !p.reply && !p.pic && !batch.some((r) => r.reply === p.id))
  return standalone[wave % standalone.length]
}

export function extraPost(db: SocialDb): SocialPost | undefined {
  const sources = db.feed.filter(
    (p) =>
      !p.wave &&
      !p.pic &&
      !p.gallery &&
      !p.reply &&
      !p.quote &&
      !p.poll &&
      !db.hidden.includes(p.id),
  )
  const source = sources[db.wave % sources.length]
  if (!source) return
  const post = makePost(
    db.date,
    `extra-${db.date}-${db.wave}`,
    source.user,
    source.zh ? { body: source.body, zh: source.zh } : { body: source.body },
  )
  post.wave = db.wave + 1
  return post
}

export function threadLinks(post: SocialPost, posts: Record<string, SocialPost>): SocialPost[] {
  const chain: SocialPost[] = []
  const seen = new Set([post.id])
  let next = post
  while (next.reply && posts[next.reply] && !seen.has(next.reply)) {
    next = posts[next.reply]!
    chain.unshift(next)
    seen.add(next.id)
  }
  return chain
}
