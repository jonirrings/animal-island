# 组件契约

> 本文件由 `@animal-island/contracts` 生成，请勿手改。
> 源：`tools/contracts/contracts/*.ts`；重新生成：`pnpm --filter @animal-island/contracts generate`。

契约是四框架唯一共享的接口（DOM 结构 + 类名 + `data-*` + 键盘行为），
类名与 `data-*` 冻结后即为公共 API。

## avatar（L1）

### parts

| part | 类名 |
| --- | --- |
| `img` | `animal-avatar__img` |
| `root` | `animal-avatar` |
| `string` | `animal-avatar__string` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `alt` | `string` | 图片替代文本 |
| `children` | `node` | 文字头像内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `gap` | `number = 4` | 文字与边界的间距，超宽时按此缩放 |
| `icon` | `node` | 图标占位；未传时用默认用户图标 |
| `onError` | `callback?` | 图片加载失败回调；返回 false 可阻止回退 |
| `shape` | `'circle' \| 'square' = 'circle'` | 形状 |
| `size` | `'small' \| 'middle' \| 'large' \| number = 'middle'` | 预设尺寸或任意像素值 |
| `src` | `string` | 图片地址；为空或加载失败时回退到图标 / 文字 |
| `style` | `style?` | 内联样式 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `placeholder` | `data-placeholder` |

### keyboard

- Avatar 不可聚焦；图片加载失败不改变焦点顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 占位态的表达 | `data-placeholder`（存在即真），不再输出 `--placeholder` 类名（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。 | **是** |
| shape 的表达 | 保留修饰符 `--shape-square` | shape 是 prop 派生的形态而非运行中翻转的状态，与 Button 的 `--primary` 同类；Vue 存量已经是这个写法，保留即可。圆形是默认值，不输出修饰符。 | 否 |
| 尺寸与字号的表达 | width / height / lineHeight / fontSize 写内联 style | size 可以是任意像素数，预设只是三个取值；字号随尺寸换算（自定义尺寸按 0.4 倍）。这属于 §5.7 允许的动态几何，写成类名会退化成 3 个固定档位。 | 否 |
| 文字缩放的算式 | `avatarTextScale(textWidth, size, gap)` 放 core，四框架共用 | 两版都是 `textWidth > size - gap*2 ? available / textWidth : 1`。这类边界条件（available <= 0、宽度未测到）必须四份实现一致，放 core 只写一遍。 | 否 |
| 纯图标头像的无障碍名 | 无图且无文字时 root 加 `role="img"` 与 `aria-label="avatar"` | 两版都这么做：纯装饰图标如果被读屏读成一串 path 是无意义的。有文字时文字本身就是可访问名，不再加 role。 注意：`avatar` 这个英文名目前硬编码，与 messages 的分工是「可翻译 UI 文案进 messages，结构性默认名暂留」；后续若需要本地化，追加 `avatar.label` 键即可（追加不 breaking）。 | 否 |

## avatar-group（L1）

### parts

| part | 类名 |
| --- | --- |
| `more` | `animal-avatar-group__more` |
| `root` | `animal-avatar-group` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 子 Avatar 列表，超出 maxCount 折叠为 +N |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `gap` | `number = 8` | 叠放间距 |
| `maxCount` | `number` | 最多显示的个数，超出折叠为 +N |
| `maxStyle` | `style?` | 折叠项的自定义样式 |
| `shape` | `'circle' \| 'square'` | 组级形状，子级未指定时生效 |
| `size` | `'small' \| 'middle' \| 'large' \| number` | 组级尺寸，子级未指定时生效 |
| `style` | `style?` | 内联样式 |

### state

_无状态属性_

### keyboard

- AvatarGroup 不可聚焦；子头像的焦点顺序不变

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 导出的形态 | 独立导出 `AvatarGroup`；React 侧同时保留 `Avatar.Group` 静态属性 | Vue 是独立导出，React 是静态属性。四框架统一出名 `AvatarGroup`，React 额外挂一个静态属性只为兼容存量写法，不增加实现。 | 否 |
| 组级 size / shape 的下发方式 | 契约只声明「子级未显式指定时生效」，下发机制各框架自选 | React 能用 cloneElement（但会覆盖子元素自身的 props 处理），Vue/Solid/Svelte 用 provide/inject 或 context。机制不同但可观察行为一致：子级显式 props 永远优先。 | 否 |
| 叠放间距 | `--avatar-group-gap` 变量，由 gap prop 写入内联样式 | 间距同时用于负 margin（叠放）与 z-index 阶梯，写成一个变量后使用方也能覆盖。与 Vue 存量一致。 | 否 |
| Svelte 的子项传法 | Svelte 用 `items: Snippet[]` 数组，其余三框架用 children | Svelte 的 snippet 不透明：组件内既数不出子节点个数，也切不了片，而「只渲染前 maxCount 个」必须在渲染前决定。显式数组是唯一能在渲染前切片的形式；DOM 与折叠行为与其余三框架一致，只是传参方式按框架惯例（§6.3 对 messages 也是这个态度）。 | 否 |
| 折叠项的类名 | `animal-avatar-group__more` | Vue 存量已是该名；React 用的是哈希类名，迁移到公开类名。 | 否 |

## back-top（L1）

### parts

| part | 类名 |
| --- | --- |
| `icon` | `animal-back-top__icon` |
| `root` | `animal-back-top` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `duration` | `number = 300` | 滚动回顶部的动画时长（ms），<= 0 表示直接跳转 |
| `messages` | `DeepPartial<Messages.backTop>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onClick` | `callback?` | 点击后的回调 |
| `style` | `style?` | 内联样式 |
| `target` | `callback?` | 滚动容器，缺省为 window |
| `visibilityHeight` | `number = 400` | 滚动超过多少像素后显示，默认 400 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `visible` | `data-visible` |

### keyboard

- The root is a native button: Enter and Space activate it
- The button is only reachable while data-visible is present

### messages

- `back-top.ariaLabel` → 返回顶部

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| root 用原生 button 而非 div + role=button | root 改为 `<button type="button">`（**breaking**） | 两版存量都是 div + role="button" + tabIndex + 手写 Enter/Space 分支。原生 button 免费给出同样的键盘行为与 disabled 语义，还少一处要四份实现各写一遍的键位判断。代价是 DOM 标签变化，使用方若有 `div.animal-back-top` 选择器需调整为元素选择器。 | **是** |
| 可见性的表达 | `data-visible`，不再输出 `--visible` 类名（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。存量用 `styles.visible` 拼接第二个类名，四份实现若各自命名会立刻漂移。 | **是** |
| 滚动与缓动的归属 | 目标解析、取值、缓动与「减少动效」判断全部放 `@animal-island/core` | window 与元素读滚动位置的方式不同、rAF 需要取消、缓动曲线必须一致 —— 这些写四遍必然走样。放进 core 后四框架只负责「何时开始滚」与「何时取消」。 | 否 |
| 减少动效偏好 | `prefers-reduced-motion: reduce` 时直接跳转，不做动画 | 两版存量都没有处理。动画是纯装饰，用户在系统里表达过减少动效的偏好后，一段 300ms 的滚动没有信息价值。本项属于补齐，不改变默认行为。 | 否 |
| 图标来源 | 固定使用 icons 包的 RocketIcon，不开放 icon prop | 两版存量都硬编码同一张火箭图，没有定制入口；图标走 peer 依赖，与 NoData / Avatar / Button 的做法一致，不为单一场景加 prop。 | 否 |
| duration 的非正数取值 | `duration <= 0` 视为「立即跳转」 | 测试与无动画场景需要确定性。存量把非正数传给 `Math.min(elapsed / duration, 1)`，会得到 Infinity 或 NaN，进度判断失效。 | 否 |

## background（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-background` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 背景之上渲染的内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `style` | `style?` | 内联样式 |
| `type` | `BackgroundType = default` | 背景图案类型，默认奶油色波点 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `scene` | `data-scene` |

### keyboard

- Background 不可聚焦，不参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| dots-gray 的归属 | 保留 dots-gray，四框架都支持（Vue 补齐） | React 有该类型（白底浅灰波点），Vue 的 types 缺。按 §4.4 规则 1 取并集，样式从 React 版移植。 | 否 |
| 两张场景背景图的交付方式 | `data-scene="sweet-corner\|coffee-break"` + `--animal-scene-*` 变量（**breaking**） | 与 Progress 的 variant 同一处理：§5.6 要求插画零资源依赖。两版都在组件里 import 两张 SVG，会让组件包多出几百 KB；改变量后使用方换图只改一行 CSS。 | **是** |
| type=default 的类名 | 仍输出 `animal-background--default` | default 不是「无壁纸」，而是一种具体的奶油色波点壁纸。与 Card 的 color=default 不同，这里没有「不输出修饰符」的语义可退，因此两版都输出，保留。 | 否 |

## badge（L0）

### parts

| part | 类名 |
| --- | --- |
| `indicator` | `animal-badge__indicator` |
| `root` | `animal-badge` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 徽标包裹的元素；不传即为独立使用 |
| `color` | `'app-red' \| 'app-pink' \| 'app-orange' \| 'app-yellow' \| 'app-teal' \| 'app-green' \| 'app-blue' \| 'purple' \| 'lime-green' \| 'yellow-green' \| 'brown' \| 'warm-peach-pink' = 'app-red'` | 颜色，与 Card / Tag 调色板一致 |
| `count` | `node` | 展示的内容：数字 / 字符串，或任意节点 |
| `dot` | `boolean = false` | 不展示数字，只展示一个小圆点 |
| `overflowCount` | `number = 99` | 展示封顶的数字值，超过时显示为 `${overflowCount}+` |
| `showZero` | `boolean = false` | 数值为 0 时是否展示 |
| `size` | `'small' \| 'medium' = 'medium'` | 尺寸，仅对数字角标生效（dot 尺寸固定） |
| `title` | `string?` | 角标的原生 tooltip；缺省时用未封顶的真实数值 |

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
| count 的取值类型 | 契约声明 node；React 直接渲染任意节点，Vue/Solid/Svelte 另有 count 插槽/snippet 承载富内容 | 两版能力是交叉的：React 的 count 接受 ReactNode（图标等），Vue 的 count 只接受 string \| number，富内容走 #count 插槽。按 §4.4 行为取并集：简写值统一走 count prop（字符串/数字），富内容各框架用本家插槽机制，产物 DOM 一致。 | 否 |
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

| prop | 类型 | 说明 |
| --- | --- | --- |
| `block` | `boolean = false` | 块级按钮 |
| `children` | `node` | 按钮文字或图标 |
| `danger` | `boolean = false` | 危险按钮 |
| `disabled` | `boolean = false` | 禁用按钮；不响应点击，但保留可读性 |
| `ghost` | `boolean = false` | 幽灵按钮（透明背景） |
| `htmlType` | `'submit' \| 'reset' \| 'button' = 'button'` | 原生 button type |
| `icon` | `node` | 图标 |
| `loading` | `boolean = false` | 加载状态；状态走 data-loading，不产生 --loading 类名 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 按钮尺寸 |
| `type` | `'primary' \| 'default' \| 'dashed' \| 'text' \| 'link' = 'default'` | 按钮类型 |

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

## calendar（L1）

### parts

| part | 类名 |
| --- | --- |
| `cell` | `animal-calendar__cell` |
| `dayNumber` | `animal-calendar__day-number` |
| `event` | `animal-calendar__event` |
| `events` | `animal-calendar__events` |
| `eventTime` | `animal-calendar__event-time` |
| `eventTitle` | `animal-calendar__event-title` |
| `grid` | `animal-calendar__grid` |
| `header` | `animal-calendar__header` |
| `nav` | `animal-calendar__nav` |
| `next` | `animal-calendar__next` |
| `nextYear` | `animal-calendar__next-year` |
| `overflow` | `animal-calendar__overflow` |
| `prev` | `animal-calendar__prev` |
| `prevYear` | `animal-calendar__prev-year` |
| `root` | `animal-calendar` |
| `title` | `animal-calendar__title` |
| `today` | `animal-calendar__today` |
| `week` | `animal-calendar__week` |
| `weekCell` | `animal-calendar__week-cell` |
| `weekRow` | `animal-calendar__week-row` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `ariaLabel` | `string?` | 无可见标题时的无障碍名 |
| `ariaLabelledby` | `string?` | 关联外部可见 label 的 id |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `defaultPanelValue` | `string?` | 非受控的初始展示月份；缺省时跟随选中值 / 今天 |
| `defaultValue` | `string?` | 非受控的初始选中日期；不传时默认选中今天 |
| `draggableEvents` | `boolean = false` | 允许按住日期格拖到另一格创建事项 |
| `events` | `CalendarEvent[] = []` | 事项列表；跨天事项传 start 与 end |
| `locale` | `TimeLocale = 'zh-cn'` | 星期表头与标题里的月份用哪种语言 |
| `messages` | `DeepPartial<Messages.calendar>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onChange` | `callback?` | 点选单元格或「今天」时触发，参数为 `YYYY-MM-DD`；点选上下月补位格时面板会跟到该月 |
| `onEventCreate` | `callback?` | 拖拽结束时触发，参数为归一化后的 `[开始, 结束]` |
| `onPanelChange` | `callback?` | 面板月份变化时触发，参数为 `YYYY-MM` |
| `panelValue` | `string?` | 面板展示的月份 `YYYY-MM` 或 `YYYY-MM-DD`（受控）；传入后必须配合 onPanelChange 回写，否则无法翻月 |
| `showEventTime` | `boolean = true` | 事项条上展示起始时间（HH:mm），跨周续接段不重复展示 |
| `style` | `style?` | 内联样式，作用在 root |
| `value` | `string?` | 选中的日期 `YYYY-MM-DD`（受控）；缺省时组件自己维护 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `continuesFrom` | `data-continues-from` |
| `continuesTo` | `data-continues-to` |
| `dragging` | `data-dragging` |
| `inRange` | `data-in-range` |
| `outside` | `data-outside` |
| `preview` | `data-preview` |
| `selected` | `data-selected` |
| `today` | `data-today` |

### keyboard

- root 不整体可聚焦；每个日期格是原生 button，按 roving tabindex 只有一个进入 Tab 序列
- ArrowLeft / ArrowRight move a day, ArrowUp / ArrowDown move a week
- PageUp / PageDown move a month
- Home / End jump to the first / last day of the week
- Enter or Space selects the focused date
- the 今天 button selects today and moves the panel back to its month
- clicking a trailing/leading cell of an adjacent month selects it and moves the panel to that month
- keyboard movement moves DOM focus with the cursor: after paging the month the new active cell takes focus, so the next keypress still pages instead of scrolling the page

### messages

- `calendar.ariaLabel` → 日历
- `calendar.nextMonth` → 下个月
- `calendar.nextYear` → 下一年
- `calendar.overflow` → 还有 {count} 条
- `calendar.prevMonth` → 上个月
- `calendar.prevYear` → 上一年
- `calendar.today` → 今天

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 日期数学的归属 | 与 DatePicker 共用 core 的 `calendar.ts`，不引入 dayjs | 两个组件的月网格必须逐格一致。共享后「周日起始、固定 6 行、1 日所在周的周日」只定义一次；加减用 UTC 天序号，绕开夏令时。 | 否 |
| 事项布局算法 | 跨周切段与行分配放 core 的 `layoutCalendarEvents` | 「跨天事项按周切成不超过 7 列的片段」「每段贪心找第一个空闲行」是纯函数，但分支多。四份手写会在「续接段算不算新行」「溢出怎么数」上分叉，表现为某个框架的事项条压到日期数字上。 | 否 |
| 宽度驱动的缩放 | 不做母版那种按面板宽度线性缩放行高与字号；行高走 CSS 常量 | 母版用 ResizeObserver 量宽度、按 750px 基准算系数，再内联到行高与事项位置。四框架各写一遍测量与内联样式，SSR 首帧还有一次跳变。这里让行高与字号固定、面板宽度铺满父容器，窄容器里事项文字截断（ellipsis）。视觉上与母版接近，但不再随宽度等比放大。 | **是** |
| 事项时间的展示 | `showEventTime` 默认 true；跨周续接段不重复展示时间 | 与母版一致：时间只在事项的第一段出现，续接段只留标题。否则跨周事项每周都会重复一遍起始时间，看起来像多个事项。 | 否 |
| 头部布局 | 三段式：左侧上一年 / 上个月，中间年月，右侧今天 / 下个月 / 下一年 | 与母版一致。年月居中让「当前在看哪个月」成为视觉重心，两侧按粒度分组 （年在外、月在内）比把四个按钮排在一起更容易扫读。今天按钮回到当月并选中今天。 | 否 |
| 点选补位格是否翻月 | 选中该日期的同时把面板切到它所在的月份；拖拽创建不翻月 | 母版的 selectDate 在日期月份与当前视图不一致时同步换月。补位格本来就是「上/下个月的入口」，选中后不翻月会让选中的日子立刻离开视野，看上去像点击没生效。拖拽走的是另一条路径：母版 finishDrag 只调 onEventCreate，因此跨月拖拽创建事项时面板留在原月 —— 这一条照搬。 | 否 |
| 溢出提示的位置与样式 | span 在事项区上方：横跨格子、accent 淡底、8px 圆角、文字居中的一条带 | 母版把「还有 N 条」放在日期数字正下方，是块级元素、撑满格子宽度、带 accent-soft 底色与圆角。照搬这套视觉，比放在事项区末尾更易读：那里既是格子底部、又只有文字宽，看起来像零散的角标。代价是事项区起点要从 44px 下移到 52px 给它让位 （母版按格动态下移，这里统一让位，换取四框架一致与实现简单）。 | 否 |
| 选中格的视觉 | 整格铺 accent 的浅色底（#e6f9f6）加 12px 圆角，日期圆同时变实心 accent | 母版 cell 自带 12px 圆角、选中时铺底色。只给日期圆上色看不出「选中了整整一格」，而不带圆角的底色在 7 列网格里是个直角方块，与原版差别明显。悬停同样铺底色（#f4f0e4），所以圆角与过渡一起加在 cell 上，选中态排在最后并压住 :hover。 | 否 |
| 事项条的配色 | 五组变体与母版逐值一致：背景、1px 半透明同色系边框、同色系深色文字 | 母版每种颜色是一套三元组（底 / 边 / 字），只抄背景会让文字与原版对不上；浅底色离开描边还会糊在白色格子里。未传 color 的事项不写变体类、走 accent 的淡青绿基础样式 —— 与母版一致，也让「没指定颜色」和「指定 teal」保持可区分。注意母版 teal 变体实际是橙系（键名与色相错配），照搬以免出现两套色板。 | 否 |
| 头部图标来源 | 月历与四个翻页标记全部用图标包的 CalendarIcon / ChevronLeft·RightIcon | 母版头部四个图标都来自 naive-icons（月历 16、年翻页 14，strokeWidth 2.4～2.6），不是内联 SVG。这里对齐同一做法：四个包都已声明 `*-icons` 为 peer，Upload 的完成 / 预览 / 删除也用它，组件内部再混入内联画法只会多一套需要单独维护的路径。图标包是 48×48 彩色画板，按 size 缩到 14/16，与 Upload 里同样缩放一致。 | 否 |
| 拖拽的视觉反馈 | 拖拽期间渲染一条 data-preview 的预览事项，与真实事项同层同尺寸 | 只有格子底色的高亮不足以让人看出「正在创建什么」—— 起止日期、跨了几列都不可见，会被当成拖拽没生效。预览条由当前区间合成，走同一套 layoutCalendarEvents，所以拖动时它的位置与松手后的结果完全一致。 | 否 |
| 拖拽创建 | 指针按下与松手所在格的闭区间；方向不限，起点晚于终点时交换 | 归一化放 core（`resolveDragRange`），四框架只负责记录起点与当前指针所在格。交互期间经过的格子标 `data-in-range`，不做事项条预览。 | 否 |
| 状态表达 | data-selected / data-today / data-outside / data-active / data-dragging / data-in-range / data-continues-*（**breaking**） | §5.3：布尔状态一律 data-*。存量的 `cellSelected`、`eventContinues` 是第二套类名。颜色是事项的静态变体，走修饰符 `--teal` 等（§5.2）。 | **是** |
| aria 属性命名 | 存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**） | 与 Tabs / Avatar / Select / TimePicker / DatePicker 同一处理。 | **是** |
| 受控面板月份 | 保留 panelValue + onPanelChange，Vue 额外提供 `v-model:panelValue` | 母版两版都有受控面板。翻月必须能被外部感知（加载当月数据是常见诉求），因此回调在翻月时触发。 | 否 |
| Vue 的 v-model | Vue 额外提供 `update:value` 与 `update:panelValue` | v-model 是语法糖，不改变契约语义。 | 否 |
| 事项标题的类型 | 四框架统一为 node（Svelte 用 Snippet，Vue 用 slot / 字符串） | §4.4 规则 1（行为取并集）：React 接受 ReactNode，Vue 只接受字符串。统一为 node 后四个框架都能放富内容；纯文本仍是最简单的用法。 | 否 |

