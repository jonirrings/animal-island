/**
 * slug → 各组件示例的动态加载器。
 *
 * 每个示例单独成文件，Vite 会为它们各自切一个 chunk，
 * 组件页只下载自己那一个。
 */
export const EXAMPLES = {
  'avatar': () => import('./avatar.svelte'),
  'avatar-group': () => import('./avatar-group.svelte'),
  'back-top': () => import('./back-top.svelte'),
  'background': () => import('./background.svelte'),
  'badge': () => import('./badge.svelte'),
  'button': () => import('./button.svelte'),
  'calendar': () => import('./calendar.svelte'),
  'card': () => import('./card.svelte'),
  'carousel': () => import('./carousel.svelte'),
  'checkbox': () => import('./checkbox.svelte'),
  'code-block': () => import('./code-block.svelte'),
  'collapse': () => import('./collapse.svelte'),
  'count-up': () => import('./count-up.svelte'),
  'countdown': () => import('./countdown.svelte'),
  'cursor': () => import('./cursor.svelte'),
  'date-picker': () => import('./date-picker.svelte'),
  'divider': () => import('./divider.svelte'),
  'drawer': () => import('./drawer.svelte'),
  'footer': () => import('./footer.svelte'),
  'form': () => import('./form.svelte'),
  'chart': () => import('./chart.svelte'),
  'image': () => import('./image.svelte'),
  'input': () => import('./input.svelte'),
  'loading': () => import('./loading.svelte'),
  'modal': () => import('./modal.svelte'),
  'no-data': () => import('./no-data.svelte'),
  'notification': () => import('./notification.svelte'),
  'pagination': () => import('./pagination.svelte'),
  'progress': () => import('./progress.svelte'),
  'radio': () => import('./radio.svelte'),
  'rate': () => import('./rate.svelte'),
  'scrollbar': () => import('./scrollbar.svelte'),
  'select': () => import('./select.svelte'),
  'skeleton': () => import('./skeleton.svelte'),
  'switch': () => import('./switch.svelte'),
  'table': () => import('./table.svelte'),
  'tabs': () => import('./tabs.svelte'),
  'tag': () => import('./tag.svelte'),
  'time': () => import('./time.svelte'),
  'time-picker': () => import('./time-picker.svelte'),
  'title': () => import('./title.svelte'),
  'tooltip': () => import('./tooltip.svelte'),
  'typewriter': () => import('./typewriter.svelte'),
  'upload': () => import('./upload.svelte'),
} as const;

/** registry 的键，用来约束 slug 类型。 */
export type ExampleSlug = keyof typeof EXAMPLES;
