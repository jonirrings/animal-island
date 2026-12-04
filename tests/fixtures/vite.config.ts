import react from '@vitejs/plugin-react';
import solid from '@solidjs/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import vue from '@vitejs/plugin-vue';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite-plus';

const here = import.meta.dirname;

/**
 * 跨框架契约测试的 fixture 服务。
 *
 * 一个 vite 服务同时供应四个框架的页面，Playwright 用 project 区分跑哪一份：
 *   /react/  /vue/  /solid/  /svelte/
 *
 * 直接引各包的 src 而不是 dist，这样改了实现不需要先 build 才能测。
 * 样式引 @animal-island/styles 的构建产物，测的是真实交付形态。
 *
 * 每个框架插件必须按目录隔离：solid 与 react 都接管 .tsx，不限定范围会互相抢文件。
 */
const DIR = {
  reactSrc: `${here}/../../packages/react/src`,
  vueSrc: `${here}/../../packages/vue/src`,
  solidSrc: `${here}/../../packages/solid/src`,
  solidIconsSrc: `${here}/../../packages/icons/solid/src`,
  svelteSrc: `${here}/../../packages/svelte/src`,
};

// fixture 环境的 Vue 插件解析到仓根的 typescript@7（原生编译器，没有 lib/typescript.js），
// @vue/compiler-sfc 因此拿不到 fs，会拒绝解析 defineProps<ImportedType>()。
// 这里显式注入读写实现，与 packages/vue/vite.config.ts 保持一致。
const scriptFs = {
  fileExists: (file: string) => existsSync(file),
  readFile: (file: string) => {
    try {
      return readFileSync(file, 'utf8');
    } catch {
      return undefined;
    }
  },
};

export default defineConfig({
  root: here,
  resolve: {
    alias: [
      { find: /^@animal-island\/react$/, replacement: `${DIR.reactSrc}/index.ts` },
      { find: /^@animal-island\/vue$/, replacement: `${DIR.vueSrc}/index.ts` },
      { find: /^@animal-island\/solid$/, replacement: `${DIR.solidSrc}/index.ts` },
      // Solid 图标包的 dist 是未编译的 .jsx（Solid 生态要求使用方编译），
      // 直接走 dist 会被 esbuild 当普通 JSX 处理成对象，组件因此渲染成空元素。
      // 与上面四个包一样指向 src，由 solid 插件编译。
      { find: /^@animal-island\/solid-icons$/, replacement: `${DIR.solidIconsSrc}/index.ts` },
      { find: /^@animal-island\/svelte$/, replacement: `${DIR.svelteSrc}/index.ts` },
      // 样式走构建产物：fixture 测的是使用方真实引入的那几个文件。
      { find: /^@animal-island\/styles\/(.*)$/, replacement: `${here}/../../packages/styles/dist/$1` },
      { find: /^@animal-island\/core$/, replacement: `${here}/../../packages/core/src/index.ts` },
      { find: /^@animal-island\/messages$/, replacement: `${here}/../../packages/messages/src/index.ts` },
    ],
  },
  plugins: [
    react({ include: [/fixtures\/react\/.*\.tsx$/, /packages\/react\/src\/.*\.tsx$/] }),
    vue({ include: [/fixtures\/vue\/.*\.vue$/, /packages\/vue\/src\/.*\.vue$/], script: { fs: scriptFs } }),
    solid({
      include: [
        /fixtures\/solid\/.*\.tsx$/,
        /packages\/solid\/src\/.*\.tsx$/,
        /packages\/icons\/solid\/src\/.*\.tsx$/,
      ],
    }),
    // svelte 插件只处理 .svelte：不加扩展名限定会把同目录的 main.ts 当 SFC 编译。
    svelte({ include: [/\/svelte\/.*\.svelte$/] }),
  ],
  server: {
    port: 5174,
    strictPort: true,
  },
});
