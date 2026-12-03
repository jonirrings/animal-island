import { defineContract } from '../src/define.mjs';

/**
 * Button —— L0 试点，验证类名契约、修饰符顺序、无样式可用性（PORTING-PLAN §9 P0）。
 *
 * 存量：React `animal-island-ui/src/components/Button`（CSS Modules，哈希类名）、
 * Vue `animal-island-vue/src/components/Button`（`animal-btn` BEM）。
 * 类名契约只在 Vue 侧是可读的，因此以 Vue 的 BEM 为基线，按 §5.2 统一。
 */
export const button = defineContract({
  name: 'button',
  block: 'btn',
  level: 'L0',

  parts: {
    root: 'animal-btn',
    icon: 'animal-btn__icon',
    loadingIcon: 'animal-btn__loading-icon',
    label: 'animal-btn__label',
  },

  state: {
    disabled: ['data-disabled'],
    loading: ['data-loading'],
  },

  props: {
    type: "'primary' | 'default' | 'dashed' | 'text' | 'link' = 'default'",
    size: "'small' | 'middle' | 'large' = 'middle'",
    danger: 'boolean = false',
    ghost: 'boolean = false',
    block: 'boolean = false',
    loading: 'boolean = false',
    disabled: 'boolean = false',
    icon: 'node',
    htmlType: "'submit' | 'reset' | 'button' = 'button'",
    children: 'node',
  },
  propDocs: {
    type: '按钮类型',
    size: '按钮尺寸',
    danger: '危险按钮',
    ghost: '幽灵按钮（透明背景）',
    block: '块级按钮',
    loading: '加载状态；状态走 data-loading，不产生 --loading 类名',
    disabled: '禁用按钮；不响应点击，但保留可读性',
    icon: '图标',
    htmlType: '原生 button type',
    children: '按钮文字或图标',
  },


  keyboard: [
    'Enter / Space activates the button (native button element)',
    'Tab moves focus to the button and away in DOM order',
    'disabled button is not focusable and does not fire click',
  ],

  structure: {
    root: ['icon', 'loadingIcon', 'label'],
    order: 'icon and loadingIcon are mutually exclusive; label follows them',
  },

  decision: [
    {
      topic: '块名与组件名不一致',
      verdict: '组件名 button，BEM 块名 btn（类名为 animal-btn）',
      reason:
        'PORTING-PLAN §5.2 的示例就是 .animal-btn，Vue 存量也全部是 animal-btn*。' +
        '组件名用作目录名与 messages 命名空间，块名用作类名前缀，两者分开声明，' +
        '避免为了「名字对齐」而给已公开的 btn 类名断代。',
      breaking: false,
    },
    {
      topic: 'size 修饰符命名',
      verdict: '采用 --small / --middle / --large，与 prop 取值同名',
      reason:
        'PORTING-PLAN §5.2 的示例写的是 --sm / --md / --lg，但 Vue 版全仓实际使用 --small（19 处）、' +
        '--middle（12 处）、--large（15 处），没有一处 --sm/--md/--lg；且 prop 取值本来就是 small/middle/large。' +
        '采用示例写法等于让类名与 prop 出现两种词汇，并给已公开的 Vue 类名断代。',
      breaking: false,
    },
    {
      topic: 'loading 的状态表达与视觉',
      verdict: '状态用 data-loading（存在即真），视觉采用 React 版的旋转图标',
      reason:
        'PORTING-PLAN §5.3 明列 data-loading，§5.7 禁止用类名切换状态。P0 的验收口径是「与现有 React 版截图' +
        '差异在阈值内」，而两版 loading 视觉本就不同：React 是图标旋转（animal-btn-spin 2.5s），' +
        'Vue 是背景斑马纹平移。视觉取 React，类名与状态取 data-loading。',
      breaking: true,
    },
    {
      topic: '修饰符顺序',
      verdict: 'type → size → state 修饰，固定顺序',
      reason:
        'PORTING-PLAN §5.2 规定顺序固定便于断言。存量两侧顺序相反（React type→size，Vue size→type），' +
        '两侧都要改，因此不存在"谁更兼容"的问题。',
      breaking: true,
    },
    {
      topic: 'label 是否需要包裹元素',
      verdict: 'children 包在 animal-btn__label 里，仅在有 children 时渲染',
      reason:
        'React 版把 children 包在无类名的 <span> 里，Vue 版包在裸 <span> 里。' +
        '契约保留包裹但给稳定类名，避免样式依赖裸标签选择器。',
      breaking: false,
    },
  ],
});
