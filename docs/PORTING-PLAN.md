# 多框架移植方案：React 19 / Vue 3 / Solid 2 / Svelte 5

> 状态：方案定稿（v2），实施中（L0 13/13、L1 20/20 已完成，L2 10/11 已完成，剩余 Chart；进度见 IMPLEMENTATION-LOG）
> 
> 定稿日期：2026-11-28
> 
> 修订：v2 吸收四份外部评审建议，采纳与否决清单见附录 C
> 
> 上游：`animal-island-ui`（React 4.0.1）、`animal-island-vue`（Vue 2.0.0）
> 
> 参考：`ark` + `zag` + `park-ui`、`ui-sdk`
> 
> 图标：已完成（`packages/icons/*`），本方案沿用其构建与发布模式

本文记录的是**决策与依据**，不是 API 手册。文中的规模数据取自本仓源码的
`wc -l` / `grep -c` 统计，口径在各节注明；凡是推断而非实测的，会写明"待验证"。

---

## 0. 决策摘要

| # | 决策 | 结论 |
| --- | --- | --- |
| 1 | 行为层组织 | **混合分层**：L0/L1 四框架手写，L2（11 个重交互组件）抽 `@animal-island/core` |
| 2 | 样式交付 | **全量 CSS + 按组件分片 + Less 源**，一份源三种产物 |
| 3 | 命名契约 | 沿用 `animal-` 前缀 + BEM，状态统一收敛到 `data-*` |
| 4 | 首期范围 | **3 个试点打通全链路**：Button（L0）、Collapse（L1）、Modal（L2） |
| 5 | 文案层 | **独立数据包 + 组件包内联 + 三层覆盖**，与 styles 同为单一来源、不同交付模型（§6.6） |
| 6 | 框架下限 | React `>=19`、Vue `>=3.5`、Svelte `>=5.33`、Solid `^2.0.0`（§7.1） |
| 7 | 包与依赖 | 保留包名、开放 `./*` 子路径、图标包走 peer（§4.1） |
| 8 | 发布与范围 | 四包统一 `1.0.0`、文档中文优先、深色主题列后续（§9 / §1） |

由此派生的四条不可协商的约束：

1. 组件包对样式包**零依赖**：不 `import` CSS、不写默认样式、不带字体与插画；
   只输出契约里的类名与 `data-*`。样式装不装、装哪几片、覆盖成什么样，由使用方决定。
2. 四框架的 DOM 契约**逐字一致**，由同一套 Playwright spec 在四份 fixture 上跑通来保证。
3. 类名与 `data-*` 一旦在 P0 冻结就是公共 API，改它们等于发布 breaking change。
4. 文案默认值**不可缺席**：组件包依赖 `@animal-island/messages` 并在构建期内联默认中文表，
   使用方无需单独安装；覆盖只走 prop / `LocaleProvider`，不走“装不装语言包”。

---

## 1. 目标与非目标

### 目标

- 一套样式服务四个框架包，样式可独立安装、按需分片、可被普通 CSS 覆盖。
- 四个框架包 API 语义一致：同名 prop、同义事件、同样的受控/非受控行为。
- 保留现有两版的视觉与交互，不做设计改版。
- 每个组件都有可执行的契约（DOM 结构要点 + 类名 + `data-*` + 键盘行为）。

### 非目标

- 不引入 CSS-in-JS、不引入 Panda/Tailwind 等编译期样式方案。
- 不把四个框架塞进一个包（peer 冲突、tree-shaking 失效）。
- 不引入 zag 作为行为层（理由见 §2.3）。
- 不做"运行时换肤引擎"，主题就是 CSS 变量。
- 不做 Web Components 单一实现再包四层（理由见 §2.5）。
- 本轮不做 RTL：现状无 `dir` 支持、样式大量写死 `left`/`right`，作为后续独立议题。
- 不引入 asChild / 多态渲染：现有 API 面没有这个需求，只统一属性合并顺序（§6.7）。
- 本轮不做深色主题（D7）：48 个 token 已全部变量化，加主题是纯 CSS 增量，列在 P4 之后。

---

## 2. 参考实现分析

### 2.1 ark-ui + zag + park-ui：共享状态机，组件各写四遍

分层事实（版本取自仓内 `package.json`：`@ark-ui/*` 5.40.1，`@zag-js/*` 1.49.0）：

- **行为**在 `@zag-js/*`：每组件一个 `machine`，`connect(service, normalizeProps)`
  产出纯 DOM 语义的 props（`role` / `aria-*` / `data-*`）；
  `@zag-js/{react,vue,solid,svelte}` 负责把事件名规范化成各框架写法。
- **组件**在 `@ark-ui/{react,vue,solid,svelte}`，四个包**互不共享组件代码**。
  以 Avatar 为例，React 侧是 `avatar-root.tsx` + `avatar-fallback.tsx` + `use-avatar.ts`，
  Vue 侧是 `avatar-root.vue` + `avatar-fallback.vue` + `use-avatar.ts`，各写各的；
  只有 `useAvatar` 那 20 来行结构相同。
- **两个值得抄的设计**：
  - `RootProvider`：外部可以持有并传入 `api`，把行为提到组件树之外
    （我们做 `Select` 的命令式开合、`Modal` 的外部触发时需要同样的能力）。
  - `EnvironmentProvider` / `LocaleProvider`：`getRootNode`、`dir`、`locale` 由上层注入，
    组件不直接摸 `document`。这对 SSR 与浮层容器至关重要。
- **样式的接入点是 anatomy**：每个 part 带 `data-scope="avatar" data-part="fallback"`
  （`zag/packages/anatomy/src/create-anatomy.ts`）。样式只认这两个属性，与框架无关。
- **park-ui 不是独立样式包**：它用 Panda 的 slot recipe 按 `anatomy.keys()` 生成类名，
  `createStyleContext` 逐 part 注入；recipe 在构建期编译进**用户项目的** `styled-system`。
  属于"复制源码 + 编译期样式"，与我们要的"独立可覆盖 CSS"是相反模型。

### 2.2 ui-sdk：共享行为核，组件是薄适配

- `@ui-sdk/core` 是自研框架无关层：`definePrimitive({ name, options, state, sync, api, slots })`，
  slot 只描述 `attrs(state)` / `present(state)` / 事件处理，输出字符串化的 `Attrs`，不碰 vdom。
- 每个框架一个**通用适配器**：React `use-primitive.tsx` 1291 行、Vue `create-parts.ts` 574 行，
  负责属性名映射（`class→className`、`for→htmlFor`）、事件映射（`input→onChange`）、
  订阅与重渲染、ref、SSR。业务文件因此极薄（`react/src/tabs.tsx` 约 80 行）。
- 样式同样为零：只给 `data-slot`，一个类名都不产。
- 一致性靠测试矩阵：`tests/specs/*.spec.ts` 一套 spec，Playwright 按
  `react / vue / solid / svelte / web` 多个 project 各跑一遍，另有
  `a11y / sr / rtl / ssr / render` 分档（见 `ui-sdk/tests/README.md`）。

