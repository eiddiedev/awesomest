# 36F 的 X

在总部按 `X`、点桌上的手机，或在预览网址后加 `?mode=x`。可以先给 Tibo 的重置帖回一句「什么时候再重置一次？」。点回复通知能看到原帖、你的问题和他的回答。关闭手机后再打开，这些互动还在。刷新整个网页会重开本局。

## 发帖与互动

- 左右滑动切换「为你推荐」「正在关注」「模型官号」。点顶部的 X 或在列表顶部下拉刷新。离线时每个游戏日有六批新帖。当前总部预览停留在同一个游戏日。
- 点头像进入个人主页，再点一次即可放大。搜索支持显示名、游戏 ID、原账号 ID 和部分中文别名。可以按英文区、中文区、模型官号浏览。中文译文直接换行显示在英文下方，排版与原文一致。
- 点爱心点赞，点双箭头转帖或引用，点书签收藏。个人菜单中可以找回书签。分享按钮能把帖子转给游戏内的私信联系人。投票后可查看各选项占比。
- 中间的加号用于发帖。@ 提及优先决定谁回复，其次看原帖作者和话题。普通发帖和融资承诺使用本局经营数值。融资承诺会置顶，同一轮只能选择一次。其他经营操作仍沿用总部预览的限制。
- 账号、认证图标、数字、对话和媒体都属于游戏模拟。内容不会发布到真实 X。榜单按本局状态生成，帖子里的总部画面取自游戏场景。

## 角色与参考

直接访问部分 X 主页受限，创作参考了公开帖子索引、对话整理与报道。游戏 ID 使用字母变体，原 ID 作为检索别名。玩家公开发帖、回帖或 AI 文案中提到已收录的原 ID 时，会自动使用对应的游戏 ID。台词均为原创，不代表本人或机构的真实发言。

| 账号与公开参考 | 游戏 ID | 在游戏里如何说话 |
| --- | --- | --- |
| [Tibo · @thsottiaux](https://recodex.lol/timeline) | `@thsottix` | 用一两句宣布重置额度，让大家趁 lauren 发现前赶紧用。 |
| [lauren · @poteto](https://potetotibo.love/) | `@potetoy` | 全小写接话，抓住时间和次数反问 Tibo。 |
| [Chubby · @kimmonismus](https://x-sou.com/en/u/kimmonismus) | `@kimmonist` | 先给实验结果，再补提示次数、工具和没做好的部分。 |
| [Dzy · @j4kcdq](https://xbangdan.com/account/j4kcdq/) | `@j4kdev` | 把订阅、跑分和亲测翻车写成口语短段，最后自嘲。 |
| [Elon Musk · @elonmusk](https://twstalker.com/ELONmusk) | `@elonmars` | 用一句话追问演示背后的耗电量和成本。 |
| [Sam Altman · @sama](https://twstalker.com/sama) | `@samax` | 小写短句，聊个人感受、感谢团队、问用户接下来想做什么。 |
| [xQc · @xQc](https://www.netinfluencer.com/xqc-vibe-coding-live-show-ai-companies-join-stream/) | `@xQCode` | 朝直播间大喊 CHAT，边写游戏边对离谱的 bug 改口。 |
| [Dario Amodei · @DarioAmodei](https://ngntipkolamrenang.twstalker.com/DarioAmodei) | `@DarioAmodel` | 先承认进展，再说明评测还无法证明什么。 |

[本局头像一览](../preview/X-几何头像.png) 中的人物按公开头像的构图、配色和辨识点绘制。达里奥的冷色反光眼镜与锐角轮廓属于游戏反派的美术设定。中英文博主使用简化的原创图案。全部 [SVG 头像](../src/ui/media/avatars/) 随游戏打包，运行时无需访问外部图床。

另有 Karpathy、Simon Willison、Rowan Cheung、宝玉、向阳乔木、Orange AI，以及 OpenAI、Anthropic、Google DeepMind、DeepSeek、Kimi.ai 和 Grok 六个机构或产品号。七名游戏原创角色负责榜单、融资、消息和用户反馈。完整的口吻和角色资料见 [accounts.ts](../src/game/social/accounts.ts)。

## 可选的 AI 文案

默认完全离线。只有显式配置后，浏览器才会向同源服务请求文案。游戏控制发言人、对话关系、投票、点赞和经营结果。生成内容标有「AI 生成」。不合格的输出、超时、缺少凭据或上游故障会回退到本地内容。六批内容用完后，生成失败不会再追加重复帖子。

| 设置 | 作用 |
| --- | --- |
| `VITE_SOCIAL_ENDPOINT=/api/social` | 启用 Vite 开发和预览服务器内置的同源本机路由。构建静态文件时只写入路由路径。 |
| `OPENAI_API_KEY` | 仅由服务端读取。凭据应由受信任的环境提供，不进入前端变量、仓库或聊天。 |
| `OPENAI_SOCIAL_MODEL` | 服务端可选，默认 `gpt-5.4-mini`。 |

每次主动刷新最多生成一条新帖，每次玩家公开发帖、引用或回帖最多生成一条回复。接口向 OpenAI 提供角色设定、同主题例句和本局日期、模型、价格、排名、融资承诺等信息。生成回复时还会提供玩家公开内容及相关原帖。私信留在本局。启用后可能产生 API 费用。

[本机服务](../scripts/social-api.ts) 只接受本机同源 JSON 请求，每分钟最多 12 次。它通过 [Responses API](https://developers.openai.com/api/docs/quickstart) 请求 [结构化输出](https://developers.openai.com/api/docs/guides/structured-outputs)，设置 `store: false`。返回的 `body` 是正文，`zh` 是英文内容的简体中文翻译。静态部署不包含该服务，线上使用需要另设同源后端、认证和配额控制。
