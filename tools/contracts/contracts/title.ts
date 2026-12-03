import { defineContract } from '../src/define.mjs';

/**
 * Title —— L0，标题装饰。
 *
 * 存量：React `animal-island-ui/src/components/Title`（3 种 variant）、
 * Vue `animal-island-vue/src/components/Title`。两版 DOM 与样式同源，
 * 差异只在类名的写法（React 哈希、Vue `__color--x`）。
 *
 * 三种 variant 的结构不同，因此各 part 只在对应 variant 下渲染：
 *   ribbon：ribbon > ribbon-back ×2 + ribbon-fold ×2 + ribbon-front + ribbon-text
 *   layer： layer > layer-front
 *   tab：   tab > tab-text
 */
export const title = defineContract({
  name: 'title',
  level: 'L0',

  parts: {
    root: 'animal-title',
    ribbon: 'animal-title__ribbon',
    ribbonBack: 'animal-title__ribbon-back',
    ribbonFold: 'animal-title__ribbon-fold',
    ribbonFront: 'animal-title__ribbon-front',
    ribbonText: 'animal-title__ribbon-text',
    layer: 'animal-title__layer',
    layerFront: 'animal-title__layer-front',
    tab: 'animal-title__tab',
    tabText: 'animal-title__tab-text',
  },

  props: {
    size: "'small' | 'middle' | 'large' = 'middle'",
    color: "'default' | 'app-pink' | 'purple' | 'app-blue' | 'app-yellow' | 'app-orange' | 'app-teal' | 'app-green' | 'app-red' | 'lime-green' | 'yellow-green' | 'brown' | 'warm-peach-pink' = 'default'",
    variant: "'ribbon' | 'layer' | 'tab' = 'ribbon'",
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    size: '尺寸',
    color: '配色，与 Card 同名色板',
    variant: '视觉变体：ribbon 飘带（默认）/ layer 双层纸 / tab 折角便签',
    children: '标题文字',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Title 不可聚焦，不参与 Tab 顺序'],

  structure: {
    root: ['ribbon', 'layer', 'tab'],
    order:
      'root 只渲染当前 variant 对应的一个 part；ribbon 内部顺序固定为 back-left、back-right、' +
      'fold-left、fold-right、front、text；装饰层均 aria-hidden',
  },

  decision: [
    {
      topic: '颜色类名的写法',
      verdict: '统一为 `animal-title--color-<name>`，落在内层 part 上（**breaking**）',
      reason:
        'Vue 存量是 `animal-title__color--<name>`，既不符合 BEM 的修饰符语法（`--` 前不该再嵌 `__`），' +
        '也无法被契约校验接受。改为 `--color-<name>` 与 Badge 的 `animal-badge--color-app-red` 一致。' +
        '这是迁移期的一次改名，尚未发布，对使用方无影响。',
      breaking: true,
    },
    {
      topic: '尺寸的表达',
      verdict: '`animal-title--<size>` 修饰符 + 样式里的 font-size，不用内联样式',
      reason:
        '两版都用内联 `font-size`（14/20/28px）。§5.7 禁止内联样式承载可变状态，' +
        '字号属于尺寸修饰符而非动态几何。改为类名后使用方也能覆盖，且 SSR 输出稳定。',
      breaking: false,
    },
    {
      topic: 'color=default 的含义',
      verdict: '不加颜色类名，保留样式里的内置绿色（`--rf: #27d039`）',
      reason:
        '两版一致：default 不是「无色」，而是内置的绿色飘带。' +
        '它之所以不叫 green，是因为 app-green 是另一套较浅的色板值，两者不能合并。',
      breaking: false,
    },
    {
      topic: '装饰层是否参与无障碍',
      verdict: 'ribbon 的 back / fold / front 全部 aria-hidden，只有文本节点可读',
      reason:
        '装饰层是纯视觉元素，重复朗读会打断标题语义。两版已如此，契约只是把它固化成断言。',
      breaking: false,
    },
  ],
});
