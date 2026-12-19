## 改动目的与范围

<!-- 简述解决的问题、影响的模块，以及相关 issue。 -->

## 如何验证

<!-- 给出复现步骤和预期结果。涉及画面时请附前后截图、设备、浏览器与实际渲染后端（WebGPU / WebGL 2）。 -->

- [ ] 已运行 `pnpm run format` 且无多余格式差异
- [ ] 已运行 `pnpm run check`（Biome + TypeScript + Vitest + Vite 生产构建）
- [ ] 涉及浏览器交互或渲染时已运行 `pnpm run test:e2e`
- [ ] 涉及着色器或渲染改动时，已同时核对 WebGPU 与 `?backend=webgl`（WebGL 2 回退）路径
- [ ] 新增 3D 资产时已放入 `assets-src/`、通过 `pnpm run assets:build` 编译并更新 `credits.json`
