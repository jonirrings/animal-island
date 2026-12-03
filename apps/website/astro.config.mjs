// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import svelte from '@astrojs/svelte';
import vue from '@astrojs/vue';
import solid from '@astrojs/solid-js';
import mdx from '@astrojs/mdx';

/**
 * Animal Island 图标站。
 *
 * 同时挂载 React / Vue / Svelte / Solid 四个运行时，用于逐框架验证图标包的运行状态。
 *
 * 纯静态输出，直接部署到 Cloudflare Pages。
 */
export default defineConfig({
  integrations: [
    // React 与 Solid 都编译 JSX，同页启用时必须用 include 划清边界，
    // 否则两个插件会抢同一个 .jsx/.tsx 文件（Astro 也会给出警告）。
    react({
      include: [
        '**/components/ReactIcons.tsx',
        '**/examples/icon/react/**/*.tsx',
        '**/examples/docs/react/**/*.tsx',
      ],
    }),
    vue(),
    // 组件包的 dist 已经是编译好的 `.svelte.js`，不能再被 Svelte 编译器过一遍
    // （会把 `$` 前缀的运行时变量当成非法绑定）。
    svelte({
      // `.svelte` 源文件不过滤（示例本身要编译）；组件包产物是 `.svelte.js`，
      // 归 compileModule 插件管，因此过滤要写进 experimental.compileModule。
      experimental: {
        compileModule: {
          exclude: [/packages\/svelte\/dist/, /node_modules\/@animal-island\/svelte/],
        },
      },
    }),
    // @animal-island/solid-icons 发布的是未编译的 .jsx（tsconfig 里 jsx: preserve），
    // 而 Solid 插件默认只编译 src/**；不显式包含这个包，图标会渲染成空节点。
    solid({
      include: [
        '**/components/SolidIcons.tsx',
        '**/examples/icon/solid/**/*.tsx',
        '**/examples/docs/solid/**/*.tsx',
        '**/packages/icons/solid/dist/**/*.{jsx,tsx}',
        '**/packages/solid/dist/**/*.js',
        '**/node_modules/@animal-island/solid-icons/**/*.{jsx,tsx}',
        '**/node_modules/@animal-island/solid/**/*.js',
      ],
    }),
    mdx(),
  ],
  output: 'static',
  build: {
    // 936 个图标全部内联在 explorer 页，单页体积较大但 gzip 后约 80 KB
    inlineStylesheets: 'auto',
  },
  vite: {
    build: {
      // 图标数据是常量对象，不需要拆 chunk
      chunkSizeWarningLimit: 2048,
    },
  },
});
