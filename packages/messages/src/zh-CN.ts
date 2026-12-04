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
  carousel: {
    ariaLabel: '轮播图',
    dotLabel: '转到第 {index} 张',
    dotsLabel: '选择轮播页',
    next: '下一张',
    pause: '暂停',
    pauseAutoplay: '暂停自动播放',
    play: '播放',
    previous: '上一张',
    resumeAutoplay: '继续自动播放',
    slideLabel: '第 {index} 张，共 {total} 张',
  },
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
  drawer: {
    closeAria: '关闭',
  },
  footer: {},
  image: {
    closeAria: '关闭预览',
    errorText: '图片加载失败',
    previewAria: '图片预览',
    previewAriaAlt: '查看图片：{alt}',
  },
  input: {
    clearAria: '清除',
  },
  loading: {},
  modal: {
    cancel: '取消',
    confirm: '确定',
  },
  'no-data': {},
  notification: {
    closeAria: '关闭',
  },
  pagination: {
    ariaLabel: '分页',
    jumpPrefix: '跳至',
    jumpSuffix: '页',
    jumpTo: '跳转到指定页',
    next: '下一页',
    prev: '上一页',
    sizeChanger: '每页 {size} 条，{size} 条/页',
    sizeList: '选择每页条数',
    sizeOption: '{size} 条/页',
    total: '共 {total} 条',
  },
  progress: {},
  radio: {},
  rate: {},
  scrollbar: {},
  select: {
    clearAria: '清除',
    notFound: '暂无数据',
    placeholder: '请选择',
  },
  skeleton: {},
  switch: {},
  table: {
    emptyText: '暂无数据',
  },
  tabs: {},
  tag: {
    closeAria: '关闭',
  },
  time: {},
  'time-picker': {
    clearAria: '清除时间',
    confirm: '确定',
    hourUnit: '时',
    minuteUnit: '分',
    now: '此刻',
    panelAria: '选择时间',
    placeholder: '请选择时间',
    secondUnit: '秒',
  },
  title: {},
  tooltip: {},
  typewriter: {},
} as const satisfies Messages;