### 2.3 两条路线的取舍，以及为什么不用 zag

两者真正的共同点只有一条：**行为与样式之间的界面是一份稳定的 DOM 契约**
（类名 + `data-*` + CSS 变量）。差别在行为共享的粒度：

| 维度 | ark 路线 | ui-sdk 路线 |
| --- | --- | --- |
| 行为写几遍 | 1（zag） | 1（core） |
| 组件写几遍 | 4 | 4（但每份很薄） |
| 一次性成本 | 低（用现成机器） | 高（自研 core + 通用适配器） |
| API 自由度 | 被 zag 的 props/DOM 约束 | 完全自定 |
| 依赖 | 重（数十个 `@zag-js/*`） | 零 |
| 适用前提 | 组件以"标准交互"为主 | 组件以"自有语义 + 视觉重"为主 |

animal-island 属于后者：43 个组件里一半是纯展示，重组件（Upload 2181 行、
Form 1753 行、Chart 1765 行 canvas、Calendar 1391 行）都有强自有语义，
zag 的机器接上去只能改 API 迁就它，收益为负。**因此引入 zag 是否决项。**

但 ark 的两个机制要抄：`RootProvider`（行为外置）与 `EnvironmentProvider`（环境注入）；
ui-sdk 的测试矩阵要抄，这是唯一可靠的一致性手段。

### 2.4 结论

1. 契约（DOM + `data-*` + CSS 变量）是跨框架唯一接口，必须先定。
2. 行为共享程度由组件复杂度决定，不做全量 core（抽象税会吃掉收益）。
3. 一致性用"一套 spec × 四份 fixture"锁死，不靠人工纪律。

### 2.5 两条被提及但不采纳的路线

- **代码生成**：ui-sdk 常被转述为"一套 schema 生成四个框架"，但源码里 `definePrimitive` 是运行时
  描述，`createParts` 是运行时适配（React 适配器 1291 行），没有 codegen 步骤。
  我们采纳它的运行时行为核，不采纳生成：生成物难以按各框架惯用法微调，出问题时调试路径断在
  生成结果里。只有"契约 → 文档表 / 测试白名单 / 类型"这三处用生成。
- **Web Components**：一次实现、四框架包壳。不采纳，原因是它与本方案的核心诉求正面冲突：
  Shadow DOM 会挡住"一份 CSS 按类名覆盖"；React 侧事件与 ref 有历史坑；
  四框架的 idiomatic API 无法同时成立。ui-sdk 的 `@ui-sdk/web` 是独立产物，
  并不是它四框架包的实现基础。

---

## 3. 现状盘点

### 3.1 规模（实测）

- 组件：React 43 个目录，Vue 42 个（Vue 缺 `Scrollbar`，其余一一对应）。
- 代码（均不含测试）：React 11170 行 tsx + 8944 行 Less；
  Vue 9690 行 SFC 逻辑（已剔除样式块）+ 3442 行独立 `.ts`，样式块约 8460 行。
- 测试：React 43 个测试文件、10727 行；Vue 42 个测试文件。
- 口径说明：`*.vue` 的样式块必须按“行首 `<style>` 标签”剔除。注释里出现的 `<style>` 字样
  会误触标记并吞掉后续所有行（本轮复核踩过：Calendar 因此少算 600 余行）。
  同理，`cat components/*/*.tsx` 会把 `*.test.tsx` 一起算进去（21897 与 11170 的差就是测试）。
- 设计 token：48 个 `--animal-*` CSS 变量，由 `styles/themes/default.less`
  把 Less 变量映射而来。

### 3.2 样式两套，且互不兼容

- React：CSS Modules，`generateScopedName: 'animal-[local]-[hash:base64:5]'`。
  类名不可预测，**使用方无法覆盖**，测试也绑在哈希上。
- Vue：`<style lang="less" scoped>` + BEM，类名可读（`animal-btn--primary`），
  但前缀混用（`animal-*` 与 `island-form*` 并存），状态表达有的用 `is-*`、
  有的用 `data-*`，没有统一。
- 唯一的"全局类名 + CSS 变量"先例是 `components/Cursor/cursor.css`
  （`.animal-cursor` + `--animal-cursor-img`），这正是我们要推广的形态。

### 3.3 资源体积是硬约束

`animal-island-ui/src/assets` 共 7.2 MB：

- `fonts/` 3.5 MB，其中 3 个中文 Noto Sans SC 各 1.1–1.2 MB；
- `image/` 3.8 MB，34 个手绘场景 SVG，最大的 `20-rabbit-moon.svg` 288 KB。

**结论：样式包不能打包字体和插画**，否则它就是一个 7 MB 的依赖。
资源必须走"可选包 / CSS 变量注入"，见 §5.6。

### 3.4 两版行为已经漂移

同名组件的 props 与默认值出现实质差异（详见附录 B）。典型：

- `Modal.variant`：两版**实现**都默认 `game`，但 React 的 JSDoc 注释写成了“默认 default”——
  这是注释错误，不是行为差异（早期盘点曾据此误判，已订正）。
- `Select`：React 有 `variant`（game 侧边弹出）、`onSearch`、`onClear`；
  Vue 只有 `modelValue` + 事件，没有 `variant`。
- `Upload`：React 有 `progress`、`onPreview`、`children`；Vue 用插槽与事件替代。
- `Tabs`：Vue 有 `modelValue`（v-model），React 只有 `activeKey`。

**两版是交叉关系，不是“React 超集 + Vue 子集”。** 按组件源码行数（剔除测试与样式）比较：
React 明显更多的是 `Upload`（1032 vs 918）、`Countdown`（318 vs 231）、`Select`（441 vs 415）、
`Tooltip`（183 vs 160）；Vue 明显更多的是 `Form`（459 vs 1294）、`Chart`（1401 vs 1930）、
`Calendar`（708 vs 861）、`Table`（190 vs 281）、`Avatar`（206 vs 286）。
Vue 的 `Form/useForm.ts`、`Form/validators.ts`、`Chart/geometry.ts` 这种“行为拆成独立模块”的组织，
恰好就是我们要的 core 形态，可以直接吸收。

这决定了移植前必须先做一次**语义裁决**，而且不能选一个整体基准（规则见 §4.4）。
43 个组件要逐条裁决，否则“以谁为准”会在每个组件上重问一次。

---

## 4. 目标架构

### 4.1 包与依赖方向

