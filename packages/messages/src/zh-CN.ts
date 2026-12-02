// 本文件由 @animal-island/contracts 生成，请勿手改。
// 源：tools/contracts/contracts/*.ts
// 重新生成：pnpm --filter @animal-island/contracts generate

import type { Messages } from './types.js';

/** 默认中文文案。组件包在构建期内联它，使用方无需单独安装（§6.6）。 */
export const zhCN = {
  button: {},
  collapse: {},
  modal: {
    cancel: '取消',
    closeAria: '关闭',
    confirm: '确定',
  },
} as const satisfies Messages;