## card（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-card` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 卡片内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `color` | `CardColor = default` | 背景颜色 |
| `hoverable` | `boolean = false` | hover 效果（cursor pointer + translateY），默认 false |
| `pattern` | `CardPattern = none` | 背景点阵花纹 |
| `style` | `style?` | 内联样式 |
| `type` | `'default' \| 'dashed' = 'default'` | 卡片类型 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `hoverable` | `data-hoverable` |

### keyboard

- Card 默认不可聚焦；hoverable 只改变视觉，不改变 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| color / pattern 的类名 | `--color-<name>` 与 `--pattern-<name>`；color=default 不加颜色类名 | Vue 存量对 default 也输出 `--color-default`，但该修饰符在样式里没有对应规则（默认背景挂在 `--default` 上）。去掉后类名集合更短，且四框架容易对齐。 | 否 |
| hoverable 的表达 | `data-hoverable`（存在即真），不再输出 `--hoverable` 类名（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。 | **是** |
| pattern 与 color 同时给出 | 两者都输出，pattern 的规则写在 color 之后，视觉上以 pattern 为准 | 两版都是这个优先级（CSS 源序）。契约不改行为，只把「后写者胜」固化成 spec 断言，避免以后某个框架调整顺序导致四份实现不一致。 | 否 |

## carousel（L1）

### parts

| part | 类名 |
| --- | --- |
| `arrow` | `animal-carousel__arrow` |
| `dot` | `animal-carousel__dot` |
| `dots` | `animal-carousel__dots` |
| `next` | `animal-carousel__next` |
| `prev` | `animal-carousel__prev` |
| `root` | `animal-carousel` |
| `rotationControl` | `animal-carousel__rotation-control` |
| `slide` | `animal-carousel__slide` |
| `viewport` | `animal-carousel__viewport` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `activeIndex` | `number?` | 当前索引（受控）；缺省时组件自己维护 |
| `autoplay` | `boolean = false` | 是否自动播放 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultActiveIndex` | `number = 0` | 非受控的初始索引 |
| `interval` | `number = 3000` | 自动播放间隔（毫秒），下限 1000 |
| `items` | `node[]` | 轮播内容，每一项是一张 |
| `loop` | `boolean = true` | 是否首尾循环 |
| `messages` | `DeepPartial<Messages.carousel>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onChange` | `callback?` | 切换后触发 (index) |
| `pauseOnHover` | `boolean = true` | 鼠标悬停时暂停；键盘焦点进入时始终暂停 |
| `showArrows` | `boolean = true` | 是否显示左右箭头 |
| `showDots` | `boolean = true` | 是否显示圆点指示器 |
| `style` | `style?` | 内联样式 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |

### keyboard

- root 可聚焦：ArrowLeft / ArrowRight 切到上一张 / 下一张，Home / End 到首尾
- 父级在 keydown 上 preventDefault 后，组件不再处理该按键
- 箭头、圆点与播放控制都是原生 button：Enter 与 Space 激活

### messages

- `carousel.ariaLabel` → 轮播图
- `carousel.dotLabel` → 转到第 {index} 张
- `carousel.dotsLabel` → 选择轮播页
- `carousel.next` → 下一张
- `carousel.pause` → 暂停
- `carousel.pauseAutoplay` → 暂停自动播放
- `carousel.play` → 播放
- `carousel.previous` → 上一张
- `carousel.resumeAutoplay` → 继续自动播放
- `carousel.slideLabel` → 第 {index} 张，共 {total} 张

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 内容的传入方式 | 统一为 `items` 数组，不再使用 children / 默认插槽（**breaking**） | Svelte 的 snippet 是单个渲染函数，无法枚举其中的直接子节点；「每个子元素一张」在 React / Vue / Solid 能表达、Svelte 不能。`items` 四框架都能表达，也与 Tabs 的 props 写法一致。 | **是** |
| 当前张的表达 | `data-active`，不再拼接 active 类名（**breaking**） | §5.3 / §5.7：随交互翻转的布尔状态走 data-*。 | **是** |
| 索引归一 | 收敛、循环取模放 `@animal-island/core` 的 `carousel.ts` | 循环模式下 `-1` 是最后一张、非循环模式下是 0，空列表恒为 0。这些边界写四遍必然出现某框架首尾不衔接。 | 否 |
| 自动播放的暂停条件 | 悬停（可关）、焦点进入（始终）、播放控制显式暂停，三者取并集 | 键盘用户把焦点移进轮播后，内容还在自动切换会让读屏与操作错位；这一条不提供关闭开关。`pauseOnHover` 只控制鼠标悬停。 | 否 |
| 间隔下限 | `interval` 小于 1000ms 时按 1000ms 处理 | 过快的自动切换既是无障碍问题，也让用户无法完成一次点击。上游同样取 `max(interval, 1000)`。 | 否 |
| 无障碍标签的来源 | `messages.ariaLabel`，默认「轮播图」 | React 存量用原生 `aria-label` prop、Vue 用 `ariaLabel`，两版名字不同。统一进 messages 后与其余组件一致，也能被 LocaleProvider 覆盖。 | **是** |

## chart（L2）

### parts

| part | 类名 |
| --- | --- |
| `axisLabel` | `animal-chart__axis-label` |
| `background` | `animal-chart__background` |
| `crosshair` | `animal-chart__crosshair` |
| `data` | `animal-chart__data` |
| `dataTable` | `animal-chart__data-table` |
| `description` | `animal-chart__description` |
| `empty` | `animal-chart__empty` |
| `header` | `animal-chart__header` |
| `legend` | `animal-chart__legend` |
| `legendItem` | `animal-chart__legend-item` |
| `loading` | `animal-chart__loading` |
| `plot` | `animal-chart__plot` |
| `root` | `animal-chart` |
| `svg` | `animal-chart__svg` |
| `swatch` | `animal-chart__swatch` |
| `title` | `animal-chart__title` |
| `tooltip` | `animal-chart__tooltip` |
| `tooltipItem` | `animal-chart__tooltip-item` |
| `tooltipTitle` | `animal-chart__tooltip-title` |
| `tooltipValue` | `animal-chart__tooltip-value` |
| `valueLabel` | `animal-chart__value-label` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `animated` | `boolean = true` | 首次可见时的入场动画；系统开启减少动效时自动关闭 |
| `arcbarAnimation` | `boolean \| ChartArcbarAnimationOptions = true` | arcbar 进度弧从空轨道过渡到当前进度；对象形式可改读数更新时长，false 关闭 |
| `ariaLabel` | `string?` | 无可见标题时的无障碍名 |
| `candleFeatures` | `'advanced' \| ChartCandleFeature[]?` | — |
| `categories` | `string[]?` | 分类标签；缺省时取数据点自带的名字，再缺省用从 1 开始的序号 |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `colors` | `string[]?` | 配色组；系列色与单点色优先于此值 |
| `defaultCandleFeatures` | `'advanced' \| ChartCandleFeature[]?` | — |
| `description` | `node` | 辅助说明 |
| `emptyText` | `node` | 空态内容 |
| `entryDuration` | `number?` | 入场时长（毫秒），默认 800；显式传 0 跳过动画 |
| `gaugeNeedleAnimation` | `boolean \| ChartGaugeNeedleAnimationOptions = true` | gauge 指针首次从零刻度转到目标，之后随读数平滑转动；对象形式可改读数更新时长，false 关闭 |
| `height` | `number = 300` | 绘图区高度，最小 180 |
| `highlight` | `boolean = true` | 高亮当前数据或图例并淡化其他图形 |
| `legend` | `boolean = true` | 是否显示可点击图例 |
| `loading` | `boolean = false` | 加载状态 |
| `max` | `number?` | 数值轴上限 |
| `messages` | `DeepPartial<Messages.chart>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `min` | `number?` | 数值轴下限 |
| `onCandleFeaturesChange` | `callback?` | — |
| `regions` | `ChartMapRegion[]?` | 地图轮廓，仅 map 使用；组件不内置也不请求任何地理数据 |
| `selectable` | `boolean = true` | 点击 / Enter / Space 锁定读数，Escape 解除 |
| `series` | `ChartSeries[]` | 数据系列；饼图只读第一个系列 |
| `showAxes` | `boolean = true` | 显示坐标轴与网格 |
| `showLabels` | `boolean = false` | 在图形上标数值 |
| `smooth` | `boolean = false` | 折线 / 面积使用平滑曲线 |
| `stacked` | `boolean = false` | 柱状 / 条状图采用正负分开的堆叠 |
| `style` | `style?` | 内联样式，作用在 root |
| `title` | `node` | 标题 |
| `tooltip` | `boolean \| ChartTooltipOptions = true` | 数据提示开关；对象形式可关掉十字准线或改触发方式 |
| `type` | `'column' \| 'bar' \| 'line' \| 'area' \| 'mount' \| 'mix' \| 'scatter' \| 'bubble' \| 'pie' \| 'ring' \| 'rose' \| 'radar' \| 'arcbar' \| 'gauge' \| 'funnel' \| 'word' \| 'candle' \| 'map' \| 'time' = 'column'` | 图表类型，19 种全部可用；按笛卡尔 / 极坐标 / 特殊三类组织 |
| `valueFormatter` | `callback?` | 刻度、提示与数值中心共用的格式化 |
| `width` | `number?` | 绘图区宽度；缺省时实测容器宽度，仅在无布局环境（SSR 首帧、测试）需要显式传 |
| `xFormatter` | `callback?` | — |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `empty` | `data-empty` |
| `entry` | `data-entry-phase` |
| `hidden` | `data-hidden` |
| `horizontal` | `data-horizontal` |
| `loading` | `data-loading` |
| `selected` | `data-selected` |

### keyboard

- 绘图区是 role=group：Tab 进入后按 DOM 顺序聚焦第一个数据图形
- ArrowRight / ArrowDown 移动到下一个数据点，ArrowLeft / ArrowUp 移动回上一个，两端不循环
- Home / End 跳到第一个 / 最后一个数据点
- Enter 与 Space 锁定当前读数，再次激活或 Escape 解除锁定
- 图例项是原生 button：Enter 与 Space 切换该系列或数据项的显隐
- 数据图形是 role=img，aria-label 依次给出系列名、分类名与数值；图形本身可聚焦

### messages

- `chart.ariaLabel` → 统计图
- `chart.data` → 查看数据
- `chart.dataCaption` → {label}数据明细
- `chart.dataItem` → 项目
- `chart.dataSeries` → 系列
- `chart.dataValue` → 数值
- `chart.empty` → 暂无数据
- `chart.hidden` → 已隐藏
- `chart.legend` → 图例
- `chart.loading` → 加载中
- `chart.total` → 合计
- `chart.unsupported` → 该图表类型尚未移植：{type}

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 渲染模型：canvas 还是 SVG | SVG（**breaking**，React 存量是 canvas） | 契约测试要能断言几何：柱子的 x/y/宽高、扇区路径、刻度位置。canvas 只能比像素，一处坐标偏差在像素图上很难定位到是哪一步算错。SVG 还能让屏幕阅读器与键盘访问落到具体图形上。绘制量在图表这个尺寸下不构成性能问题。 | **是** |
| 几何计算的归属 | `@animal-island/core` 的 `chart.ts` 输出形状描述，四框架只负责渲染 | 刻度步长、柱宽、分组偏移、缺测断点这些必须逐字一致；写在组件里必然四份漂移。形状描述（rect / path / circle + 坐标）不带任何框架类型，四框架各自映射成 SVG 节点，core 也因此能用纯数字断言。 | 否 |
| 19 种类型的组织方式 | 按笛卡尔 / 极坐标 / 特殊三族分文件，共用同一套形状描述管线 | 十种笛卡尔图共用坐标轴、刻度与列命中，差异只在「每个点画成什么」；五种极坐标图共用角度与半径；funnel / word / map 各自独立。三族都输出同一种 `ChartShape`（rect / path / circle / polygon / text），四框架因此只写一份渲染器，加新类型不必改四个包。 | 否 |
| 一个数据点由多个形状组成 | `ChartMarkLayout.extra` 承载附加形状（K 线影线 + 实体、仪表盘弧段 + 指针 + 读数） | 这些形状共享同一个交互身份与提示锚点。拆成多个 mark 会让一次悬停命中三次、键盘要按两下才越过一根 K 线。 | 否 |
| 装饰层的归属 | 网格、刻度、雷达环、中心合计放进 `background`，不参与命中也不随图例淡化 | 它们不是数据。放进 marks 会让提示在同一条网格线上冒出来，图例点击时也会跟着变淡。 | 否 |
| 数据点的无效值 | null 与非有限数一律丢弃，不补零（**breaking**，React 存量把 null 画成 0） | 「这根柱子是 0 还是没数据」在业务上是两件事。缺测要能被看见：折线在缺测处断开，分类轴仍然保留那个槽位（`dataIndex` 不重排）。 | **是** |
| 状态表达 | 隐藏 / 激活 / 锁定走 `data-hidden` / `data-active` / `data-selected`，类型走 `--<type>`（**breaking**） | §5.3：状态一律 data-*。存量的 `chart-mark-active`、`is-hidden` 是第二套类名。类型是静态变体，仍用修饰符。 | **是** |
| 类名 | 存量的 `chart-*` 前缀改为 `animal-chart` + BEM（**breaking**） | §5.2：所有组件统一 `animal-` 前缀。存量的类名没有作用域，容易与业务样式撞车。 | **是** |
| 文案的来源 | 空态、加载中、图例、合计、未支持类型全部进 messages（**breaking**） | §6.6：组件内不出现硬编码 UI 文案。存量的「暂无数据」「加载中」写在实现里。 | **是** |
| 提示的触发与锁定 | 悬停 / 聚焦显示，点击或 Enter 锁定，Escape 解除；锁定后移动指针不改变读数 | 触摸屏没有悬停，必须靠点击；键盘用户需要不依赖指针的路径。锁定是为了「读完再对比」：不锁定时鼠标一移开数字就没了，没法抄下来。 | 否 |
| axis 与 item 两种提示 | 分类图默认 axis（同分类的全部系列一起列出），饼图固定 item | 悬停一根柱子时想知道「这个月所有系列各是多少」，逐个系列去悬停太慢。饼图同分类没有意义（每个扇区就是一项），固定 item。 | 否 |
| 图例点击的语义 | 切换该系列 / 数据项的显隐，隐藏项在提示与数值范围里都不参与 | 隐藏后必须重算数值范围，否则「隐藏了最大的一项，柱子还是贴着顶部」看起来像 bug。全部隐藏时走空态。 | 否 |
| 动画 | `animated` / `entryDuration` 控制入场，`gaugeNeedleAnimation` / `arcbarAnimation` 控制指示器；相位走 `data-entry-phase`，图形入场类别走 `data-entry` | 进场动画不承载信息，但能让读者看出「哪根柱是新长出来的」。三件事必须同时正确：只在首次可见时播（否则长页面上半屏以外的图会提前播完）、减少动效时立刻结束、入场中途交互就提前结束（否则动画盖住用户正在读的图形）。这三处时序写成四份必然漂移，所以相位机 `createChartEntry` 与「哪个图形怎么长」的编排都在 core，四框架只负责把 `data-entry-phase`、`data-entry` 与两个自定义属性写到 DOM 上。“怎么长”按图形族定，且与参考站同构：柱 / 条 / 山峰绕画布中心缩放（`transform-box: view-box`，不是绕自身底部）；折线族整组从左擦出而图形本身不动（只有数值标签淡入）；扇区族用 SVG `<mask>` 里 `pathLength=1` 的圆靠 `stroke-dashoffset` 沿圆周扫过，中心合计与坐标层因此不会被一起扫掉；散点与气泡绕自身中心放大；漏斗从顶边展开；词云放到 0.55 倍；地图填充色渐变。柱 / 条 / 折线 / 扇区 / 散点 / 雷达 / 指示器全部同时入场（参考站没有逐项延迟）；只有漏斗 / 词云 / 地图逐项错开，跨度是入场时长的 0.3 倍、每项只用 0.7 倍时长。仪表盘指针绕真实轴心（`cx`, `cy`）转、从零刻度而不是量程起点出发。读数（环形合计、圆弧数字）标 `center-value`，入场全程可见。`gaugeNeedleAnimation` / `arcbarAnimation` 传 `false` 时指示器不播入场；`animated={false}` 时入场与读数更新都归零。有一处**有意偏离**参考站：仪表盘 50% 刻度在参考站只距轨道外缘 1px，这里上移 3px（`GAUGE_TOP_TICK_LIFT`），0% / 100% 不动。 | 否 |
| 尺寸的来源 | 宽度优先取 `width` prop，缺省时实测容器宽度；高度取 `height` prop（最小 180） | 图表必须铺满父容器，CSS 的百分比宽度无法在 SVG 里换算成坐标，所以真实使用时靠 ResizeObserver 实测。但 SSR 首帧与测试环境没有布局：图表宽度是 0，算出来的柱宽也是 0。`width` 因此是「无布局环境」的逃生口，不是常规用法 —— 常规用法传了它反而会在容器变窄时溢出。 | 否 |