```
packages/
  styles/            @animal-island/styles      纯 CSS/Less，零 JS 运行时依赖
  messages/          @animal-island/messages    纯数据：默认文案 + 类型 + merge，零依赖
  core/              @animal-island/core        可选，仅 L2 组件使用，零 DOM 依赖
  react/             @animal-island/react       peer: react
  vue/               @animal-island/vue         peer: vue
  solid/             @animal-island/solid       peer: solid-js（已有空壳）
  svelte/            @animal-island/svelte      peer: svelte
  icons/{react,vue,solid,svelte}                已完成
apps/
  docs/              四框架文档与示例
  playground/        交互调试
tests/
  fixtures/{react,vue,solid,svelte}
  specs/             跨框架契约测试
  visual/            截图基线
tools/
  contracts/         契约声明 → 文档表 / 测试白名单 / 类型 / messages 默认表
```

依赖方向是单向的：

```
react|vue|solid|svelte  ──可选────▶  core
          │
          ├──必选──────────▶  messages  （构建期内联，使用方无需安装）
          │
          └──无依赖────────▶  styles    ◀──(仅使用方 import)── 应用
```

组件包 **不** 在 `dependencies` 里写 `@animal-island/styles`，也不写 `sideEffects: ["*.css"]`。
样式由使用方按需引入；文档站与 playground 自己引入。
`messages` 相反：它是 `dependencies`，因为它携带默认文案，`dependencies` 缺席 = 界面残缺。

**包名、导出与图标依赖（D3/D5）**

- 四个组件包沿用 `@animal-island/{react,vue,solid,svelte}`，与图标包的 `*-icons` 区分。
- `exports` 同时提供单入口与子路径：`"."` → `dist/index.js`，`"./*"` → `dist/<component>/index.js`。
  构建沿用 `preserveModules`（现有 React 库已这么做），因此 `dist` 的目录结构就是公共 API，
  改目录名等于 breaking。
- 图标包（`@animal-island/<framework>-icons`）作为 **peer**，不写进 `dependencies`，构建时 `external`。
  理由：图标独立演进（已到 1.17），组件只用到少数图标（React 版 18 个文件引用），
  peer + external 不会重复打包，也不锁死版本。漏装会在构建期报错，不是静默失败。
  这一点与旧库相反：`animal-island-ui` 把 `naive-icons` 写在 `dependencies` 并内联进 dist。

### 4.2 各包职责

- `styles`：token、reset、43 个组件的样式、字体与插画的可选入口。无 JS。
- `messages`：默认中文文案表 + `Messages` 类型 + `mergeMessages`。纯数据，无副作用，
  **不含骨架屏/演示文案**，也不做格式化。未来语言包作为它的子路径或同 scope 的可选包发布。
- `core`：受控/非受控解析、键盘与焦点管理、aria 计算、浮层定位、滚动锁、
  日历数学、上传队列状态机。**不含** DOM 结构、类名、样式、框架绑定。
- `react|vue|solid|svelte`：组件实现。输出契约规定的 DOM、类名、`data-*`；
  按框架惯用法暴露 props/事件；不写样式；文案一律取自 `messages`。
- `tests`：契约测试与跨框架矩阵。

### 4.3 契约文件

`tools/contracts/contracts/<component>.ts`，每个组件一份，形如：

```ts
export const collapse = defineContract({
  name: 'collapse',
  level: 'L1',
  parts: { root: 'animal-collapse', header: 'animal-collapse__header', content: 'animal-collapse__content' },
  state: { open: ['data-state=open', 'data-state=closed'] },
  props: { open: 'boolean?', defaultOpen: 'boolean?', accordion: 'boolean?', onChange: 'callback?' },
  messages: { expand: '展开', collapse: '收起' },
  keyboard: ['Enter/Space on header toggles', 'Tab moves between headers'],
  structure: { root: ['header', 'content'], order: 'header before content' },
})
```

它同时喂给四处：文档表、Playwright 断言白名单、各框架 `Props` 类型，
以及 `packages/messages/src/zh-CN.ts` 的默认文案表（生成物，不手改）。
后两者保证“契约里声明的键”与“实际存在的默认值”不会漂移。
L0 组件可像 `build-icons` 那样由契约生成骨架（生成器 + 手写少数组件，这个模式仓库里已验证过）。

### 4.4 API 裁决规则

两版功能是**交叉关系**（§3.4），不存在“整体基准”。每个组件的 API 按以下四条裁决，
结果写进契约文件：

1. **行为取并集**：两版都有的能力都保留，缺的一方补齐；Vue 独有的能力反向吸收。
2. **props 取最小充分集**：能被现有 prop 语义表达的，不新增开关。
   例：`Modal` 的 `showFooter` 并入 `footer`（不传 = 默认按钮，`null` = 不渲染，
   两版实现已确认这层语义）。
3. **命名冲突以 React 为准**：React 是母版（CHANGELOG 到 4.0.1，Vue 是 2.0.0），
   存量用户也更多；Vue 的 `v-model` 属于额外语法糖，不算命名冲突。
4. **默认值冲突逐条按设计稿定**，并在 CHANGELOG 标记 breaking；两版一致的不动。

裁决记录只写一处：契约文件的 `decision` 字段（差异项、依据、是否 breaking），
不散落在 PR 描述或聊天记录里。

---

## 5. 样式层规范

### 5.1 产物与 exports

```
dist/
  animal.css              全量：tokens + 全部组件（不含 reset、字体、插画）
  animal.min.css
  animal-full.css         可选的一体化入口：reset + tokens + 全部组件
  reset.css               独立入口，使用方自行决定要不要
  tokens.css
  components/button.css   分片，按组件
  components/modal.css
  ...
fonts.css                 可选：@font-face 声明（指向 dist/fonts 或外部 URL）
less/                     源：tokens.less + components/*.less
```

reset 默认**不**包含在 `animal.css` 里：组件库的 `animal.css` 一旦带全局 reset，
引入它就会改写宿主的 `h1`/`p`/`ul` 边距与盒模型，这种副作用不能隐形发生。
需要一体化入口的使用方引 `animal-full.css`。

```json
{
  "name": "@animal-island/styles",
  "exports": {
    "./animal.css": "./dist/animal.css",
    "./reset.css": "./dist/reset.css",
    "./tokens.css": "./dist/tokens.css",
    "./fonts.css": "./dist/fonts.css",
    "./components/*.css": "./dist/components/*.css",
    "./less/*": "./less/*",
    "./package.json": "./package.json"
  },
  "sideEffects": ["*.css"]
}
```

分片与全量来自同一份 Less 源，构建时按 import 图拆分，避免两份源漂移。
体积基线在 P1 实测后写进 `size-budget`（现有仓未构建，暂无可引用的数字）。

### 5.2 类名规范

- 块：`.animal-<component>`，如 `.animal-btn`、`.animal-collapse`。
- 元素：`.animal-<component>__<part>`，如 `.animal-btn__icon`、`.animal-collapse__header`。
- 修饰：`.animal-<component>--<variant>`，如 `.animal-btn--primary`、`.animal-btn--sm`、
  `.animal-btn--danger`、`.animal-btn--block`。
