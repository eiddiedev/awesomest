# 震惊瘫坐模拟器 · 旧金山总部

用支持 WebGL 2 的浏览器直接打开 [index.html](./index.html)。建议开启硬件加速并使用横屏。单个 HTML 内嵌所有运行资源，可以离线打开。

生涯模式（暂名）目前可以步行探索四层总部、使用设备、冲咖啡、看一场谈判和一场发布会彩排。公司与竞品的经营数据均为模拟，发布方案可以自行试算。彩排不推进日期，不修改经营存档，不连接真实社交账号。后续经营玩法记录在[策划书](./震惊瘫坐模拟器·策划书.md)。

生涯模式完整机制讨论稿可查看 [PDF](./震惊瘫坐模拟器-完整游戏机制讨论稿.pdf) 或下载 [Word](./震惊瘫坐模拟器-完整游戏机制讨论稿.docx)。

## 极速模式《最后 5 分钟》

[直接开始](./preview/极速模式.html) 或在总部 36F 点击「极速模式」、按 Q。19:55 进入办公室，20:00 前发布模型。目标是冲上瘫坐指数榜首，支付 10 亿美元季度算力款后保住公司。开局可用 10.8 亿美元，事件、金额和对手表现均为架空推演。

用 WASD 移动，拖动环视，按住 Shift 加速。手机左侧拖动移动，右侧环视。可点地面走路，点金色标记或按 E 自动走到目标。进入电梯后按下一站楼层。操作设备时 Esc 退后，走路时 Esc 暂停，切到后台自动暂停。

| 地点 | 操作 | 绕路的回报 |
|---|---|---|
| [36F 办公室](./preview/rush-office.png) | 在[手机](./preview/rush-offer.png)上拖动承诺，点发布 | 咖啡机给抢卡时限加 50% |
| [B3 算力中心](./preview/rush-B3-entrance.png) | 看灯[合闸](./preview/rush-gpu.png)，去对侧[拨杆调度](./preview/rush-train.png) | [机房深处](./preview/rush-cooling.png)可以花 2.4 亿挑战液冷调试，成功后单位成本降到 3 美元 |
| [32F 会议室](./preview/rush-32F-entrance.png) | 拿起[合同](./preview/rush-board.png)，在签名栏拖动签字，或确认拒签 | 对赌看排名，预售限单价 |
| [8F 会场](./preview/rush-8F-entrance.png) | 在[导播台](./preview/rush-channel.png)推杆定价、按渠道键、长按 ON AIR | 每个渠道单独预估结余 |

倒计时归零会错过发布。成功开榜后有一次回到导播台改价的机会，可下载[次日头版](./preview/rush-frontpage.png)。结局收集只在本次打开期间有效。退出短局会恢复生涯位置，两个模式共用一份离线文件。

## 瘫坐指数与发布会彩排

[试算瘫坐指数](./preview/瘫坐指数.html) 可以直接在浏览器中打开。先选「原方案」，再点「价格翻倍」，同一款智能指数 66 的模型就会从 68.0 变成 64.7。点「预演开榜」看差距如何改变结局。[试算界面](./preview/impact.png) · [竖屏](./preview/impact-mobile.png) · [电脑总榜](./preview/impact-board.png)

在 36F 或 8F 的场地内按 **I**，也可以从主电脑的训练中心、模型榜或发布页点击「试算瘫坐指数」。在 36F 点击「应用到 8F 彩排」后，乘电梯到 8F，走到导播台，点击「开发布会」。在导播台也可以试算后直接开场。关闭试算会放弃未应用的改动。已应用的方案保留到下一次修改或刷新网页。

白板、主电脑和 X 展示当前在售的 CHAIR-1，试算榜用 CHAIR-2 替换它来预测本场名次。瘫坐指数合并智能指数、价格优势、舆论、满意度与公信力，并扣除失约影响。点击「计算规则」可查看完整口径。热度放大好评也放大差评。试算权重和竞品数据都是游戏设定。

## 前沿日报与研究院

[打开独立样刊](./preview/前沿日报.html) 可查看截至 2026 年 12 月 15 日选编的十条新闻。[直接进入研究院](./preview/研究院.html) 可体验 30 道数学题、黑洞相变和咖啡机器人，共 106 种选择后果。报道附原始出处，舆情、研究院、后续头条和 X 评论均为架空推演。阅读与推演可离线完成，原文链接需要联网。

在 36F 点右上角「前沿日报」、按 N 或从主电脑顶部进入。按开局日期 12 月 1 日只列出七篇当时已发布的报道。选择不消耗资源，不改经营存档。