## checkbox（L1）

### parts

| part | 类名 |
| --- | --- |
| `box` | `animal-checkbox__box` |
| `input` | `animal-checkbox__input` |
| `item` | `animal-checkbox__item` |
| `label` | `animal-checkbox__label` |
| `mark` | `animal-checkbox__mark` |
| `root` | `animal-checkbox` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultValue` | `(string \| number)[] = []` | 默认选中的值列表 |
| `direction` | `'horizontal' \| 'vertical' = 'horizontal'` | 布局方向 |
| `disabled` | `boolean = false` | 禁用整组 |
| `onChange` | `callback?` | 变化回调，参数是变更后的完整值列表 |
| `options` | `CheckboxOption[]` | 选项列表 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `value` | `(string \| number)[]` | 选中的值列表（受控） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `checked` | `data-checked` |
| `disabled` | `data-disabled` |

### keyboard

- Space toggles the focused checkbox
- Tab moves between checkboxes in DOM order

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 受控 / 非受控 | `value` 给定即受控，否则用 `defaultValue` 起步 | 与 Input / Tabs 一致的受控解析（core 的 isControlled / resolveValue）。 | 否 |
| 单个选项的禁用 | 选项级 `disabled` 与组级 `disabled` 取或 | 选项级禁用只影响自身，组级禁用是整体关闭，两者语义不冲突。 | 否 |
| 勾选扩散动画的实现方式 | 纯 CSS 动画，不加 splash 节点 | 上游用一个绝对定位的 span 承载扩散。这里改成挂在 input 上的 box-shadow（0.6s，forwards 与上游一致，否则扩散会被截断）—— 视觉效果一致，但四份实现不必各自维护一个只为装饰存在的节点，契约的 parts 里也不必为它留位置（与 Rate 的同类裁决一致）。动画由 `data-checked` 的匹配 / 取消驱动：选中时播放一次，取消后选择器不再匹配，再次选中会重新播放。`prefers-reduced-motion: reduce` 下关闭。 | 否 |
| 状态表达 | `data-checked` / `data-disabled`，不输出 `--checked` 类名 | §5.3 / §5.7：布尔状态走 data-*；尺寸与方向仍是修饰符（`--small`、`--vertical`）。 | 否 |

## code-block（L1）

### parts

| part | 类名 |
| --- | --- |
| `copy` | `animal-code-block__copy` |
| `pre` | `animal-code-block__pre` |
| `root` | `animal-code-block` |
| `token` | `animal-code-block__token` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `code` | `string` | 要高亮的 JSX / TypeScript 或 shell 源码 |
| `copyable` | `boolean = true` | 是否显示复制按钮，默认 true |
| `messages` | `DeepPartial<Messages.codeBlock>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onCopy` | `callback?` | 复制成功回调 |
| `style` | `style?` | 内联样式 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `copy` | `data-copy-state=idle` / `data-copy-state=copied` / `data-copy-state=error` |
| `language` | `data-language=jsx` / `data-language=shell` |

### keyboard

- The copy button is a native button: Enter and Space activate it
- The copy button is not reachable while copyable is false

### messages

- `code-block.copied` → 已复制
- `code-block.copiedAria` → 代码已复制
- `code-block.copy` → 复制
- `code-block.copyAria` → 复制代码
- `code-block.copyFailed` → 复制失败
- `code-block.copyFailedAria` → 代码复制失败

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 着色器的归属 | 规则与 token 切分放 `@animal-island/core`，四框架只做渲染 | 两版存量各自维护一份 100 行左右的同一套正则。着色结果只依赖 code 文本，与框架无关；放进 core 后规则只改一处，也保证四份实现的颜色与切分完全一致。 | 否 |
| shell 与 jsx 的判定 | `looksLikeShell(code)` 决定走哪套规则，结果写进 `data-language` | 存量用同一份代码块演示安装命令，靠行首命令名（npm / pnpm / git…）识别。判定结果落在 root 上，样式与测试都能据此断言，不必猜测着色分支。 | 否 |
| 复制状态的三态表达 | `data-copy-state` 三值（idle / copied / error），2 秒后回到 idle | §5.3：可枚举状态走 data-*。两版存量都用同一个 `Record<CopyStatus, …>` 表，本契约把它固化成三个取值，并把 aria-label 与按钮文字一起纳入 messages。 | 否 |
| 复制实现的降级 | 优先 `navigator.clipboard.writeText`，不可用时回退到临时 textarea | 非安全上下文（http）下 clipboard API 不存在。存量已实现该降级，本契约要求四框架行为一致：降级失败才进入 error 态。 | 否 |
| copyable=false 时的 DOM | 不渲染 copy part，root 上仍带 `data-copy-state=idle` | 保持 root 的状态属性始终存在，样式与测试不必分辨「按钮不存在」和「按钮在 idle」。 | 否 |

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

| prop | 类型 | 说明 |
| --- | --- | --- |
| `answer` | `node` | 答案内容 |
| `defaultExpanded` | `boolean = false` | 非受控初值 |
| `disabled` | `boolean = false` | 禁用后不可展开 |
| `expanded` | `boolean?` | 受控展开态；提供时忽略内部状态 |
| `onExpandedChange` | `callback?` | 展开态变化。语义是「值变了」，不是 DOM change 事件 |
| `question` | `node` | 问题标题 |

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

## count-up（L1）

### parts

| part | 类名 |
| --- | --- |
| `affix` | `animal-count-up__affix` |
| `badge` | `animal-count-up__badge` |
| `badgeWrap` | `animal-count-up__badge-wrap` |
| `effects` | `animal-count-up__effects` |
| `number` | `animal-count-up__number` |
| `plate` | `animal-count-up__plate` |
| `plateWrap` | `animal-count-up__plate-wrap` |
| `ring` | `animal-count-up__ring` |
| `root` | `animal-count-up` |
| `sparkle` | `animal-count-up__sparkle` |
| `sparkles` | `animal-count-up__sparkles` |
| `srOnly` | `animal-count-up__sr-only` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `bordered` | `boolean = false` | 数字块是否带边框 |
| `celebrate` | `boolean \| CountUpCelebrateOptions = false` | 结束后的庆祝动效；传对象可再带一张贴纸文案 |
| `children` | `render?(state)` | 渲染函数，收到 { value, reset }，可完全接管数字的渲染 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `decimalPlaces` | `number` | 小数位数，缺省取 start / end 中较大的那个 |
| `decimalSeparator` | `string = '.'` | 小数点符号 |
| `duration` | `number = 2` | 动画时长（秒），0 表示直接到位 |
| `easing` | `CountUpEasing = 'easeOutCubic'` | 缓动曲线名或自定义函数；未知名字回退到 easeOutCubic |
| `end` | `number` | 目标值 |
| `formatter` | `callback?` | 完全接管数字格式化，优先级高于三个格式化成因 |
| `isCounting` | `boolean = false` | 是否开始计数；改回 false 会暂停并保留当前值，再改回 true 从暂停处继续 |
| `onComplete` | `callback?` | 计数结束时触发，可返回 { shouldRepeat, delay, newStartAt } 自动重播 |
| `onUpdate` | `callback?` | 展示值每次变化时触发 |
| `prefix` | `node` | 数字前缀，如货币符号 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `start` | `number = 0` | 起始值 |
| `style` | `style?` | 内联样式 |
| `suffix` | `node` | 数字后缀，如单位 |
| `thousandsSeparator` | `string = ''` | 千分位符号，默认不分组 |
| `updateInterval` | `number = 0` | 展示值刷新间隔（秒），0 表示每帧刷新 |
| `variant` | `'default' \| 'island' = 'default'` | 外观：default 白底卡片，island 米色虚线卡片 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `bordered` | `data-bordered` |
| `celebrating` | `data-celebrating` |
| `counting` | `data-counting` |

### keyboard

- CountUp 不可聚焦；计数过程中不播报，静止后由 role="status" 播报最终值

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 计数过程中的读屏播报 | `data-counting` 期间 srOnly 文本为空，结束后再播报最终值 | 每帧播报一次会让读屏连续读几十个数。计数是视觉反馈，最终值才是需要传达的信息。 | 否 |
| 渲染函数的存在形式 | 保留为 `children` 的 render prop / 作用域插槽，不拆成四个框架各自的约定 | 四种框架都能表达「把 state 交给调用方渲染」，把它写进契约后四份实现的对外形状一致；拆成「React 用 render prop、Vue 用 slot」会让同一份用法在四个框架的文档里出现四种写法。 | 否 |
| 重复渲染的节流 | 只在格式化后的文案真正变化时才提交一次渲染 | 长时长动画每帧都 setState 会让整棵子树重建几十次。按文案比对后，`duration` 很长时实际渲染次数等于数字的变化次数，而不是帧数。 | 否 |
| 状态用 data-* | `bordered` / `celebrating` / `counting` 走 data-*（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。上游用 `.bordered` / `.celebrating` 类名。 | **是** |

## countdown（L1）

### parts

| part | 类名 |
| --- | --- |
| `colon` | `animal-countdown__colon` |
| `digitCell` | `animal-countdown__digit-cell` |
| `digitFace` | `animal-countdown__digit-face` |
| `digitStrip` | `animal-countdown__digit-strip` |
| `group` | `animal-countdown__group` |
| `prefix` | `animal-countdown__prefix` |
| `root` | `animal-countdown` |
| `sep` | `animal-countdown__sep` |
| `srOnly` | `animal-countdown__sr-only` |
| `unit` | `animal-countdown__unit` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `bordered` | `boolean = false` | 数字块是否带边框 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `format` | `string = HH:mm:ss` | 输出模板，支持 DD / HH / mm / ss 与任意字面量 |
| `onChange` | `callback?` | 剩余毫秒变化时触发（约每 250ms 一次） |
| `onFinish` | `callback?` | 归零时触发一次 |
| `prefix` | `node` | 倒计时前的说明内容 |
| `reminder` | `boolean \| readonly CountdownReminderRule[] = false` | 提醒配色：true 用内置 60 秒橙 / 10 秒红；传数组则完全替换，多条命中取最小阈值 |
| `shake` | `boolean \| number \| CountdownShakeOptions = false` | 抖动提醒：true 用默认阈值，数字表示开始抖动的剩余秒数，对象可逐项覆盖 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `value` | `number \| Date` | 结束时刻，时间戳或 Date |
| `variant` | `'default' \| 'island' = 'default'` | 外观：default 白底卡片，island 米色虚线卡片 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `bordered` | `data-bordered` |
| `reminding` | `data-reminding` |
| `shaking` | `data-shaking` |
| `urgent` | `data-urgent` |

### keyboard

- Countdown 不可聚焦；剩余时间通过 role="timer" 的读屏文本传达

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 首帧的确定性 | 挂载前渲染与格式等宽的 `--` 占位串，挂载后再写入真实值 | 剩余时间由 `Date.now()` 推导，服务端与客户端必然差几百毫秒，直接输出会触发水合不一致。占位串与数字等宽，因此切换时不会引起布局跳动；`role="timer"` 里的读屏文本同步切换。 | 否 |
| 日期库 | 不引入 dayjs，用 `Date#getTime()` 直接相减 | 上游用 dayjs 的 `diff` 处理跨时区与夏令时。但「两个绝对时间戳相减」本身就与时区无关 ——`Date` 的时间戳已经是 UTC 毫秒，`diff` 在这里只做一次减法。为一个减法给四个包各加一个运行时依赖不值得。 | 否 |
| 多条提醒规则的优先级 | 命中多条时取**阈值最小**的那条 | 调用方可以按任意顺序配置规则，不必自己排序。同阈值时保留数组里先出现的那条，让重复配置有确定的优先级。 | 否 |
| 抖动的暂停条件 | 元素离开视口或页面进入后台时暂停动画帧 | 抖动是无限循环动画。离屏或切到后台仍继续播放只是白烧 CPU。用 IntersectionObserver + visibilitychange，两者取与。不支持的旧环境退化为「一直播放」，不报错。 | 否 |
| 状态用 data-* | `bordered` / `reminding` / `shaking` / `urgent` 走 data-*（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。上游用 `.bordered` / `.reminding` / `.shaking` / `.urgent` 类名。`size` / `variant` 仍是修饰符类名 —— 它们是 prop 直接派生的静态变体，不随交互翻转。 | **是** |

## cursor（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-cursor` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 光标生效的区域内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `forceAll` | `boolean = true` | 是否对所有后代强制覆盖。false 时只有容器自身是自定义光标，普通后代一律 cursor: auto、交互元素保留 pointer / text / not-allowed |
| `style` | `style?` | 内联样式 |
| `type` | `'default' \| 'raindrop' = 'default'` | 光标风格：default 粗描边圆角箭头，raindrop 蓝色雨滴 |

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

## date-picker（L2）

### parts

| part | 类名 |
| --- | --- |
| `bodies` | `animal-date-picker__bodies` |
| `body` | `animal-date-picker__body` |
| `cell` | `animal-date-picker__cell` |
| `clear` | `animal-date-picker__clear` |
| `confirm` | `animal-date-picker__confirm` |
| `footer` | `animal-date-picker__footer` |
| `grid` | `animal-date-picker__grid` |
| `header` | `animal-date-picker__header` |
| `icon` | `animal-date-picker__icon` |
| `nav` | `animal-date-picker__nav` |
| `next` | `animal-date-picker__next` |
| `panel` | `animal-date-picker__panel` |
| `panelCell` | `animal-date-picker__panel-cell` |
| `prev` | `animal-date-picker__prev` |
| `root` | `animal-date-picker` |
| `title` | `animal-date-picker__title` |
| `today` | `animal-date-picker__today` |
| `trigger` | `animal-date-picker__trigger` |
| `value` | `animal-date-picker__value` |
| `weekCell` | `animal-date-picker__week-cell` |
| `weekRow` | `animal-date-picker__week-row` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `allowClear` | `boolean = false` | 有值时显示清除按钮 |
| `ariaLabel` | `string?` | 无可见 label 时的无障碍名 |
| `ariaLabelledby` | `string?` | 关联外部可见 label 的 id |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `defaultValue` | `string \| [string, string]?` | 非受控的初始值 |
| `disabled` | `boolean = false` | 禁用全部交互 |
| `disabledDate` | `callback?` | 判断某日是否禁用；返回 true 的日期不可选也不可聚焦跳过 |
| `format` | `string?` | 展示格式，支持日期 token；缺省按 picker 取 `YYYY-MM-DD` / `YYYY-MM` |
| `locale` | `TimeLocale = 'zh-cn'` | 表头的星期名与标题里的年月用哪种语言 |
| `messages` | `DeepPartial<Messages.datePicker>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onChange` | `callback?` | 值变化时触发；清空收到 null，范围未凑齐两端时不触发 |
| `onOpenChange` | `callback?` | 展开状态变化时触发 |
| `open` | `boolean?` | 展开状态（受控）；缺省时组件自己维护 |
| `picker` | `'date' \| 'month' = 'date'` | 选择粒度：date 选日期，month 直接打开月份面板 |
| `placeholder` | `string?` | 未选中时的提示文案；缺省取 messages.placeholder |
| `range` | `boolean = false` | 范围模式：双月面板，点两次选起止 |
| `showToday` | `boolean = true` | 面板底部显示「今天」快捷按钮 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 触发区高度与字号 |
| `status` | `'error' \| 'warning'?` | 校验状态，只影响触发区描边 |
| `style` | `style?` | 内联样式，作用在 root |
| `value` | `string \| [string, string] \| null?` | 当前值：日期 `YYYY-MM-DD`，月份 `YYYY-MM`，范围 `[开始, 结束]`；清空为 null。缺省时组件自己维护 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `cellDisabled` | `data-disabled` |
| `closed` | `data-state=closed` |
| `disabled` | `data-disabled` |
| `inRange` | `data-in-range` |
| `open` | `data-state=open` |
| `outside` | `data-outside` |
| `placeholder` | `data-placeholder` |
| `rangeEnd` | `data-range-end` |
| `rangeStart` | `data-range-start` |
| `selected` | `data-selected` |
| `today` | `data-today` |

### keyboard

- closed: Enter / Space / ArrowDown / ArrowUp open the panel
- Escape closes the panel and returns focus to the trigger
- date view: ArrowLeft / ArrowRight move a day, ArrowUp / ArrowDown move a week
- PageUp / PageDown move a month; in month view a year; in year view ten years
- Enter or Space on a date picks it; in range mode the first press sets the start, the second the end
- Enter on the trigger confirms the pending value and closes the panel

### messages

- `date-picker.clearAria` → 清除日期
- `date-picker.confirm` → 确定
- `date-picker.nextMonth` → 下个月
- `date-picker.nextYear` → 下一年
- `date-picker.panelAria` → 选择日期
- `date-picker.placeholder` → 请选择日期
- `date-picker.placeholderMonth` → 请选择月份
- `date-picker.placeholderRange` → 开始日期 ~ 结束日期
- `date-picker.prevMonth` → 上个月
- `date-picker.prevYear` → 上一年
- `date-picker.separator` → ~
- `date-picker.today` → 今天

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 日期数学的实现 | 在 core 的 `calendar.ts` 实现解析、序列化、月网格与加减，不引入 dayjs | 两版母版都用 dayjs（含 customParseFormat 插件做严格解析）。为日期算术给四个包各加一个运行时依赖不值得，且时空一致性要自己保证。core 用 UTC 天序号做加减，绕开夏令时导致的 23/25 小时漂移；解析用 UTC 构造后核对字段，拒绝 2026-02-30。 | 否 |
| 与 Calendar 共享日期模块 | 同一个 `calendar.ts` 同时服务 DatePicker 与 Calendar | 两个组件的月网格必须逐格一致，否则同一日期在日历和选择器里落在不同列。共享后「周日起始、固定 6 行」只定义一次。 | 否 |
| 提交时机 | 点选只改待选值，点「确定」或按 Enter 才触发 onChange | 与 TimePicker 一致。范围模式必须如此：第一次点击只定起点，若立刻提交会先冒出一个半截范围。受控用法下也能避免外部收到一串中间值。 | 否 |
| 面板层级的切换 | 日 / 月 / 年三级面板内置，点击标题在层级间切换；不额外暴露 mode prop | 层级是导航手段而不是能力开关，母版也没有对应 prop。`picker="month"` 只决定打开时落在哪一层（月份面板），不限制能否再往上层走。 | 否 |
| 状态表达 | data-state / data-disabled / data-placeholder / data-selected / data-range-* / data-outside / data-today / data-active（**breaking**） | §5.3：布尔与列表项状态一律 data-*。存量的 `dayCellSelected`、`dayCellInRange` 等是第二套类名，且每个状态一个类，组合起来类名数量爆炸。`size` / `status` / 范围模式是 props 直接派生的静态变体，仍用修饰符（§5.2）。 | **是** |
| aria 属性命名 | 存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**） | 与 Tabs / Avatar / Select / TimePicker 同一处理：带连字符的 prop 在 Vue / Svelte 模板里无法与原生属性区分。 | **是** |
| 文案的来源 | 占位、清除、面板名、上/下月、今天、确定全部进 messages（**breaking**） | §6.6：组件内不出现硬编码 UI 文案。存量把「请选择日期」「今天」「确定」写在实现里，范围模式的分隔符「~」也是。 | **是** |
| 面板方向 | 复用 core 的 `computeTimePanelPlacement`，四框架输出 data-side / data-align | 「下方放不下就向上」「右侧放不下就右对齐」是同一段纯算术，TimePicker 已经把它抽出来了。再为日期面板写一份只会多一份边界不一致。范围模式的面板宽度传双月宽度。 | 否 |
| 退场动画 | 只有入场（CSS keyframes）；关闭时直接卸载，不做 200ms 淡出 | 与 Modal / Select / TimePicker 一致。母版的淡出需要「关闭后仍渲染 + 定时器 + 二次渲染」，四框架各写一遍是偏移高风险点，交互语义不变。 | 否 |
| 范围模式的第二个面板 | 范围模式渲染两个 body（当月与下月），共享同一套网格函数 | 母版如此，也是范围选择最省点击的形态。两个 body 都由 `monthMatrix` 生成，第二个只是 viewDate 加一个月，没有第二套逻辑。 | 否 |
| Vue 的 v-model | Vue 额外提供 `update:value` 与 `update:open`，其余框架只用 value + onChange | v-model 是语法糖，不改变契约语义（与 Tabs / Pagination / TimePicker 一致）。 | 否 |