- 修饰符顺序固定（type → size → state 修饰），便于测试断言与文档生成。
- **禁止** `is-*` 类表达状态（现有混用要迁移），状态一律 `data-*`。
- 前缀统一 `animal-`：Vue 版的 `island-form*` 改名为 `animal-form*`。

### 5.3 状态一律用 data 属性

| 属性 | 取值 | 用途 |
| --- | --- | --- |
| `data-state` | `open` / `closed` / `checked` / `indeterminate` / `active` / `loading` | 组件主状态 |
| `data-disabled` | 存在即真 | 禁用 |
| `data-loading` | 存在即真 | 加载中 |
| `data-orientation` | `horizontal` / `vertical` | 方向 |
| `data-placement` | `top` / `bottom-start` / `left` … | 浮层方位，与 `placement` prop 同名同值 |
| `data-highlighted` | 存在即真 | 键盘/鼠标高亮项 |
| `data-selected` | 存在即真 | 列表选中项 |
| `data-part` | part 名 | part 的稳定锚点，样式可用 `[data-part=icon]` 兜底 |

布尔属性用"存在即真"（`data-disabled` 而非 `data-disabled="true"`），
与 HTML 原生布尔属性语义一致，也便于各框架用 `attr={cond || undefined}` 表达。

方位属性用 `data-placement`，不拆成 `data-side` + `data-align`：现有 Tooltip / Select /
DatePicker 的 prop 就叫 `placement`，DOM 契约与 prop 同名可以少一次心智翻译，
也避免四个框架对 `side`/`align` 的拆分方式各写一套。复合值用连字符（`bottom-start`）。

### 5.4 token 与主题

- 保留现有 48 个 `--animal-*` 变量，作为唯一主题入口。
- 组件级可调参数也提到 token 层（`--animal-btn-radius`、`--animal-collapse-duration`），
  组件样式里不出现魔法数。
- 主题切换只覆盖变量：`[data-theme="dark"] { --animal-bg-color: ...; }`，不重写规则。
- 变量命名不加组件前缀以外的层级（不搞 `--animal-color-primary-500-rgb` 这类深链）。

### 5.5 层叠与覆盖

```css
@layer animal.reset, animal.tokens, animal.base, animal.components, animal.overrides;
```

- 使用方写普通选择器即可覆盖（同在 components 层，后加载者胜；或直接落在无层样式里，天然优先）。
- 需要成组覆盖时写 `@layer animal.overrides { ... }`。
- **禁止** `!important`，除非对抗第三方库（并在注释里说明对手是谁）。
- 组件样式选择器保持单类或"类 + data"，不写长后代链（`.animal-card .animal-btn` 这类要禁止），
  否则使用方无法局部覆盖。

### 5.6 字体与插画：零资源依赖

- `animal.css` **不含** `@font-face`，只声明字体栈变量 `--animal-font-family`。
  需要内置字体时使用方额外引 `@animal-island/styles/fonts.css`，
  或自行安装 `@fontsource/nunito` / `@fontsource/noto-sans-sc`。
- 插画（34 个场景 SVG）不进样式包。组件只输出 `data-scene="sweet-corner"`，
  样式包里写 `[data-scene="sweet-corner"] { background-image: var(--animal-scene-sweet-corner); }`；
  变量由使用方或可选资源包赋值。
- 这样 `@animal-island/styles` 保持纯文本体积，图片与字体按需取用，
  也满足"客户自行覆盖"（换一张图只改变量）。
- 现有 `Background` 的自定义 `bgImage` prop 保留，走内联 `background-image`。

### 5.7 样式层的禁止项

- 不用 CSS Modules（哈希类名不可覆盖）。
- 不用 scoped 样式（Vue 版现状，编译后带 `[data-v-*]`，无法跨框架复用）。
- 不在组件包里 `import './x.css'`。
- 不用内联样式承载"可变状态"（颜色/尺寸/显隐）；内联只允许用于动态几何：
  浮层坐标、进度宽度、canvas 尺寸、用户传入的 `style`。
- 不为状态写 class 切换（`className={open && 'is-open'}`），只写 `data-state`。

### 5.8 ID 与确定性渲染

- ID 只能来自两处：使用方传入的 `id` / `ids`，或各框架原生机制：
  React 19 的 `useId`、Vue 3.5 的 `useId`、Solid 的 `createUniqueId`、Svelte 5 的 `$props.id()`。
  这些 API 在服务端与客户端都会给出稳定一致的值（ui-sdk 的适配层正是这么做的：
  `solid/src/use-primitive.tsx` 与 `svelte/src/use-primitive.svelte.ts`）；都不支持时
  才退回 core 的确定性计数器，以组件挂载顺序为种子。
- **禁止 `Math.random()` 生成 ID**，也禁止用时间戳。
- 现状是有问题的：Vue 版有 11 个组件用 `Math.random().toString(36)` 生成 `idBase`——
  `Collapse`、`DatePicker`、`Drawer`、`Modal`、`Rate`、`Tabs`、`Radio`、`Select`、
  `TimePicker`、`Tooltip`、`Loading/Sailboat`。在 Nuxt/SSR 下服务端与客户端生成的 id 必然不同，
  `aria-controls` 会指向不存在的节点并触发水合警告。React 版已有 14 个文件用 `useId`，
  这条约束的迁移量主要在 Vue 版。
- 随机**视觉**值同样要收敛：`Loading` 用 `Math.random()` 生成粒子尺寸、位置与延迟，
  服务端与客户端结果不同。做法是客户端挂载后再生成，或用固定种子（同一个 `seed` 产出同一组值）。
- 验收：`grep -r "Math.random" packages/*/src` 只允许出现在"客户端挂载后"的分支里。

---

## 6. 行为层规范

### 6.1 分级

| 级别 | 定义 | 数量 | 行为组织 |
| --- | --- | --- | --- |
| L0 | 无内部状态，纯 props 渲染 | 13 | 四框架手写，30–80 行/份 |
| L1 | 局部状态/动画/受控值，无浮层与复杂焦点 | 19 | 四框架手写 + 共享纯函数（受控解析、键盘索引、格式化、计时器） |
| L2 | 浮层、焦点陷阱、日历、上传、表单、画布 | 11 | 抽 `@animal-island/core`，四框架做薄适配 |

完整清单见附录 A。

### 6.2 core 的边界

**做**：状态容器（含受控/非受控、变更原因、可取消）、roving focus / 焦点陷阱 /
滚动锁、aria 计算、浮层定位与碰撞翻转、日历数学（月网格、范围选择）、
上传队列（并发、进度、取消、重试）、表单校验编排。

**不做**：DOM 结构、类名、样式、框架事件绑定、任何 `document`/`window` 直接访问
（由环境注入，见 §6.4）。

形态建议：

```ts
const machine = createSelectBehavior({ value, defaultValue, onValueChange, getRootNode })
machine.state            // 可订阅的状态快照
machine.api.open()       // 命令式 API，供 RootProvider 场景外置
machine.destroy()
```

