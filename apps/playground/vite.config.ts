import react from '@vitejs/plugin-react';
import solid from '@solidjs/vite-plugin';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import vue from '@vitejs/plugin-vue';
import { existsSync, readFileSync } from 'node:fs';
import { defineConfig } from 'vite-plus';

const here = import.meta.dirname;

/**
 * playground 的单一 dev 服务同时供应四个框架。
 *
 * 和 tests/fixtures 一样，这里直接引各包的 `src`，改了实现不用先 build 就能看到
 * —— playground 的用处就是「边改边看」。样式反过来引构建产物，因为使用方拿到的
 * 就是 `dist` 里的 CSS。
 *
 * 四个插件必须按目录隔离：react 与 solid 都接管 `.tsx`，不限定范围会互相抢文件。
 * 所以每个挂载层单独一个文件、单独一条 include。
 */
const DIR = {
  reactSrc: `${here}/../../packages/react/src`,
  vueSrc: `${here}/../../packages/vue/src`,
  solidSrc: `${here}/../../packages/solid/src`,
  solidIconsSrc: `${here}/../../packages/icons/solid/src`,
  svelteSrc: `${here}/../../packages/svelte/src`,
  stylesDist: `${here}/../../packages/styles/dist`,
  coreSrc: `${here}/../../packages/core/src`,
  messagesSrc: `${here}/../../packages/messages/src`,
};

// 仓根的 typescript@7 是原生编译器，没有 lib/typescript.js；@vue/compiler-sfc
// 因此拿不到 fs，会拒绝解析 defineProps<ImportedType>()。与 fixtures、packages/vue
// 保持一致，显式注入读写实现。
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
      // Solid 图标包的 dist 是未编译的 .jsx，走 dist 会被 esbuild 当普通 JSX
      // 处理成对象，组件渲染成空元素。与 fixtures 一样指向 src 交给 solid 插件。
      { find: /^@animal-island\/solid-icons$/, replacement: `${DIR.solidIconsSrc}/index.ts` },
      { find: /^@animal-island\/svelte$/, replacement: `${DIR.svelteSrc}/index.ts` },
      { find: /^@animal-island\/styles\/(.*)$/, replacement: `${DIR.stylesDist}/$1` },
      { find: /^@animal-island\/core$/, replacement: `${DIR.coreSrc}/index.ts` },
      { find: /^@animal-island\/messages$/, replacement: `${DIR.messagesSrc}/index.ts` },
    ],
  },
  plugins: [
    react({ include: [/playground\/src\/mounts\/react\.tsx$/, /packages\/react\/src\/.*\.tsx$/] }),
    vue({
      include: [/packages\/vue\/src\/.*\.vue$/],
      script: { fs: scriptFs },
    }),
    solid({
      include: [
        /playground\/src\/mounts\/solid\.tsx$/,
        /packages\/solid\/src\/.*\.tsx$/,
        /packages\/icons\/solid\/src\/.*\.tsx$/,
      ],
    }),
    // 只处理 .svelte：不加扩展名限定会把同目录的 .ts 当 SFC 编译。
    svelte({ include: [/playground\/src\/mounts\/.*\.svelte$/, /packages\/svelte\/src\/.*\.svelte$/] }),
  ],
  // solid-js 的 exports 没有 `./web`，它的 `solid` 条件指向的是**未编译**源码，
  // 依赖预构建的扫描器按 node 条件解析时会失败并打印一大段错误（尽管页面能用）。
  // 这几个包本来就该由各自的插件转译，不参与预构建。
  optimizeDeps: {
    exclude: ['solid-js', '@solidjs/web', 'svelte', 'vue'],
  },
  server: {
    port: 5175,
    strictPort: true,
  },
});
