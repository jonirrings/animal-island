// 本文件由 @animal-island/contracts 生成，请勿手改。
// 源：tools/contracts/contracts/*.ts
// 重新生成：pnpm --filter @animal-island/contracts generate

import type { Messages } from './types.js';

/** 默认中文文案。组件包在构建期内联它，使用方无需单独安装（§6.6）。 */
export const zhCN = {
  avatar: {},
  'avatar-group': {},
  background: {},
  badge: {},
  button: {},
  card: {},
  collapse: {},
  cursor: {},
  divider: {},
  footer: {},
  input: {
    clearAria: '清除',
  },
  modal: {
    cancel: '取消',
    confirm: '确定',
  },
  'no-data': {},
  progress: {},
  scrollbar: {},
  skeleton: {},
  tabs: {},
  tag: {
    closeAria: '关闭',
  },
  title: {},
  typewriter: {},
} as const satisfies Messages;
