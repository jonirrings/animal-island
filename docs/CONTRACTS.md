# 组件契约

> 本文件由 `@animal-island/contracts` 生成，请勿手改。
> 源：`tools/contracts/contracts/*.ts`；重新生成：`pnpm --filter @animal-island/contracts generate`。

契约是四框架唯一共享的接口（DOM 结构 + 类名 + `data-*` + 键盘行为），
类名与 `data-*` 冻结后即为公共 API。

## badge（L0）

### parts

| part | 类名 |
| --- | --- |
| `indicator` | `animal-badge__indicator` |
| `root` | `animal-badge` |

### props

| prop | 类型 |
| --- | --- |
| `children` | `node` |
| `color` | `'app-red' | 'app-pink' | 'app-orange' | 'app-yellow' | 'app-teal' | 'app-green' | 'app-blue' | 'purple' | 'lime-green' | 'yellow-green' | 'brown' | 'warm-peach-pink' = 'app-red'` |
| `count` | `node` |
| `dot` | `boolean = false` |
| `overflowCount` | `number = 99` |
| `showZero` | `boolean = false` |
| `size` | `'small' | 'medium' = 'medium'` |
| `title` | `string?` |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `dot` | `data-dot` |
| `standalone` | `data-standalone` |

### keyboard

- Badge 不可聚焦，自身不响应键盘
- children 内部的焦点顺序不受角标影响

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| count 的取值类型 | 契约声明 node；React 直接渲染任意节点，Vue/Solid/Svelte 另有 count 插槽/snippet 承载富内容 | 两版能力是交叉的：React 的 count 接受 ReactNode（图标等），Vue 的 count 只接受 string | number，富内容走 #count 插槽。按 §4.4 行为取并集：简写值统一走 count prop（字符串/数字），富内容各框架用本家插槽机制，产物 DOM 一致。 | 否 |
| dot 与 standalone 的表达 | 用 data-dot / data-standalone（存在即真），不再输出 --dot / --standalone 类名 | PORTING-PLAN §5.3 规定布尔状态一律 data-*、§5.7 禁止用类名切换状态。Vue 存量的 --dot / --standalone 属于状态类名，迁移后样式改由 data-* 驱动（breaking）。与 Button 的 data-loading / data-disabled 保持同一套写法。 | **是** |
| circle 仍为修饰符 | 保持 animal-badge--circle 修饰符 | circle 不是可开关的状态，而是由 count 位数与全角判定派生出的几何修饰符，与 --small / --color-* 同类。样式里用它锁死 width == height。 | 否 |
| title 的归属 | title 是 Badge 的 prop，落在 indicator 上，不透传到根元素 | 两版都把原生 tooltip 放在角标元素上；若同时透传到根元素会出现两个 tooltip。未显式传 title 时用未封顶的真实数值作提示（100 显示为 99+，提示仍是 100）。 | 否 |
| 空内容的判定 | null / undefined / 空白字符串都视为无内容，不渲染 indicator | 两版已一致。显式 count 为空字符串时若仍渲染会得到一个空心胶囊；数值 0 在 showZero=false 时同样隐藏。count 插槽存在时不参与空值判定。 | 否 |
| 独立使用 | 不传 children 时 root 输出 data-standalone，indicator 回到正常文档流 | 没有覆盖目标时角标不应相对某个空盒子绝对定位。React 与 Vue 都用类名表达同一语义，这里只把类名换成 data-*，行为不变。 | 否 |

## button（L0）

### parts

| part | 类名 |
| --- | --- |
| `icon` | `animal-btn__icon` |
| `label` | `animal-btn__label` |
| `loadingIcon` | `animal-btn__loading-icon` |
| `root` | `animal-btn` |

### props