各框架用本家响应式原语订阅：React `useSyncExternalStore`、Vue `shallowRef` + `effectScope`、
Solid `createSignal` + `onCleanup`、Svelte 5 `$state` + `$effect`。

### 6.3 受控语义与框架惯用法

语义在契约里定义一次，各框架只做命名映射：

| 语义 | React | Vue | Solid | Svelte |
| --- | --- | --- | --- | --- |
| 受控值 | `value` + `onChange` | `v-model`（`defineModel`） | `value` + `onChange` | `bind:value` / `value` + `onchange` |
| 非受控初值 | `defaultValue` | `defaultValue` | `defaultValue` | `defaultValue` |
| 变更原因 | `onChange(value, details)` | `@change="(value, details) => …"` | 同 React | 同 React |
| 命令式句柄 | `ref` 暴露 `api` | `defineExpose({ api })` | `ref` + `api` | `bind:this` + `api` |

现有 React API（`value` / `onChange` / `defaultValue`）保持不变，Vue 额外提供 v-model 糖，
两者在 core 层是同一套状态。

一个容易踩的坑：契约里的 `onChange` 语义是"值变了"，不是 DOM 的 `change` 事件。
React 的 `onChange` 实际绑定 `input`（每次输入都触发）；Solid 与 Svelte 必须显式绑
`onInput`，不能绑原生 `change`（后者只在失焦时触发）；Vue 用 `update:modelValue`。
四框架都归一到 core 的同一个"变更"入口，再由各框架向外暴露惯用事件名。

### 6.4 环境注入

借鉴 ark 的做法，提供两个可缺省的 Provider，职责分开（`dir` 属于 locale，不属于容器环境）：

```ts
interface Environment {
  getRootNode?: () => Document | ShadowRoot
  container?: HTMLElement | null      // 浮层挂载点
  reducedMotion?: boolean
}

interface Locale {
  locale?: string                      // BCP 47，默认 'zh-CN'
  dir?: 'ltr' | 'rtl'                  // 本轮固定 ltr，字段保留
  messages?: DeepPartial<Messages>     // 文案覆盖，与内置默认值深合并（§6.6）
  weekStartsOn?: 0 | 1                 // 日历周起始日
}
```

- `EnvironmentProvider`：浮层容器、ShadowRoot、减少动效。
- `LocaleProvider`：语言、方向、文案覆盖、周起始日。
- 两个都可缺省：缺省时 `container = document.body`、`locale = 'zh-CN'`、`messages` 用内置表。

组件不得直接读 `document`（现状 Modal/Drawer/Tooltip/Select/DatePicker 都有直接访问，
移植时收口到这里）。SSR 时 `container` 为空则浮层不渲染，水合后再挂载。

### 6.5 core 的准入规则

满足任一条件才进 core：

1. 组件在 L2 名单里；
2. 同一段逻辑在 4 个框架里已经写第 3 遍；
3. 涉及焦点/滚动锁/定位这类容易出错、必须只有一份实现的东西。

其余一律留在框架包内，避免"为了对称而抽象"。

### 6.6 文案与 i18n

现状是中文硬编码在组件里："暂无数据"15 处、"上传文件"16 处、"清除"17 处、
"确定"24 处、"关闭"14 处、"今天"13 处（`grep` 计数含注释，P0 需按 UI 文案精确清点）。
四个框架各写一遍，等于同一句话维护四份，而且使用方无法改语言。

**抽成独立数据包，但不做成可选安装。** 样式可以缺席（裸 DOM 仍可用），文案不能缺席：
不传 `messages` 时必须有完整中文默认值，否则现有用户升级后界面变空白；
做成 optional peer 只会把失败模式变成"忘装语言包 → 界面残缺"。

```
tools/contracts/contracts/*.ts          每组件的 messages 键与默认中文（单一来源）
        │ 生成
packages/messages/src/zh-CN.ts          默认文案表（生成物，不手改）
packages/messages/src/index.ts          Messages 类型 + mergeMessages，零依赖、无副作用
        │ dependencies（构建期内联）
packages/{react,vue,solid,svelte}       产物不新增运行时依赖
```

- 组件包在 `dependencies` 里声明 `@animal-island/messages`，打包时内联（不放进 `external`），
  所以使用方不需要单独安装，也不会多一次网络请求。
- 三层覆盖，优先级从高到低：组件 prop `messages` → `LocaleProvider` → 内置默认值。
  `LocaleProvider` 只做深合并，不内置任何翻译表。
- 键带组件命名空间（`select.empty`、`modal.confirm`），aria 文案单独分组
  （`select.clear.aria`），避免合并时撞名；键名与类名同级，P0 冻结。
- 四个框架的 `messages` prop 类型一致（`DeepPartial<Messages['select']>`），
  但传对象的方式按框架惯例：Vue 用 `shallowRef` 避免深响应，Solid 不解构，
  Svelte 用 `$props()` 原值。
- 日期/数字格式不进 messages：走 `LocaleProvider` 的 `locale` 与 `Intl`，
  组件里不写 `new Date().toLocaleDateString()` 这类隐式本地化。
- 未来语言包的位置是 `@animal-island/messages/en-US`（纯数据、可选安装），
  而不是把默认中文也做成可选包。默认中文永远内联。
- 体积：43 个组件约 200 条文案，原始几 KB，gzip 后约 2 KB，单入口即可，不分片。
- 参考实现里 ark 与 ui-sdk 都不内置 i18n，只开放文本 props。我们比它们多一步：
  必须提供默认文案，因为这是一个已经有存量用户的库。

### 6.7 属性合并与透传顺序

四框架必须遵循同一套合并规则，否则同一个 `className="my-btn"` 在四个框架里结果不同：

1. **class**：内部类名在前，使用方 `className` / `class` 在后（后者可覆盖前者，且不丢内部类）。
2. **style**：内部动态几何先写，使用方 `style` 后写（逐个属性覆盖）。
3. **事件**：内部处理器先执行，再调用使用方处理器；使用方调用 `event.preventDefault()`
   可以阻止内部默认行为。
4. **ref**：数组/回调形式合并，内部 ref 与使用方 ref 都要拿到元素。
5. **其余属性**：内部生成的 `aria-*` / `data-*` 不允许被使用方覆盖（避免破坏无障碍），
   但使用方显式传入的 `aria-label`、`aria-labelledby` 优先于内部计算的。
6. **`data-*` 与 `aria-*` 的来源**永远是契约，不是各框架各自的习惯。

不引入 `asChild` / 多态渲染：现有组件没有"替换根元素"的需求，
真要做时再单独出 ADR，避免四份实现各自发明一套 `cloneElement` / 动态组件 / snippet 逻辑。

---

## 7. 各框架实现约定

