import { defineContract } from '../src/define.mjs';

/**
 * Cursor —— L0，自定义光标外壳。
 *
 * 存量：React `animal-island-ui/src/components/Cursor`（`cursor.css` + `.animal-cursor`）、
 * Vue `animal-island-vue/src/components/Cursor`。两版类名已一致，是方案 §3.2 里
 * 「全局类名 + CSS 变量」的唯一先例，直接作为契约基线。
 *
 * 样式在 `@animal-island/styles/components/cursor.css`：光标图像是一段内联 SVG
 * data URI，挂在 `--animal-cursor-img` 变量上，不依赖任何外部图片。
 */
export const cursor = defineContract({
  name: 'cursor',
  level: 'L0',

  parts: {
    root: 'animal-cursor',
  },

  props: {
    type: "'default' | 'raindrop' = 'default'",
    forceAll: 'boolean = true',
    children: 'node',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    type: '光标风格：default 粗描边圆角箭头，raindrop 蓝色雨滴',
    // forceAll=false 容易被读成「只有交互元素回退」，实际是所有后代都变成 auto，
    // 只剩容器自身还带自定义光标。照着旧说明写示例时，只要在容器里垫一个铺满的
    // div，悬停面就被它挡住、永远看不到自定义光标 —— 所以把这条差异写进 prop 说明，
    // 而不是只留在 cursor.less 的注释里。
    forceAll:
      '是否对所有后代强制覆盖。false 时只有容器自身是自定义光标，' +
      '普通后代一律 cursor: auto、交互元素保留 pointer / text / not-allowed',
    children: '光标生效的区域内容',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: ['Cursor 不改变后代的 Tab 顺序，也不自己接收焦点'],

  structure: {
    root: [],
    order: 'root 只包裹 children，不插入任何额外元素',
  },

  decision: [
    {
      topic: 'force / scoped / raindrop 的类名',
      verdict: '保留为修饰符：`--force` / `--scoped` / `--raindrop`，不改成 data-*',
      reason:
        'PORTING-PLAN §5.3 规定的是「可切换状态」用 data-*。这三个是 prop 直接派生的模式变体' +
        '（forceAll、type），生命周期内不随交互翻转，与 Button 的 `--primary` / `--small` 同类。' +
        '样式里它们参与 `::selection` 与后代光标规则的选择器，改成 data-* 只会多一层翻译。' +
        '真正的状态（如禁用）不在 Cursor 上表达。',
      breaking: false,
    },
    {
      topic: '根元素锚点',
      verdict: 'root 输出 `data-part="root"`，四框架一致',
      reason:
        'P0 的 React 实现带了 data-part，Vue 版没有。契约要求逐字一致（§7 硬性要求），' +
        '因此 Vue/Solid/Svelte 一并补上；data-part 是 part 的稳定锚点，样式可用 ' +
        '`[data-part=root]` 兜底。',
      breaking: false,
    },
    {
      topic: '光标图像与选区颜色',
      verdict: '图像走 `--animal-cursor-img` 变量，选区底色/字色走 `--animal-selection-*` 变量',
      reason:
        '换图只改一个变量，且不使用外部图片资源（§5.6）。raindrop 覆盖选区变量，' +
        '因为自定义变量按最近的 Cursor 祖先取值，嵌套时内层自动赢，不需要 !important。',
      breaking: false,
    },
  ],
});