| prop | 类型 |
| --- | --- |
| `block` | `boolean = false` |
| `children` | `node` |
| `danger` | `boolean = false` |
| `disabled` | `boolean = false` |
| `ghost` | `boolean = false` |
| `htmlType` | `'submit' | 'reset' | 'button' = 'button'` |
| `icon` | `node` |
| `loading` | `boolean = false` |
| `size` | `'small' | 'middle' | 'large' = 'middle'` |
| `type` | `'primary' | 'default' | 'dashed' | 'text' | 'link' = 'default'` |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `loading` | `data-loading` |

### keyboard

- Enter / Space activates the button (native button element)
- Tab moves focus to the button and away in DOM order
- disabled button is not focusable and does not fire click

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 块名与组件名不一致 | 组件名 button，BEM 块名 btn（类名为 animal-btn） | PORTING-PLAN §5.2 的示例就是 .animal-btn，Vue 存量也全部是 animal-btn*。组件名用作目录名与 messages 命名空间，块名用作类名前缀，两者分开声明，避免为了「名字对齐」而给已公开的 btn 类名断代。 | 否 |
| size 修饰符命名 | 采用 --small / --middle / --large，与 prop 取值同名 | PORTING-PLAN §5.2 的示例写的是 --sm / --md / --lg，但 Vue 版全仓实际使用 --small（19 处）、--middle（12 处）、--large（15 处），没有一处 --sm/--md/--lg；且 prop 取值本来就是 small/middle/large。采用示例写法等于让类名与 prop 出现两种词汇，并给已公开的 Vue 类名断代。 | 否 |
| loading 的状态表达与视觉 | 状态用 data-loading（存在即真），视觉采用 React 版的旋转图标 | PORTING-PLAN §5.3 明列 data-loading，§5.7 禁止用类名切换状态。P0 的验收口径是「与现有 React 版截图差异在阈值内」，而两版 loading 视觉本就不同：React 是图标旋转（animal-btn-spin 2.5s），Vue 是背景斑马纹平移。视觉取 React，类名与状态取 data-loading。 | **是** |
| 修饰符顺序 | type → size → state 修饰，固定顺序 | PORTING-PLAN §5.2 规定顺序固定便于断言。存量两侧顺序相反（React type→size，Vue size→type），两侧都要改，因此不存在"谁更兼容"的问题。 | **是** |
| label 是否需要包裹元素 | children 包在 animal-btn__label 里，仅在有 children 时渲染 | React 版把 children 包在无类名的 <span> 里，Vue 版包在裸 <span> 里。契约保留包裹但给稳定类名，避免样式依赖裸标签选择器。 | 否 |

## collapse（L1）

### parts

| part | 类名 |
| --- | --- |
| `content` | `animal-collapse__content` |
| `decoration` | `animal-collapse__decoration` |
| `header` | `animal-collapse__header` |
| `icon` | `animal-collapse__icon` |
| `panel` | `animal-collapse__panel` |
| `root` | `animal-collapse` |
| `title` | `animal-collapse__title` |

### props

| prop | 类型 |
| --- | --- |
| `answer` | `node` |
| `defaultExpanded` | `boolean = false` |
| `disabled` | `boolean = false` |
| `expanded` | `boolean?` |
| `onExpandedChange` | `callback?` |
| `question` | `node` |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `expanded` | `data-state=open` / `data-state=closed` |

### keyboard

