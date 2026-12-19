# 协作指南

- 使用 Node.js 24 和 npm。首次拉取代码或锁文件变化后运行 `npm ci`。修改依赖时同时提交 `package.json` 和 `package-lock.json`。
- 从最新的 `main` 创建短期分支，每个 PR 聚焦一个目的，写明影响范围和验证步骤。
- 提交前运行 `npm run format` 并检查差异，再执行 `npm run check` 和 `npm run test:e2e`。CI 在 PR 和推送到 main 时运行相同检查。
- 渲染相关改动请记录设备、浏览器和实际后端。无 WebGPU 适配器时，CI 可能仅覆盖 WebGL 2。
- 仓库公开，请勿提交密钥或本地环境文件。客户端可读取打包进产物的 `VITE_*` 变量。
