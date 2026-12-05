/**
 * slug → 各组件示例的动态加载器。
 *
 * 每个示例单独成文件，Vite 会为它们各自切一个 chunk，
 * 组件页只下载自己那一个。
 */
export const EXAMPLES = {
  'avatar': () => import('./avatar'),
  'avatar-group': () => import('./avatar-group'),
  'back-top': () => import('./back-top.ts'),
  'background': () => import('./background'),
  'badge': () => import('./badge'),
  'button': () => import('./button'),
  'calendar': () => import('./calendar'),
  'card': () => import('./card'),
  'carousel': () => import('./carousel'),
  'checkbox': () => import('./checkbox'),
  'code-block': () => import('./code-block'),
  'collapse': () => import('./collapse'),
  'count-up': () => import('./count-up'),
  'countdown': () => import('./countdown'),
  'cursor': () => import('./cursor'),
  'date-picker': () => import('./date-picker'),
  'divider': () => import('./divider'),
  'drawer': () => import('./drawer'),
  'footer': () => import('./footer'),
  'form': () => import('./form.ts'),
  'chart': () => import('./chart.ts'),
  'image': () => import('./image'),
  'input': () => import('./input'),
  'loading': () => import('./loading'),
  'modal': () => import('./modal'),
  'no-data': () => import('./no-data'),
  'notification': () => import('./notification'),
  'pagination': () => import('./pagination'),
  'progress': () => import('./progress'),
  'radio': () => import('./radio'),
  'rate': () => import('./rate'),
  'scrollbar': () => import('./scrollbar'),
  'select': () => import('./select'),
  'skeleton': () => import('./skeleton'),
  'switch': () => import('./switch'),
  'table': () => import('./table'),
  'tabs': () => import('./tabs'),
  'tag': () => import('./tag'),
  'time': () => import('./time'),
  'time-picker': () => import('./time-picker'),
  'title': () => import('./title'),
  'tooltip': () => import('./tooltip'),
  'typewriter': () => import('./typewriter'),
  'upload': () => import('./upload'),
} as const;

/** registry 的键，用来约束 slug 类型。 */
export type ExampleSlug = keyof typeof EXAMPLES;
