import { defineContract } from '../src/define.mjs';

/**
 * BackTop —— L1，回到顶部悬浮按钮。
 *
 * 存量：React `animal-island-ui/src/components/BackTop`、
 * Vue `animal-island-vue/src/components/BackTop`。两版 API 完全一致：滚动超过
 * `visibilityHeight` 后淡入，点击用 rAF 平滑滚回顶部。图标是 naive-icons 的火箭。
 *
 * 与「纯展示」组件不同，本组件依赖两个浏览器状态：滚动位置与 rAF 计时。
 * 二者都只在挂载后读取，SSR 首屏按隐藏输出，不会碰到 `window`（§7.1）。
 */
export const backTop = defineContract({
  name: 'back-top',
  level: 'L1',

  parts: {
    root: 'animal-back-top',
    icon: 'animal-back-top__icon',
  },

  state: {
    visible: ['data-visible'],
  },

  props: {
    target: 'callback?',
    visibilityHeight: 'number = 400',
    duration: 'number = 300',
    onClick: 'callback?',
    messages: 'DeepPartial<Messages.backTop>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    target: '滚动容器，缺省为 window',
    visibilityHeight: '滚动超过多少像素后显示，默认 400',
    duration: '滚动回顶部的动画时长（ms），<= 0 表示直接跳转',
    onClick: '点击后的回调',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  messages: {
    ariaLabel: '返回顶部',
  },

  keyboard: [
    'The root is a native button: Enter and Space activate it',
    'The button is only reachable while data-visible is present',
  ],

  structure: {
    root: ['icon'],
    order: 'root > icon（火箭图标）；root 固定在右下角，可见性由 data-visible 切换',
    wrapper: 'root 是原生 button，aria-label 来自 messages 的 ariaLabel',
  },

  decision: [
    {
      topic: 'root 用原生 button 而非 div + role=button',
      verdict: 'root 改为 `<button type="button">`（**breaking**）',
      reason:
        '两版存量都是 div + role="button" + tabIndex + 手写 Enter/Space 分支。' +
        '原生 button 免费给出同样的键盘行为与 disabled 语义，还少一处要四份实现各写一遍的' +
        '键位判断。代价是 DOM 标签变化，使用方若有 `div.animal-back-top` 选择器需调整为元素选择器。',
      breaking: true,
    },
    {
      topic: '可见性的表达',
      verdict: '`data-visible`，不再输出 `--visible` 类名（**breaking**）',
      reason:
        '§5.3 / §5.7：布尔状态走 data-*。存量用 `styles.visible` 拼接第二个类名，' +
        '四份实现若各自命名会立刻漂移。',
      breaking: true,
    },
    {
      topic: '滚动与缓动的归属',
      verdict: '目标解析、取值、缓动与「减少动效」判断全部放 `@animal-island/core`',
      reason:
        'window 与元素读滚动位置的方式不同、rAF 需要取消、缓动曲线必须一致 —— ' +
        '这些写四遍必然走样。放进 core 后四框架只负责「何时开始滚」与「何时取消」。',
      breaking: false,
    },
    {
      topic: '减少动效偏好',
      verdict: '`prefers-reduced-motion: reduce` 时直接跳转，不做动画',
      reason:
        '两版存量都没有处理。动画是纯装饰，用户在系统里表达过减少动效的偏好后，' +
        '一段 300ms 的滚动没有信息价值。本项属于补齐，不改变默认行为。',
      breaking: false,
    },
    {
      topic: '图标来源',
      verdict: '固定使用 icons 包的 RocketIcon，不开放 icon prop',
      reason:
        '两版存量都硬编码同一张火箭图，没有定制入口；' +
        '图标走 peer 依赖，与 NoData / Avatar / Button 的做法一致，不为单一场景加 prop。',
      breaking: false,
    },
    {
      topic: 'duration 的非正数取值',
      verdict: '`duration <= 0` 视为「立即跳转」',
      reason:
        '测试与无动画场景需要确定性。存量把非正数传给 `Math.min(elapsed / duration, 1)`，' +
        '会得到 Infinity 或 NaN，进度判断失效。',
      breaking: false,
    },
  ],
});