- **React 19**（peer `>=19`）：函数组件，`ref` 作为普通 prop（不需要 `forwardRef`）；
  `useSyncExternalStore` 订阅 core；`'use client'` 只标在自身调用 hook / context /
  portal / 浏览器 API 的模块上，纯 props 渲染的组件（含只透传 `onXxx` 的）不标；
  事件命名沿用现有 `onXxx`；事件处理器用 ref 持有最新 props（`useLatest`），
  避免 core 订阅回调里的闭包陈旧。
- **Vue 3.5**：`defineModel()` 提供 v-model；`defineEmits` 映射 `onXxx`；
  `useTemplateRef` / `useId`；浮层用 `<Teleport :to="container">`；
  组件不写 `<style>`；ID 一律走 `useId()`，禁止 `Math.random()`（现状 11 处，见 §5.8）。
- **Solid 2**（`solid-js@^2.0.0` + `@solidjs/web`，与 `packages/solid` 现有 peer 一致）：
  signal/`createEffect`/`onCleanup`；不解构 props（保持响应性）；用 `class` 而非 `className`；
  浮层用 `solid-js/web` 的 `Portal`，不可用时退回 core 的挂载工具。
- **Svelte 5**：runes（`$props` / `$state` / `$derived` / `$effect`）；
  `{#snippet}` 替代 slots；事件用属性写法（`onclick`）；
  `bind:value` 映射受控；浮层用 `<svelte:body>` 或 core 挂载工具。

四个包共同的硬性要求：

- 根元素必须同时带块类名与 `data-part="root"`；
- 不允许输出框架专属属性（`data-v-*`、`data-svelte-*`、Solid 的注释节点不影响）；
- 受控与非受控都必须走 core 的同一套解析，不允许各写一遍。

### 7.1 peer 范围（依据）

| 框架 | 本库 | ark 5.40 | ui-sdk 0.1 | 图标包（本仓） |
| --- | --- | --- | --- | --- |
| React | >=19 | >=18 | >=19 | >=18 |
| Vue | >=3.5 | >=3.5 | >=3.5 | >=3.3 |
| Solid | ^2.0.0 | >=1.6 | ^2.0.0 | >=2.0.0 |
| Svelte | >=5.33 | >=5.29 | >=5.33 | >=5 |

- Vue 取 3.5：§5.8 需要 `useId`（3.5 引入），两个参考库的下限也都是 3.5。
  代价是比图标包的 `>=3.3` 严，但图标不需要 `useId`，两者不矛盾。
- Svelte 取 5.33：需要 `$props.id()`（SSR 安全的组件级 id），ui-sdk 在同一个 API 上的下限就是 5.33。
- Solid 取 `^2.0.0`：与 ui-sdk 一致；图标包为 `>=2.0.0`（Solid 2 已转正，不再放 `rc`），组件库不跟。
- React 取 `>=19`：`ref` 作为普通 prop，去掉 `forwardRef` 包装，与 ui-sdk 一致。
  代价是 React 18 用户无法使用组件库（图标包不受影响，仍为 `>=18`），
  README 与安装指南必须写明这一限制。

---

## 8. 契约与测试

### 8.1 矩阵

```
tests/
  fixtures/react/  vue/  solid/  svelte/     每组件一个用例文件，props 由 URL 参数驱动
  specs/<component>.spec.ts                  行为：单一 spec，跑四个 project
  specs/a11y.spec.ts                         全组件 axe（见 §8.4 第 4 条）
  specs/<component>.ssr.spec.ts              SSR 首屏快照
  visual/<component>.spec.ts                 截图基线（试点与样式抽包阶段）
```

Playwright projects：`react`、`vue`、`solid`、`svelte`（+ `*-ssr`）。

### 8.2 三层测试

1. **core 行为单测**：在纯 Node 环境跑，不 import 任何框架；可用 jsdom，但不依赖框架运行时。
   这是"核心绝对框架无关"的可执行证明，比在评审里约定更可靠。
2. **适配层单测**：每框架自己的 vitest，覆盖 props 转换、事件绑定、ref/context 传递。
3. **集成矩阵**：§8.1 的四框架 Playwright（行为 / a11y / SSR）。

另加 `scripts/check-exports-parity.mjs`：比对四个包的导出名集合与契约里的 part 列表，
缺一个就失败。ark 有同类的导出对齐检查，成本很低，能在 P0 就挡住"某个框架漏了一个 part"。

### 8.3 断言口径

- 只断言契约白名单内的东西：角色、可访问名、`aria-*`、类名集合、`data-*`、
  元素顺序、键盘行为。
- **禁止整段 HTML 快照**：内联样式、框架注释节点、id 生成规则都会让快照天天红。
- 类名断言写全量字符串（`animal-btn animal-btn--primary animal-btn--sm`），
  顺序固定，防止某一框架悄悄少一个修饰符。
- 文案断言用 fixture 传入的哨兵值（如 `messages={{ empty: '__empty__' }}`），
  不断言默认中文。这样既不对中文文案形成四份硬拷贝，又顺带验证了 `messages` 覆盖链路。
- 视觉回归只用于 §9 的 P0/P1 阶段，基线由现有 React 版截图产生。

### 8.4 完成定义（DoD）

一个组件算"移植完成"，必须同时满足：

1. 契约文件存在且字段完整（parts/props/state/messages/keyboard）；
2. 四个框架包都有实现，且都能在 playground 里跑起来；

   **已满足（2026-12-07）**：`apps/playground` 是一个可交互的调试台，
   四个框架挂载同一份与框架无关的预览规格（`src/specs.ts`，44 个组件），
   实测 44 × 4 = 176 个组合全部渲染成功、无运行时错误。
   `pnpm run dev:playground` 启动，URL 上是 `?fw=<框架>&c=<组件>`。
3. 四份 fixture + 四个 project 的 `spec.ts` 全绿；
4. `specs/a11y.spec.ts` 里该组件的用例无 axe violation（WCAG 2.1 A + AA）。

   实现说明：用例集中在一个文件而不是「每组件一个 `.a11y.spec.ts`」。43 个组件
   的检查步骤完全相同（渲染典型用法 → 跑 axe → 断言），拆成 43 个文件只是把
   同一段代码复制 43 遍。用例表里的每一项就是一份「典型用法」参数。

   跑在真实 Chromium 上而不是 jsdom：jsdom 不做布局、不解析 CSS，`color-contrast`
   必须关掉 —— 而那恰恰是这套浅米配色最容易出问题的规则。代价是慢（约 55 秒
   跑完 172 条），换来对比度可以真的被检查。

   对比度曾按组件记在 `a11y.spec.ts` 的 `knownContrastNodes` 里：这些配色照搬
   参考站，在参考站跑同一套规则能复现同样的 15 处缺口。2026-12-07 产品确认后
   统一压深了配色（见 `variables.less` 与实施日志），清单已清空，现在全绿。
   若将来再出现缺口，沿用同一模式：显式记录 + 双向防腐，不要放宽规则。