## divider（L0）

### parts

| part | 类名 |
| --- | --- |
| `iconCycle` | `animal-divider__icon-cycle` |
| `iconGap` | `animal-divider__icon-gap` |
| `iconLine` | `animal-divider__icon-line` |
| `root` | `animal-divider` |
| `wave` | `animal-divider__wave` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `animated` | `boolean = true` | 是否播放海浪动画，仅 type="ocean-wave" 生效，默认 true |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `icon` | `node` | 图标节点；传入时渲染「图标 + 连接线」铺满整行 |
| `iconGap` | `number = 8` | 相邻图标之间的连接线长度（px） |
| `iconSize` | `number = 24` | 图标占位宽度（px），用于计算循环节奏 |
| `style` | `style?` | 内联样式 |
| `type` | `'dashed-brown' \| 'thin' \| 'hairline' \| 'wave-yellow' \| 'squiggle' \| 'ocean-wave' = 'dashed-brown'` | 分隔线类型（type 与 icon 二选一，icon 优先） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `icon` | `data-icon` |

### keyboard

- Divider 不可聚焦，不参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| ocean-wave 与 animated | 保留 React 独有的 ocean-wave 与 animated，四框架补齐 | 按 §4.4 规则 1 行为取并集：Vue 侧缺这两个能力，补齐而非删除。animated 只对 ocean-wave 生效，关闭后保留静态波形。 | 否 |
| icon 模式的 DOM 与测量 | root 带 `data-icon`；循环次数由 core 的 `iconCycles(width, iconSize, iconGap)` 计算 | icon 模式不是一种视觉变体，而是「有/无 icon」的二态结构差，因此用 data-icon 表达，样式据此切到 flex 布局。测量逻辑（容器宽度 ÷ 周期，至少 1）在四框架里必须同一算式，放 core 只写一遍；各框架只负责自己的尺寸观测（ResizeObserver）。 | 否 |
| icon 的传入方式 | 契约声明 node：React/Solid 传节点，Vue 传组件，Svelte 传 snippet | 与 Badge 的 count 同理。Vue 存量收的是组件（`<component :is="icon" />`），Svelte 的 snippet 无法用组件表达；三者最终渲染结果一致，DOM 契约不受影响。 | 否 |
| wave 的 part 归属 | wave 是本组件的 part（`animal-divider__wave`），不单独出 `animal-wave` 类名 | 契约校验要求 part 类名以 `animal-<block>__` 开头，共享的全局类名会让 Divider 与 Progress 互相依赖对方的类名。样式层用 Less mixin 复用同一份海浪规则，各有各的类名。 | 否 |

## drawer（L2）

### parts

| part | 类名 |
| --- | --- |
| `body` | `animal-drawer__body` |
| `close` | `animal-drawer__close` |
| `footer` | `animal-drawer__footer` |
| `header` | `animal-drawer__header` |
| `mask` | `animal-drawer__mask` |
| `root` | `animal-drawer` |
| `title` | `animal-drawer__title` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 抽屉内容 |
| `className` | `string?` | 使用方类名，追加在面板类名之后 |
| `footer` | `node \| null` | 底部区域；传 null 或不传都不渲染（与 Modal 的三态不同，见 decision） |
| `height` | `number \| string = 300` | 面板高度，仅 top / bottom 生效；数字按 px 处理 |
| `maskClosable` | `boolean = true` | 点击遮罩关闭 |
| `maskStyle` | `style?` | 遮罩层的内联样式 |
| `messages` | `DeepPartial<Messages.drawer>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onClose` | `callback?` | 请求关闭时触发（遮罩 / Esc / 关闭按钮） |
| `open` | `boolean` | 是否可见 |
| `placement` | `'left' \| 'right' \| 'top' \| 'bottom' = 'right'` | 滑入方向 |
| `pushBackground` | `boolean = true` | 打开时把页面主体缩小并加圆角，制造景深 |
| `style` | `style?` | 面板的内联样式 |
| `title` | `node` | 标题；提供时作为 aria-labelledby 的目标，并显示右上角关闭按钮 |
| `width` | `number \| string = 378` | 面板宽度，仅 left / right 生效；数字按 px 处理 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `closed` | `data-state=closed` |
| `open` | `data-state=open` |

### keyboard

- Escape closes the drawer
- Tab cycles focus within the panel and wraps at both ends
- Shift+Tab cycles backwards within the panel
- focus returns to the previously focused element on close
- closed panel is inert: it cannot be reached with Tab

### messages

- `drawer.closeAria` → 关闭

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 关闭时是否卸载 | 始终渲染，关闭态用 data-state=closed + aria-hidden + inert 排除；不卸载（**breaking**） | 存量依赖「元素一直在 DOM 里」实现退场动画：关闭态由 placement 的 translate 定义，打开时覆盖为 none，transition 反向播放。若像 Modal 那样在 !open 时返回 null，抽屉会瞬间消失、没有滑出。代价是关闭状态也占一个隐藏 dialog，用 inert（关掉 Tab 与指针）与 aria-hidden 保证它不可达。 | **是** |
| 打开状态的表达 | mask 与 panel 都用 data-state=open / closed，不再拼 className（**breaking**） | §5.3：随交互翻转的布尔状态走 data-*。存量 React 用 styles.maskOpen / styles.panelOpen，Vue 用 animal-drawer__panel--open，命名已经分叉。 | **是** |
| placement 的 DOM 表达 | 面板上的修饰符 `animal-drawer--left\|right\|top\|bottom` | placement 是 props 直接派生的静态变体（§5.2），与 Tooltip 的 placement、Modal 的 variant 一致；不拆成 data-placement，因为样式需要它参与 transform 的初始值。 | 否 |
| 换方向时的过渡 | placement 变化的那一帧禁用过渡，并把面板直接放到新方向的场外，下一帧恢复 | 关闭位置由 placement 的 translate 决定（left 是 -100%，right 是 +100%）。既然面板常驻 DOM，换方向时这两个值之间会被 transform 的 transition 动画化；新定位（right: 0）叠加 旧的 -100%，面板就出现在屏幕中间再滑走 —— 看起来是「从左飞到右」。跳变本该瞬时（此时 面板在屏幕外），所以那一帧写 transition: none 并直接落到新方向的场外，下一帧撤掉后 过渡恢复，面板从正确的一侧滑入。四框架的落点方式不同：React/Svelte/Vue 走状态，Solid 必须命令式写 style（createRenderEffect 内的 signal 写入会被批处理推迟，赶不上该帧）。 | 否 |
| 背景下沉的归属 | 收进 `@animal-island/core` 的 `pushBackground`，返回恢复函数 | 遍历 body 子元素、跳过 fixed 与 portal、记录/恢复内联样式、rAF 错开 transition —— 四份手写会在「谁被跳过」和「恢复顺序」上分叉，表现为首开卡顿或关掉后背景仍缩着。portal 根打 `data-animal-drawer-portal`，由调用方传给 isIgnored 跳过。 | 否 |
| footer 的三态 | 不做三态：不传或 null 都不渲染 | Modal 的 footer 三态是因为它有默认的取消/确定按钮；Drawer 存量两版都没有默认 footer，套用三态只会让「不传」变成渲染一个空容器。§4.4 规则 2：能被现有语义表达的，不新增开关。 | 否 |
| 关闭按钮的可访问名 | 移入 messages 的 `closeAria`，默认「关闭」 | 两版都硬编码 aria-label="关闭"，四框架各写一份。§6.6：组件内不出现硬编码 UI 文案。 | 否 |
| Cursor 包裹 | 保留 Cursor 包住 mask，与 Modal 一致 | 存量两版都用 Cursor 让抽屉区域继承手绘光标。它不是可选装饰（不加时光标会退回系统箭头，与页面其余部分不一致），因此随组件一起移植。 | 否 |

## footer（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-footer` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `style` | `style?` | 内联样式 |
| `text` | `string = 'All Rights Reserved.'` | 版权文案，默认 `All Rights Reserved.` |
| `year` | `number?` | 年份，默认取当前年份 |

### state

_无状态属性_

### keyboard

- Footer 不可聚焦，不参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| year 的默认值 | 不传时取 `new Date().getFullYear()`，与两版一致 | 年份只在使用方不传时由运行时钟决定，一年才变一次，不构成 SSR 水合风险（同一年内服务端与客户端结果相同）。需要确定性渲染时使用方传 year。 | 否 |
| 根元素锚点 | root 输出 `data-part="root"` | 契约要求四框架 DOM 逐字一致（§7），Vue 存量没有 data-part，一并补上。 | 否 |

## form（L2）

### parts

| part | 类名 |
| --- | --- |
| `control` | `animal-form__control` |
| `controlInput` | `animal-form__control-input` |
| `feedback` | `animal-form__feedback` |
| `help` | `animal-form__help` |
| `item` | `animal-form__item` |
| `label` | `animal-form__label` |
| `root` | `animal-form` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `colon` | `boolean = true` | 标签后是否显示冒号 |
| `disabled` | `boolean = false` | 禁用整张表单，透传给子控件 |
| `form` | `FormInstance?` | 受控的 form 实例（useForm() 产出）；不传时组件自己创建一个 |
| `initialValues` | `Record<string, unknown>?` | 初始值，支持点号嵌套对象；内容真正变化时才会同步给字段 |
| `labelAlign` | `'left' \| 'right'` | 标签对齐；horizontal 缺省 right，其余缺省 left |
| `labelCol` | `ColProps?` | 标签占用的栅格（span / offset） |
| `layout` | `'horizontal' \| 'vertical' \| 'inline' = 'horizontal'` | 布局方向：horizontal 走 24 列栅格，vertical 标签在上，inline 横向排列 |
| `messages` | `DeepPartial<Messages.form>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onFinish` | `callback?` | 校验通过时触发，参数是全部字段值 |
| `onFinishFailed` | `callback?` | 校验失败时触发，参数含 values 与 errorFields |
| `onReset` | `callback?` | 重置后触发 |
| `onValuesChange` | `callback?` | 任一字段值变化时触发，参数是变化值与全部值 |
| `requiredMark` | `boolean \| 'optional' = false` | false 隐藏必填星号；true 显示；optional 与 true 等价（见 decision） |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 控件尺寸，透传给子控件 |
| `style` | `style?` | 内联样式，作用在 root |
| `wrapperCol` | `ColProps?` | 控件占用的栅格（span / offset） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `colon` | `data-colon` |
| `disabled` | `data-disabled` |
| `error` | `data-status=error` |
| `required` | `data-required` |
| `success` | `data-status=success` |
| `validating` | `data-status=validating` |
| `warning` | `data-status=warning` |

### keyboard

- 标签通过 for/id 关联控件：点击标签聚焦对应控件
- 错误文案通过 aria-errormessage 关联控件，校验失败不主动移动焦点
- 原生 submit 按钮触发提交：单行输入框内 Enter 提交，textarea 内 Enter 换行
- 必填星号与冒号是 CSS 伪元素，不进入无障碍树

### messages

- `form.len` → 长度必须为 {len}
- `form.max` → 不能多于 {max}
- `form.min` → 不能少于 {min}
- `form.pattern` → 格式不正确
- `form.required` → 此项为必填
- `form.typeMismatch` → 类型应为 {type}

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 复合组件写法 | Four 导出 `Form` 与 `FormItem` 两个平级组件，不提供 `Form.Item`（**breaking**） | Vue 与 Svelte 没有点号子组件的语法，复合写法只能靠运行时挂属性，类型与文档都会在非 React 框架里失真。本仓 Skeleton 家族（SkeletonAvatar 等）已是平级导出，Form 沿用同一约定。 | **是** |
| useForm 的返回形状 | React / Solid 返回 `[form]` 元组；Vue / Svelte 直接返回实例 | D1 规定命名以 React 为准，所以方法名与元组写法保留；但 Vue 的组合式 API 与 Svelte 的 rune 都不存在「解构 hook 返回值」这一惯例，强行返回元组只会让两处调用方多写一次下标。语义（同一批方法、同一套校验时机）四框架完全一致，差异只在语法糖层面。 | 否 |
| 子控件的字段上下文注入 | 统一提供「字段对象」子节点；React / Vue 额外支持直接传元素并自动注入 value 与 onChange | Solid 的 children 是已求值的元素、Svelte 的 snippet 不透明，两者在技术上无法回填 props。若只在 React / Vue 提供自动注入，同一段示例就无法在四框架间复用；因此字段对象是主路径，自动注入是两个能做的框架上的便利。字段对象包含 id / value / onChange / status / disabled / size / aria-errormessage，四个框架逐字一致。 | 否 |
| size / status 的自动注入范围 | 只注入给自定义组件，不注入原生标签 | `size` 与 `status` 是本库组件的 props。注入到原生 `<input>` 上会渲染成`size="middle"` / `status="error"` 这样的无效 attribute（HTML 的 size 只接受数字），浏览器会对前者报警告。`id` / `disabled` / `aria-errormessage` 仍是合法 HTML 属性，照常注入。React / Vue 的自动注入都按这一条判断（`typeof type === 'string'`），Solid / Svelte 没有自动注入，不受影响。 | 否 |
| 字段对象接到各框架控件上的写法 | React / Solid / Svelte 的 Input 用 value + onChange；Vue 的 Input 用 modelValue + update:modelValue | Vue 的 Input 受控值走 `defineModel()`（`v-model`），传 `value` 只会成为根元素上的 attr，不驱动显示值。字段对象本身仍是跨框架一致的（`field.value` / `field.onChange`），差异只在「把它摊到控件上」这一行：Vue 写 `:model-value="field.value"` 配 `@update:model-value="field.onChange"`。文档示例与 usage 按各自框架给出这一行，不为了字面一致去改 Input 的受控 props（那会与 Vue 的 v-model 惯例冲突）。 | 否 |
| 状态表达 | item 的 `data-status=error\|warning\|success\|validating`；label 的 `data-required` / `data-colon`；`data-disabled`（**breaking**） | §5.3：状态一律 data-*。存量的 `has-error` / `is-validating` / `label-required` 是第二套类名，且顺序敏感。布局与尺寸仍是静态修饰符（`--horizontal` / `--small`）。 | **是** |
| 类名 | CSS Modules 的 `island-form` / `island-form-item` 改为 `animal-form` / `animal-form__item`（**breaking**） | §5.2：块名 + BEM。存量把 item 当独立块（`island-form-item`），但它在语义上是 form 的组成部件，改成 `__item` 后与 Upload 的 item 同一写法。 | **是** |
| 校验文案的来源 | 六条默认文案进 messages（**breaking**） | §6.6：组件内不出现硬编码 UI 文案。存量的「此项为必填」「类型应为 x」等六条直接写在 validators 里，使用方既改不了也翻不了。带参数的文案用 `{type}` 这类占位符，由 core 的 fillTemplate 填充（与 Pagination 同一实现）。 | **是** |
| initialValue 是否生效 | 生效：注册字段时写入 store 与 initialStore（**修复上游 bug**） | 存量 FormItem 把 `initialValue` 声明进 props，但注册时固定传 `undefined`，这一项实际从未生效。既然它出现在公共类型里，按声明实现比留一个静默失效的 prop 更合适；resetFields 也随之能回到 initialValue。 | 否 |
| requiredMark 的 optional | `'optional'` 与 `true` 等价，不额外渲染「可选」字样 | 存量只判断 `!== false`，`optional` 从未有自己的渲染分支。本轮不发明新文案，避免为一个没有设计稿的状态提前冻结 messages 键（§6.6 的键一经发布不可改）。 | 否 |
| 校验范围 | 只校验已注册字段；`hidden` 的 FormItem 仍注册并参与校验 | 与存量一致：`hidden` 只影响渲染，字段的值照常提交、rules 照常执行（典型用途是「隐藏但必须带上的提单号」）。真正「按需显示」的字段应当条件渲染，不渲染就不会注册，也就不参与校验。 | 否 |
| scrollToField 的落点 | 查 `[data-field-name="<key>"]` 并 scrollIntoView；找不到就静默返回 | 存量如此。`data-field-name` 因此是公共契约的一部分（写进 structure.wrapper），四个框架都必须输出同一个值。core 里做 `typeof document` 保护，SSR 不报错。 | 否 |
| 无 name 的 FormItem | 子节点照常渲染，字段上下文是一份空值（id 为空串、value 为 undefined） | 「不带 name 的 FormItem」是契约允许的用法 —— 放提交按钮、放一行说明都靠它。Svelte 的 snippet 不透明：只要声明了 children，它就是一份带参数的 snippet，没法像 React 那样「有 field 就注入、没有就把普通元素原样渲染」。早先的实现直接在无 field 时跳过渲染，表现为表单底部只剩一个空的 control-input、按钮消失。现在给一份空字段兜底：子节点正常渲染，误用 field.value 也不崩。React / Vue / Solid 无此问题，它们本来就渲染普通子节点。 | 否 |
| dependencies 的语义 | 列出的字段值变化时，清空本字段的错误与 touched | 存量把 `dependencies` 写进了类型里却没有实现。常见用法是「确认密码」随密码变化重置，如果保留旧错误，用户改完密码会看到一条已经不成立的报错。只清错误、不主动重新校验：依赖项的 rules 可能依赖异步 IO，隐式重校验会让提交时机变得不可预测。 | 否 |
| 校验失败的拒绝值 | reject 一个带 `errorFields` 与 `values` 的 Error | 存量如此，且 Form 的 submit 依赖这两个字段区分「校验失败」与「校验器抛异常」。改成返回结果对象会让 `await form.validateFields()` 的两种失败无法区分。 | 否 |

## image（L1）

### parts

