import { defineContract } from '../src/define.mjs';

/**
 * Scrollbar —— L0，原生滚动条的岛国风外观。
 *
 * 存量：只有 React `animal-island-ui/src/components/Scrollbar`（Vue 缺，见附录 B）。
 * 行为和惯性、键盘、触摸全部保留，只替换 `::-webkit-scrollbar` 的视觉；
 * Firefox 走 `@supports not selector(::-webkit-scrollbar)` 的标准属性分支。
 */
export const scrollbar = defineContract({
  name: 'scrollbar',
  level: 'L0',

  parts: {
    root: 'animal-scrollbar',
  },

  state: {
    showTrack: ['data-show-track'],
    hidden: ['data-hidden'],
  },

  props: {
    height: 'number | string',
    maxHeight: 'number | string',
    width: 'number | string',
    maxWidth: 'number | string',
    direction: "'vertical' | 'horizontal' | 'both' = 'vertical'",
    thumbColor: 'string',
    thumbSize: 'number = 8',
    showTrack: 'boolean = false',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    height: '容器高度，数字按 px 处理',
    maxHeight: '容器最大高度',
    width: '容器宽度',
    maxWidth: '容器最大宽度',
    direction: '滚动方向，默认 vertical',
    thumbColor: '滑块颜色，默认取次级文字色',
    thumbSize: '滑块粗细（px），默认 8；0 隐藏滚动条（内容仍可滚动）',
    showTrack: '是否显示轨道底色',
    children: '滚动内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'root 带 tabindex=0，方向键可滚动（旧版 Chrome / Safari 需要焦点才响应）',
    'Tab 进入与离开滚动区，不改变内部元素的焦点顺序',
  ],

  structure: {
    root: [],
    order: 'root 只包裹 children；滚动条是 root 自身的 ::-webkit-scrollbar',
  },

  decision: [
    {
      topic: '出现范围',
      verdict: '四框架都实现（Vue 及另外两个框架补齐）',
      reason:
        '方案附录 B 已列为缺口：「Scrollbar：React 有，Vue 无 → 其他框架补齐」。' +
        '实现只是 div + CSS 变量 + 类名，没有需要共享的行为核。',
      breaking: false,
    },
    {
      topic: 'showTrack / hidden 的表达',
      verdict: '`data-show-track` / `data-hidden`（**breaking**）',
      reason:
        '§5.3 / §5.7：布尔状态走 data-*。`hidden` 在 Firefox 分支里还要用于 `scrollbar-width: none`，' +
        '选择器改为 `[data-hidden]` 后语义不变。',
      breaking: true,
    },
    {
      topic: 'thumbSize 的归一化',
      verdict: '非有限数回退到 8，负数按 0 处理，写进契约',
      reason:
        '负值会让整条宽度声明失效、退回 15px 的系统滚动条（比默认还宽）。' +
        '这条规则四框架必须一致，因此放 core 的纯函数而不是各写一遍。',
      breaking: false,
    },
    {
      topic: '尺寸 prop 的表达',
      verdict: 'height / width 等写进内联 style',
      reason: '由使用方指定、随场景变化，属于 §5.7 允许的动态几何。',
      breaking: false,
    },
  ],
});
