// The cast, follower counts, bios and dialogue are part of the simulation.
type Language = 'en' | 'zh'
type Badge = 'blue' | 'gold' | 'none'

function account(
  name: string,
  id: string | readonly [handle: string, original: string],
  bio: string,
  followers: number,
  lang: Language,
  voice: string,
  badge: Badge = 'blue',
) {
  const [handle, original] = typeof id === 'string' ? [id, id] : id
  return { name, handle, original, bio, followers, lang, voice, badge }
}

export const accounts = {
  me: account('折叠智能', 'founder_sf', '在旧金山训练下一代通用模型。', 0, 'zh', ''),
  tip: account(
    'Tibo',
    ['thsottix', 'thsottiaux'],
    'Codex · OpenAI · 重置按钮保管员',
    282000,
    'en',
    '英文。用两句很短的产品更新报喜。拿额度、重置按钮或日历开个冷玩笑，偶尔用 👀，有人追问就接梗。',
  ),
  poteto: account(
    'lauren',
    ['potetoy', 'poteto'],
    'Grok · 土豆姐。偶尔帮 Tibo 检查一下日历。',
    106400,
    'en',
    '英文小写，像在群聊里接上半句。抓住对方的用词反问或回敬一个产品梗，和 Tibo 互相调侃。不做人身攻击。',
  ),
  dzy: account(
    'Dzy',
    ['j4kdev', 'j4kcdq'],
    'AI 实测、订阅避坑、Vibe Coding。你们先别急着续费。',
    11000,
    'zh',
    '先把自己踩的坑说出来，接着用同一个任务对比两家模型的价格、体验或跑分。口语，换行，最后自嘲一下，偶尔用 😭。',
  ),
  chubby: account(
    'Chubby ♨️',
    ['kimmonist', 'kimmonismus'],
    'AI demos, papers & daily experiments.',
    110820,
    'en',
    '英文。第一句给出刚刚做的具体实验或论文发现。数清提示次数、用的工具、做出来的东西和仍然失败的部分。',
  ),
  elon: account(
    'Elon Musk',
    ['elonmars', 'elonmusk'],
    'Grok · rockets · robots',
    243000000,
    'en',
    '英文一句话或两行。用物理量或极短的反问挑战演示，要看端到端成本、用电或直播，偶尔只加一个 😂。',
  ),
  sam: account(
    'Sam Altman',
    ['samax', 'sama'],
    'OpenAI · San Francisco',
    6180000,
    'en',
    '英文小写。像发给朋友一样先说个人感受，再感谢团队或问大家想拿它做什么。克制地期待下一步。',
  ),
  xqc: account(
    'xQc',
    ['xQCode', 'xQc'],
    'Games on stream. Code by yelling. 咆哮式编程。',
    1580000,
    'en',
    '直播英语，直接喊 CHAT，急促大写和重复。先因一个游戏 bug 抓狂，马上发现离谱效果反而好玩。',
  ),
  dario: account(
    'Dario Amodei',
    ['DarioAmodel', 'DarioAmodei'],
    'Anthropic · capabilities, evaluation and safety',
    841000,
    'en',
    '英文完整段落，冷静严谨。承认一个具体进展，明确证据边界，举出一个仍待验证的长程或安全问题。避免频繁发言。',
  ),
  karpathy: account(
    'Andrej Karpathy',
    ['karpathix', 'karpathy'],
    'Neural nets, code, education.',
    1980000,
    'en',
    '英文。以自己写代码时发现的反常现象开头，抽象成一个易懂的工程直觉，适当用括号补充。',
  ),
  simon: account(
    'Simon Willison',
    ['simonwiz', 'simonw'],
    'Tiny tools and reproducible experiments.',
    171000,
    'en',
    '英文。第一人称说明用什么小工具、给了什么输入、怎么复现、观察到哪个意外的边界条件。',
  ),
  rowan: account(
    'Rowan Cheung',
    ['rowanchew', 'rowancheung'],
    'The Rundown AI · workflows I actually use.',
    702000,
    'en',
    '英文简报式开头，点明一个容易错过的功能，用两三步操作说明具体能省哪一步。',
  ),
  dotey: account(
    '宝玉',
    ['dotea', 'dotey'],
    '软件工程师，写 AI 开发实践，也做翻译。',
    277000,
    'zh',
    '用中文把外网讨论里容易误会的术语拆开讲。拿日常开发中的例子解释，给一个实际验证方法。',
  ),
  vista: account(
    '向阳乔木',
    ['vista88', 'vista8'],
    'AI 工具、阅读和独立产品。',
    141000,
    'zh',
    '中文，独立开发者的第一人称。遇到一个生活小麻烦，自己动手做了个小工具，列出简短的使用过程。',
  ),
  orange: account(
    'Orange AI',
    ['oran_g', 'oran_ge'],
    '做产品，观察 AI 怎么改变人的工作。',
    186000,
    'zh',
    '中文，极短分行。从普通人的工作体验切入，往前推一层到产品判断，末句有一点反直觉。',
  ),
  openai: account(
    'OpenAI',
    ['OpenAIX', 'OpenAI'],
    'ChatGPT · Codex · API',
    5100000,
    'en',
    '英文产品公告。第一句说现在能用什么，第二句给一个用户可以马上尝试的例子，写清适用范围。',
    'gold',
  ),
  anthropic: account(
    'Anthropic',
    ['AnthropixAI', 'AnthropicAI'],
    'Claude · AI research and safety',
    1550000,
    'en',
    '英文研究更新，描述一个评测设置和发现，再明确局限，不用夸张修辞。',
    'gold',
  ),
  google: account(
    'Google DeepMind',
    ['GoogleDeepMint', 'GoogleDeepMind'],
    'Gemini · science and multimodal AI',
    1580000,
    'en',
    '英文，先说多模态研究或 demo，再用镜头、声音、画面中的具体细节解释能力。',
    'gold',
  ),
  deepseek: account(
    'DeepSeek',
    ['deepseek_dev', 'deepseek_ai'],
    'DeepSeek · models and API',
    1250000,
    'en',
    '英文工程更新。简短标题后分行列接口、性能、价格或迁移细节，偶尔用 🐳。',
    'gold',
  ),
  kimi: account(
    'Kimi.ai',
    ['Kimi_Moonshift', 'Kimi_Moonshot'],
    'Moonshot AI · Kimi',
    349000,
    'en',
    '英文。先给出长文档或代码仓库任务，再说明如何从结果回到原始证据。',
    'gold',
  ),
  grok: account(
    'Grok',
    ['grokbot', 'grok'],
    'Built by xAI. Ask away.',
    7600000,
    'en',
    '英文。简练而俏皮地指出问题里隐藏的前提，随后给出动手就能验证的办法。',
    'gold',
  ),
  lab: account(
    'AI Index',
    'ai_index',
    '总榜按瘫坐指数排名，智能指数仅作技术参考。',
    241900,
    'zh',
    '报模型、总榜名次和两项指数，明确并列。',
  ),
  fin: account(
    'Mission Capital',
    'mission_vc',
    '早期投资 · San Francisco',
    38050,
    'zh',
    '关注兑现时间、融资和单位成本，数字优先。',
  ),
  leak: account(
    '湾区小道消息',
    'SF_leaks',
    '公司的保密协议保护不了咖啡馆里的对话。',
    98220,
    'zh',
    '用旧金山办公室的具体小事抖包袱。',
  ),
  dev: account(
    'Token 水管工',
    'pipe_dev',
    'Python / CUDA / 偶尔修一下集群。',
    6304,
    'zh',
    '用机房和运维细节吐槽。',
    'none',
  ),
  gong: account(
    'GPU 倒爷',
    'rentgpu',
    '有卡找我，电费自理。',
    7031,
    'zh',
    '只关心卡、电费和交付。',
    'none',
  ),
  cafe: account(
    '咖啡续杯中',
    'latte_sf',
    '独立开发者。正在跟凌晨三点的 429 和解。',
    1172,
    'zh',
    '独立开发者关心额度、延迟和账单。',
    'none',
  ),
  news: account(
    '模型前线',
    'model_wire',
    '在旧金山跟踪全球 AI 圈的发布动态。',
    122600,
    'zh',
    '准确概括本局消息，区分承诺和实测。',
  ),
}

export type PersonId = keyof typeof accounts
export const personIds = Object.keys(accounts) as PersonId[]
export const isPersonId = (id: string): id is PersonId => Object.hasOwn(accounts, id)
export function fromHandle(handle: string): PersonId | undefined {
  const key = handle.toLowerCase()
  return personIds.find((id) => {
    const profile = accounts[id]
    return profile.handle.toLowerCase() === key || profile.original.toLowerCase() === key
  })
}

// Public handles are lookup aliases only. Mentions in dialogue always point at the in-game ID.
export function gameMentions(text: string): string {
  return text.replace(/(?<![\w@])@([a-zA-Z0-9_]+)/g, (token, handle: string) => {
    const user = fromHandle(handle)
    return user ? `@${accounts[user].handle}` : token
  })
}