| part | 类名 |
| --- | --- |
| `close` | `animal-image__close` |
| `closeMark` | `animal-image__close-mark` |
| `dialog` | `animal-image__dialog` |
| `errorIcon` | `animal-image__error-icon` |
| `errorText` | `animal-image__error-text` |
| `img` | `animal-image__img` |
| `mask` | `animal-image__mask` |
| `previewImg` | `animal-image__preview-img` |
| `root` | `animal-image` |
| `stampYear` | `animal-image__stamp-year` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `alt` | `string = ''` | 替代文本；留空表示装饰性图片 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `color` | `ImageColor = 'white'` | 底色；仅 bordered 相框与错误占位生效 |
| `height` | `number \| string?` | 相框高度 |
| `lazy` | `boolean = false` | 原生懒加载 |
| `messages` | `DeepPartial<Messages.image>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onError` | `callback?` | 图片加载失败 |
| `onLoad` | `callback?` | 图片加载完成 |
| `preview` | `boolean = true` | 点击弹出大图预览 |
| `src` | `string` | 图片地址 |
| `stampYear` | `string?` | stamp 相框右上角的发行年份 |
| `style` | `style?` | 内联样式，作用在相框 |
| `variant` | `'default' \| 'bordered' \| 'stamp' = 'default'` | 相框类型：default / bordered / stamp |
| `width` | `number \| string?` | 相框宽度 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `error` | `data-error` |
| `loaded` | `data-loaded` |
| `open` | `data-open` |
| `previewable` | `data-previewable` |

### keyboard

- preview 开启时相框是原生 button：Enter 与 Space 打开预览
- 预览打开后焦点落在关闭按钮，Escape 关闭，Tab 保持在关闭按钮上
- 关闭后焦点回到打开预览的元素

### messages

- `image.closeAria` → 关闭预览
- `image.errorText` → 图片加载失败
- `image.previewAria` → 图片预览
- `image.previewAriaAlt` → 查看图片：{alt}

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 预览的层级归属 | 保留在 Image 内，复用 core 的滚动锁与内部 bodyScrollLock 单例 | 预览是 Image 的默认行为（`preview` 默认 true），拆成独立组件会改变上游 API。需要与 Modal 共用同一把 body 滚动锁，因此用框架包内部的单例而不是新建一份。 | 否 |
| 状态表达 | `data-loaded` / `data-error` / `data-previewable` / `data-open`（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。Vue 存量用 `--loaded` / `--error` 修饰符类名。 | **是** |
| 错误占位文案 | `messages.errorText`，默认「图片加载失败」 | 两版都把文案硬编码在实现里；放进 messages 后才能被 LocaleProvider 覆盖。 | 否 |
| 图标来源 | 内联 SVG，不依赖图标包的 ImageIcon | 错误占位是 32px 的单色图标，内联一行 path 即可；引入图标包会给组件库增加一个 peer 依赖，而此处没有可定制需求。 | 否 |

## input（L1）

### parts

| part | 类名 |
| --- | --- |
| `clear` | `animal-input__clear` |
| `input` | `animal-input__inner` |
| `prefix` | `animal-input__prefix` |
| `root` | `animal-input` |
| `suffix` | `animal-input__suffix` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `allowClear` | `boolean = false` | 允许清除 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultValue` | `string = ""` | 非受控初值 |
| `disabled` | `boolean = false` | 禁用输入框 |
| `maxLength` | `number` | 最大输入长度 |
| `messages` | `DeepPartial<Messages.input>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onChange` | `callback?` | 值变化；语义是「值变了」，不是 DOM change 事件 |
| `onClear` | `callback?` | 清除回调 |
| `placeholder` | `string` | 占位提示 |
| `prefix` | `node` | 前缀内容 |
| `readonly` | `boolean = false` | 只读；可聚焦但不可编辑 |
| `shadow` | `boolean = false` | 显示底部投影 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `status` | `'error' \| 'warning'` | 校验状态 |
| `style` | `style?` | 内联样式 |
| `suffix` | `node` | 后缀内容 |
| `type` | `string = "text"` | 原生 input type |
| `value` | `string` | 受控值；不传即为非受控 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `error` | `data-status=error` |
| `shadow` | `data-shadow` |
| `warning` | `data-status=warning` |

### keyboard

- Tab 聚焦到 input；清除按钮是原生 button，可单独 Tab 到并用 Enter / Space 触发
- 清除后 input 保持焦点，值变为空字符串
- 禁用时 input 与清除按钮都不可聚焦

### messages

- `input.clearAria` → 清除

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 受控与非受控的命名 | 契约用 value + defaultValue + onChange；Vue 额外提供 v-model | §6.3 的映射表：React/Solid 用 value，Vue 用 defineModel，Svelte 用 bind:value。Vue 的 modelValue 是 v-model 的产物，不算命名冲突；四者在 core 层是同一套解析。 | 否 |
| 清除按钮的无障碍名 | 取 messages 的 `input.clearAria`，默认「清除」 | 两版都硬编码这个字符串。抽到 messages 后使用方可以覆盖，符合 §6.6；React 的 prop 名 `clearAriaLabel` 保留为 Vue/Svelte 的兼容别名不再是必要项——统一走 messages 一层，避免「prop 与 messages 两套覆盖」并存。 | **是** |
| shadow 的表达 | `data-shadow`（存在即真），不再输出 `--no-shadow` 类名（**breaking**） | React 存量用「默认加 --no-shadow 类」的反向表达，Vue 用 `--shadow` 正向表达。统一为正向 data-* 后语义与 prop 一致（shadow=true 才有阴影）。 | **是** |
| status 的 DOM 表达 | `data-status="error\|warning"` + error 时 `aria-invalid="true"` | 状态不是可切换的布尔量，而是三态枚举，因此用带值的 data-*（与 §5.3 的 data-state 同类）。aria-invalid 只在 error 时给，warning 不是「无效」。 | 否 |
| 清除后的事件派发 | 清除后派发真实 input 事件，走与用户输入同一条变更通道 | 两版都这么做（Vue 用原生 setter + dispatchEvent，React 同理），因为手搓假事件会丢掉 target 与 preventDefault。四框架统一：清除 = 设值为空 + 走一次正常的变更。 | 否 |

## loading（L1）

### parts

| part | 类名 |
| --- | --- |
| `boat` | `animal-loading__boat` |
| `flake` | `animal-loading__flake` |
| `root` | `animal-loading` |
| `sailboat` | `animal-loading__sailboat` |
| `snow` | `animal-loading__snow` |
| `srOnly` | `animal-loading__sr-only` |
| `tip` | `animal-loading__tip` |
| `vignette` | `animal-loading__vignette` |
| `wave` | `animal-loading__wave` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `active` | `boolean = true` | 是否显示；改回 false 时按 fadeDuration 渐变消失 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `delay` | `number = 0` | 延迟显示（毫秒），避免加载过快时闪一下；0 表示立即显示 |
| `fadeDuration` | `number = 0.6` | 渐变消失时长（秒）；circle 形态下同时是圆形扩散的时长 |
| `showBoat` | `boolean = true` | circle 形态下是否渲染帆船，false 时只留遮罩 |
| `style` | `style?` | 内联样式 |
| `tip` | `node` | 中央提示文字；不传时只给读屏保留「加载中」 |
| `type` | `'snow' \| 'circle' = 'snow'` | 加载屏形态：snow 全屏落雪，circle 帆船 + 圆形扩散揭开 |
| `zIndex` | `number = 3000` | 全屏层级，默认 3000（高于 Notification 的 2000） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `exiting` | `data-exiting` |
| `masking` | `data-masking` |

### keyboard

- Loading 不接收焦点；遮挡期间由 aria-busy 与 role="status" 传达状态

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 雪花随机值的确定性 | 用固定种子生成（core 的 `createSnowflakes`），不用 `Math.random()` | PORTING-PLAN §5.8 要求随机视觉值收敛。上游在渲染期直接 `Math.random()` 取 50 片雪花的尺寸/位置/时长/延迟，静态生成时写进 HTML 的是一组值、客户端 hydrate 后算出另一组，画面会跳。固定种子让两端逐位一致，首帧就有雪花，也不必在四框架里各写一份「挂载后才渲染」的分支。 | 否 |
| 状态用 data-* 而不是类名 | `exiting` / `masking` 走 `data-exiting` / `data-masking`（**breaking**） | §5.3 / §5.7：布尔状态走 data-*，不为状态写 class 切换。上游用的是 `.exiting` / `.masking` 类。样式侧的选择器相应改成 `[data-exiting]` / `[data-masking]`。 | **是** |
| 帆船插画的 id | 用嵌套 `<svg>` 裁剪波浪，不用 `<clipPath>` + `<use>`（**breaking**） | 上游为每个实例生成 `useId` 派生两个 id（波浪路径引用与裁剪区）。同一页面渲染多个 Loading 时 id 必须唯一，四框架就要各写一套 id 逻辑。改成「四条 path 直接平铺，外层用嵌套 <svg viewBox> 裁剪」后整段插画零 id，确定性渲染的问题一起消失。 | **是** |
| 首帧不透明度 | `snow` 形态带淡入，`circle` 形态不带 | circle 形态的用途是「内容已在下面铺好、靠圆形扩散揭开」。若也从透明淡入，那 0.2s 会把底下的内容透出来，等于提前揭幕。 | 否 |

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

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 弹窗内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `footer` | `node \| null` | 底部区域三态：不传渲染默认按钮，null 不渲染，节点为自定义 |
| `maskClosable` | `boolean = true` | 点击遮罩关闭 |
| `maskStyle` | `style?` | 遮罩层的内联样式 |
| `messages` | `DeepPartial<Messages.modal>?` | 覆盖内置文案（优先级高于 LocaleProvider） |
| `onClick` | `callback?` | 根节点点击回调，与内部处理合并（§6.7） |
| `onClose` | `callback?` | 请求关闭时触发（遮罩 / Esc / 关闭按钮） |
| `onOk` | `callback?` | 点击确定时触发 |
| `open` | `boolean` | 是否可见 |
| `style` | `style?` | 内联样式 |
| `title` | `node` | 标题；提供时作为 aria-labelledby 的目标 |
| `typeSpeed` | `number = 80` | 打字机每字间隔 (ms) |
| `typewriter` | `boolean = true` | 内容是否用打字机效果逐字显示 |
| `variant` | `'default' \| 'game' = 'game'` | 默认 game；游戏化外形用 clip-path 绘制 |
| `width` | `number \| string = 520` | 弹窗宽度，数字按 px 处理 |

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

## no-data（L0）

### parts

| part | 类名 |
| --- | --- |
| `actions` | `animal-no-data__actions` |
| `artwork` | `animal-no-data__artwork` |
| `description` | `animal-no-data__description` |
| `root` | `animal-no-data` |
| `sceneIcon` | `animal-no-data__scene-icon` |
| `symbol` | `animal-no-data__symbol` |
| `title` | `animal-no-data__title` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `bordered` | `boolean = false` | 显示奶油色背景与沙色虚线边框，默认 false |
| `children` | `node` | 操作区的简写 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `description` | `node \| null \| false` | 说明内容，默认不显示 |
| `extra` | `node \| null \| false` | 操作区，推荐放置 Button；优先于 children |
| `icon` | `node \| null \| false` | 自定义装饰图标；null / false 隐藏图标 |
| `size` | `'small' \| 'medium' \| 'large' = 'medium'` | 尺寸，默认 medium |
| `title` | `node \| null \| false` | 标题，默认「暂无数据」，search 默认「没有找到相关结果」；null / false 隐藏 |
| `variant` | `'default' \| 'search' \| 'simple' = 'default'` | 展示风格，默认 default |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `bordered` | `data-bordered` |
| `customIcon` | `data-custom-icon` |

### keyboard

- NoData 不可聚焦；操作区里的按钮按自身语义参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| `title` 与原生 title 属性重名 | 组件自己的 `title` 覆盖原生 tooltip 属性 | 两版都是如此（React 用 Omit<HTMLAttributes, "title">）。空态的标题是本组件的主内容，同名时优先于 HTML 的原生 tooltip；需要原生 tooltip 时使用方用 `data-title` 或包一层。 | 否 |
| bordered 与自定义图标的表达 | 用 `data-bordered` / `data-custom-icon`，不再输出 `--bordered` / `__artwork--custom`（**breaking**） | PORTING-PLAN §5.3 / §5.7：布尔状态一律 data-*。这两个都是 prop 派生的布尔开关，与 Badge 的 dot / standalone 同类。Vue 存量用类名，迁移时改名。 | **是** |
| 操作区的优先级 | `extra` 优先于 children / 默认插槽 | 两版一致：extra 是显式指定的操作区，children 是简写。两者同时给时用 extra，避免出现两个操作区。 | 否 |
| 默认图标来自哪里 | 内置插画来自图标包，作为 peer 依赖外部化，不打进组件包 | 图标独立演进（已到 1.x），组件只用到两个图标。与 Button / Collapse 的既有做法一致（D5）。 | 否 |

## notification（L2）

### parts

| part | 类名 |
| --- | --- |
| `actions` | `animal-notification__actions` |
| `body` | `animal-notification__body` |
| `close` | `animal-notification__close` |
| `container` | `animal-notification__container` |
| `description` | `animal-notification__description` |
| `icon` | `animal-notification__icon` |
| `root` | `animal-notification` |
| `title` | `animal-notification__title` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `btn` | `node?` | 操作按钮，渲染在关闭按钮左侧 |
| `className` | `string?` | 使用方类名，追加在通知卡片类名之后 |
| `closeIcon` | `node?` | 自定义关闭图标 |
| `description` | `node?` | 正文，可省略 |
| `duration` | `number = 4.5` | 自动关闭时长（秒）；0 表示不自动关闭 |
| `icon` | `node?` | 自定义图标，优先于 type 的默认图标 |
| `key` | `string?` | 唯一 key；同 key 再次 open 会更新现有通知而不是新增 |
| `message` | `node` | 标题，必填；`Notification.success("纯文本")` 等价于只传 message |
| `onClick` | `callback?` | 点击通知本体的回调；提供时本体可聚焦，Enter / Space 等效于点击 |
| `onClose` | `callback?` | 关闭回调；点关闭按钮、自动到期与 destroy 都会触发 |
| `position` | `'top' \| 'topLeft' \| 'topRight' \| 'bottom' \| 'bottomLeft' \| 'bottomRight' = 'top'` | 出现位置，六个方向决定容器贴在视口的哪一角 |
| `style` | `style?` | 使用方内联样式，作用在通知卡片 |
| `type` | `'success' \| 'info' \| 'warning' \| 'error' = 'info'` | 类型，决定配色与默认图标 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `clickable` | `data-clickable` |
| `leaving` | `data-leaving` |

### keyboard

- the close button is a native button and is reachable with Tab
- when onClick is provided the card is focusable and Enter / Space trigger it
- Escape does not close a notification; the close button or duration does

### messages

- `notification.closeAria` → 关闭

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 队列与计时的归属 | store、自动关闭计时与退场延迟全部进 `@animal-island/core` 的 `notification.ts` | 「到期 → 播 250ms 退场 → 移除 → onClose」这条时序若交给四份实现，React 的 effect、Vue 的 watch、Solid 的 createEffect、Svelte 的 $effect 各有各的清理陷阱，最终表现为某个框架少播一次动画或多留一条通知。四框架只订阅 store 并渲染。 | 否 |
| 挂载方式 | 四个包各建一个模块级 store，首次 open 时把宿主挂到 body（幂等） | 命令式 API 必须在组件树之外渲染，四个框架各需要一个 mount 助手（createRoot / createApp / render / mount）。store 在模块级创建，因此同一包内的调用共享一个队列；不同框架包之间互不干扰。这个「包级单例」与上游的模块级 store 行为一致。 | 否 |
| config.type 与方法默认值的优先级 | `config.type` 优先于 `Notification.success` 这类方法的默认值 | 上游 `open(config, type)` 把 `type` 参数写在 `...normalized` 之后，因此 `Notification.open({ type: "error" })` 实际渲染成 info，config 里的 type 永远无效。这是实现缺陷而不是设计，按直觉修正（**行为变更，无调用方受影响**）。 | 否 |
| 退场的实现 | core 标 `leaving` 并延迟 250ms 移除；四框架只按状态渲染，不各自计时 | 与 Modal / Select 的「关闭即卸载」不同：通知是浮层，突然消失没有交代。上游保留 250ms 淡出，本仓沿用，但计时放在 store 里，四框架不会各写一遍。 | 否 |
| destroy 与 onClose | `destroy()` 无论带不带 key，都同步触发每条的 onClose | 上游已有这条注释：调用方常在 onClose 里设置 dismissed / abort 之类的闭包标志位，若 destroy 路径跳过 onClose，同 key 再 open 时旧状态会「复活」。顺序也是上游的：先移除再回调，因此 onClose 里查到的 DOM 已更新。 | 否 |
| 状态表达 | `data-leaving` / `data-clickable`；type 与 position 用修饰符（**breaking**） | §5.3：随交互翻转的布尔状态走 data-*。存量的 `.leaving`、`.clickable` 是第二套类名。type 与 position 是 props 直接派生的静态变体（§5.2），保留修饰符：`--success` 等与容器的 `--top-left` 等。 | **是** |
| 关闭按钮的可访问名 | 硬编码的 aria-label="close" 改为 messages 的 `closeAria`（**breaking**） | §6.6：组件内不出现硬编码 UI 文案；上游写的是英文 close，中文界面下读屏会念英文。 | **是** |
| 角色与实时播报 | 可点击时 role=button；否则 error 用 alert + assertive，其余 status + polite | 命令式插入的节点不会带来焦点变化，必须由 live region 主动播报。error 属于需要立刻知道的失败，用 assertive；其余用 polite 以免打断当前朗读。 | 否 |
| 导出形态 | `Notification` 是命令式 API 对象（与上游同名同形），另外导出 `NotificationHost` 组件 | 保持 `Notification.success(...)` 不变，存量调用零改动。`NotificationHost` 给需要自己控制挂载点的场景（例如已有 portal 容器），默认挂载逻辑不依赖它。 | 否 |

## pagination（L1）

### parts

| part | 类名 |
| --- | --- |
| `caret` | `animal-pagination__caret` |
| `ellipsis` | `animal-pagination__ellipsis` |
| `item` | `animal-pagination__item` |
| `jumper` | `animal-pagination__jumper` |
| `jumperInput` | `animal-pagination__jumper-input` |
| `next` | `animal-pagination__next` |
| `prev` | `animal-pagination__prev` |
| `root` | `animal-pagination` |
| `sizeChanger` | `animal-pagination__size-changer` |
| `sizeList` | `animal-pagination__size-list` |
| `sizeOption` | `animal-pagination__size-option` |
| `sizeTrigger` | `animal-pagination__size-trigger` |
| `total` | `animal-pagination__total` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `current` | `number?` | 当前页（受控）；缺省时组件自己维护 |
| `defaultCurrent` | `number = 1` | 非受控的初始页 |
| `defaultPageSize` | `number = 10` | 非受控的初始每页条数 |
| `disabled` | `boolean = false` | 禁用全部交互 |
| `messages` | `DeepPartial<Messages.pagination>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onChange` | `callback?` | 页码或每页条数变化时触发 (page, pageSize) |
| `onShowSizeChange` | `callback?` | 每页条数变化时触发 (current, size) |
| `pageSize` | `number?` | 每页条数（受控）；缺省时组件自己维护 |
| `pageSizeOptions` | `number[] = [10, 20, 50, 100]` | 可选的每页条数 |
| `showQuickJumper` | `boolean = false` | 是否显示快速跳转输入框 |
| `showSizeChanger` | `boolean = false` | 是否显示每页条数切换器 |
| `showTotal` | `boolean = false` | 是否显示总条数文本 |
| `style` | `style?` | 内联样式 |
| `total` | `number` | 数据总数 |
| `variant` | `'orange' \| 'teal' = 'orange'` | 配色：orange 琥珀 / teal 青 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `disabled` | `data-disabled` |
| `open` | `data-open` |

### keyboard

- 页码、上一页、下一页与每页条数触发器都是原生 button：Enter 与 Space 激活
- 每页条数列表展开后按 Escape 关闭
- 快速跳转输入框按 Enter 或失焦跳页；非数字字符被过滤

### messages

- `pagination.ariaLabel` → 分页
- `pagination.jumpPrefix` → 跳至
- `pagination.jumpSuffix` → 页
- `pagination.jumpTo` → 跳转到指定页
- `pagination.next` → 下一页
- `pagination.prev` → 上一页
- `pagination.sizeChanger` → 每页 {size} 条，{size} 条/页
- `pagination.sizeList` → 选择每页条数
- `pagination.sizeOption` → {size} 条/页
- `pagination.total` → 共 {total} 条

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 页码序列的归属 | 页数计算、收敛与序列生成全部放 `@animal-island/core` | 「当前页邻域 + 首尾页 + 省略号」是纯函数，但分支多。写四遍必然出现边界不一致（第 3 页与第 4 页的省略号位置、末页的邻域宽度）。 | 否 |
| 布尔状态的表达 | `data-active` / `data-open` / `data-disabled`（**breaking**） | §5.3 / §5.7：随交互翻转的布尔状态走 data-*。Vue 存量用`__item--active` / `__size-trigger--open` / `--disabled` 三个修饰符类名。 | **是** |
| 文案模板 | messages 里用 `{total}` / `{size}` 占位，组件用 core 的 `fillTemplate` 展开 | 「共 N 条」「每页 N 条」既出现在可见文本，也出现在可访问名里。契约的 messages 只能是静态字符串，占位约定让使用方能整句替换而不是拼接。 | 否 |
| pageSize 的非正数取值 | `pageSize <= 0` 视为 1 | 上游直接用它做除数：传 0 得到 Infinity 页，页码序列变成无限循环。缺省值仍是 10，只有显式传非正数才会走到兜底。 | 否 |
| 受控判断 | 以 `current === undefined` / `pageSize === undefined` 判定是否受控 | 两版存量的做法一致。受控时组件只回调不写内部状态，使用方不更新 prop 则高亮不动。 | 否 |
| Vue 的 v-model | Vue 额外提供 `update:current` / `update:pageSize` 事件 | v-model 只是受控写法的语法糖，与 `onChange` 并存不改变契约。Tabs 的 `modelValue` 已有同样先例。 | 否 |

## progress（L0）

### parts

| part | 类名 |
| --- | --- |
| `fill` | `animal-progress__fill` |
| `info` | `animal-progress__info` |
| `infoInside` | `animal-progress__info-inside` |
| `root` | `animal-progress` |
| `row` | `animal-progress__row` |
| `track` | `animal-progress__track` |
| `wave` | `animal-progress__wave` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `animated` | `boolean = true` | 波浪是否播放（仅 wave 时有效） |
| `ariaLabel` | `string?` | progressbar 的无障碍标签 |
| `ariaLabelledby` | `string?` | 关联外部可见标题的 id |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `color` | `string` | 自定义 fill 颜色 |
| `duration` | `number = 0.6` | fill 宽度动画时长（秒），0 = 不动画 |
| `infoFormat` | `callback?` | 自定义文字格式化 |
| `infoPosition` | `'inside' \| 'right' \| 'top' = 'right'` | 百分比文字位置 |
| `percent` | `number` | 当前百分比，0–100 |
| `showInfo` | `boolean = true` | 是否显示百分比文字 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `tone` | `'mint' \| 'yellow' \| 'green' \| 'brown' \| 'pink' = 'mint'` | 预设配色；mint 为默认渐变。variant / color 优先于它 |
| `variant` | `'sweet-corner' \| 'forest-grove' \| 'starry-camp' \| 'coffee-break'` | fill 背景场景图；只输出 data-scene，图片走 --animal-scene-* 变量 |
| `wave` | `boolean = false` | 是否在 fill 上叠加波浪装饰 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `noTransition` | `data-no-transition` |
| `scene` | `data-scene` |
| `tone` | `data-tone` |

### keyboard

- Progress 不可聚焦；读屏依赖 role="progressbar" 与 aria-valuenow

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 场景图的交付方式 | fill 输出 `data-scene="<variant>"`，样式读 `--animal-scene-<variant>` 变量（**breaking**） | PORTING-PLAN §5.6 规定插画零资源依赖：组件包与样式包都不带图片。两版存量在组件里 new URL / import 4 张 SVG，会让组件包体积多出几百 KB。改为变量后，使用方换图只改一个 CSS 变量；未赋值时回退到默认渐变。 | **是** |
| 预设配色走 tone 还是 color | `tone` 提供 mint / yellow / green / brown / pink 五个预设，`color` 仍是任意 CSS 颜色 | 上游 React 4.1 新增 tone：四个非 mint 取值是调用方指定的精确色，完成态各自有专门的提亮渐变。把预设塞进 color 会让「精确色 + 完成态」这一对语义无处安放，也会让文档只能写死色值。优先级沿用上游：variant > color > tone；tone 只影响 fill 背景，不改 track 与文字。 | 否 |
| tone 在 DOM 上的表达 | fill 始终输出 `data-tone="<tone>"`（含默认 mint），样式按非 mint 取值着色 | §5.3 / §5.7：枚举状态走 data-*，不新增 tone-* 类名。与 data-scene 不同，tone 有确定的默认值 mint，始终输出可以让「当前生效的配色」在 DOM 上可读；mint 不需要额外规则，回落到 fill 自带的薄荷渐变。 | 否 |
| infoPosition 的取值 | 保留 Vue 的 inside / right / top，默认 right | 按 §4.4 行为取并集：React 固定右侧，Vue 有 inside 与 top。三种位置只是布局差异，成本低。 | 否 |
| inside 文字的两处落点 | 进度 ≥ 18% 时文字在 fill 内随进度移动，否则退到 track 右侧 | fill 太窄时白色文字会落在沙色轨道上看不清（Vue 存量的 INSIDE_MIN_FILL 常量）。四框架沿用同一个阈值，契约只声明 part，不声明「文字在哪一层」。 | 否 |
| 波浪动画的播放控制 | 只按 `animated && 0 < percent < 100` 设置 play-state，不做视口观察 | Wave 与 Divider 共用同一份样式 mixin。Divider 是常驻装饰，值得做 IntersectionObserver；进度条通常短暂出现、且在 0% / 100% 时本就停止，额外观察的收益小于四框架各写一套的成本。 | 否 |
| duration=0 的表达 | `data-no-transition`（存在即真），不再输出 `--no-transition` 类名（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。 | **是** |

## radio（L1）

### parts

| part | 类名 |
| --- | --- |
| `dot` | `animal-radio__dot` |
| `input` | `animal-radio__input` |
| `item` | `animal-radio__item` |
| `label` | `animal-radio__label` |
| `root` | `animal-radio` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultValue` | `string \| number` | 默认选中的值 |
| `direction` | `'horizontal' \| 'vertical' = 'horizontal'` | 布局方向 |
| `disabled` | `boolean = false` | 禁用整组 |
| `onChange` | `callback?` | 变化回调 |
| `options` | `RadioOption[]` | 选项列表 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `value` | `string \| number` | 选中的值（受控） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `checked` | `data-checked` |
| `disabled` | `data-disabled` |

