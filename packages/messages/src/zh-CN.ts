// 本文件由 @animal-island/contracts 生成，请勿手改。
// 源：tools/contracts/contracts/*.ts
// 重新生成：pnpm --filter @animal-island/contracts generate

import type { Messages } from './types.js';

/** 默认中文文案。组件包在构建期内联它，使用方无需单独安装（§6.6）。 */
export const zhCN = {
  avatar: {},
  'avatar-group': {},
  'back-top': {
    ariaLabel: '返回顶部',
  },
  background: {},
  badge: {},
  button: {},
  card: {},
  checkbox: {},
  'code-block': {
    copied: '已复制',
    copiedAria: '代码已复制',
    copy: '复制',
    copyAria: '复制代码',
    copyFailed: '复制失败',
    copyFailedAria: '代码复制失败',
  },
  collapse: {},
  'count-up': {},
  countdown: {},
  cursor: {},
  divider: {},
  footer: {},
  input: {
    clearAria: '清除',
  },
  loading: {},
  modal: {
    cancel: '取消',
    confirm: '确定',
  },
  'no-data': {},
  progress: {},
  radio: {},
  rate: {},
  scrollbar: {},
  skeleton: {},
  switch: {},
  tabs: {},
  tag: {
    closeAria: '关闭',
  },
  time: {},
  title: {},
  typewriter: {},
} as const satisfies Messages;
