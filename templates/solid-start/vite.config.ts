import solid from '@solidjs/vite-plugin';
import { defineConfig } from 'vite-plus';

/**
 * Solid 2 + 最小 Vite 应用模板。
 *
 * 为什么不是 SolidStart：`@solidjs/start` 全系列（2.0–2.2.x）的 peer 都是
 * `solid-js: ^1.9.15`，与组件包的 `^2.0.0` 硬冲突；强行安装只会得到两套
 * Solid 运行时。模板因此直接用 `@solidjs/vite-plugin`（peer 为
 * `solid-js ^2.0.0` / `vite ^8`）搭一个纯客户端 SPA，入口 `src/main.tsx`
 * 用 `@solidjs/web` 的 `render` 挂载。
 *
 * 用 `vite-plus` 的 `defineConfig`：仓根 overrides 把 `vite` 映射到
 * `@voidzero-dev/vite-plus-core`，没有独立 `vite` 可执行文件，脚本统一走 `vp`。
 */
export default defineConfig({
  plugins: [solid()],
});
