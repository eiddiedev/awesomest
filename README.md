# Awesomest · 震惊瘫坐模拟器（旧金山总部）

基于 **Three.js 0.187.0 (WebGPU + TSL)** 构建的第一人称 3D 职场模拟游戏，支持 **WebGPU 优先、WebGL 2 自动无缝回退**。

## 技术栈与工程基础

| 模块           | 技术选型                                                                                        |
| :------------- | :---------------------------------------------------------------------------------------------- |
| **3D 引擎**    | Three.js `0.187.0`（精确锁版 + 单实例强制约束）                                                 |
| **渲染管线**   | `WebGPURenderer` + **TSL (`three/tsl`)** 节点着色器 + `RenderPipeline` 后处理，自动兼容 WebGL 2 |
| **工程工具链** | TypeScript 7 严格模式、Vite 8 (Rolldown/Oxc)、Node.js 24、pnpm                                  |
| **代码规范**   | Biome（含 `noRestrictedImports` 禁止裸导入 `three`）、EditorConfig                              |
| **资产管线**   | `gltf-transform` 自动化编译（`assets-src/` → `public/assets/*.glb` + `manifest.json`）          |
| **自动化测试** | Vitest（核心仿真/引擎/寻路/设备单测）、Playwright（双后端 + 全楼层 E2E 冒烟）                   |
| **团队协作**   | GitHub Actions CI、PR 模板、[中文协作指南](./CONTRIBUTING.md)                                   |

## 快速启动

```sh
pnpm install
pnpm run dev
```

打开终端显示的 `http://localhost:5173` 地址即可体验完整四层旧金山总部（`36F 行政层`、`32F 董事会议室`、`8F 发布会场`、`B3 算力中心`）及 **极速模式《最后 5 分钟》**、**瘫坐指数试算**、**前沿日报与研究院**。

### 常用 URL 调试参数

| 参数                                | 作用                                                                                       |
| :---------------------------------- | :----------------------------------------------------------------------------------------- |
| `?backend=webgl`                    | 强制使用 WebGL 2 回退后端（查看 `canvas[data-backend]` 可核对当前生效后端）                |
| `?debug=1`                          | 开启引擎调试面板（实时 FPS / Draw Calls / Triangles / 显存资产计数 / 画质切换 / 快捷跳层） |
| `?quality=low\|medium\|high\|ultra` | 指定画质档位（统一管控 DPR 上限、阴影、后处理 Bloom 与地板反射）                           |
| `?mode=rush` 或 `#rush`             | 直接进入极速模式《最后 5 分钟》                                                            |
| `?mode=x`                           | 直接打开 36F 的[游戏内 X](./docs/X-游戏内社交.md)，也可以在总部按 `X` 键                   |

## 常用脚本

```sh
pnpm run assets:build   # 使用 gltf-transform 编译原始 3D 资产并生成 public/assets/manifest.json
pnpm run format         # 使用 Biome 格式化并自动修复
pnpm run lint           # 运行 Biome 代码与导入规范检查
pnpm run typecheck      # 运行 TypeScript 严格模式类型检查（tsc --noEmit）
pnpm test               # 运行 Vitest 全量单元测试
pnpm run build          # 类型检查 + Vite 8 生产构建（输出到 dist/）
pnpm run check          # 一键执行 lint + typecheck + test + build
pnpm run test:e2e       # 启动预览服务并运行 Playwright E2E 测试（首次需 pnpm exec playwright install chromium）
```

## 目录架构

```text
├── assets-src/              # 原始贴图、HDRI 与 glTF 模型（含 credits.json）
├── public/assets/           # scripts/build-assets.ts 编译产出的 GLB 与 manifest.json
├── docs/                    # 策划案与完整游戏机制讨论稿
├── scripts/
│   └── build-assets.ts      # gltf-transform 自动化资产编译脚本
├── src/
│   ├── engine/              # 与玩法解耦的通用 3D 引擎底座
│   │   ├── core/            # AssetManager、AudioEngine、EventBus、FixedLoop、QualityManager、Viewport
│   │   ├── render/          # GameRenderer（异步 init/device.lost/warmup）、PostPipeline、tsl/* 着色器库
│   │   └── debug/           # DebugOverlay 实时性能与画质面板
│   ├── game/                # 游戏业务层
│   │   ├── simulation/      # 经营仿真、瘫坐指数、开榜节拍、数学挑战数据（纯 TS 可单测）
│   │   ├── world/           # 四层 3D 建筑、电梯、寻路与碰撞（全 TSL 材质）
│   │   ├── rush/            # 极速模式《最后 5 分钟》状态机、3D 互动仪器与次日头版绘制
│   │   ├── frontier/        # 前沿日报与研究院 30 道数学题库与蚀刻插画
│   │   └── GameApp.ts       # 主流程编排
│   ├── ui/                  # HUD、工位电脑、X 手机、瘫坐试算、前沿日报及独立样式
│   └── main.ts              # 极薄入口（支持 Vite HMR 完整销毁重建）
└── e2e/                     # Playwright 浏览器端到端测试
```

## 策划文档与素材授权

- 游戏策划书与机制讨论稿位于 [docs/](./docs/) 目录。
- 部分 PBR 材质、环境光与家具模型来自 [Poly Haven](https://polyhaven.com/license)（CC0 协议），清单见 [assets-src/credits.json](./assets-src/credits.json)。
- 协作规范请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。