- Enter / Space on header toggles expanded state
- Tab moves focus from header to the next focusable element
- disabled header is not focusable and does not toggle

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 受控 prop 命名 | 受控用 expanded + onExpandedChange，非受控用 defaultExpanded | PORTING-PLAN §4.3 草案写 open / defaultOpen / accordion，但 React 版是 defaultExpanded（无受控），Vue 版是 expanded + defaultExpanded。按 §4.4 规则 3 命名以 React 为准，React 的 defaultExpanded 保留；按规则 1 行为取并集，吸收 Vue 的受控 expanded。open/defaultOpen 两版都不存在，不引入。 | 否 |
| accordion prop | 不提供 accordion | Collapse 是单卡片组件（root 就是一张卡片），没有"一组卡片只开一个"的容器语义。accordion 需要组合容器，属于另一个组件，P0 不引入无落点的开关（§4.4 规则 2：props 取最小充分集）。 | 否 |
| parts 层级 | root > header + panel > content，共七个 part | PORTING-PLAN §4.3 草案只列 root / header / content 三个 part，但两版实现都有中间的动画层：React 是 answerWrapper > answerContent，Vue 是 panel > content，且 panel 承载 role="region" 与 height 动画。少列这一层会导致契约测试无法定位 aria-labelledby 的宿主。 | 否 |
| 内置文案 | 不声明 messages | header 内是使用方传入的 question 文本，图标为 aria-hidden，展开态用 aria-expanded 表达而不是文本。PORTING-PLAN §4.3 草案里的 expand / collapse 文案在两版实现中都不存在，不凭空新增。 | 否 |
| 展开态类名 | 不输出 animal-collapse--expanded，状态只走 data-state | Vue 版用 animal-collapse--expanded 表达展开态，§5.3/§5.7 要求状态一律 data-*。样式包改写为 [data-state="open"] 选择器。 | **是** |

## cursor（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-cursor` |

### props

| prop | 类型 |
| --- | --- |
| `children` | `node` |
| `className` | `string?` |
| `forceAll` | `boolean = true` |
| `style` | `style?` |
| `type` | `'default' | 'raindrop' = 'default'` |

### state

_无状态属性_

### keyboard

- Cursor 不改变后代的 Tab 顺序，也不自己接收焦点

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| force / scoped / raindrop 的类名 | 保留为修饰符：`--force` / `--scoped` / `--raindrop`，不改成 data-* | PORTING-PLAN §5.3 规定的是「可切换状态」用 data-*。这三个是 prop 直接派生的模式变体（forceAll、type），生命周期内不随交互翻转，与 Button 的 `--primary` / `--small` 同类。样式里它们参与 `::selection` 与后代光标规则的选择器，改成 data-* 只会多一层翻译。真正的状态（如禁用）不在 Cursor 上表达。 | 否 |
| 根元素锚点 | root 输出 `data-part="root"`，四框架一致 | P0 的 React 实现带了 data-part，Vue 版没有。契约要求逐字一致（§7 硬性要求），因此 Vue/Solid/Svelte 一并补上；data-part 是 part 的稳定锚点，样式可用 `[data-part=root]` 兜底。 | 否 |
| 光标图像与选区颜色 | 图像走 `--animal-cursor-img` 变量，选区底色/字色走 `--animal-selection-*` 变量 | 换图只改一个变量，且不使用外部图片资源（§5.6）。raindrop 覆盖选区变量，因为自定义变量按最近的 Cursor 祖先取值，嵌套时内层自动赢，不需要 !important。 | 否 |

## modal（L2）

### parts

| part | 类名 |
| --- | --- |
| `body` | `animal-modal__body` |
| `content` | `animal-modal__content` |
| `footer` | `animal-modal__footer` |
| `header` | `animal-modal__header` |
| `mask` | `animal-modal__mask` |
| `root` | `animal-modal` |
| `title` | `animal-modal__title` |

### props

| prop | 类型 |
| --- | --- |
| `children` | `node` |
| `className` | `string?` |
| `footer` | `node | null` |
| `maskClosable` | `boolean = true` |
| `maskStyle` | `style?` |
| `messages` | `DeepPartial<Messages.modal>?` |
| `onClick` | `callback?` |
| `onClose` | `callback?` |
| `onOk` | `callback?` |
| `open` | `boolean` |
| `style` | `style?` |
| `title` | `node` |
| `typeSpeed` | `number = 80` |
| `typewriter` | `boolean = true` |
| `variant` | `'default' | 'game' = 'game'` |
| `width` | `number | string = 520` |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `open` | `data-state=open` |

### keyboard

