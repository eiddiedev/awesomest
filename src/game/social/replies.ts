import type { GameInfo, GameState } from '../simulation/model'
import { accounts, fromHandle, type PersonId } from './accounts'
import type { Copy, SocialPost } from './types'

const en = (body: string, zh: string): Copy => ({ body, zh })

// Text-only fallbacks also serve as examples for a connected writer.
const voices: Partial<Record<PersonId, Copy[]>> = {
  tip: [
    en('Check your limits again 👀', '再看一眼你的额度 👀'),
    en('What are you building that needs *another* reset?', '你到底在做什么，又要重置一次？'),
    en('I look away for five minutes and you’ve used it all?', '我才离开五分钟，你就用完了？'),
  ],
  poteto: [
    en(
      `have you tried asking @${accounts.tip.handle} to reset your deadline`,
      `试过让 @${accounts.tip.handle} 顺便把你的截止日期也重置一下吗？`,
    ),
    en('put it on a button and suddenly it’s a feature', '给它加个按钮，一下就成新功能了。'),
  ],
  chubby: [
    en(
      'Can you share the first prompt? I’d love to try this with a clean repo.',
      '能分享第一条提示词吗？想拿个空仓库试试看。',
    ),
    en('How many follow-ups did it take to get there?', '到这一步一共又追问了几次？'),
  ],
  dzy: [
    { body: '蹲个实测。先别剪视频，我想看中间点了多少次「继续」😂' },
    { body: '你用的哪个档？我刚才拿最便宜的跑了一遍，卡在最后一步了 😭' },
  ],
  elon: [en('Show it live.', '直播跑一遍。'), en('How much power?', '耗电多少？')],
  sam: [
    en('curious what you’d use it for every day.', '好奇你每天会拿它干什么。'),
    en('would love to see what you build!', '很期待看到你做出来的东西！'),
  ],
  xqc: [
    en('WAIT WAIT WAIT CAN WE DO THAT ON STREAM', '等等等等，这能拿到直播里试吗！'),
    en('CHAT CLIP THAT. I NEED TO SEE IT AGAIN', '兄弟们快剪下来！我要再看一遍！'),
  ],
  dario: [
    en(
      'I’d be interested in how often this holds up over a much longer task, particularly when the initial instructions are ambiguous.',
      '我想知道，换成长得多的任务，尤其当初始指令不够明确时，这种表现能维持几次。',
    ),
  ],
  karpathy: [
    en(
      'would be a neat little eval if you could generate the test cases programmatically :)',
      '如果能用程序生成测试用例，这会是个挺有趣的小评测 :)',
    ),
  ],
  simon: [
    en(
      'Is there a minimal example I could try in a browser?',
      '有没有可以在浏览器里试的最小示例？',
    ),
  ],
  rowan: [en('Which step of your workflow did this replace?', '这替你省掉了工作流程里的哪一步？')],
  openai: [
    en(
      'What was the first step that didn’t work as expected?',
      '从哪一步开始，结果跟你的预期不一样了？',
    ),
  ],
  anthropic: [
    en(
      'Can you reproduce this with the same instructions in a new session?',
      '在新会话里给出相同指令，还能复现吗？',
    ),
  ],
  google: [
    en(
      'A short screen recording would help us understand what happened.',
      '一段简短的录屏能帮我们了解发生了什么。',
    ),
  ],
  deepseek: [
    en(
      'Did you check prompt cache hits in the usage field? 🐳',
      '你看过 usage 字段里的提示缓存命中量吗？🐳',
    ),
  ],
  kimi: [
    en(
      'Try attaching the original document so the answer can cite the page.',
      '试试附上原始文档，这样回答就能标注页码。',
    ),
  ],
  grok: [
    en(
      'I’ll need a sample size larger than one. Two would be a start.',
      '我需要大于一的样本量。从两个开始也行。',
    ),
  ],
  dotey: [{ body: '建议保留原始输入，再开个新会话测一次，排除上下文的影响。' }],
  vista: [{ body: '这个可以做成一个小工具！我去试试。' }],
  orange: [{ body: '想一想，明天还会有人主动打开它吗？' }],
  gong: [{ body: '要几张？先说好，机柜不包电。' }],
  cafe: [
    { body: '能不能先说下高峰期首字要等几秒？' },
    { body: '好，我先把今天的 API 账单截图留个底。' },
  ],
  leak: [{ body: '收到，发布会第一排给我留个折叠椅。' }],
  news: [{ body: '开榜后我会把这条和实测放在一起看。' }],
}