### keyboard

- ArrowRight / ArrowDown selects the next option and wraps at the end
- ArrowLeft / ArrowUp selects the previous option and wraps at the start
- Space selects the focused option
- Only the checked radio is in the Tab sequence (roving tabindex)

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| roving tabindex | 整组只有一个 radio 在 Tab 序列里；未选中时是第一项 | 原生 radio group 的既有行为：Tab 进入组，方向键在组内移动。四个框架必须一致，否则键盘用户在不同框架下遇到不同的焦点模型。 | 否 |
| 方向键是否立即选中 | 立即选中并触发 onChange | 与原生 radio 一致；两版存量都如此。 | 否 |
| 选中扩散动画的实现方式 | 纯 CSS 动画，不加 splash 节点 | 上游用一个绝对定位的 span 承载扩散。这里改成挂在 input 上的 box-shadow —— 视觉效果一致，但四份实现不必各自维护一个只为装饰存在的节点，契约的 parts 里也不必为它留位置（与 Rate 的同类裁决一致）。动画由 `data-checked` 的匹配 / 取消驱动：选中时播放一次，取消后选择器不再匹配，再次选中会重新播放。`prefers-reduced-motion: reduce` 下关闭。 | 否 |
| 状态表达 | `data-checked` / `data-disabled` | §5.3 / §5.7：布尔状态走 data-*；尺寸与方向仍是修饰符。 | 否 |

## rate（L1）

### parts

| part | 类名 |
| --- | --- |
| `input` | `animal-rate__input` |
| `item` | `animal-rate__item` |
| `root` | `animal-rate` |
| `star` | `animal-rate__star` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `allowClear` | `boolean = true` | 再次点击同一颗星时清空评分，默认开启 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `count` | `number = 5` | 星星总数 |
| `defaultValue` | `number = 0` | 默认评分（非受控） |
| `onChange` | `callback?` | 评分变化回调，清空时为 0 |
| `readonly` | `boolean = false` | 只读，仅展示不可交互 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `value` | `number` | 当前评分（受控） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `readonly` | `data-readonly` |

### keyboard

- ArrowRight / ArrowUp increases the rating by one, capped at count
- ArrowLeft / ArrowDown decreases the rating by one, floored at 1
- Home sets the rating to 1, End sets it to count
- Space selects the focused star

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 清空与键盘下限 | allowClear 时再次点击同一颗星归零；键盘方向键下限为 1，不归零 | 归零是鼠标的「反悔」通道；键盘用户已经有 End/Home 的明确语义，再让 ArrowDown 悄悄把评分清零会造成误操作。两版存量的键盘分支也是从 1 起算。 | 否 |
| 悬停预览的取值 | 悬停值只影响视觉，不触发 onChange；鼠标离开后回到已提交值 | 悬停是预览而非提交，只有这样键盘与鼠标的最终值才一致。 | 否 |
| readonly 的可访问性 | root 带 `aria-readonly`，每颗星的 input 设为 disabled | 只读仍要让读屏用户听到当前评分，因此保留 radiogroup 结构；但用 disabled 阻止交互，而不是从无障碍树里移除。 | 否 |
| 星形的画法 | 用图标包的 StarIcon（描边星 + 两只眼睛），不用 clip-path 多边形 | 参考站的星是一枚描边图标，点亮后fill 淡入、两只眼睛出现；用 clip-path 画实心多边形只能得到形状相近的色块，没有描边与眼睛，选中与未选中的差别只剩填充色。图标包已是本仓 peer 依赖（八个组件在用），引入它不增加依赖。代价是 star 内部多一层 svg —— 它不参与布局、不进无障碍树，契约只需说明 star 内含一个 svg，不必把 svg 提成 part。 | 否 |
| 加分动效的实现方式 | 纯 CSS 动画，不产出 splash 节点 | §5.6 要求插画与动效零资源依赖。加分时点亮新星只需给 star 加 data-active，弹出效果由 CSS 过渡承担；为此多渲染一个绝对定位的 span 会让四份实现都要维护一份 burst 状态，却换不到任何可断言的公共契约。React 存量有一个 splash 节点，属于实现细节，不进契约。 | 否 |

## scrollbar（L0）

### parts

| part | 类名 |
| --- | --- |
| `root` | `animal-scrollbar` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 滚动内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `direction` | `'vertical' \| 'horizontal' \| 'both' = 'vertical'` | 滚动方向，默认 vertical |
| `height` | `number \| string` | 容器高度，数字按 px 处理 |
| `maxHeight` | `number \| string` | 容器最大高度 |
| `maxWidth` | `number \| string` | 容器最大宽度 |
| `showTrack` | `boolean = false` | 是否显示轨道底色 |
| `style` | `style?` | 内联样式 |
| `thumbColor` | `string` | 滑块颜色，默认取次级文字色 |
| `thumbSize` | `number = 8` | 滑块粗细（px），默认 8；0 隐藏滚动条（内容仍可滚动） |
| `width` | `number \| string` | 容器宽度 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `hidden` | `data-hidden` |
| `showTrack` | `data-show-track` |

### keyboard

- root 带 tabindex=0，方向键可滚动（旧版 Chrome / Safari 需要焦点才响应）
- Tab 进入与离开滚动区，不改变内部元素的焦点顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 出现范围 | 四框架都实现（Vue 及另外两个框架补齐） | 方案附录 B 已列为缺口：「Scrollbar：React 有，Vue 无 → 其他框架补齐」。实现只是 div + CSS 变量 + 类名，没有需要共享的行为核。 | 否 |
| showTrack / hidden 的表达 | `data-show-track` / `data-hidden`（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。`hidden` 在 Firefox 分支里还要用于 `scrollbar-width: none`，选择器改为 `[data-hidden]` 后语义不变。 | **是** |
| thumbSize 的归一化 | 非有限数回退到 8，负数按 0 处理，写进契约 | 负值会让整条宽度声明失效、退回 15px 的系统滚动条（比默认还宽）。这条规则四框架必须一致，因此放 core 的纯函数而不是各写一遍。 | 否 |
| 尺寸 prop 的表达 | height / width 等写进内联 style | 由使用方指定、随场景变化，属于 §5.7 允许的动态几何。 | 否 |

## select（L2）

### parts

