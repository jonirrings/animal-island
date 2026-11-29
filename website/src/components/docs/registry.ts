/**
 * 文档示例注册表。
 *
 * 先用图标组件验证「同一份 MDX + 按框架路由 + 只挂载当前框架」这条链路。
 * 组件包的 examples 落地后，这里改成由脚本扫描
 * `packages/<framework>/src/components/<component>/examples/` 生成。
 *
 * 这里只登记源码与是否可挂载；可挂载的预览在
 * `components/docs/previews/` 里用静态 import + `client:load` 包装。
 * Astro 的 client directive 需要静态组件，不能靠运行时选组件。
 */

import reactBasicCode from '../../examples/icon/react/basic.tsx?raw';
import svelteBasicCode from '../../examples/icon/svelte/basic.svelte?raw';
import solidBasicCode from '../../examples/icon/solid/basic.tsx?raw';
import vueBasicCode from '../../examples/icon/vue/basic.vue?raw';

export type Framework = 'react' | 'vue' | 'svelte' | 'solid';

export type ExampleEntry = {
  code: string;
  lang: 'tsx' | 'vue' | 'svelte';
  /** 是否已有可用的运行时集成。 */
  mountable: boolean;
};

export const FRAMEWORKS: Framework[] = ['react', 'vue', 'svelte', 'solid'];

export const FRAMEWORK_LABELS: Record<Framework, string> = {
  react: 'React 19',
  vue: 'Vue 3',
  svelte: 'Svelte 5',
  solid: 'Solid 2',
};

export const examples: Record<string, Record<string, Record<Framework, ExampleEntry>>> = {
  icon: {
    basic: {
      react: { code: reactBasicCode, lang: 'tsx', mountable: true },
      vue: { code: vueBasicCode, lang: 'vue', mountable: true },
      svelte: { code: svelteBasicCode, lang: 'svelte', mountable: true },
      solid: { code: solidBasicCode, lang: 'tsx', mountable: false },
    },
  },
};
