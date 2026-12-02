# 组件契约

> 本文件由 `@animal-island/contracts` 生成，请勿手改。
> 源：`tools/contracts/contracts/*.ts`；重新生成：`pnpm --filter @animal-island/contracts generate`。

契约是四框架唯一共享的接口（DOM 结构 + 类名 + `data-*` + 键盘行为），
类名与 `data-*` 冻结后即为公共 API。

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
- `modal.closeAria` → 关闭
- `modal.confirm` → 确定

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 默认 footer 的开关 | footer 三态：undefined = 渲染默认取消/确定，null = 不渲染，node = 自定义 | PORTING-PLAN §4.4 规则 2 的示例就是这条。两版都已确认这层语义：React 用 footer === undefined/null 判断，Vue 另加 showFooter 布尔。按最小充分集，showFooter 并入 footer 三态，Vue 侧迁移时删除该 prop。 | **是** |
| variant 默认值 | 默认 game | 两版实现都默认 game。React 的 JSDoc 注释写成「默认 default」是注释错误，不是行为差异；本次一并订正注释（PORTING-PLAN §10 事实订正项）。 | 否 |
| 关闭/确认事件命名 | onClose / onOk | §4.4 规则 3：命名以 React 为准。Vue 侧的 close / ok 事件映射为 onClose / onOk，Vue 的 update:open 保留为 v-model 糖。 | 否 |
| variant 的 DOM 表达 | 用 animal-modal--game 修饰符，不用 data-variant | variant 是视觉变体而非状态（§5.2 修饰符 --<variant>），开关它改变的是外框形状与 clip-path；state 只承载 open（§5.3）。两版存量也都是修饰符形态（Vue --game、React 哈希）。 | 否 |
| P0 的隐藏依赖 | Cursor 与 Typewriter 随 Modal 一并在 P0 做最小实现 | React 与 Vue 的 Modal 实现都直接内嵌 Cursor 与 Typewriter，二者不是可选装饰。若只做 Modal 会导致指针契约里引用了不存在的组件；因此 P0 实际范围是 5 个组件。 | 否 |