5. 样式分片文件存在，且组件在没有样式时 DOM 结构仍然正确（裸 DOM 可读）；
6. 文档页有 props 表与四个框架的引入示例；
7. 没有 `Math.random()` 生成的 id（§5.8）；
8. 四包导出对齐检查通过（§8.2）；
9. 组件内无硬编码 UI 文案，全部取自 `messages`；契约声明的 `messages` 键与生成表一致。

---

## 9. 路线

### P0 试点（打通链路）

范围：规范定稿 + `styles` 骨架 + `tests` 矩阵 + 三个组件。

- **Button（L0）**：验证类名契约、修饰符顺序、无样式可用性。
- **Collapse（L1）**：验证受控/非受控、`data-state`、高度动画变量、键盘。
- **Modal（L2）**：验证 portal、焦点陷阱、Esc/遮罩关闭、滚动锁、SSR 不崩、环境注入。

同时在 P0 定稿三条横向规范，并用试点组件验证：

- **ID 与确定性渲染（§5.8）**：Modal 在 SSR 下 id 稳定，水合无警告。
- **文案与 i18n（§6.6）**：`packages/messages` 骨架由契约生成；Modal 的"确定/关闭"与 aria 文案
  能被 prop 与 `LocaleProvider` 两层覆盖。
- **属性合并顺序（§6.7）**：Modal 的 `className` / `style` / `onClick` 与内部属性合并结果在四框架一致。

验收：四框架 spec 全绿；Modal 在 SSR 首屏无水合错误；Button 裸 DOM（不引样式）结构可读；
截图与现有 React 版基线差异在阈值内；四包导出对齐检查通过。

### P1 样式抽包（视觉零回归）

- 以 Vue 版 BEM 为基线，合并两版 Less 为一份组件样式，统一到 `animal-` 前缀。
- 产出全量 + 分片 + Less 源；建立体积基线。
- React 版改为消费样式包（删除 CSS Modules 与 `generateScopedName`），
  用截图对比证明视觉不变；Vue 版同步去 scoped。
- 迁移 43 个测试文件里对哈希类名的断言。

### P2 L0 + L1 铺开（32 个）

按附录 A 顺序推进，每个组件走 §8.4 的 DoD。此阶段主要成本在"四份实现 + 四份 fixture"，
不在行为本身。

### P3 L2 攻坚（11 个）

顺序建议：Tooltip → Select → Drawer → Notification → DatePicker → Calendar →
TimePicker → Upload → Form → Chart。

每个组件的流程：契约 → core 行为（或纯函数）→ 四框架实现 → 全矩阵 →
双版差异裁决记录。Chart 只把绘制逻辑抽成框架无关的 `chart-engine`，
四框架负责 canvas 挂载与生命周期。

### P4 文档与发布

- `apps/website` 的 `/components` 接四框架示例，Solid 走 `@astrojs/solid-js@8`（已于
  2026-12-02 接入并验证，见 `apps/website/WEBSITE_PLAN.md`）。
- `templates/{next-js,nuxt,solid-start,svelte-kit}` 补全依赖与示例。
- 发布沿用 icons 的模式：`pnpm pack` / changesets。四组件包与 `messages` 同版本号
  （契约与默认文案必须同步），`styles` 独立版本。
- 版本从 `1.0.0` 起（D4）：不用 `5.0.0` 接续 React 版，因为四包同版本时会让 Vue 的 2.x 显得跳跃；
  接续关系写在 README："接替 `animal-island-ui` 4.x / `animal-island-vue` 2.x"。
- 文档中文优先，英文 README 作为 npm 门面（D6）；双语等组件铺开后再补。

---

## 10. 风险与裁决记录

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| 两版语义漂移（附录 B） | 移植时"以谁为准"反复讨论 | P0 前做一次裁决，写入契约；默认值冲突按设计稿定并记 breaking |
| 类名是公共 API | 发布后改动成本极高 | P0 冻结；新增用新修饰符，不复用旧名表达新语义 |
| core 膨胀 | 抽象税拖慢 P2/P3 | §6.5 准入规则；L2 名单封闭 |
| Solid 2 生态 | 文档站与测试工具受限 | 测试用 Vite + Playwright；文档站已由 `@astrojs/solid-js@8` 直接支持 |
| 资源体积 | 样式包变成 7 MB | 字体/插画零依赖，走可选入口与 CSS 变量（§5.6） |
| 内联样式 53 处 | 覆盖困难、四框架实现不一致 | 只保留动态几何；其余转 CSS 变量 |
| 视觉回归无基线 | 抽包后看不出差异 | P1 以现有 React 版构建截图基线（当前仓未构建，需先跑一次 build） |
| L0/L1 手写导致行为漂移 | 四框架细节不一致 | 每组件契约必须有 keyboard 断言；spec 矩阵是唯一验收口径 |
| 硬编码中文文案 | 四份实现重复，无法本地化 | §6.6 的 `messages` 表；P0 定默认文案 |
| 随机 id / 随机视觉值 | SSR 水合不匹配（Vue 版 11 处已存在） | §5.8；lint 规则禁止 `Math.random()` 生成 id |
| messages 键名是公共 API | 改名 = breaking，已发布的语言包随之失效 | P0 冻结键名；只能追加，不能重命名或改变含义 |

### 待决清单（D1–D7 已全部关闭）

| 编号 | 结论 | 落点 |
| --- | --- | --- |
| D1 | 行为并集、props 最小充分集、命名以 React 为准、默认值逐条按设计稿 | §4.4 |
| D2 | React `>=19`、Vue `>=3.5`、Svelte `>=5.33`、Solid `^2.0.0` | §7.1 |
| D3 | 保留 `@animal-island/react`，开放 `./*` 子路径 | §4.1 |
| D4 | 四包统一 `1.0.0`，README 写接续关系 | §9 P4 |
| D5 | 图标包走 peer，构建 `external` | §4.1 |
| D6 | 文档中文优先，英文 README | §9 P4 |
| D7 | 深色主题列后续 | §1 |

另有四项已由事实或设计定下：Modal 默认 `game`（React 注释写错）、文案层交付模型（§6.6）、
reset 不进入 `animal.css`（§5.1）、旧仓迁移后冻结只修 bug。

无遗留待决项。P0 的六条遗留项已于 2026-12-03 全部裁决（见 `IMPLEMENTATION-LOG.md`）。

43 组件差异台账已产出：`docs/API-DIFF-LEDGER.md`（`pnpm ledger` 生成）。
台账里 26 个组件存在字段差异。已落地的 19 个已按 §4.4 逐条裁决，结论在各自契约的
`decision`；剩 7 个属于 L2（Calendar / Chart / DatePicker / Drawer / Select /
TimePicker / Upload），随各自落地时裁决。这是 P2 铺开的前置输入，不再是「先出台账」的阻塞项。

---

## 附录 A：组件分级清单

### L0 纯展示（13）

