# 协作指南

## 环境与依赖

- 运行环境：**Node.js 24** + **pnpm 12**（见 [.nvmrc](./.nvmrc) 与 [package.json](./package.json) 的 `packageManager`）。
- 首次拉取或锁文件变更后执行 `pnpm install --frozen-lockfile`。
- **禁止漂移 Three.js 版本**：`three` 与 `@types/three` 必须保持完全相同的精确版本（当前为 `0.187.0`），并已在 [pnpm-workspace.yaml](./pnpm-workspace.yaml) 中通过 `overrides` 强制单实例。

## WebGPU 与 TSL 渲染规范

- **禁止裸导入 `'three'`**：所有渲染代码必须统一从 `'three/webgpu'`、`'three/tsl'` 或 `'three/addons/...'` 导入。该规则已由 [biome.json](./biome.json) 中的 `noRestrictedImports` 静态强制拦截。
- **禁止使用 WebGL 专属接口**：新增特效或材质严禁使用 `ShaderMaterial`、`onBeforeCompile`、`WebGLRenderer`、`WebGLRenderTarget` 或 `EffectComposer`；统一使用 **TSL (`three/tsl`)** 节点材质与 `RenderPipeline`，确保一次编写同时兼容 WebGPU 原生与 WebGL 2 自动回退。
- **管线与显存纪律**：
  - 渲染器启动必须先 `await renderer.init()`，并调用 `compileAsync` 预热核心场景。
  - 所有几何体、材质、贴图与渲染目标必须纳入 `AssetManager` / `disposeObject3D` 生命周期管理。
  - 帧循环（`FixedLoop`）高频路径避免临时分配 `Vector3` / `Matrix4` / `Raycaster`。
- **双后端验证**：渲染改动请在 PR 中注明测试设备、浏览器版本及实际后端（检查 `canvas[data-backend]`）；通过 URL 参数 `?backend=webgl` 可强制验证 WebGL 2 回退路径，通过 `?debug=1` 可开启实时性能与切层调试面板。

## 3D 资产管线

- 原始贴图、HDRI 与 glTF 模型放在 `assets-src/`，**切勿直接手改** `public/assets/`（构建产物已加入 `.gitignore`）。
- 运行 `pnpm run assets:build` 会使用 `gltf-transform`（`weld` / `dedup` / `prune`）编译生成 `public/assets/models/*.glb` 与 `public/assets/manifest.json`，并校验总资源体积预算。
- 如引入大体积二进制源文件，请在本地启用 Git LFS 或使用外部对象存储。

## 提交与 CI 检查

1. 从最新的 `main` 创建短期特性分支，每个 PR 聚焦一个清晰目标。
2. 提交前依次执行：

   ```sh
   pnpm run format
   pnpm run check
   pnpm run test:e2e
   ```
3. GitHub Actions CI 会在 Linux 无物理 GPU 环境下执行完整静态检查、Vitest 单元测试、Vite 8 生产构建与 Playwright Chromium 冒烟测试（无 WebGPU 适配器时自动验证 WebGL 2 路径，真机 WebGPU 回归需在本地或带 GPU 的设备完成）。
4. 本仓库公开，请勿提交密钥或本地 `.env` 文件。