在研究院左上切换「十大挑战」「千禧年难题」「全部数学」或细分方向。十大挑战包括[克雷数学研究所列出的七题](https://www.claymath.org/millennium-problems/)和三道特别挑战。搜索框跨方向查找，支持 P=NP、BSD、ABC、挂谷等。点击「题目背景与出处」查看数学资料。已体验的决策在本次阅读期间打勾。独立页支持通过网址片段直达课题，例如 `研究院.html#kakeya`。

## 走一圈

1. 在 36F 点「坐到工位」。弧面主屏的程序坞可以点，左侧竖屏显示 GPU 集群，手机打开游戏内的 X。点「起身」后可以走到白板或咖啡机前。
2. 拖动环视，找到办公室另一端的电梯。走近时门会打开，也可点左上「去电梯」自动走过去。进入轿厢才出现选层键。点右侧实体按键或下方的楼层名称，等门关上、楼层显示变化，再看新一层的门打开。
3. 到 32F，走近空会议桌并点击「开会」。在 8F，走到中央过道右侧的导播台点「开发布会」。两段演出都可跳过，结束后回到刚才站立的位置。
4. 到 B3，从入口登上有护栏的检修步道，沿机柜间的通道走到冷却区。可随时用「去电梯」沿可通行路线返回。

| 操作 | 方式 |
|---|---|
| 移动 | WASD、按住 Shift 加速，或点击地面寻路。方向键前进、后退和转向 |
| 看向别处 | 按住鼠标拖动，滚轮缩放，数字 0 重置缩放 |
| 交互 | 点击物件、右下角当前操作，或按 E。键盘移动或拖动可中断自动行走。办公室内 C 打开电脑，X 打开手机。36F 和 8F 按 I 试算瘫坐指数 |
| 返回 | Esc 关闭设备、离开工位或跳过演出。H 隐藏或恢复界面 |
| 触屏 | 左侧拖动移动，右侧拖动环视，轻触地面或物品 |

## 浏览器实机画面

| 楼层 | 截图 |
|---|---|
| 36F　行政层 | [办公室](./preview/office.png) · [双屏工位](./preview/desk.png) · [战略白板](./preview/strategy.png) · [模型榜](./preview/ranking.png) · [咖啡机](./preview/coffee.png) |
| 工位设备 | [电脑](./preview/desktop.png) · [财务](./preview/company-finance.png) · [手机](./preview/phone.png) · [竖屏](./preview/portrait.png) |
| 电梯 | [轿厢望向办公室](./preview/lift.png) |
| 32F　董事会 | [进门](./preview/meeting-entry.png) · [桌前](./preview/meeting.png) · [出价](./preview/offer.png) · [签字](./preview/sign.png) |
| 8F　会场 | [入场](./preview/theatre-entry.png) · [彩排](./preview/live.png) · [登顶](./preview/peak.png) · [差 0.3 落榜](./preview/impact-miss.png) |
| B3　算力中心 | [楼梯](./preview/stairs.png) · [机柜通道](./preview/compute.png) · [冷却区](./preview/cooling.png) |

## 构建与回归

使用 Node.js 22 及以上版本。运行 `npm ci` 安装依赖，用 `npm run build` 生成单文件。比赛提交时只需取 `index.html`。构建脚本会检查 100,000,000 字节上限。

- `node test/rush.mjs --preview` 测试总部入口、短局、头版下载、回档和模式切换。追加 `--phone` 可测试竖屏触控模拟及独立入口。使用 `--cooling` 可测试液冷区绕路、启用、降本和下游结算。
- `npm test` 运行极速模式三位对手的九种结局、抢卡、指数计算、开榜节拍、步行、碰撞、台阶和经营原型的单元测试。
- `node test/impact.mjs --preview` 在 Chrome 检查五个预设、滑杆、并列、竖屏布局、在售排名隔离、跨楼层应用、两种演出和音效触发。
- `npm run test:scene` 用本机 Chrome 从文件打开场景，操作设备，逐层乘梯，触发演出并返回。额外参数 `-- --preview` 会保留横屏截图。`node test/visit.mjs --phone --preview` 以浏览器触屏模拟检查移动布局。
- `node test/frontier.mjs --preview` 检查新闻、日期、课题搜索、106 种结果、手机布局和总部入口。
- `node test/office.mjs --preview` 用真实鼠标坐标检查白板、咖啡机、主屏及手机。

`tower/main.js` 管理单一视角、输入、设备与演出状态。`tower/walk.js` 负责路线、碰撞和高度。电梯使用同一轿厢和门，关门期间才挂接目标楼层。`tower/lens.js` 负责地板反射、基于深度的遮蔽、体积光、泛光和调色。办公室、会议室、会场和机房由 `tower/office.js`、`tower/board.js`、`tower/theatre.js` 及 `tower/datacenter.js` 构建。设备沿用 `hq/desktop.js` 与 `hq/phone.js`。`hq/impact.js` 计算分项与总榜，`tower/impact-view.js` 提供试算界面，`tower/cues.js` 为独立预览与现场演出提供同一套节拍。截图不参与渲染。

材质、环境光与部分家具来自 [Poly Haven](https://polyhaven.com/license)，按 CC0 提供。素材编号见 [credits.json](./tower/assets/credits.json)，构建产物末尾保留原始素材页与第三方许可。仅在需要重新下载素材时运行 `node tower/assets.mjs`，常规构建直接读取本地文件。