- Escape closes the modal
- Tab cycles focus within the dialog and wraps at both ends
- Shift+Tab cycles backwards within the dialog
- focus returns to the previously focused element on close

### messages

- `modal.cancel` → 取消
- `modal.confirm` → 确定

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 默认 footer 的开关 | footer 三态：undefined = 渲染默认取消/确定，null = 不渲染，node = 自定义 | PORTING-PLAN §4.4 规则 2 的示例就是这条。两版都已确认这层语义：React 用 footer === undefined/null 判断，Vue 另加 showFooter 布尔。按最小充分集，showFooter 并入 footer 三态，Vue 侧迁移时删除该 prop。 | **是** |
| variant 默认值 | 默认 game | 两版实现都默认 game。React 的 JSDoc 注释写成「默认 default」是注释错误，不是行为差异；本次一并订正注释（PORTING-PLAN §10 事实订正项）。 | 否 |
| 关闭/确认事件命名 | onClose / onOk | §4.4 规则 3：命名以 React 为准。Vue 侧的 close / ok 事件映射为 onClose / onOk，Vue 的 update:open 保留为 v-model 糖。 | 否 |
| variant 的 DOM 表达 | 用 animal-modal--game 修饰符，不用 data-variant | variant 是视觉变体而非状态（§5.2 修饰符 --<variant>），开关它改变的是外框形状与 clip-path；state 只承载 open（§5.3）。两版存量也都是修饰符形态（Vue --game、React 哈希）。 | 否 |
| P0 的隐藏依赖 | Cursor 与 Typewriter 随 Modal 一并在 P0 做最小实现 | React 与 Vue 的 Modal 实现都直接内嵌 Cursor 与 Typewriter，二者不是可选装饰。若只做 Modal 会导致指针契约里引用了不存在的组件；因此 P0 实际范围是 5 个组件。 | 否 |

## typewriter（L1）

### parts

_无 DOM part（headless 组件）_

### props

| prop | 类型 |
| --- | --- |
| `autoPlay` | `boolean = true` |
| `children` | `node` |
| `onDone` | `callback?` |
| `speed` | `number = 90` |
| `trigger` | `unknown` |

### state

_无状态属性_

### keyboard

_无键盘行为（组件不接收焦点）_

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 无 DOM 契约的组件如何进契约体系 | 契约新增 `headless: true`，允许 parts 为空、structure.root 为空数组 | P0 的失误记录里有一条：「Typewriter 用 span 包裹会破坏零布局影响，改回 Fragment」。零包裹是这个组件的核心语义，如果契约强制要求 parts.root，就等于逼实现加一层包裹。headless 只放宽类名部分，props / keyboard / structure 仍然必填，导出对齐检查也照常生效。 | 否 |
| autoPlay=false 时的 onDone | 不触发 onDone | autoPlay=false 的语义是「不播放、直接全显」，不存在「播放完成」这件事。Vue/Svelte 存量即如此；React 存量的 effect 在挂载时就会因为 count >= total 触发一次，属于实现副作用，本次一并对齐到 Vue 语义。 | 否 |
| Svelte 的 display:contents 宿主 | 允许一个无类名的 display:contents span，不视为包裹 | Svelte 的 snippet 不透明，无法像 React 那样 cloneElement 逐层裁剪文本，需要在挂载后对 DOM 文本节点操作，因此必须拿到一个宿主引用。display:contents 让宿主不生成布局盒，视觉与布局影响为零；契约的 headless 约束因此定义为「无布局盒」，而不是「无元素节点」。宿主不带任何 animal- 类名，也不会成为样式选择器的落点。 | 否 |
| trigger 的类型 | unknown，值变化即重启 | 常见用法是递增计数或弹窗打开次数。约束成 number 会排除字符串 key；约束成特定对象会强迫使用方包一层。四框架都用「值变化」判断，比较方式按各框架惯用法（React effect 依赖、Vue watch、Solid/Svelte 响应式依赖）。 | 否 |
