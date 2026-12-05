import adapter from '@sveltejs/adapter-auto';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';

/**
 * SvelteKit 模板：验证 `@animal-island/svelte` 在 SSR 与客户端都能用。
 *
 * 组件包只发客户端构建，SSR 首帧没有 `document`；图表与浮层组件在
 * `onMount` / `$effect` 之后才测量，因此服务端渲染出的是无浮层的骨架。
 */
export default {
  preprocess: vitePreprocess(),
  kit: { adapter: adapter() },
};