| part | 类名 |
| --- | --- |
| `arrow` | `animal-select__arrow` |
| `clear` | `animal-select__clear` |
| `dropdown` | `animal-select__dropdown` |
| `notFound` | `animal-select__not-found` |
| `option` | `animal-select__option` |
| `optionDot` | `animal-select__option-dot` |
| `pill` | `animal-select__pill` |
| `root` | `animal-select` |
| `search` | `animal-select__search` |
| `trigger` | `animal-select__trigger` |
| `value` | `animal-select__value` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `allowClear` | `boolean = false` | 悬停时显示清除按钮 |
| `ariaLabel` | `string?` | 无可见 label 时的无障碍名 |
| `ariaLabelledby` | `string?` | 关联外部可见 label 的 id |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `defaultValue` | `string = ''` | 非受控的初始值 |
| `disabled` | `boolean = false` | 禁用全部交互 |
| `filterOption` | `boolean \| callback = true` | 过滤规则：true 按 optionFilterProp 匹配，false 不过滤，函数自行判定 |
| `messages` | `DeepPartial<Messages.select>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `notFoundContent` | `node` | 无匹配时的内容；缺省取 messages.notFound |
| `onChange` | `callback?` | 值变化时触发 (key)；清空时传空串 |
| `onClear` | `callback?` | 点击清除时触发 |
| `onSearch` | `callback?` | 搜索词变化时触发；收起时以空串通知 |
| `optionFilterProp` | `'key' \| 'label' = 'label'` | filterOption 为 true 时参与匹配的字段 |
| `options` | `{ key: string; label: string }[]` | 选项列表；每项是 { key, label } |
| `placeholder` | `string?` | 未选中时的提示文案；缺省取 messages.placeholder |
| `showSearch` | `boolean = false` | 触发区变成输入框，输入即过滤 |
| `style` | `style?` | 内联样式，作用在 root |
| `value` | `string?` | 当前值（受控）；缺省时组件自己维护 |
| `variant` | `'default' \| 'game' = 'default'` | default 正下方展开；game 贴触发区侧边弹出 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |
| `closed` | `data-state=closed` |
| `disabled` | `data-disabled` |
| `open` | `data-state=open` |
| `placeholder` | `data-placeholder` |
| `selected` | `data-selected` |

### keyboard

- closed: Enter / Space / ArrowDown / ArrowUp open the dropdown
- ArrowDown / ArrowUp move the highlight and wrap at both ends
- Home / End jump to the first / last visible option
- Enter selects the highlighted option (Space too, except in search mode)
- Escape clears the search term first, then closes on the next press
- focus returns to the trigger after select, clear or close

### messages

- `select.clearAria` → 清除
- `select.notFound` → 暂无数据
- `select.placeholder` → 请选择

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 浮层方向的归属 | 方向判断进 `@animal-island/core` 的 `computeDropdownGeometry`，四框架输出 data-side / data-align | 「下方放不下就向上」「game 右侧放不下就左侧弹」是纯算术，但四份手写必然在边界上分叉（相等时选哪边、面板宽度估多少）。方向进 core，样式仍由 CSS 的 [data-side] / [data-align] 负责。 | 否 |
| default 变体的横向定位 | 与触发区同宽、贴左展开；不再按内容宽度居中，也不做越界修正（**breaking**） | 存量按 max-content 宽度居中，挂载后再测一次视口、越界时改贴边 —— 四框架都要重复这段挂载后测量与二次定位。同宽贴左是下拉最稳的形态，天然不会越界，也不需要测量宽度。视觉上由一个居中的内容宽气泡变成与触发区同宽的面板。 | **是** |
| 状态表达 | data-state / data-disabled / data-placeholder / data-active / data-selected（**breaking**） | §5.3：布尔状态与列表项状态一律 data-*。存量用 styles.open / styles.active 拼接类名，Vue 侧又是另一套命名。 | **是** |
| 清除按钮的可访问名 | clearAriaLabel prop 删除，改 messages.clearAria（**breaking**） | 与 Input 的 input.clearAria 同一处理：§6.6 要求组件内无硬编码 UI 文案，而单组件文案走 messages 即可，不额外保留一个同义 prop。 | **是** |
| aria 属性命名 | 存量 `'aria-label'` / `'aria-labelledby'` prop 改为 ariaLabel / ariaLabelledby（**breaking**） | Tabs / Avatar 的前例：带连字符的 prop 在 Vue 模板里要写成 :aria-label，在 Svelte 里与原生属性混在一起无法区分。统一成驼峰后四框架签名一致。 | **是** |
| notFoundContent 的类型 | 保留 node；缺省取 messages.notFound | §4.4 规则 1（行为取并集）：React 接受节点，Vue 只接受字符串 + 插槽。统一为 node（Vue 用 slot / prop，Svelte 用 snippet），默认文案仍在 messages 里。 | 否 |
| Vue 的 v-model | Vue 额外提供 update:value，其余框架只用 value + onChange | 与 Tabs / Pagination 的先例一致：v-model 是语法糖，不改变契约语义。 | 否 |
| game 变体的垂直位置 | 空间充裕时面板与触发区垂直居中（data-side=center），否则上贴或下贴 | 两版母版都在 JS 里算位置，game 的默认分支是 `top: 50% + translateY(-50%)`，只有上下放不下时才退回贴边。本仓把这三档收敛成 data-side，四框架仍只输出属性、位置交给 CSS。早期实现只有 below / above 两档，会把面板按到触发区的一角。 | 否 |

## skeleton（L0）

### parts

| part | 类名 |
| --- | --- |
| `line` | `animal-skeleton__line` |
| `root` | `animal-skeleton` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `active` | `boolean = true` | 是否启用流光动画 |
| `children` | `node` | loading 结束时替换显示的内容 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `heightValue` | `number \| string` | rect / circle 变体的高度 |
| `loading` | `boolean = true` | 是否显示骨架屏（false 时直接渲染 children） |
| `rows` | `number = 3` | 行数（paragraph 模式有效） |
| `rowWidths` | `(number \| string)[]` | 每行宽度（paragraph 模式有效） |
| `style` | `style?` | 内联样式 |
| `variant` | `'text' \| 'circle' \| 'rect' \| 'paragraph' = 'text'` | 骨架屏变体 |
| `width` | `number \| string` | 宽度（text 模式有效） |
| `widthValue` | `number \| string` | 宽高（circle / rect 模式有效） |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `active` | `data-active` |

### keyboard

- Skeleton 不可聚焦，不参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 变体类名的写法 | `animal-skeleton--text/circle/rect/paragraph`（**breaking**） | Vue 存量是 `animal-skeleton--vt-text`，`vt-` 是 CSS Modules 时代的残余前缀，在 BEM 里没有语义。改为直接以变体名作修饰符，与 Button 的 `--primary` 一致。 | **是** |
| active 的表达 | `data-active`（存在即真），不再输出 `--active` 类名（**breaking**） | PORTING-PLAN §5.3 / §5.7：动画开关是布尔状态，走 data-*。 | **是** |
| 三个预设组件的类名 | `animal-skeleton--btn` / `--input` / `--avatar`，共用 `animal-skeleton` block | Button/Input/Avatar 骨架只是同一视觉的不同尺寸预设，视觉与动画完全相同。React 存量给 Button 加了 `skeleton-btn` 独立类，Vue 无对应；统一成 block 修饰符后四框架的类名集合可以逐字对齐。 | 否 |
| 宽高的表达 | 内联 style 承载 width / height | 宽高由 props 直接驱动（数字或百分比字符串），属于 §5.7 允许的「动态几何」，与进度宽度同类。写成 CSS 变量再覆盖反而要拼字符串，且无法表达百分比 + 数字混用。 | 否 |

## switch（L1）

### parts

| part | 类名 |
| --- | --- |
| `handle` | `animal-switch__handle` |
| `inner` | `animal-switch__inner` |
| `root` | `animal-switch` |
| `spinner` | `animal-switch__spinner` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `ariaLabel` | `string?` | 开关的无障碍名称；开关没有可见文字时必须给，否则屏幕阅读器读不出它是什么 |
| `ariaLabelledby` | `string?` | 指向外部可见标题的 id；与 ariaLabel 二选一 |
| `checked` | `boolean` | 是否选中（受控） |
| `checkedChildren` | `node` | 选中时文案 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultChecked` | `boolean = false` | 默认是否选中 |
| `disabled` | `boolean = false` | 禁用 |
| `loading` | `boolean = false` | 加载状态 |
| `onChange` | `callback?` | 变化回调 |
| `size` | `'small' \| 'default' = 'default'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `unCheckedChildren` | `node` | 未选中时文案 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `checked` | `data-checked` |
| `disabled` | `data-disabled` |
| `loading` | `data-loading` |

### keyboard

- Space and Enter toggle the switch
- A disabled or loading switch does not toggle and is not focusable when disabled

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| role=switch 而非 checkbox | root 使用 `role="switch"` + `aria-checked` | 开关是「立即生效」的二元状态，与需要提交的多选框语义不同（§5.5）。 | 否 |
| loading 的交互 | loading 期间点击与按键都不切换，但节点保持可聚焦前状态 | 两版存量都在 handleClick 里同时挡掉 disabled 与 loading。loading 不设置 disabled 属性，避免焦点在切换中被浏览器丢弃。 | 否 |
| 尺寸取值 | `'small' \| 'default'`，不是 small/middle/large | 两版存量都只有两档，且第二档叫 default；按 §4.4 取并集后保持原样。 | 否 |

## table（L1）

### parts

| part | 类名 |
| --- | --- |
| `cell` | `animal-table__cell` |
| `emptyCell` | `animal-table__empty-cell` |
| `emptyContent` | `animal-table__empty-content` |
| `emptyIcon` | `animal-table__empty-icon` |
| `headerCell` | `animal-table__header-cell` |
| `headerRow` | `animal-table__header-row` |
| `loading` | `animal-table__loading` |
| `pagination` | `animal-table__pagination` |
| `root` | `animal-table` |
| `row` | `animal-table__row` |
| `spinner` | `animal-table__spinner` |
| `table` | `animal-table__table` |
| `tbody` | `animal-table__tbody` |
| `thead` | `animal-table__thead` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `columns` | `TableColumn[] = []` | 列定义：title / dataIndex / render / width / align / style |
| `dataSource` | `record[] = []` | 行数据 |
| `loading` | `boolean = false` | 加载中：内容降透明度并盖一层遮罩 |
| `messages` | `DeepPartial<Messages.table>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onRow` | `callback?` | 返回透传到 tr 的属性 |
| `pagination` | `false \| PaginationOptions?` | 分页配置；传对象开启客户端分页，false 或缺省不分页 |
| `rowClassName` | `string \| callback?` | 行类名，字符串或按行计算的函数 |
| `rowKey` | `string \| callback = 'key'` | 行 key，字段名或取值函数 |
| `scroll` | `{ x?: number \| string; y?: number \| string }?` | 传入即启用双向滚动容器 |
| `showHeader` | `boolean = true` | 是否显示表头 |
| `striped` | `boolean = true` | 是否显示斑马纹 |
| `style` | `style?` | 内联样式，作用在 root |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `loading` | `data-loading` |
| `scrollable` | `data-scrollable` |
| `striped` | `data-striped` |

### keyboard

- Table 本身不可聚焦；分页控件是原生 button 与输入框，键盘行为见 Pagination

### messages

- `table.emptyText` → 暂无数据

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| className 的作用位置 | 统一作用在 root（**breaking**） | React 存量把它追加在 `<table>` 上，Vue 存量作用在外层容器。四框架其余组件的“使用方类名”一律指 root，这里跟随统一约定；需要定制表格元素的场景用 `style` 之外的 CSS 选择器。 | **是** |
| 斑马纹的表达 | `data-striped`，不再拼接第二个类名（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。 | **是** |
| 分页的归属 | 复用各框架自己的 Pagination 组件，client 端切片 | 上游两版都这么做。分页控件的类名、键盘与文案已经由 Pagination 契约固定，Table 只需把 total / current / pageSize / onChange 接上。 | 否 |
| 排序与行选择 | 本轮不实现 | 规划清单里写着「排序/选择」，但两版存量都没有对应 props。凭空设计一套跨框架 API会把范围扩大到新的交互与样式，留到明确需求时再进契约。 | 否 |

## tabs（L1）

### parts

| part | 类名 |
| --- | --- |
| `list` | `animal-tabs__list` |
| `panel` | `animal-tabs__panel` |
| `panelInner` | `animal-tabs__panel-inner` |
| `root` | `animal-tabs` |
| `tab` | `animal-tabs__tab` |
| `tabIcon` | `animal-tabs__tab-icon` |
| `tabLabel` | `animal-tabs__tab-label` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `activeKey` | `string` | 受控激活项 |
| `ariaLabel` | `string` | tablist 的无障碍标签 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `defaultActiveKey` | `string` | 非受控初值 |
| `items` | `TabItem[]` | 标签页配置 |
| `onChange` | `callback?` | 激活项变化；语义是「值变了」 |
| `shadow` | `boolean = true` | 激活 tab 的立体阴影，默认 true |
| `style` | `style?` | 内联样式 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `shadow` | `data-shadow` |

### keyboard

- ArrowRight / ArrowLeft 在标签间循环移动，并立即激活
- Home / End 跳到第一个 / 最后一个标签，并立即激活
- Tab 只在「当前激活的 tab」与 tabpanel 之间移动（roving tabindex）

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 受控 prop 的命名 | activeKey + onChange；Vue 额外提供 v-model（modelValue） | §4.4 规则 3：命名冲突以 React 为准。Vue 存量的 modelValue 保留为 v-model 糖，两者同时出现时 activeKey 优先（与存量一致）。 | 否 |
| 激活态的 DOM 表达 | 只用 `aria-selected="true"`，不额外输出 data-active | 激活态本身就是 WAI-ARIA 的选中状态，已有标准属性可断言、也可用于样式选择器。再叠一层 data-* 会让「哪个是真的」需要解释。样式写 `.animal-tabs__tab[aria-selected='true']`，仍是「类 + 属性」的单层选择器。 | 否 |
| shadow 的表达 | root 上 `data-shadow`（存在即真），去掉 `active-shadow` 类名（**breaking**） | §5.3 / §5.7：布尔开关走 data-*。React 存量把 shadow 做成激活 tab 的独立类名，Vue 没有对应实现，导致两版视觉不同。统一到 root 的 data-shadow 后，样式只需一条 `[data-shadow] .animal-tabs__tab[aria-selected='true']` 规则。 | **是** |
| leafAnimation | 不进入契约，四框架都不接受该 prop | React 侧已标注 `@deprecated`，装饰已移除，传了也不生效。保留一个永不生效的 prop 只会让使用方以为它还有作用。 | **是** |
| aria-label 的 prop 名 | 统一为 `ariaLabel`（React 存量的 `'aria-label'` 改名，**breaking**） | 契约的 props 用 camelCase，四框架才有一致的写法；React 允许带连字符的 prop 名，Vue/Svelte 的 props 则必须是合法标识符。改名后使用方写 `ariaLabel`。 | **是** |
| id 的生成 | 各框架原生 useId；Vue 存量用 Math.random() 的 idBase 会被替换 | PORTING-PLAN §5.8：Math.random() 在 SSR 下服务端与客户端必然不同，aria-controls 会指向不存在的节点。React 已用 useId，Good。 | 否 |
| items 的内容字段 | `{ key, label, children }`；四框架的 children 都承载面板内容 | Vue 存量同时支持 items[].children 与具名插槽。契约只保留字段一种形式，避免同一份数据有两条渲染路径；富内容用节点/snippet 表达即可。 | 否 |

## tag（L0）

### parts

| part | 类名 |
| --- | --- |
| `close` | `animal-tag__close` |
| `root` | `animal-tag` |
| `text` | `animal-tag__text` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 标签文字 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `closable` | `boolean = false` | 是否可关闭 |
| `color` | `TagColor = default` | 颜色，与 Card / Badge 同色板 |
| `disabled` | `boolean = false` | 禁用状态 |
| `messages` | `DeepPartial<Messages.tag>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `onClick` | `callback?` | 点击回调，传入后标签可点击 |
| `onClose` | `callback?` | 关闭回调 |
| `size` | `'small' \| 'medium' \| 'large' = 'medium'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `variant` | `'solid' \| 'outlined' \| 'dashed' \| 'soft' = 'soft'` | 风格变体：solid 填充、outlined 描边、dashed 虚线、soft 柔和 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `interactive` | `data-interactive` |

### keyboard

- onClick 存在时 root 可聚焦（tabindex=0，role=button）
- Enter / Space 触发 onClick
- close 按钮是原生 button，Enter / Space 关闭

### messages

- `tag.closeAria` → 关闭

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 颜色类名的写法 | `animal-tag--color-<name>`，去掉 `--colored` 与 `__color--x`（**breaking**） | Vue 存量用 `animal-tag--<color>` + `animal-tag--colored` 两个类名，React 用哈希。统一成 `--color-<name>`（与 Badge / Title 一致），只留一个修饰符，样式按 `&--color-x.animal-tag--solid` 组合选择。 | **是** |
| disabled / interactive 的表达 | `data-disabled` / `data-interactive`（**breaking**） | §5.3 / §5.7：布尔状态走 data-*。Vue 存量的 `--disabled` / `--clickable` 迁移时改名。 | **是** |
| 关闭按钮的 aria-label | 取 messages 的 `tag.closeAria`，默认「关闭」 | 存量硬编码英文 "close"，在中文界面里读屏会中英混杂。这是 messages 的真实消费点，与 §6.6 的三层覆盖（prop → LocaleProvider → 内置默认值）一致。 | 否 |
| onClick 与键盘 | 有 onClick 时 root 加 role="button" 与 tabindex=0，Enter / Space 触发 | 两版一致。可点击的 span 必须补齐键盘等价路径，否则不满足无障碍基线。 | 否 |

## time（L1）

### parts

| part | 类名 |
| --- | --- |
| `clock` | `animal-time__clock` |
| `colon` | `animal-time__colon` |
| `date` | `animal-time__date` |
| `divider` | `animal-time__divider` |
| `dot` | `animal-time__dot` |
| `gameDate` | `animal-time__game-date` |
| `gameMonthDay` | `animal-time__game-month-day` |
| `gameWeekday` | `animal-time__game-weekday` |
| `monthDay` | `animal-time__month-day` |
| `root` | `animal-time` |
| `weekday` | `animal-time__weekday` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `dateFormat` | `string?` | 月日格式，支持 dayjs 核心 token；缺省按 locale 取 M月D日 或 MMM D |
| `locale` | `'en' \| 'zh-cn' = 'en'` | 日期行语言，决定星期与月份的名字 |
| `style` | `style?` | 内联样式 |
| `variant` | `'default' \| 'game' = 'default'` | 展示变体：default 时钟卡片，game 为竖排 HUD |
| `weekdayFormat` | `string = 'dddd'` | 星期格式，支持 dayjs 核心 token（dddd / ddd / dd / d） |

### state

_无状态属性_

### keyboard

- Time 不可聚焦，也不接收键盘输入

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 日期格式化的实现 | 在 core 里实现 dayjs 核心 token 的子集，不引入 dayjs | Time 只用到十来个 token，而 dayjs 会给四个包各加一个运行时依赖。token 展开必须四框架逐字一致，因此放进 `@animal-island/core` 的 `time.ts`。未识别的字符原样保留，`[literal]` 按 dayjs 约定转义。 | 否 |
| 月份与星期名字的来源 | 常量表，不使用 `Intl` | ICU 数据随运行环境版本变化，同一个 `dddd` 可能在 Node 与浏览器里得到不同文字。常量表让四框架与服务端渲染结果确定。代价是不支持 en / zh-cn 之外的语言。 | 否 |
| SSR 首帧 | 挂载前渲染与真实值等宽的 `--:--`，日期两段为空 | 首帧读 `new Date()` 会让服务端与客户端渲染出不同的分钟数，触发 hydration 警告。占位串与数字等宽，切换时不引起布局跳动（与 Countdown 同一处理）。 | 否 |
| variant 的表达 | 修饰符类名 `animal-time--game`，不是 `data-*` | §5.3：只有随交互翻转的布尔状态走 data-*。variant 是 props 直接派生的静态变体，与 CountUp 的 `animal-count-up--island` 一致。 | 否 |
| Vue 存量的退化 | 以 React 版为准补齐 props 与 game 变体（**breaking**） | Vue 存量只有默认变体的固定英文输出，没有 variant / locale / 两个格式 prop，甚至不处理 SSR 首帧。本仓四框架必须接受同一组 props，因此 Vue 按 React 补齐。 | **是** |

## time-picker（L2）

### parts

| part | 类名 |
| --- | --- |
| `clear` | `animal-time-picker__clear` |
| `column` | `animal-time-picker__column` |
| `columns` | `animal-time-picker__columns` |
| `columnTitle` | `animal-time-picker__column-title` |
| `confirm` | `animal-time-picker__confirm` |
| `footer` | `animal-time-picker__footer` |
| `icon` | `animal-time-picker__icon` |
| `list` | `animal-time-picker__list` |
| `now` | `animal-time-picker__now` |
| `option` | `animal-time-picker__option` |
| `panel` | `animal-time-picker__panel` |
| `root` | `animal-time-picker` |
| `trigger` | `animal-time-picker__trigger` |
| `value` | `animal-time-picker__value` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `allowClear` | `boolean = false` | 有值时显示清除按钮 |
| `ariaLabel` | `string?` | 无可见 label 时的无障碍名 |
| `ariaLabelledby` | `string?` | 关联外部可见 label 的 id |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `defaultValue` | `string?` | 非受控的初始时间 |
| `disabled` | `boolean = false` | 禁用全部交互 |
| `format` | `string = 'HH:mm:ss'` | 展示格式，支持时间 token（HH / H / hh / h / mm / m / ss / s / A / a）；含裸 ss 时显示秒列 |
| `hourStep` | `number = 1` | 小时列步进 |
| `messages` | `DeepPartial<Messages.timePicker>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `minuteStep` | `number = 1` | 分钟列步进 |
| `onChange` | `callback?` | 值变化时触发；清空时收到 null，点确定时才提交 |
| `onOpenChange` | `callback?` | 展开状态变化时触发 |
| `open` | `boolean?` | 展开状态（受控）；缺省时组件自己维护 |
| `placeholder` | `string?` | 未选中时的提示文案；缺省取 messages.placeholder |
| `secondStep` | `number = 1` | 秒列步进 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 触发区高度与字号 |
| `status` | `'error' \| 'warning'?` | 校验状态，只影响触发区描边 |
| `style` | `style?` | 内联样式，作用在 root |
| `value` | `string \| null?` | 当前时间，`HH:mm:ss`；清空态传 null。缺省时组件自己维护 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `closed` | `data-state=closed` |
| `disabled` | `data-disabled` |
| `open` | `data-state=open` |
| `placeholder` | `data-placeholder` |
| `selected` | `data-selected` |

### keyboard

- closed: Enter / Space / ArrowDown / ArrowUp open the panel
- Escape closes the panel and returns focus to the trigger
- Enter on the trigger confirms the pending time and closes the panel
- each column option is a button; Enter / Space selects it, which updates the pending value only
- focus moving out of the root closes the panel

### messages

