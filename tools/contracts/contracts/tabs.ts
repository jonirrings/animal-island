import { defineContract } from '../src/define.mjs';

/**
 * Tabs —— L1，标签页。
 *
 * 存量：React `animal-island-ui/src/components/Tabs`（activeKey + onChange）、
 * Vue `animal-island-vue/src/components/Tabs`（modelValue + activeKey 双受控）。
 *
 * 键盘是 roving tabindex：整组只有一个 tab 在 Tab 序列里，方向键在组内移动。
 * id 必须来自各框架的 useId（§5.8）；Vue 存量用 Math.random()，本次修掉。
 */
export const tabs = defineContract({
  name: 'tabs',
  level: 'L1',

  parts: {
    root: 'animal-tabs',
    list: 'animal-tabs__list',
    tab: 'animal-tabs__tab',
    tabIcon: 'animal-tabs__tab-icon',
    tabLabel: 'animal-tabs__tab-label',
    panel: 'animal-tabs__panel',
    panelInner: 'animal-tabs__panel-inner',
  },

  state: {
    shadow: ['data-shadow'],
  },

  props: {
    items: 'TabItem[]',
    activeKey: 'string',
    defaultActiveKey: 'string',
    shadow: 'boolean = true',
    ariaLabel: 'string',
    onChange: 'callback?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    items: '标签页配置',
    activeKey: '受控激活项',
    defaultActiveKey: '非受控初值',
    shadow: '激活 tab 的立体阴影，默认 true',
    ariaLabel: 'tablist 的无障碍标签',
    onChange: '激活项变化；语义是「值变了」',
    className: '使用方类名，追加在内置类名之后',
    style: '内联样式',
  },


  keyboard: [
    'ArrowRight / ArrowLeft 在标签间循环移动，并立即激活',
    'Home / End 跳到第一个 / 最后一个标签，并立即激活',
    'Tab 只在「当前激活的 tab」与 tabpanel 之间移动（roving tabindex）',
  ],

  structure: {
    root: ['list', 'panel'],
    order:
      'list 内按 items 顺序渲染 tab；panel 只渲染当前激活项的内容，' +
      'id 与 aria-controls / aria-labelledby 双向关联',
  },

  decision: [
    {
      topic: '受控 prop 的命名',
      verdict: 'activeKey + onChange；Vue 额外提供 v-model（modelValue）',
      reason:
        '§4.4 规则 3：命名冲突以 React 为准。Vue 存量的 modelValue 保留为 v-model 糖，' +
        '两者同时出现时 activeKey 优先（与存量一致）。',
      breaking: false,
    },
    {
      topic: '激活态的 DOM 表达',
      verdict: '只用 `aria-selected="true"`，不额外输出 data-active',
      reason:
        '激活态本身就是 WAI-ARIA 的选中状态，已有标准属性可断言、也可用于样式选择器。' +
        '再叠一层 data-* 会让「哪个是真的」需要解释。样式写 ' +
        '`.animal-tabs__tab[aria-selected=\'true\']`，仍是「类 + 属性」的单层选择器。',
      breaking: false,
    },
    {
      topic: 'shadow 的表达',
      verdict: 'root 上 `data-shadow`（存在即真），去掉 `active-shadow` 类名（**breaking**）',
      reason:
        '§5.3 / §5.7：布尔开关走 data-*。React 存量把 shadow 做成激活 tab 的独立类名，' +
        'Vue 没有对应实现，导致两版视觉不同。统一到 root 的 data-shadow 后，' +
        '样式只需一条 `[data-shadow] .animal-tabs__tab[aria-selected=\'true\']` 规则。',
      breaking: true,
    },
    {
      topic: 'leafAnimation',
      verdict: '不进入契约，四框架都不接受该 prop',
      reason:
        'React 侧已标注 `@deprecated`，装饰已移除，传了也不生效。' +
        '保留一个永不生效的 prop 只会让使用方以为它还有作用。',
      breaking: true,
    },
    {
      topic: 'aria-label 的 prop 名',
      verdict: '统一为 `ariaLabel`（React 存量的 `\'aria-label\'` 改名，**breaking**）',
      reason:
        '契约的 props 用 camelCase，四框架才有一致的写法；React 允许带连字符的 prop 名，' +
        'Vue/Svelte 的 props 则必须是合法标识符。改名后使用方写 `ariaLabel`。',
      breaking: true,
    },
    {
      topic: 'id 的生成',
      verdict: '各框架原生 useId；Vue 存量用 Math.random() 的 idBase 会被替换',
      reason:
        'PORTING-PLAN §5.8：Math.random() 在 SSR 下服务端与客户端必然不同，' +
        'aria-controls 会指向不存在的节点。React 已用 useId，Good。',
      breaking: false,
    },
    {
      topic: 'items 的内容字段',
      verdict: '`{ key, label, children }`；四框架的 children 都承载面板内容',
      reason:
        'Vue 存量同时支持 items[].children 与具名插槽。契约只保留字段一种形式，' +
        '避免同一份数据有两条渲染路径；富内容用节点/snippet 表达即可。',
      breaking: false,
    },
  ],
});