`Background`（需插画变量）、`Badge`、`Button`、`Card`、`Cursor`（已全局 CSS 先例）、
`Divider`、`Footer`、`NoData`、`Progress`、`Scrollbar`（需 DOM 测量）、`Skeleton`、`Tag`、`Title`

### L1 轻状态（19）

`Avatar`（图片加载态）、`BackTop`（滚动监听）、`Carousel`（定时/手势）、`Checkbox`、
`CodeBlock`（复制态）、`Collapse`、`Countdown`、`CountUp`、`Image`（预览/加载）、
`Input`、`Loading`、`Pagination`、`Radio`、`Rate`、`Switch`、`Table`（排序/选择）、
`Tabs`、`Time`、`Typewriter`

### L2 重交互（11）

`Calendar`、`Chart`（canvas，另抽 chart-engine）、`DatePicker`、`Drawer`、`Form`、
`Modal`、`Notification`（队列 + portal）、`Select`、`TimePicker`、`Tooltip`（定位 + 焦点）、
`Upload`

---

## 附录 B：两版已确认的差异（P0 前需裁决）

| 组件 | React | Vue | 处理建议 |
| --- | --- | --- | --- |
| Modal | 实现默认 `game`（JSDoc 误写为 `default`）；有 `onClose` / `onOk` / `footer` / `children` | 实现默认 `game`；无 `onClose` / `onOk`（事件）；多 `showFooter` | 默认值两版一致（`game`），只需修 React 注释；回调统一为 `onClose`/`onOk` 语义 |
| Select | 有 `variant`、`onSearch`、`onClear`；`notFoundContent` 为节点 | 无 `variant`；`search` / `clear` 为事件；`notFoundContent` 为字符串 + 插槽 | 保留 `variant` 并补齐四框架；富内容统一走插槽/snippet |
| Upload | 有 `progress`、`onPreview`、`children`（源码 1032 行） | 无 `progress` / `onPreview`；多 `ariaLabel`（918 行） | 按 D1 并集规则：React 的 `progress`/`onPreview` 补齐；Vue 的 `ariaLabel` 反向吸收 |
| Tabs | `activeKey` + `onChange` | 多 `modelValue`（v-model），`activeKey` 优先 | 两者都支持，Vue 的 v-model 是糖 |
| Tooltip | `title: ReactNode` + `children` | `title: string` + 插槽 | 内容统一为 slot/snippet，`title` 保留为简写 |
| Scrollbar | 有 | 无 | Vue 及其他框架补齐 |

以上差异来自两侧 `*Props` 接口的逐项比对，**不是完整清单**；
P0 阶段应对 43 个组件做同样的比对，产出一份差异台账后再开工。
**已完成（2026-12-03）**：台账见 `docs/API-DIFF-LEDGER.md`，由
`tools/scripts/api-diff-ledger.mjs` 从两版 `XxxProps` 自动生成（43 个组件，
26 个存在实质字段差异；字段级比对，不含默认值与语义）。

---

## 附录 C：四份外部评审的采纳清单

来源：仓库根目录的 `deepseek_web.md`、`doubao.md`、`gemini.md`、`hunyuan.md`。
四份材料对公司/库的引用**未在本仓之外核实**（当前无网络，本仓也无对应源码），
下面按"采纳 / 部分采纳 / 否决 / 未核实"分类，并注明落点章节。

### 采纳

- **ID 与 SSR 一致性**（hunyuan）：新增 §5.8。不是理论风险：Vue 版 11 个组件用
  `Math.random()` 生成 `idBase`（Collapse/DatePicker/Drawer/Modal/Rate/Tabs/Radio/
  Select/TimePicker/Tooltip/Sailboat），React 版 14 个文件已用 `useId`。
- **文案与 i18n**（doubao）：新增 §6.6。实证：React 版"暂无数据"15 处、"上传文件"16 处、
  "清除"17 处、"确定"24 处、"关闭"14 处、"今天"13 处（grep 计数含注释，P0 需精确清点）。
- **属性合并顺序**（gemini）：新增 §6.7。四框架的 class/style/事件/ref 合并必须同序。
- **三层测试 + core 纯 Node 单测**（deepseek、hunyuan）：新增 §8.2。
- **导出对齐检查**（deepseek 转述 ark 的做法）：新增 §8.2 末段。
- **`data-placement` 命名**（hunyuan 建议 `data-placement`）：修改 §5.3，与 `placement` prop 同名。
- **"共享行为与测试契约，不共享框架运行时"**（hunyuan 的总结）：已是 §2.4 与 §6 的立场，
  本次只把它写成可检验的规则（core 单测不 import 框架、导出对齐脚本）。

### 部分采纳

- **元素替换 / render 回调**（gemini）：只采纳"属性合并顺序"，不引入多态组件。
  现有 43 个组件都没有 `asChild` 需求，引入会同时抬高四份实现的复杂度。
- **RTL / SSR 一等公民**（deepseek、gemini、hunyuan）：SSR 采纳（§5.8、§8.1）；
  RTL 列为后续议题（§1 非目标）——现状样式大量写死 `left`/`right`，
  改造成本高于本轮范围。

### 否决

- **Web Components 单一实现 + 四层包装**（doubao、hunyuan 均提及）：见 §2.5。
- **代码生成四框架**（hunyuan 对 ui-sdk 的描述）：ui-sdk 实际是运行时 `createParts` 适配，
  源码中无生成步骤（`react/src/use-primitive.tsx` 1291 行）。见 §2.5。
- **四个包独立版本号**（hunyuan）：保持四包同版本，理由是"同版本 = 同契约"，
  使用方能用版本号判断四框架是否对齐，changelog 只有一份；只有 `styles` 独立版本。
  这与 icons 四包同版本的既有做法一致。

### 未核实，不作为依据

- doubao 列出的 Hamur、Wire UI、Moduix、Lily Design System：本仓无对应源码，
  无法确认其存在性与四框架覆盖度。其中"统一类名 + CSS 变量、一份 CSS 跨框架"
  与本方案思路一致，但这只是思路印证，不构成选型依据。
- `@ui-sdk/core/testing` 与 Agent 桥接（gemini）：本仓 `packages/core/package.json`
  确有 `./testing` 与 `./agent` 导出，这条属实；但"无需 Provider 即可支持 RTL"未核实。

### 事实订正

- deepseek 把"薄适配层"归给 `@ark-ui/*`。实际薄的是 `@zag-js/{react,vue,solid,svelte}`
  的 `useMachine` / `normalizeProps`；`@ark-ui/*` 是每组件手写的四套组件代码，
  这正是本方案不做全量 ark 式实现的原因（§2.3）。
- hunyuan 称 ui-sdk"更偏代码生成"，与源码不符（同上）。
- gemini 称 ui-sdk 内置 WAI-ARIA/RTL/SSR 校验工具：`./testing` 属实，
  但具体覆盖范围未逐项核实，不写进规范。
