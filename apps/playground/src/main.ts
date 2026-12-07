/**
 * playground 入口。
 *
 * 状态全在 URL 上：`?fw=react&c=chart` 可以直接分享、也能在四个框架之间
 * 改一个参数就对比同一组件。挂载层按需动态 import，四个框架的运行时不会
 * 同时进一个包。
 */

import '@animal-island/styles/animal.css';
import './playground.css';
import { createShell, FRAMEWORKS, type Framework, type ShellState } from './shell.js';
import type { Mount } from './mounts/types.js';

/**
 * 用 `import.meta.glob` 而不是直接 `import('./mounts/react')`：后者会让 tsc
 * 顺着去解析 .tsx，把 React 与 Solid 两套 JSX 类型拉进同一个检查里。
 * 显式列出四条，既不解析模块也不依赖目录扫描的隐式行为。
 */
const modules = import.meta.glob<{ mount: Mount }>([
  './mounts/react.tsx',
  './mounts/vue.ts',
  './mounts/solid.tsx',
  './mounts/svelte.ts',
]);

const LOADERS: Record<Framework, () => Promise<{ mount: Mount }>> = {
  react: () => modules['./mounts/react.tsx'](),
  vue: () => modules['./mounts/vue.ts'](),
  solid: () => modules['./mounts/solid.tsx'](),
  svelte: () => modules['./mounts/svelte.ts'](),
};

function readUrl(): Partial<ShellState> {
  const params = new URLSearchParams(location.search);
  const fw = params.get('fw');
  return {
    framework: FRAMEWORKS.some((item) => item.id === fw) ? (fw as Framework) : undefined,
    slug: params.get('c') ?? undefined,
  };
}

function writeUrl(state: ShellState) {
  const params = new URLSearchParams(location.search);
  params.set('fw', state.framework);
  params.set('c', state.slug);
  history.replaceState(null, '', `?${params}`);
}

const root = document.getElementById('app');
if (!root) throw new Error('找不到 #app');

createShell(
  root,
  {
    loadMount: async (framework) => (await LOADERS[framework]()).mount,
    onChange: writeUrl,
  },
  readUrl(),
);