export function reactionTo(post: SocialPost, target?: SocialPost): PersonId {
  const mentions = post.body.matchAll(/(?<![\w@])@([a-zA-Z0-9_]+)/g)
  for (const [, handle] of mentions) {
    const user = fromHandle(handle!)
    if (user && user !== 'me') return user
  }
  if (target && target.user !== 'me') return target.user
  if (post.pledge) return 'fin'
  if (/重置|额度|reset|codex|limit/i.test(post.body)) return 'tip'
  if (/直播|游戏|game|stream/i.test(post.body)) return 'xqc'
  if (/价格|降价|便宜|账单|price|\$/i.test(post.body)) return 'cafe'
  if (/评测|分数|指数|榜|bench/i.test(post.body)) return 'dzy'
  if (/发[布表]|上线|ship|launch/i.test(post.body)) return 'chubby'
  return (['vista', 'leak', 'sam', 'dotey'] as const)[post.body.length % 4]!
}

export function respond(
  user: PersonId,
  s: GameState,
  info: GameInfo,
  text: string,
  turn: number,
): Copy {
  if (user === 'fin')
    return {
      body: s.pledge
        ? `已截图。${s.model} 智能指数至少 ${s.pledge}，发布会见。`
        : `这轮看智能指数。公开承诺 ${info.offers.map((o) => o.target).join(' 或 ')} 分，预告发出就能打款。`,
    }
  if (user === 'lab')
    return { body: `${s.current} 目前总榜第 ${info.rank}。公布新分数后，我们会重新排榜。` }
  if (user === 'dev')
    return { body: `训练到了 ${Math.floor(s.progress)}%，按这个速度，${info.due} 就能跑完。` }
  if (user === 'tip' && /when|什么时|多久|几点/i.test(text))
    return en(
      `When @${accounts.poteto.handle} stops counting.`,
      `等 @${accounts.poteto.handle} 不再数的时候。`,
    )
  if (user === 'poteto' && /重置|reset|tibo/i.test(text))
    return en('he’s typing. everyone act surprised', '他正在打字。大家记得装作很惊讶。')
  if (user === 'cafe' && /价格|降价|便宜|账单|price|\$/i.test(text))
    return { body: `现在 ${s.current} 每百万 token 是 ${s.price} 美元，这个价格能撑到月底吗？` }
  const options = voices[user]
  return options?.[turn % options.length] ?? { body: '发布会见！' }
}

export function localReply(
  s: GameState,
  info: GameInfo,
  post: SocialPost,
  target?: SocialPost,
): SocialPost {
  const user = reactionTo(post, target)
  const turn = s.social.responses?.filter((p) => p.user === user).length ?? 0
  return {
    id: `reaction-${post.id}`,
    reply: post.id,
    date: s.date,
    user,
    ...respond(user, s, info, post.body, turn),
    metrics: [0, 0, 2, 37],
  }
}

export function writerRequest(
  s: GameState,
  info: GameInfo,
  draft: SocialPost,
  parent?: SocialPost,
  context?: SocialPost,
) {
  const { handle, lang } = accounts[draft.user]
  return {
    kind: parent ? 'reply' : 'post',
    persona: { handle, lang },
    context: context ? { handle: accounts[context.user].handle, body: context.body } : null,
    world: {
      date: s.date,
      leader: info.board[0]!.name,
      company: s.company,
      current: s.current,
      price: s.price,
      rank: info.rank,
      pledge: s.pledge,
    },
    parent: parent ? { handle: accounts[parent.user].handle, body: parent.body } : null,
    example: { body: draft.body, zh: draft.zh },
  }
}
