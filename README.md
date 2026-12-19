# Awesomest

Three.js WebGPU 工程骨架，使用 TypeScript、Vite、npm 和 Node.js 24。

## 启动

```sh
git clone https://github.com/eiddiedev/awesomest.git
cd awesomest
npm ci
npm run dev
```

打开终端显示的 localhost 地址。初始页面只有空画布，入口在 [src/main.ts](src/main.ts)。渲染器在初始化和画布尺寸变化时绘制空场景，没有持续运行的帧循环。

在 localhost 或 HTTPS 下测试 WebGPU。Three.js 在 WebGPU 不可用时自动尝试 WebGL 2。可在开发者工具中查看 canvas 的 `data-backend` 属性，或在地址末尾加 `?backend=webgl` 验证回退路径。

## 开发命令

- `npm run format` 使用 Biome 格式化并应用安全修复。
- `npm run check` 依次执行代码检查、单元测试、类型检查和生产构建。
- `npm run test:watch` 监听单元测试。
- `npm run preview` 预览最近一次构建的 dist/ 目录。
- `npm run test:e2e` 启动生产预览并测试后端选择与画布尺寸变化。先运行 `npm run build`，首次使用需执行 `npx playwright install chromium`。

协作约定见 [CONTRIBUTING.md](CONTRIBUTING.md)。
