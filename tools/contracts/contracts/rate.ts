import { defineContract } from '../src/define.mjs';

/**
 * Rate —— L1，评分。
 *
 * 存量：React `animal-island-ui/src/components/Rate`、
 * Vue `animal-island-vue/src/components/Rate`。
 *
 * 一组星星构成 radiogroup，每颗星是一个 radio；支持悬停预览、
 * 再次点击清空（allowClear）、只读展示与键盘调整（§5.5）。
 */
export const rate = defineContract({
  name: 'rate',
  level: 'L1',

  parts: {
    root: 'animal-rate',
    item: 'animal-rate__item',
    input: 'animal-rate__input',
    star: 'animal-rate__star',
  },

  state: {
    active: ['data-active'],
    readonly: ['data-readonly'],
  },

  props: {
    value: 'number',
    defaultValue: 'number = 0',
    count: 'number = 5',
    size: "'small' | 'middle' | 'large' = 'middle'",
    readonly: 'boolean = false',
    allowClear: 'boolean = true',
    onChange: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    value: '当前评分（受控）',
    defaultValue: '默认评分（非受控）',
    count: '星星总数',
    size: '尺寸',
    readonly: '只读，仅展示不可交互',
    allowClear: '再次点击同一颗星时清空评分，默认开启',
    onChange: '评分变化回调，清空时为 0',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'ArrowRight / ArrowUp increases the rating by one, capped at count',
    'ArrowLeft / ArrowDown decreases the rating by one, floored at 1',
    'Home sets the rating to 1, End sets it to count',
    'Space selects the focused star',
  ],

  structure: {
    root: ['item'],
    order:
      'root（role=radiogroup）> item（label）> input（radio）+ star（内含一个 svg 图标）；' +
      '点亮的那一颗，其 item 带 data-active',
    wrapper:
      'input 视觉隐藏但保留在无障碍树内；星形的图形由 star 内的 svg 绘制，' +
      '该 svg 不带 animal- 类名以外的语义，对无障碍树隐藏',
  },

  decision: [
    {
      topic: '清空与键盘下限',
      verdict: 'allowClear 时再次点击同一颗星归零；键盘方向键下限为 1，不归零',
      reason:
        '归零是鼠标的「反悔」通道；键盘用户已经有 End/Home 的明确语义，' +
        '再让 ArrowDown 悄悄把评分清零会造成误操作。两版存量的键盘分支也是从 1 起算。',
      breaking: false,
    },
    {
      topic: '悬停预览的取值',
      verdict: '悬停值只影响视觉，不触发 onChange；鼠标离开后回到已提交值',
      reason: '悬停是预览而非提交，只有这样键盘与鼠标的最终值才一致。',
      breaking: false,
    },
    {
      topic: 'readonly 的可访问性',
      verdict: 'root 带 `aria-readonly`，每颗星的 input 设为 disabled',
      reason:
        '只读仍要让读屏用户听到当前评分，因此保留 radiogroup 结构；' +
        '但用 disabled 阻止交互，而不是从无障碍树里移除。',
      breaking: false,
    },
    {
      topic: '星形的画法',
      verdict: '用图标包的 StarIcon（描边星 + 两只眼睛），不用 clip-path 多边形',
      reason:
        '参考站的星是一枚描边图标，点亮后fill 淡入、两只眼睛出现；' +
        '用 clip-path 画实心多边形只能得到形状相近的色块，没有描边与眼睛，' +
        '选中与未选中的差别只剩填充色。图标包已是本仓 peer 依赖（八个组件在用），' +
        '引入它不增加依赖。代价是 star 内部多一层 svg —— 它不参与布局、不进无障碍树，' +
        '契约只需说明 star 内含一个 svg，不必把 svg 提成 part。',
      breaking: false,
    },
    {
      topic: '加分动效的实现方式',
      verdict: '纯 CSS 动画，不产出 splash 节点',
      reason:
        '§5.6 要求插画与动效零资源依赖。加分时点亮新星只需给 star 加 data-active，' +
        '弹出效果由 CSS 过渡承担；为此多渲染一个绝对定位的 span 会让四份实现都要维护' +
        '一份 burst 状态，却换不到任何可断言的公共契约。' +
        'React 存量有一个 splash 节点，属于实现细节，不进契约。',
      breaking: false,
    },
  ],
});
