# Awesomest

用 Three.js 和 TypeScript 开发的 3D 游戏项目。当前的「赤砂盆地」是可替换的单机样例，用来验证渲染、输入、模拟和界面。场景由代码生成，不依赖外部模型或 CDN。

## 本地启动

需要 Node.js 24 和 npm。使用 nvm 时，在项目目录执行 `nvm use`。

```sh
git clone https://github.com/eiddiedev/awesomest.git
cd awesomest
npm ci
npm run dev
```

打开终端给出的 localhost 地址。用 **WASD** 或方向键驾驶探测车，按右下角雷达的指引收集 5 颗晶体，按 **R** 重置。触屏可使用方向按钮和右上角重置按钮。

默认使用 [Three.js WebGPURenderer](https://threejs.org/docs/pages/WebGPURenderer.html)。在 localhost 或 HTTPS 下测试 WebGPU，左下角显示实际后端。没有可用的 WebGPU 适配器时自动尝试 WebGL 2。在地址后加 `?backend=webgl` 可以强制测试兼容路径。局域网普通 HTTP 地址可能无法使用 WebGPU。

## 工作流

| 命令                              | 作用                                             |
| --------------------------------- | ------------------------------------------------ |
| `npm run dev`                     | Vite 开发服务器和热更新                          |
| `npm run format`                  | Biome 格式化、整理导入并应用安全修复             |
| `npm run lint`                    | 只检查，不写文件                                 |
| `npm run typecheck`               | TypeScript 严格类型检查                          |
| `npm test` / `npm run test:watch` | 运行单元测试 / 监听变化                          |
| `npm run build`                   | 类型检查并输出静态文件到 dist/                   |
| `npm run preview`                 | 预览上次构建产物                                 |
| `npm run check`                   | 代码检查、单元测试、生产构建                     |
| `npm run test:e2e`                | 启动生产预览并运行 Chromium 端到端测试，需先构建 |

首次运行浏览器测试先执行 `npx playwright install chromium`。Linux 如需安装系统依赖，使用 `npx playwright install --with-deps chromium`。每次提交前可按 CI 的顺序验证。

```sh
npm run check
npm run test:e2e
```

测试在 4173 端口启动独立预览。默认路径根据浏览器提供的适配器检查后端，另一条路径强制走 WebGL 2 并检查窄屏方向按钮。无 GPU 的 CI 可能两次都使用 WebGL 2，改动材质或渲染管线时还需在 WebGPU 设备上复核。

## 从哪里开始改

| 位置                           | 职责                                                              |
| ------------------------------ | ----------------------------------------------------------------- |
| [src/main.ts](src/main.ts)     | 初始化、主循环、插值、重置和错误处理                              |
| [src/game/](src/game/)         | 纯模拟与规则。每秒 60 步，每帧最多追赶 100 ms。测试和实现放在一起 |
| [src/render/](src/render/)     | Three.js 渲染器、场景、摄像机、模型、光照和资源释放               |
| [src/platform/](src/platform/) | 键盘、指针输入和 HUD                                              |
| [e2e/](e2e/)                   | 浏览器交互回归测试                                                |

示例采用米和秒，Y 轴向上，初始镜头朝向 −Z。角色位置、关卡边界和收集状态归模拟层，渲染层和 HUD 读取同一份状态。玩法代码无需创建 GPU 设备即可测试。当前没有联机协议、服务端或玩家账号。

团队开发请先看 [协作指南](CONTRIBUTING.md)。