- `time-picker.clearAria` → 清除时间
- `time-picker.confirm` → 确定
- `time-picker.hourUnit` → 时
- `time-picker.minuteUnit` → 分
- `time-picker.now` → 此刻
- `time-picker.panelAria` → 选择时间
- `time-picker.placeholder` → 请选择时间
- `time-picker.secondUnit` → 秒

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 值的形态 | `HH:mm:ss` 字符串；清空态 null（两版一致，不改） | §4.4：两版一致的不动。改成 Date 或对象会破坏存量调用方，也会把时区问题引入一个本来没有日期的组件。 | 否 |
| 解析的严格性 | 在 core 里实现严格解析，不引入 dayjs（**行为澄清**） | 上游用 `dayjs(..., formats, true)` 严格解析，拒绝 24:00 / 09:60 这类越界值。为这一个用法给四个包各加 dayjs 不值得；core 的正则同时校验字段范围。接受 1–2 位字段、秒可省略，与存量宽松度一致。 | 否 |
| format 的 token 展开 | 复用 Time 组件的 `formatTime`（同一套 token 表） | 同一个 `format` 在 Time 与 TimePicker 里必须输出同一串，否则两个组件的格式说明会互相矛盾。`[literal]` 转义、12 小时制与 AM/PM 都已在那份实现里。 | 否 |
| 秒列的开关 | `format` 含未转义的 `ss` 时显示秒列，否则两列 | 与存量的 `hasSeconds` 一致：`[ss]` 是字面量不算，单个 `s` 只影响格式串不影响列数。两列面板宽度收窄，因此这同时决定了 `data-columns` 与面板宽度。 | 否 |
| 面板方向 | core 的 `computeTimePanelPlacement`；四框架输出 data-side / data-align | 「下方放不下就向上」「右侧放不下就右对齐」是纯算术。与 Select 的`computeDropdownGeometry` 分开：那个下拉与触发区同宽、恒贴左；这个面板固定宽度、可能右对齐。 | 否 |
| 状态表达 | data-state / data-disabled / data-placeholder / data-selected（**breaking**） | §5.3：布尔与列表选中状态一律 data-*。存量的 `trigger-open`、`optionSelected` 是第二套类名。`size`、`status` 与「两列 / 三列」是 props 直接派生的静态变体，仍用修饰符（§5.2）：`--small\|--middle\|--large`、`--error\|--warning`、`--two-columns`。 | **是** |
| 文案的来源 | 「此刻 / 确定 / 清除时间」与三个列标题移入 messages（**breaking** 于 aria-label） | §6.6：组件内不出现硬编码 UI 文案。存量把「清除时间」「选择时间」写死在 JSX 里，列标题「时 / 分 / 秒」也是。 | **是** |
| aria 属性命名 | 存量 `'aria-label'` / `'aria-labelledby'` 改为 ariaLabel / ariaLabelledby（**breaking**） | 与 Tabs / Avatar / Select 同一处理：带连字符的 prop 在 Vue / Svelte 模板里无法与原生属性区分。 | **是** |
| 受控展开状态 | 保留 `open` + `onOpenChange`，Vue 额外提供 `v-model:open` | §4.4 规则 1（行为取并集）：React 有受控展开，Vue 没有。补齐到四框架，Vue 的 v-model 作为额外语法糖（与 Tabs / Pagination / Drawer 一致）。 | 否 |
| 入场 / 退场动画 | 只有入场（CSS keyframes）；关闭时直接卸载，不做退场 | 退场需要「关闭后仍渲染 + 200ms 定时器 + 二次渲染」，四框架各写一遍是偏移高风险点，而 Modal 与 Select 在仓里已经确立了「直接卸载 + keyframes 入场」的先例。与存量的差别只是少了 200ms 淡出，交互语义不变。 | 否 |
| 提交时机 | 点击列项只改待选值，点「确定」或按 Enter 才触发 onChange | 与存量一致：触发区在展开时显示待选值，让用户先看效果。若每次点击都提交，受控用法下外部会收到一串中间值。 | 否 |

## title（L0）

### parts

| part | 类名 |
| --- | --- |
| `layer` | `animal-title__layer` |
| `layerFront` | `animal-title__layer-front` |
| `ribbon` | `animal-title__ribbon` |
| `ribbonBack` | `animal-title__ribbon-back` |
| `ribbonFold` | `animal-title__ribbon-fold` |
| `ribbonFront` | `animal-title__ribbon-front` |
| `ribbonText` | `animal-title__ribbon-text` |
| `root` | `animal-title` |
| `tab` | `animal-title__tab` |
| `tabText` | `animal-title__tab-text` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `children` | `node` | 标题文字 |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `color` | `'default' \| 'app-pink' \| 'purple' \| 'app-blue' \| 'app-yellow' \| 'app-orange' \| 'app-teal' \| 'app-green' \| 'app-red' \| 'lime-green' \| 'yellow-green' \| 'brown' \| 'warm-peach-pink' = 'default'` | 配色，与 Card 同名色板 |
| `size` | `'small' \| 'middle' \| 'large' = 'middle'` | 尺寸 |
| `style` | `style?` | 内联样式 |
| `variant` | `'ribbon' \| 'layer' \| 'tab' = 'ribbon'` | 视觉变体：ribbon 飘带（默认）/ layer 双层纸 / tab 折角便签 |

### state

_无状态属性_

### keyboard

- Title 不可聚焦，不参与 Tab 顺序

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 颜色类名的写法 | 统一为 `animal-title--color-<name>`，落在内层 part 上（**breaking**） | Vue 存量是 `animal-title__color--<name>`，既不符合 BEM 的修饰符语法（`--` 前不该再嵌 `__`），也无法被契约校验接受。改为 `--color-<name>` 与 Badge 的 `animal-badge--color-app-red` 一致。这是迁移期的一次改名，尚未发布，对使用方无影响。 | **是** |
| 尺寸的表达 | `animal-title--<size>` 修饰符 + 样式里的 font-size，不用内联样式 | 两版都用内联 `font-size`（14/20/28px）。§5.7 禁止内联样式承载可变状态，字号属于尺寸修饰符而非动态几何。改为类名后使用方也能覆盖，且 SSR 输出稳定。 | 否 |
| color=default 的含义 | 不加颜色类名，保留样式里的内置绿色（`--rf: #27d039`） | 两版一致：default 不是「无色」，而是内置的绿色飘带。它之所以不叫 green，是因为 app-green 是另一套较浅的色板值，两者不能合并。 | 否 |
| 装饰层是否参与无障碍 | ribbon 的 back / fold / front 全部 aria-hidden，只有文本节点可读 | 装饰层是纯视觉元素，重复朗读会打断标题语义。两版已如此，契约只是把它固化成断言。 | 否 |

## tooltip（L2）

### parts

| part | 类名 |
| --- | --- |
| `bubble` | `animal-tooltip__bubble` |
| `content` | `animal-tooltip__content` |
| `islandBody` | `animal-tooltip__island-body` |
| `islandContent` | `animal-tooltip__island-content` |
| `islandSvg` | `animal-tooltip__island-svg` |
| `root` | `animal-tooltip` |
| `trigger` | `animal-tooltip__trigger` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `bordered` | `boolean = true` | 是否带边框；island 开启后描边贴合有机轮廓 |
| `children` | `node` | 触发元素；组件在它外面包一层 trigger 节点挂事件与 aria-describedby |
| `className` | `string?` | 使用方类名，追加在内置类名之后 |
| `placement` | `'top' \| 'top-start' \| 'top-end' \| 'bottom' \| 'bottom-start' \| 'bottom-end' \| 'left' \| 'left-start' \| 'left-end' \| 'right' \| 'right-start' \| 'right-end' = 'top'` | 气泡相对触发元素的位置，复合值（如 top-start）用连字符 |
| `style` | `style?` | 内联样式 |
| `title` | `node` | 提示内容；换行用 \n 或 <br>，由 CSS 的 pre-line 保留 |
| `trigger` | `'hover' \| 'focus' \| 'click' = 'hover'` | 触发方式；hover / focus 有 100ms 延迟隐藏，click 为切换 |
| `variant` | `'default' \| 'island' = 'default'` | default 标准矩形；island 为海岛主题有机气泡，走 SVG clip-path |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `closed` | `data-state=closed` |
| `open` | `data-state=open` |

### keyboard

- Tooltip 自身不可聚焦；trigger="focus" 时不拦截任何按键
- trigger="hover" 时键盘聚焦触发元素不会显示气泡
- trigger="click" 时 Enter / Space 触发原生 click，与鼠标点击等价

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 子元素的注入方式 | 所有框架统一在触发元素外包一层 trigger span，不向子元素注入属性（**breaking**） | React 用 cloneElement 把事件与 aria-describedby 注入子元素，Vue 与 Svelte 做不到 —— Svelte 的 snippet 是不透明的渲染函数，拿不到可修改的 props。四框架 DOM 必须一致，因此统一包一层 span，事件与 aria-describedby 挂在 span 上。代价是多一层 DOM，且 React 侧不再保留子元素自身的 onMouseEnter 合并（§6.7 的事件合并规则只对透传到根节点的属性生效）。 | **是** |
| 可见性的表达 | bubble 上 data-state=open / closed，不再拼 visible 类名（**breaking**） | §5.3 / §5.7：随交互翻转的布尔状态一律 data-*。存量用 styles.visible 拼接第二个类名，四份实现各自命名会立刻漂移。 | **是** |
| 定位的归属 | placement 只决定修饰符类名，由 CSS 负责偏移；不做测量与碰撞翻转 | 存量两版都没有碰撞检测，位置是纯 CSS。加测量会引入 ResizeObserver、滚动监听与SSR 首帧不确定性，收益只在边缘场景。若后续需要，作为独立能力加在 core，而不是让四份实现各写一遍。 | 否 |
| 箭头与尾部 | 用 CSS 伪元素绘制，不产出 arrow / tail 节点 | default 变体的箭头是旋转 45° 的方块，island 变体是菱形或圆点，全部只依赖背景色与边框，不需要 DOM 节点。与 Rate 的 splash 同一判断：契约里声明一个没有实现需要的 part，只会让四份实现各加一个装饰 span。 | 否 |
| island 变体的 clip-path id | 每个实例用框架原生 id API（useId / createUniqueId / $props.id）生成 | clipPath 的 id 必须唯一，否则同页多个 Tooltip 会互相引用到第一个定义。§5.8 禁止 Math.random()（Vue 存量正是这么写的），改用各框架原生机制，SSR 与客户端一致。 | 否 |
| title 的类型 | 保留 node，不收缩为 string | §4.4 规则 1：行为取并集。React 存量接受 ReactNode，Vue 只接受 string + 插槽。四框架统一为 node（Svelte 用 Snippet，Vue 用 slot），内容能力以更完整的一侧为准。 | 否 |

## typewriter（L1）

### parts

_无 DOM part（headless 组件）_

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `autoPlay` | `boolean = true` | 是否自动播放，默认 true；false 时直接显示全部 |
| `children` | `node` | 逐字显示的内容，保留原有元素结构 / 换行 / 样式 |
| `onDone` | `callback?` | 播放完成后触发一次 |
| `speed` | `number = 90` | 每字间隔 (ms)，默认 90 |
| `trigger` | `unknown` | 外部触发重新播放，值变化即重启 |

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

## upload（L2）

### parts

| part | 类名 |
| --- | --- |
| `actions` | `animal-upload__actions` |
| `drag` | `animal-upload__drag` |
| `empty` | `animal-upload__empty` |
| `info` | `animal-upload__info` |
| `input` | `animal-upload__input` |
| `item` | `animal-upload__item` |
| `list` | `animal-upload__list` |
| `name` | `animal-upload__name` |
| `percent` | `animal-upload__percent` |
| `preview` | `animal-upload__preview` |
| `progress` | `animal-upload__progress` |
| `progressBar` | `animal-upload__progress-bar` |
| `remove` | `animal-upload__remove` |
| `root` | `animal-upload` |
| `size` | `animal-upload__size` |
| `status` | `animal-upload__status` |
| `thumb` | `animal-upload__thumb` |
| `tip` | `animal-upload__tip` |
| `trigger` | `animal-upload__trigger` |

### props

| prop | 类型 | 说明 |
| --- | --- | --- |
| `accept` | `string?` | 接受的文件类型，如 `image/*` 或 `.pdf,.png`；拖拽进入的文件也按它过滤 |
| `action` | `string \| callback?` | 上传地址，或 (file) => 地址；提供时用 XHR 真实上传 |
| `ariaLabel` | `string?` | 无可见说明时的无障碍名 |
| `beforeUpload` | `callback?` | 上传前钩子：返回 false 跳过，返回 File 则改为上传它，可返回 Promise |
| `className` | `string?` | 使用方类名，追加在 root 类名之后 |
| `customRequest` | `callback?` | 自定义上传实现，优先级高于 action |
| `data` | `Record<string, unknown> \| callback?` | 随文件提交的附加字段，或 (file) => 字段 |
| `defaultFileList` | `UploadFile[] = []` | 非受控的初始列表 |
| `directory` | `boolean = false` | 按目录选择（透传 webkitdirectory） |
| `disabled` | `boolean = false` | 禁用选择、拖拽与删除 |
| `drag` | `boolean = false` | 开启拖拽上传区域 |
| `fileList` | `UploadFile[]?` | 文件列表（受控）；传入后列表完全由外部驱动 |
| `headers` | `Record<string, string>?` | 请求头 |
| `listType` | `'text' \| 'picture' \| 'picture-card' = 'text'` | 列表形态：text 文件行 / picture 带行内缩略图 / picture-card 图片卡片 |
| `maxCount` | `number?` | 数量上限：1 表示新文件替换旧的；大于 1 保留最早的 N 个，超出的丢弃；0 或不传不限 |
| `messages` | `DeepPartial<Messages.upload>?` | 文案覆盖（§6.6 三层合并的第一层） |
| `method` | `'POST' \| 'PUT' \| 'PATCH' = 'POST'` | 请求方法 |
| `multiple` | `boolean = false` | 允许多选 |
| `name` | `string = 'file'` | 文件字段名 |
| `onChange` | `callback?` | 列表变化回调：新增 / 进度 / 完成 / 删除都会触发 |
| `onExceed` | `callback?` | 选中的文件超出 maxCount 被丢弃时触发（maxCount=1 的替换不触发） |
| `onPreview` | `callback?` | 点击预览图标时触发 |
| `onRemove` | `callback?` | 删除前钩子；返回 false 阻止删除 |
| `progress` | `false \| { type?: 'bar' \| 'background' } = false` | 进度展示：false 只显示百分比文字，对象可切条形或背景填充 |
| `showUploadList` | `boolean \| { showPreviewIcon?: boolean; showRemoveIcon?: boolean } = true` | 是否显示列表，或用对象分别关掉预览 / 删除图标 |
| `style` | `style?` | 内联样式，作用在 root |
| `tip` | `node` | 触发区下方的提示文字 |
| `withCredentials` | `boolean = false` | XHR 是否携带跨域凭证 |

### state

| 状态 | DOM 表达 |
| --- | --- |
| `disabled` | `data-disabled` |
| `done` | `data-status=done` |
| `dragging` | `data-dragging` |
| `error` | `data-status=error` |
| `uploading` | `data-status=uploading` |

### keyboard

- 触发区是原生 button（或 label 包住的 input）：Enter 与 Space 打开文件选择
- 列表项的删除与预览图标都是原生 button：Enter 与 Space 激活
- 拖拽区域不额外拦截键盘：与触发区共用同一个按钮

### messages

- `upload.done` → 已完成
- `upload.dragHint` → 或点击选择
- `upload.dragTitle` → 拖拽文件到这里
- `upload.failed` → 上传失败
- `upload.previewAria` → 预览文件
- `upload.removeAria` → 删除文件
- `upload.uploadAria` → 上传文件
- `upload.uploading` → 上传中

### 裁决记录

| 主题 | 结论 | 依据 | breaking |
| --- | --- | --- | --- |
| 准入判断与 XHR 的归属 | `resolveUploadAdmission` / `matchUploadAccept` / `startXhrUpload` 全部放 `@animal-island/core` 的 `upload.ts` | maxCount 有三种语义、accept 有三条匹配规则、XHR 有进度与错误收敛 —— 这些都是「同一批文件在四个框架里必须得到同一个结果」的判断。XHR 通过 `globalThis` 取，取不到就返回 null（SSR 或测试环境），core 本身仍然不假设有 DOM。 | 否 |
| beforeUpload 的返回语义 | false 跳过、File 替换上传对象、Promise 版本同样支持 | §4.4 规则 1：两版都支持同步与异步，行为取并集。返回值是 File 时用它上传，但列表里的 `originFileObj` 仍记录用户选中的原始文件 —— 压缩后再传是常见用法，两者都要能拿到。 | 否 |
| 内置大图预览 | **本轮不实现**内置预览弹层，`onPreview` 照常回调（**breaking**） | 母版在未传 onPreview 时自带一个带焦点陷阱的预览弹层。它与 Modal 的职责重叠，而 Modal 已经可用。本轮只回调，由使用方决定怎么展示；这样 Upload 不必再复制一份 portal + 焦点管理。 | **是** |
| 模拟进度 | 没有 customRequest 与 action 时用定时器模拟进度，走到 100% 置 done | 与母版一致：示例与本地开发需要「点一下就能看到完成」的路径。定时器在组件包内部，不进 core —— 它是展示行为，不参与跨框架一致性。 | 否 |
| 状态表达 | item 的 `data-status=uploading\|done\|error`；root 的 `data-dragging` / `data-disabled`（**breaking**） | §5.3：状态一律 data-*。存量的 `itemUploading` / `dragOver` 是第二套类名。`listType` 是 props 直接派生的静态变体，仍用修饰符（§5.2）。 | **是** |
| aria 属性命名 | 存量 `'aria-label'` 改为 ariaLabel（**breaking**） | 与 Tabs / Avatar / Select / TimePicker / DatePicker / Calendar 同一处理。 | **是** |
| 文案的来源 | 无障碍名、拖拽标题、状态文字全部进 messages（**breaking**） | §6.6：组件内不出现硬编码 UI 文案。存量把「上传文件」「删除」「上传中」写在实现里。 | **是** |
| ObjectURL 的生命周期 | 组件在删除与卸载时释放自己创建的 ObjectURL；受控模式下 diff 列表补做清理 | 不释放会让被删图片的 blob 一直留在内存里。受控模式下外部直接移除列表项时，组件感知不到「这次移除」，只能靠 diff 上一轮的 uid 集合补做清理。 | 否 |
| 文件大小的位置 | 独立放在行尾，不塞进 info 与文件名竖排 | 母版如此。大小是「扫一眼做判断」的次要信息，与文件名竖排会让每行变高、也让长文件名的截断宽度变窄。放在行尾与状态图标、操作按钮一起构成右对齐的一列。 | 否 |
| 图标来源 | 完成 / 预览 / 删除用图标包的 CheckIcon / EyeIcon / CloseIcon | 四个包都已声明 `*-icons` 为 peer，Button / Avatar / NoData 等 6 个组件已在用，不新增依赖。CheckIcon 本身就是绿底白勾的圆形徽章，正好是「上传完成」该有的视觉；内联重画一个只会有细节差异。 | 否 |
| 预览图标的显示条件 | 只有图片（MIME 是 image/*，或扩展名是常见图片）且有可预览地址时才显示 | 母版如此。`thumbUrl` 优先于 `url`：前者是本地上传生成的 ObjectURL，后者是服务端地址，缩略图应该用前者。 | 否 |
