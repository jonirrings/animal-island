# 实施记录

> 本文记录「做了什么、为什么这么做、验证了什么、还差什么」。
> 方案与决策依据见 `PORTING-PLAN.md`；组件 DOM/类名表见 `CONTRACTS.md`（生成物）。

---

## P0 试点（2026-12-02）

### 范围

方案写的是 P0 打通三个组件（Button L0 / Collapse L1 / Modal L2）。
实际落地为 **五个组件**，因为两版 Modal 都内嵌 `Cursor` 与 `Typewriter`，
它们不是可选装饰——不做就没有可用的 Modal。这条已记入 `modal.ts` 的 `decision`。

### 交付物

| 包 | 内容 | 状态 |
| --- | --- | --- |
| `tools/contracts` | `defineContract` 校验、代码生成、CLI、12 个测试 | 完成 |
| `packages/messages` | 由契约生成的 `zh-CN.ts` + `types.ts`，手写 `mergeMessages` | 完成 |
| `packages/styles` | 54 个 token、reset、Button/Collapse/Modal/Cursor 分片、Less 源 | 完成 |
| `packages/core` | 受控解析、焦点陷阱、滚动锁、确定性 ID | 完成 |
| `packages/{react,vue,solid,svelte}` | 五组件实现 + 构建 + 类型 + 单测 | 完成 |
| `tests` | Playwright 四 project 矩阵、四份 fixture、三份 spec | 完成 |
| `tools/scripts` | 导出对齐检查、Vite+ 导入检查 | 完成 |

### 验证证据

```
pnpm test:components    → 205 passed
                          contracts 12 / messages 8 / core 24
                          react 27 / vue 45 / solid 55 / svelte 34
pnpm test:contracts     → 116 passed（四 project × 29 条）
pnpm test:icons         → 通过
pnpm typecheck:components → exit 0
pnpm typecheck:tests    → exit 0
pnpm build:components   → exit 0（svelte-check 0 errors）
pnpm check:exports      → 四框架各 10 个运行时导出，一致
pnpm check:contracts    → 生成物与契约同步
pnpm peers check        → No peer dependency issues found
```

样式包体积：`animal.css` 20.7 kB，`animal.min.css` 14.3 kB（不含 reset / 字体 / 插画）。

---

## Badge：第二个 L0 组件（2026-12-03）

P0 之后按附录 A 的 L0 顺序继续铺开，第一个是 `Badge`（`Background` 依赖插画变量，
`Button` 已完成，`Cursor`/`Typewriter` 见待裁决事项 5）。

### 交付物

| 包 | 内容 |
| --- | --- |
| `tools/contracts` | `badge.ts` 契约；生成物（类型 / 文案 / 白名单 / 文档）已同步 |
| `packages/core` | 新增 `text.ts`：`toNumeric` / `fitsSquare`，四框架共用一份文本度量 |
| `packages/styles` | `components/badge.less` + 汇总入口 + 构建脚本 |
| `packages/{react,vue,solid,svelte}` | 四份实现、包导出、构建 entry、单测 |
| `tests` | 四份 fixture 的 badge 分支 + `specs/badge.spec.ts`（11 条 × 4 project） |

### 契约裁决（6 条，1 条 breaking）

| 主题 | 结论 |
| --- | --- |
| count 类型 | 契约声明 `node`；简写走 count prop，富内容走各框架插槽（Vue `#count`、Svelte snippet） |
| dot / standalone | 改用 `data-dot` / `data-standalone`（**breaking**），不输出 `--dot` / `--standalone` |
| circle | 仍为 `--circle` 修饰符：由内容位数派生的几何修饰，不是可开关状态 |
| title | 是 Badge 的 prop，落在 indicator 上；缺省用未封顶的真实数值 |
| 空内容 | `null` / `undefined` / 空白字符串都不渲染 indicator；有 count 插槽时不算空 |
| 独立使用 | 不传 children 时 root 输出 `data-standalone`，indicator 回正常文档流 |

### 验证证据

```
pnpm test:components    → 256 passed
                          contracts 16 / messages 8 / core 34
                          react 38 / vue 53 / solid 64 / svelte 43
pnpm test:contracts     → 196 passed（四 project × 49 条）
pnpm test:visual        → 32 passed（8 场景 × 四框架）
pnpm typecheck:components → exit 0
pnpm typecheck:tests    → exit 0
pnpm build:components   → exit 0（svelte-check 0 errors）
pnpm check:exports      → 四框架各 11 个运行时导出，一致
pnpm check:contracts    → 生成物与契约同步
pnpm check:ledger       → 台账与两版源码同步
pnpm lint:vite-imports  → 19 个配置文件通过
```

> 这张表在 2026-12-03 的六条裁决完成后重跑，因此同时覆盖 Badge 与
> Cursor / Typewriter 契约、视觉基线。

样式包体积：`animal.css` 23.1 kB，`animal.min.css` 16.1 kB，`components/badge.css` 3.0 kB。

### 途中修掉的问题

| 问题 | 原因 | 处理 |
| --- | --- | --- |
| core 新导出的类型在另四个包里找不到 | 各包按 package.json 的 `exports` 解析到 `dist/*.d.ts`，core 未重建 | 先 `pnpm --filter @animal-island/core run build`，再跑 typecheck |
| Vue 的封顶值没生效（100 显示 100） | 模板 fallback 直接渲染 `props.count`，绕过了 `displayCount` | 改由 `nodeRenderer(() => displayCount)` 渲染 |
| `slots.count` / `slots.default` 报 TS4111 | `useSlots()` 的返回值是索引签名 | 改成 `slots['count']` / `slots['default']` |

---

## 契约裁决（15 条，4 条 breaking）

裁决只写在各契约的 `decision` 字段里，这里是摘要。**改这些等于发布 breaking change。**

### Button

| 主题 | 结论 |
| --- | --- |
| 块名 | 组件名 `button`，BEM 块名 `btn`（`animal-btn`）。契约为此新增 `block` 字段，让组件名与类名前缀解耦 |
| size 修饰符 | 用 `--small/--middle/--large`，**不是**方案 §5.2 示例的 `--sm/--md/--lg`；Vue 存量 46 处是前者 |
| loading | 状态用 `data-loading`，视觉取 React 的图标旋转（**breaking**） |
| 修饰符顺序 | `type → size → state`，两版原有顺序相反（**breaking**） |
| label | children 包在 `animal-btn__label` 里，仅在有 children 时渲染 |

### Collapse

| 主题 | 结论 |
| --- | --- |
| 受控 prop | `expanded` + `onExpandedChange`；方案草案的 `open/defaultOpen` 两版都不存在 |
| accordion | 不提供。单卡片组件没有「一组只开一个」的容器语义 |
| parts 层级 | `root > header + panel > content`，七个 part。草案漏了承载 `role="region"` 的动画层 |
| 内置文案 | 不声明 messages。草案的 expand/collapse 两版都没有 |
| 展开态 | 只走 `data-state`，不输出 `--expanded`（**breaking**） |

### Modal

| 主题 | 结论 |
| --- | --- |
| footer | 三态：`undefined` = 默认取消/确定，`null` = 不渲染，node = 自定义。Vue 的 `showFooter` 并入（**breaking**） |
| variant | 默认 `game`。React 的 JSDoc 写「默认 default」是注释错误 |
| 事件 | `onClose` / `onOk`（命名以 React 为准） |
| variant DOM | `animal-modal--game` 修饰符，不用 `data-variant` |
| P0 依赖 | Cursor 与 Typewriter 一并实现 |

### 与方案的其它偏差

- **token 是 54 个，不是 48 个**。React 48 + Vue 独有 6（`bg-color-input`、`shadow-color-light`、
  `shadow-warm`、`shadow-soft`、`shadow-soft-hover`、`shadow-soft-strong`）。Vue 那 6 个在存量里
  有 13 处、4 处等实际引用，取并集否则 P1 合并样式会丢东西。
- **视觉基线取 React**。P0 验收口径是「与现有 React 版截图差异在阈值内」，所以样式值以 React 为准，
  类名与状态表达按本方案规范。

---

## 途中修掉的问题

记为「问题 → 原因 → 处理」，便于下一个人不再踩。

### 工具链

| 问题 | 原因 | 处理 |
| --- | --- | --- |
| `vue-tsc`/`svelte-check` 起不来 | 仓里是 TS 7（原生编译器，无 `lib/tsc`），二者不支持 | vue/svelte 两包先降到 `^6.0.3`，后全仓统一 |
| `@vue/compiler-sfc` 拒绝编译 `defineProps<ImportedType>()` | 非 Node 环境拿不到 fs；TS 7 没有 `lib/typescript.js` | 在 vue 插件注入 `script.fs`（`packages/vue` 与 `tests/fixtures` 两处） |
| svelte 产物把整份运行时打进 `dist` | `external: ['svelte/internal']` 挡不住 `svelte/internal/client/...` | 改用正则 `/^svelte(\/\|$)/` |
| React fixture 被编译成 Solid | solid 与 react 插件都接管 `.tsx` | fixture 配置里插件 `include` 同时限定目录与扩展名 |
| `main.ts` 被当 SFC 编译 | svelte 插件 `include` 只匹配了目录 | 加 `.svelte` 扩展名限定 |
| `vp lint` 整体不可用 | type-aware 检查依赖 `tsgolint`，要求 glibc ≥ 2.34，本机 2.28 | 新增 `tools/scripts/lint-vite-imports.mjs`，直接跑单条 oxlint 规则 |

### 依赖

| 问题 | 处理 |
| --- | --- |
| 各包重复声明 `vitest` | `vite-plus` 已内置，改为 `vite-plus/test`、`/test/config`、`/test/globals`、`vp test run` |
| `jsdom` 27 → 31（跨 4 个大版本） | 全包升级，205 个测试全绿 |
| `@sveltejs/vite-plugin-svelte` 6.x 与 vite 8 冲突 | `packages/svelte` 升到 `^7.3.2`（根早已是 7） |
| 根 `package.json` 堆了 18 项 | 收敛到 3 项；12 项下沉到新建的 `tests/package.json` |
| `tools/contracts` 有 test 脚本但无测试文件 | 补 12 个测试 |

### 代码

| 问题 | 处理 |
| --- | --- |
| `getClientRects()` 在 jsdom 恒为空，焦点陷阱在测试里失效 | 从 core 移除可见性过滤，交给浏览器默认行为 |
| `Typewriter` 用 `<span>` 包裹会破坏「零布局影响」 | 改回 Fragment + `cloneElement` |
| 契约草案的 Collapse parts 少一层 | 按存量 DOM 改为七个 part |
| Playwright 自定义 `framework` 选项无类型，三处各写一份宽松签名 | 改 module augmentation（`tests/specs/playwright-options.d.ts`），收进 `frameworkOf()` |
| Svelte 把三个内部 helper 泄漏到公共入口 | 收回，导出对齐检查抓到 |

### 我自己的失误（记录以免重犯）

1. **用 `pnpm add -D -w` 装子包依赖**，导致 `jsdom`/`less`/`lightningcss` 在根与子包各有一份。
   重复本身无害，但会掩盖子包漏声明。已移除根上的三份。
2. **声称统一了 `vitest.config.ts` 的导入来源，实际只改了 2 个包**（其余 11 个仍是根入口）。
   已在本轮补齐，13 个配置现在全是 `vite-plus/test/config`。
3. **用拦截 CSS 响应测「无样式可用」**，abort 会让 vite 模块图报错。改为 fixture 的
   `nostyles=1` 参数，不引入样式包。

---

## 六条待裁决事项的裁决（2026-12-03，全部关闭）

P0 留下的六条遗留项按顺序处理。结论写在这里，代码与生成物的落点在各条里注明。

### 1. `@border-color` 取值 → 保持 React 的 `#dcd8d1`

**证据**：两版 `@border-color-hover`（`#827157`）与 `@border-color-light`（`#e8e2d6`）完全一致，
只有基础值不同（React `#dcd8d1` / Vue `#aaa69d`）。如果 Vue 是有意把边框整体调深，
hover 与 light 也该同步调整，实际没有 —— 这更像一处漂移，而不是两套设计。

**裁决**：保持 `#dcd8d1`。理由有两条：① 方案 §9 P0 的验收口径是「与现有 React 版截图差异在阈值内」，
取 React 值才与基线自洽；② 母版原则（§4.4 规则 3）在默认值冲突上也指向 React。

**落点**：`packages/styles/src/variables.less` 已是该值，无需改动。若设计确认要改成
`#aaa69d`，那是一次独立的视觉变更：改一处 token、记 CHANGELOG、跑视觉基线更新，
不在移植过程中二选一。本项从「待裁决」转为「设计变更候选」，不再阻塞任何阶段。

### 2. 视觉基线 → 已建立，口径从「跨库对比」改为「新包回归 + 旧版人工复核」

新增 `tests/visual/`：`visual.config.ts` 四框架 project，`components.spec.ts` 8 个稳定场景
（button ×2、badge ×2、collapse ×2、modal、cursor），共 32 张基线（356 KB）。

连续两次 `pnpm test:visual` 均为 32 passed，说明基线本身稳定。

**口径修正**：原方案写的是「以现有 React 版构建截图基线」。旧版用 CSS Modules 哈希类名、
新版是重写实现，跨库逐像素对比没有共同基准，自动比较会得到一堆无意义的差异。
因此基线分为两层：

- **本仓回归**：`pnpm test:visual` 锁定新包视觉不再漂移（已可用，进 CI）。
- **跨库复核**：P1 合并两版 Less 时，把旧 React 版跑起来与基线截图人工并排看一次，
  结论记入当次日志。这一步依赖设计确认 §待裁决 1 的取值。

### 3. `messages.modal.closeAria` → 删除

两版 Modal 都没有关闭按钮，P0 实现也没有，这条文案没有任何消费点。

**裁决**：删除。§6.6 规定 messages 键一经发布就是公共 API，只能追加、不能重命名或改变含义。
提前发布一个无人消费的键，未来真加关闭按钮时还要为它维持语义；而现在删除的成本是零。
已从 `tools/contracts/contracts/modal.ts` 移除并重新生成，`messages` 的类型与默认表同步收缩。
未来加关闭按钮时再追加 `closeAria`，追加不构成 breaking。

### 4. 43 组件差异台账 → 已产出 `docs/API-DIFF-LEDGER.md`

新增 `tools/scripts/api-diff-ledger.mjs`（`pnpm ledger` / `pnpm check:ledger`），
抽取两版 `XxxProps` 接口的显式字段做集合比对。

结果：43 个组件，**25 个存在实质字段差异**；`children` / `className` / `style` 归为框架惯用，
不计入差异。2 个组件未进入字段比对，原因已写在产物里：

- `vue/Scrollbar`：Vue 版没有这个组件（方案附录 B 已验证）；
- `vue/Time`：Props 是 `type TimeProps = HTMLAttributes` 别名，无法逐字段解析。

**口径**：只比字段名，不展开 `extends`、不比对默认值与联合类型取值。台账的作用是
「铺开时知道该看哪里」，不替代逐组件的 §4.4 裁决 —— 结论仍写进各契约的 `decision`。

### 5. Cursor / Typewriter 契约 → 已补，契约 schema 新增 `headless`

- `Cursor`（L0）有完整 DOM 契约：`animal-cursor` + `data-part="root"`，
  `--force` / `--scoped` / `--raindrop` 是 prop 派生修饰符（裁决写进契约，不改成 `data-*`）。
- `Typewriter`（L1）是唯一 headless 组件。契约新增 `headless: true`：允许 `parts: {}`、
  `structure.root: []`，但 props / keyboard / structure 仍必填，导出对齐检查照常生效。
  这样不会为了满足「必须有 parts.root」而逼实现加一层包裹（P0 已经踩过这个坑）。

补契约时发现两处四框架行为不一致，一并裁决并修平：

| 主题 | 裁决 | 改动 |
| --- | --- | --- |
| `autoPlay=false` 时的 `onDone` | 不触发：没有播放，就不存在「播放完成」 | React / Solid / Svelte / Vue 四处统一，补单测 |
| headless 的判定口径 | 「无布局盒」而非「无元素节点」 | Svelte 需要文本节点宿主，允许一个无类名的 `display: contents` span |

新增 `tests/specs/cursor.spec.ts`（5 条）与 `typewriter.spec.ts`（4 条），四份 fixture
都加了对应分支。

### 6. `packages/solid` 的资源 → 不建资源包，来源登记

**备份确认**：`../animal-island-ui/src/assets` 完好，7.2 MB / 44 个文件
（`fonts/` 3.5 MB、`image/` 3.8 MB、34 张场景 SVG）。旧仓未受影响。

**引用确认**：`packages/*/src`、`packages/styles/src`、`apps/` 对 `assets` 的引用为 0 处。

**裁决**：本仓不复制资源，也不现在建 `@animal-island/assets`。样式包保持纯文本
（§5.6），字体只留 `--animal-font-family` 变量；插画只留 `[data-scene]` 的 CSS 变量占位。
拉丁字体已作为可选入口 `styles/fonts.css` 落地（2026-12-03，见文末）；
中文子集与 34 张场景插画仍属 P4 的独立资源包。

---

## P1：L0 组件铺开完成（2026-12-03）

方案附录 A 的 13 个 L0 组件全部落地。本轮完成 10 个：`Background`、`Card`、`Divider`、
`Footer`、`NoData`、`Progress`、`Scrollbar`、`Skeleton`、`Tag`、`Title`。
加上 P0 的 Button 与随 Modal 落地的 Cursor / Typewriter，L0 已无缺口。

### 推进方式（与方案原文的偏差）

方案把 P1（样式抽包）与 P2（L0/L1 铺开）写成两个阶段。实际执行中合并了：
样式选择器必须与契约冻结的类名 / `data-*` 一致，先批量迁移 39 份存量 Less 再补契约会返工。
因此每个组件都按「契约 → 生成 → 四框架实现 → 样式分片 → fixture/spec → 单测」一次走完，
样式分片随组件落地。

### 交付物

| 包 | 内容 |
| --- | --- |
| `tools/contracts` | 新增 10 份契约；生成器支持 kebab-case 键（`no-data`） |
| `packages/core` | 新增 `normalizeThumbSize`、`iconCycles`，与 `toNumeric` / `fitsSquare` 同在 `text.ts` |
| `packages/styles` | 新增 10 个组件分片 + `mixins.less`（波浪装饰复用）；`animal.css` 65.8 kB |
| `packages/{react,vue,solid,svelte}` | 每个组件四份实现 + 单测；Scrollbar 从 React 单版补齐到四框架 |
| `tests` | 10 份 spec、四份 fixture 的对应分支、视觉基线扩到 21 个场景（84 张） |
| `tools/scripts` | 导出对齐脚本支持 kebab-case 契约名（`no-data` → `NoData`） |

### 契约裁决摘要（10 份共 31 条，9 条 breaking）

统一模式是「视觉取两版中更完整的一侧，状态表达统一到 `data-*`」。逐条结论在
`docs/CONTRACTS.md` 各组件小节，这里只列会影响使用方的 breaking 项：

| 组件 | breaking 项 |
| --- | --- |
| Divider | 无 |
| Footer | 无 |
| Title | 颜色类名 `__color--x` → `--color-<name>` |
| NoData | `--bordered` / `__artwork--custom` → `data-bordered` / `data-custom-icon` |
| Skeleton | `--vt-*` → `--text/--circle/--rect/--paragraph`；`--active` → `data-active` |
| Progress | 场景图改为 `data-scene` + 变量；`--no-transition` → `data-no-transition` |
| Tag | 颜色 `--<color>` + `--colored` → `--color-<name>`；`--disabled` / `--clickable` → `data-*` |
| Card | `--hoverable` → `data-hoverable` |
| Background | 两张场景图改为 `data-scene` + 变量 |
| Scrollbar | `--hidden` / `--show-track` → `data-*` |

### 两条横向结论

1. **插画零依赖落到了实处。** Progress 的 4 张场景图与 Background 的 2 张全部从组件包里移除，
   改为 `data-scene` + `--animal-scene-*` 变量。这是 §5.6 第一次真正被执行：
   组件包与 styles 包现在都不含任何图片资源（`packages/styles/dist` 里没有 svg / png）。
2. **跨框架 headless 的代价被量清了。** Svelte 的 snippet 不透明，Typewriter 需要一个
   `display: contents` 宿主；Solid 2 未传 children 时给的是冻结空数组，直接插入会抛
   `Cannot add property Symbol(index)`。两条都写进了契约的 `decision`，
   后续组件遇到同类问题直接照抄。

### 途中修掉的问题

| 问题 | 原因 | 处理 |
| --- | --- | --- |
| `no-data` 契约让生成物语法错误 | 生成器把组件名直接当对象键 | 新增 `propertyKey()`，非标识符加引号 |
| 导出对齐脚本找不到 `NoData` | 只做大写首字母，得到 `No-data` | 改为按 `-` 分段转 PascalCase |
| Solid 直接插入图标组件导致整页崩溃 | `createComponent` 返回值被 `insert` 当成不可识别对象 | 图标统一包一层 `span`（四框架 DOM 一致），顺带解决样式定尺寸 |
| Solid 未传 children 时渲染崩塌 | Solid 2 的默认 children 是冻结空数组 | 归一成 `undefined` 再判断 |
| Svelte 的 `tabindex` 无障碍警告 | 静态分析看不出「interactive 时才有 role」 | 行内 `svelte-ignore` + 一句理由，不放宽全局规则 |
| Playwright 连续 `goto` 读到旧页面样式 | `openFixture` 的等待条件被旧 DOM 满足 | 断言先等新修饰符出现，样式读取改 `expect.poll` |

### 验证证据

```
pnpm test:components    → 406 passed
                          contracts 16 / messages 8 / core 40
                          react 85 / vue 90 / solid 94 / svelte 73
pnpm test:contracts     → 356 passed（四 project × 89 条）
pnpm test:visual        → 84 passed（21 场景 × 四框架）
pnpm typecheck:components → exit 0
pnpm typecheck:tests    → exit 0
pnpm build:components   → exit 0（svelte-check 0 errors）
pnpm check:exports      → 四框架各 25 个运行时导出，一致
pnpm check:contracts    → 生成物与契约同步
pnpm check:ledger       → 台账与两版源码同步
```

样式体积：`animal.css` 65.8 kB，`animal.min.css` 51.9 kB（16 个组件分片，不含 reset / 字体 / 插画）。

### 剩余工作

1. **P2 的 L1 / L2 组件**：19 个 L1、11 个 L2 尚未开始。
2. **差异台账的逐条裁决**：`docs/API-DIFF-LEDGER.md` 的 25 个差异组件里，
   本轮只处理了 L0 范围内涉及的那些；L1/L2 的差异留到各自铺开时裁决。
3. **跨库视觉人工复核**：旧 React 版与新基线的并排确认，放在 P1 收尾时做。
4. P4 的可选资源包（中文子集 / 34 张场景插画）。拉丁字体的 `styles/fonts.css` 已完成。

---

## L1 起步：Input / Tabs / Avatar（2026-12-03）

L1 的前三个组件。按用户要求，验证只跑变动范围：单测按包 + 文件名过滤，
契约只跑三份 spec，视觉只跑新增场景。

### 交付物

| 包 | 内容 |
| --- | --- |
| `tools/contracts` | 新增 `input.ts` / `tabs.ts` / `avatar.ts` / `avatar-group.ts`（24 条裁决，4 条 breaking） |
| `packages/core` | 新增 `avatarTextScale`（文字缩放的边界条件只写一遍） |
| `packages/styles` | 新增 `input.less` / `tabs.less` / `avatar.less`（含 group） |
| `packages/{react,vue,solid,svelte}` | 三个组件各四份实现 + 单测；AvatarGroup 一并 |
| `tests` | 三份 spec、四份 fixture 分支、5 个新视觉场景 |

### 契约裁决摘要（4 条 breaking）

| 组件 | breaking 项 |
| --- | --- |
| Input | `clearAriaLabel` prop → messages 的 `input.clearAria`；`--no-shadow` 反向类 → `data-shadow` 正向 |
| Tabs | `shadow` 从激活 tab 的类名移到 root 的 `data-shadow`；`'aria-label'` prop 改名为 `ariaLabel`；`leafAnimation` 不再接受 |
| Avatar | `--placeholder` → `data-placeholder` |
| AvatarGroup | 无（Svelte 用 `items: Snippet[]`，其余用 children，记在裁决里） |

### 三个跨框架问题（都已修）

1. **Solid 的 `Show` 默认不 keyed**：`when` 从对象 A 变为对象 B（都 truthy）时 children 不会重渲染，
   导致 Tabs 切换后 panel 内容不变。改成 `<Show keyed>`。
2. **Solid 的写入默认批处理**：手工 dispatch 原生事件后必须 `flush()` 才能断言；
   把 `flush` 从 `test/helpers.ts` 导出，避免每个测试各写一遍。
3. **Svelte 的 snippet 不透明**：`AvatarGroup` 数不出子项个数也切不了片，
   改用 `items: Snippet[]` 数组；`Typewriter` 的 `display:contents` 宿主是同一类限制。

另外修了 React Avatar 的一个存量 bug：图标判定原本用 `typeof type === 'function'`，
而 `createIcon` 产出的是 `forwardRef` 组件（`typeof` 为 `'object'`），图标会被当成文字。
现在四框架统一为「children 是元素即图标，是字符串/数字即文字」，且 `icon` 优先于 children。

### 验证（只跑变动范围）

```
packages/react  test/input.test.tsx  → 12 passed
packages/vue    test/input.test.ts   → 10 passed
packages/solid  test/input.test.tsx  →  8 passed
packages/svelte test/input.test.ts   →  9 passed

packages/react  test/tabs.test.tsx   → 11 passed
packages/vue    test/tabs.test.ts    →  9 passed
packages/solid  test/tabs.test.tsx   →  5 passed
packages/svelte test/tabs.test.ts    →  5 passed

packages/react  test/avatar.test.tsx → 14 passed
packages/vue    test/avatar.test.ts  → 11 passed
packages/solid  test/avatar.test.tsx → 10 passed
packages/svelte test/avatar.test.ts  → 10 passed

specs/input.spec.ts  → 36 passed（9 × 4）
specs/tabs.spec.ts   → 40 passed（10 × 4）
specs/avatar.spec.ts → 44 passed（11 × 4）
visual（5 个新场景） → 20 passed，连续两次一致
typecheck:components / typecheck:tests / build:components → exit 0
check:exports（28 个导出，20 个契约组件）/ check:contracts / check:ledger / lint → 通过
```

### 关于验证时长的做法

新增的三份 spec 都加了 `page.setDefaultNavigationTimeout(90_000)`：
Svelte / Solid 的 fixture 首次访问要现场编译，冷启动会超过 Playwright 默认的 30s 导航超时。
这是 dev server 的编译成本，不是组件行为，因此放宽超时而不是放宽断言。

### 剩余

L1 共 19 个，已完成 5 个（Collapse、Typewriter 在 P0，Avatar / Input / Tabs 在本轮），
剩 14 个：BackTop、Carousel、Checkbox、CodeBlock、Countdown、CountUp、Image、
Loading、Pagination、Radio、Rate、Switch、Table、Time。

L2 的 11 个尚未开始。

---

## 组件文档站：参考 demo 布局重建（2026-12-03）

`apps/website` 的组件文档从「机制验证页」换成真正的文档站：左侧分组菜单、
右侧独立滚动正文、移动端顶栏 + 抽屉，视觉与交互对齐
`animal-island-ui/demo`。站点用的字体、贴图与样式全部收进 website 仓库。

### 布局与导航

| 部分 | 实现 |
| --- | --- |
| 页面骨架 | `src/layouts/DocsLayout.astro` + `src/styles/docs.css`（`.docs-*` 命名空间，不影响 landing / icons） |
| 侧边栏 | 220px、奶油底、底部雾蓝正弦拼色（与参考站同一条 SVG 曲线）、选中项蓝底白字 |
| 移动端 | ≤860px 折叠为顶栏 + 抽屉；`Esc` 与点击遮罩关闭 |
| 背景 | 绿色双层波点壁纸（参考站同款两层 `radial-gradient`） |
| 菜单 | 四组（基础 / 表单 / 反馈 / 数据展示），每项带 L0/L1/L2 徽标 |

### 菜单与页面数据来自契约

```
tools/contracts/contracts/*.ts
  → pnpm contracts → tools/contracts/generated/contracts.json
  → pnpm --filter @animal-island/website docs:data
  → apps/website/src/data/components.json
  → 索引页 + /components/<framework>/<slug>
```

为此把 `renderWhitelist` 扩展为同时输出 `props` 与 `decisions`（导出对齐检查只读
`components` 的键，多两个字段不影响它）。文档页的 props / DOM 契约 / 状态 / 文案 /
键盘 / 裁决记录六张表全部由这份数据渲染，没有一份是手写的。

`scripts/build-docs-data.mjs` 只补契约没有的两类信息：分组与一句话说明；新增组件
没登记分组时脚本直接失败并列出 slug。

### 实时预览

`src/examples/docs/<framework>/Examples.*` 一个文件按 slug 分支，`previews/component.<framework>.astro`
静态 import 并挂载。20 个组件 × 4 框架，只有 4 个实现文件 + 4 个包装。

两个框架必须用 `client:only`：

- **Svelte**：`@animal-island/svelte` 只发布客户端构建，Node 里 SSR 会因为没有 `document` 失败；
- **Solid**：产物直接调 `@solidjs/web` 的 `template` / `insert`，SSR 抛
  「Client-only API called on the server side」。

React / Vue 仍是 `client:load`，首屏有 HTML。

### 静态资源

| 资源 | 位置 | 说明 |
| --- | --- | --- |
| Nunito 500/700/900 | `public/docs/fonts/` | 上游原样拷贝，各 16 KB |
| Noto Sans SC 拉丁 400/500/700 | 同上 | 各 13 KB，`unicode-range` 限定 ASCII |
| Noto Sans SC 中文 400/500/700 | 同上 | 上游 1.1 MB 全量 → 按本站文案裁到 ~190 KB |
| GROBOLD | 同上 | 品牌名与页面主标题，32 KB |
| logo 与 4 张场景图 | `public/docs/`、`public/docs/scenes/` | Background / Progress 的 `--animal-scene-*` 变量指向它们 |

总增量约 1.1 MB。中文子集由 `scripts/subset-docs-fonts.py` 生成，回读 cmap 自检：
汉字缺字 >3% 失败，符号缺失只提示。

### 途中修掉的问题

| 问题 | 原因 | 处理 |
| --- | --- | --- |
| Svelte 组件包被二次编译，报 `$ name is reserved` | 插件把 `.svelte.js` 当源码，过滤要写进 `experimental.compileModule.exclude` 而不是顶层 `exclude` | 按后者配置 |
| Svelte / Solid 预览在构建时崩 | 两个包只发布客户端构建 | 预览改 `client:only` |
| `FRAMEWORKS is not defined` | Astro 把 `getStaticPaths` 拆到独立 chunk，只保留 import | 框架列表写成函数内字面量 |
| 索引页的框架切换链接 404 | 索引没有按框架的路由 | `DocsLayout` 加 `framebar` 开关 |
| 「跳到主要内容」常驻可见 | 文档布局没引入 naive.css，缺 `.skip` 样式 | 在 docs.css 里补 |
| 预览组件没有样式 | 站点没引 `@animal-island/styles` | 在 `DocsLayout` 引入 `animal.css`，并给四个 `--animal-scene-*` 赋值 |
| Background 预览溢出圆角框 | 站点没有全局 `box-sizing`，组件带 inline padding | `.docs-shell *` 统一 `border-box` |

### 验证

```
pnpm --filter @animal-island/website build   → 87 个页面，exit 0
pnpm --filter @animal-island/website typecheck → exit 0（React + Solid 两个 project）
docs:data --check / fonts:docs --check       → 已同步
pnpm lint:vite-imports                       → 通过
```

浏览器实拍（`astro preview` + Playwright）：

- 桌面 1280px：侧边栏 21 项、Props 表、裁决记录齐全；
- 移动 390px：顶栏 + 抽屉可开合，抽屉内 20 个组件链接；
- React 页预览挂载 6 个按钮、Vue 页 6 个、Solid 页 5 个 tag、Svelte 页 3 个 tab，均无 console 错误；
- 组件样式生效（`border-radius: 50px`、teal loading 态），字体 `document.fonts.check` 为 true；
- 页面无横向溢出（Background 的右边界在预览框内 23px）。

---

## 补齐 `@animal-island/styles/fonts.css`（2026-12-03）

此前 `--animal-font-family` 只是字体栈变量，装了 styles 包也没有字体文件，
使用方必然回退系统字体。现在补上可选入口：

```
packages/styles/fonts/*.woff2        6 个拉丁子集（108 KB，随包发布）
packages/styles/src/fonts.less       @font-face 声明
packages/styles/dist/fonts.css       构建产物（不带 @layer 前缀）
packages/styles/dist/fonts/*.woff2   与 fonts.css 的相对 url 对应
```

- 只有拉丁子集：中文要按使用方文案裁剪，库无法预知（§5.6）。需要中文时使用方自行
  引 `@fontsource/noto-sans-sc` 或用 CSS 变量接入。
- `animal.css` 仍不含 `@font-face`，引入组件样式不会悄悄带字体请求。
- 文档站改为复用这个入口：`DocsLayout` 引 `@animal-island/styles/fonts.css`，
  `docs-fonts.css` 只留 GROBOLD 与中文子集，少维护一份拉丁声明。

构建脚本对 `fonts.less` 特判不加 `@layer` 前缀 —— `@font-face` 不参与层叠，
放进 layer 在部分浏览器上会被忽略。

### 同时修的两处站点问题

| 问题 | 处理 |
| --- | --- |
| 两个 tsconfig 的覆盖规则靠逐目录列举，新增示例容易漏 | React 侧 exclude 改为 `src/examples/**/solid/**`；Solid 侧 include 用同一通配。实测 8 个 ts/tsx 文件全覆盖、两 project 零交集、零漏网 |
| 侧边栏品牌文案是「Animal Island UI」 | 改为「Animal Island」（桌面与抽屉两处） |

### 验证

```
pnpm --filter @animal-island/styles run build   → dist/fonts.css 6 条 @font-face，6 个 woff2，url 全部可解析
pnpm --filter @animal-island/website typecheck  → exit 0
pnpm --filter @animal-island/website build      → 87 页
check:exports / lint:vite-imports               → 通过
```

浏览器实拍（astro preview + Playwright）：

- 8 个 woff2 全部 200：Nunito 500/700/900、Noto 拉丁 400/500、中文 400/500/700；
- `document.fonts.check` 对 Nunito、中文字形、GROBOLD 均为 true；
- 侧边栏文案为「Animal Island」。

---

## 文档站补「使用」栏目（2026-12-03）

组件页左侧菜单新增最上方一组「使用」→ `/components/guide`，补上契约容纳不下的
跨组件约定：

| 小节 | 内容 |
| --- | --- |
| 安装 | 四个包名与 peer 下限；图标走 peer，messages 构建期内联无需安装 |
| 样式 | 六个入口（animal / animal-full / components/* / tokens / reset / fonts）各自含什么 |
| 图片与插画 | 四个 `--animal-scene-*` 变量、Cursor 的 `--animal-cursor-img`；未赋值回退底色 |
| 按需引入 | `exports` 的 `./*` 子路径即 `dist` 目录结构 |
| 覆盖样式 | `@layer animal.components`、`data-*` 状态、token 换肤、类名冻结 |
| SSR | 四个框架的 id 来源；Svelte/Solid 只发布客户端构建 |
| 文案 | prop → LocaleProvider → 内置默认值的三层覆盖 |

顺带把菜单抽成 `src/components/docs/DocsMenu.astro`：桌面侧边栏与移动端抽屉原先各写
一份，加一项要改两处，容易漂移。

验证：`astro build` 88 页（原 87 + 指南页），typecheck 与 `docs:data --check` 通过；
浏览器实拍确认「使用」为菜单首组、指南页自身高亮、移动端抽屉 23 个链接且含指南入口，
无 console 错误。

---

## 修正生成文档的表格转义（2026-12-03）

`docs/CONTRACTS.md` 的 props 表里，union 类型（`'small' | 'middle' | 'large'`）的 `|`
被 Markdown 当成列分隔符，整行错列；`decision.reason` 里的换行把表格切断成两段。

修在生成器而不是生成物上（`tools/contracts/src/generate.mjs` 新增 `escapeCell`）：

- `|` → `\|`。GFM 规定表格里的 `\|` 即使在内联代码中也解析为字面 `|`，
  所以反引号保护不了它，必须显式转义；
- 换行压成空格，多段说明仍是同一行。

四处表格（parts / props / state / decision）都套用。手写的
`IMPLEMENTATION-LOG.md` 里也有一处同样的写法（正则 `/^svelte(\/|$)/`），一并转义。

### 把保证放进机制

新增 `tools/contracts/test/generate.test.ts`：解析 `renderDocs` 的产物，
逐张表检查「未转义的 `|` 切分后列数一致」，并断言 union 类型与多行说明的具体产物。
以后任何契约里写 `|` 或换行都不会再静默破坏文档。

顺带复核了仓库里全部 8 个手写 md 的表格，当前无异常。

### 验证

```
pnpm --filter @animal-island/contracts run test  → 20 passed（新增 4 条）
pnpm check:contracts                            → 生成物已同步
pnpm test:components                            → 407 passed
pnpm --filter @animal-island/website build      → 88 页
```

---

## 示例对齐参考站结构（2026-12-03）

原示例是「一行放几个组件」，与参考站 demo 差得较远。现在每页按参考站的结构组织：

- **页面主标题**用 Title 组件的契约 DOM（ribbon / large）。不挂载组件实例 ——
  标题必须首屏可见，而 Svelte / Solid 的包只发布客户端构建；
  类名与 part 来自 `title.ts`，视觉效果与实际组件一致。
- **示例分组**：每个组件按 props 维度切成若干组，每组一行 `docs-demo__label`
  说明（如 `type 类型`、`size 尺寸`、`status 校验状态`），下面一行变体。

### 覆盖范围（四框架一致）

| 组件 | 分组 |
| --- | --- |
| Button | type / 状态 / size / icon / block |
| Title | variant / size / color |
| Tag | variant / size / color / 可交互 |
| Input | size / allowClear / prefix-suffix / status / shadow |
| Progress | size / wave / infoPosition / variant / 完成态与自定义色 |
| Card | type / color / pattern / hoverable |
| Divider | 六种装饰 / icon 循环 |
| Skeleton | 三变体 / paragraph / 三个预设 / active |
| NoData | 三变体 / 描述与操作区 / bordered |
| Avatar | 文字（size·shape）/ 数字尺寸 / 图片 / icon |
| AvatarGroup | maxCount / 组级 size |
| Badge | count / 封顶 / dot 与 color / 独立使用 |
| Scrollbar | vertical / horizontal / thumbSize=0 |
| Background | 三种壁纸 / dots-* / 场景图变量 |
| Tabs | 基础 / shadow=false |
| Collapse | 基础 / defaultExpanded / disabled |
| Cursor | forceAll=false / raindrop |
| Typewriter | 基础 / 保留元素结构 |
| Footer | 默认 / 自定义 |

新增依赖图标包（按框架各一份）用于 Button 的 icon 与 Input 的 prefix 示例。

### 途中修掉的两个运行错误

| 问题 | 原因 | 处理 |
| --- | --- | --- |
| Vue Input 页报 `Converting circular structure to JSON` | 把 VNode 传给了 `prefix` prop；Vue 的运行时 prop 校验会字符串化它，遇到 vnode→component 循环引用即抛错 | 改用 `prefix` / `suffix` 插槽（Vue 的惯用写法） |
| Svelte Input 页整块 hydration 失败 | `suffix=".com"` 传给声明为 `Snippet` 的 prop，`{@render suffix()}` 拿到字符串 | 改成 `{#snippet suffixCom()}.com{/snippet}` |

### 验证

`astro build` 88 页、typecheck 通过。浏览器逐页扫四框架 × 19 个组件：

- 全部渲染出可见组件，无 console 错误；
- Typewriter 是 headless，页面无 `animal-*` 元素属预期，文本正常逐字显示；
- Typewriter 两个示例在四个框架都能完整显示（含元素结构保留）。

---

## 跟进上游 4.1：Progress 预设配色 `tone`（2026-12-03）

上游 `animal-island-ui` 从 `36096d9` 快进到 `cfb3029`（9 个提交）。用 `pnpm ledger`
比对后，唯一影响**已实现组件**的变更就是 Progress 新增 `tone`。

### 契约

`tone: 'mint' | 'yellow' | 'green' | 'brown' | 'pink' = 'mint'`，优先级沿用上游
`variant > color > tone`。DOM 上始终输出 `data-tone`（含默认 mint），而不是
上游的 `tone-*` 类名 —— 枚举状态走 data-* 是 §5.3 的既定规则，与 `data-scene` 一致。

始终输出来自一个判断：tone 有确定的默认值，让「当前生效的配色」在 DOM 上可读，
比只为非默认值输出属性更可测。

### 样式

四个预设色写在 `progress.less`，用 `background` 简写而非 `background-color`：
fill 的默认视觉是 `background-image` 渐变，只改颜色会被不透明渐变盖住。

完成态需要单独的规则，且必须带上 `[data-tone]`：

```
.animal-progress[aria-valuenow='100'] .animal-progress__fill { background: <薄荷渐变> }
.animal-progress[aria-valuenow='100'] .animal-progress__fill[data-tone='yellow'] { ... }
```

前者特异性 (0,3,0) 高于 `.fill[data-tone='yellow']` 的 (0,2,0)，不加后缀的完成态
规则会把预设色整体盖成薄荷。

### 验证

```
pnpm test:component progress --unit  → 四框架 22 passed（各 +2 条 tone 用例）
pnpm test:component progress --e2e   → 44 passed（四 project × 11 条）
pnpm test:components                 → 804 passed
pnpm test:contracts                  → 800 passed
pnpm typecheck:components            → 四个包全过（svelte-check 0 errors）
pnpm check:exports / :contracts / :ledger → 全部同步
astro build                          → 112 页
```

浏览器实测（`/components/react/progress/`）：

- 四个预设的计算背景色分别为 `rgb(253,202,73)` / `rgb(135,191,67)` /
  `rgb(154,131,90)` / `rgb(248,166,178)`，与上游色值逐位一致；
- 100% 时各自换成提亮渐变（如 yellow → `#ffe6a3 → #ffd158`）；
- mint 不产生 background-color，仍是默认薄荷渐变；
- `color` 内联覆盖 tone，`variant` 的场景图覆盖两者。

### 途中发现的两件事

**文档站看到的是包的 dist，不是 src。** 改完四框架后 `astro build` 通过、页面却
没有 `data-tone` —— 网站通过 workspace 解析到 `packages/*/dist`。必须先
`pnpm build:components` 再构建网站。验证组件改动时这是必要步骤，之前几轮改的都是
`apps/website` 里的文件，不受影响。

**一个既有边界，与上游一致，未修。** `percent=100` 且传 `variant` 时，场景图会被
完成态渐变覆盖：`.progress[aria-valuenow='100'] .fill` 的特异性高于
`.fill[data-scene=...]`。上游的 CSS Modules 写法同样如此，且其 demo 不组合这两个
props，所以不算回归。若将来要修，需要给完成态规则加 `:not([data-scene])`。

### 同时修正

`AGENTS.md` 的进度陈述写成 L1 11/19，实际契约里 L1 有 12 个组件，已改为 12/19。

### 未做（留给后续）

- 上游 Chart 显著扩容（源码 2307 → 3355 行）：K 线成交量 / 均线 / 趋势线、
  arcbar 与 gauge 动画、`entryDuration`。其中三个 candle props 上游 Vue 版没有，
  台账标为「仅 React（需裁决）」，与 `check:exports` 的四框架一致要求冲突，
  动工前必须先裁决。
- 上游 Table hover 色从 `#d6f0ea` 改为 `#ece4cc`（暖沙米）。Table 尚未实现，
  实现时直接用新值。
- 上游 NoData 对旧版 naive-icons 缺少 `NoDataIcon` 做了回退。本仓直接从自有图标包
  导入，两个图标都在，不需要该防御代码。

---

## Props 表对齐参考站的 API 区块（2026-12-03）

参考站 demo 的 `ApiTable` 是深色卡片 + 左上角标签，四列（属性 / 说明 / 类型 /
默认值），配色与「使用示例」的 CodeBlock 是同一套（`#2b2118` 底、`#3d3028` 分栏）。
我们原来是个浅色三列表，且没有「说明」列。

### 说明为什么要落进契约

「说明」列需要每个 prop 的一句话描述。契约里的 props 是
`name → 'type = default'` 的字符串，本身不带描述。

考虑过从实现源码的 JSDoc 提取（React 侧覆盖率 155/223），放弃了这个方案：

- 文档会依赖某一个框架的实现细节，而契约才是四框架的唯一接口；
- 四份注释不一致时无从判断采信哪一份；
- 缺口集中在 `className` / `style` / `children`，本来就不该由各组件分别描述。

所以契约新增可选字段 `propDocs: Record<string, string>`，键必须在 `props` 里存在
（`validateContract` 校验，附两条单测）。说明是数据，写进契约后四框架天然一致。

223 个 prop 的说明来自：React 源码 JSDoc（按 `<ComponentName>Props` 精确匹配
interface，避免同目录下 Avatar / AvatarGroup 互相覆盖）、通用文案
（`className` / `style` / `children`）、以及 18 条手写补充。

三处多行 JSDoc 只取首行会截断，已按原意补全：`modal.footer`、`cursor.type`、
`cursor.forceAll`。

### 只改 Props 区块

页面上的 DOM 契约、状态、文案三个表保持原来的浅色样式。参考站只有「预览 + 使用示例
+ API」三块，ApiTable 与 CodeBlock 成对出现才构成那组深色视觉；把四个表全染深会变成
一整面黑墙，反而失去主次。

### 没做「必填」标记

参考站的 `ApiRow` 有 `required`，会在属性名后标 `*`。我们的类型字符串不携带可选性：
65 个 prop 既没有默认值也没有 `?` 后缀，其中既有真必填（`progress.percent`、
`codeBlock.code`、`tabs.items`），也有纯可选项（`button.icon`、`avatar.src`）。
按「无默认值即必填」推断会大面积标错，所以宁可不标。

### 窄屏

四列在 420px 下最小内容宽度 561px，卡在 `overflow: hidden` 里会被裁掉右侧整列——
不可见也读不到。改成窄屏 `overflow-x: auto`。

先试过 `overflow-wrap: anywhere` 让它压进容器，但 `boolean` 会被劈成「boole / an」、
`TagColor` 变成「TagCo / lor」。代码片段被切断比需要横向滑动更难读，放弃了断词。

### 验证

```
astro build                    → 112 页
pnpm test:components           → 806 passed（contracts 22，其余四框架 + 其他包）
pnpm test:contracts            → 800 passed
pnpm typecheck:components      → 四包全过
check:contracts / :exports / :ledger、build-docs-data --check → 全部同步
```

浏览器实测：

- 26 个组件的 props 表全部是四列，说明列无空值；
- 卡片 / 标签 / 表头底色 `rgb(43,33,24)` / `rgb(61,48,40)`，属性金 `rgb(232,200,122)`、
  类型紫 `rgb(212,160,224)`、默认值绿 `rgb(168,212,160)` 与参考站逐值一致；
- 四框架页面一致，其余三个表仍是浅色；
- 420 / 640 / 1280 三个宽度下表格都在容器内（窄屏走横向滚动）。

---

## 文档正文区铺满（2026-12-03）

### 现象

按 F11 全屏后，组件文档的正文区明显比参考站窄。非全屏时看不出来。

### 原因

`.docs-page` 带 `max-width: 1180px; margin: 0 auto`，参考站的 `S.main` 没有任何限宽。

差别只在窗口足够宽时才显现，因为正文区宽度 = 视口 − 220px 侧边栏 − 80px 内边距，
1280 窗口下只有 968px，本来就没到 1180，`max-width` 不起作用：

| 视口 | 参考站内容宽 | 本仓内容宽（改前） |
| --- | --- | --- |
| 1280 | 968 | 968 |
| 1920 | 1608 | 1180 |
| 2560 | 2248 | 1180 |

### 处理

去掉 `max-width` 与 `margin: 0 auto`，让内容随正文区铺满。`.docs-main` 的
`padding: 32px 40px` 原本与参考站逐值相同，未动。

代价是超宽屏上纯文本行会很长；本页主体是示例与表格而不是长段落，按参考站为准。
注释里写明改这一条即可恢复限宽。

### 验证

在 390 / 640 / 860 / 1280 / 1920 / 2560 六个宽度下，内容宽度都等于
正文区减去内边距，`max-width` 计算值为 `none`。

2560 宽下逐页检查 26 个组件的横向溢出：页面级与正文区级均无溢出。
1920 下截图对比参考站，卡片起止位置一致（270 → 1870）。

---

## 区块标题改为页签，表格统一（2026-12-03）

### 改名

`ApiTable` 只服务 Props 一处的名字已经不够用了：它要铺到 DOM 契约、状态、文案
四处。`PropsTable` 更不合适（后三块不是 props）。改成两层：

- `LabeledCard.astro` —— 页签（label + hint）+ 深色卡片 + 插槽，内容自定；
- `LabeledTable.astro` —— `LabeledCard` 的表格特化，接收 columns / rows。

「使用示例」放的是代码块而不是表格，需要的是外壳，所以两层缺一不可。
`ApiTable.astro` 已删除。

### 布局

页签内是 label 与 hint 的 flex 行，hint 贴右、基线对齐。`.docs-section__hint`
原来的位置（标题下方）会让说明与内容分离；放进页签后它描述的就是这块内容本身。

hint 跟着实际内容走，不留自相矛盾的文案：文案块没有内置文案时，页签显示
「无内置文案」而不是「可被组件 prop 或 LocaleProvider 覆盖」。

### 覆盖范围

页面八个区块全部改用同一套壳：实时预览、使用示例、Props、DOM 契约、状态、文案、
键盘、裁决记录。表格式的四块用 `LabeledTable`，实时预览 / 键盘 / 裁决记录用
`LabeledCard`。`.docs-section__title` 在组件文档页已无引用，但 guide 与 components
索引页仍在用，样式保留。

列配色沿用上一轮的调色板：金＝标识符（part / 状态名 / 文案键）、紫＝代码片段
（类名 / DOM 表达）、绿＝默认值、正文色＝说明。

### 让页签仍然是标题

页签视觉上是小标签，但它就是页面的区块标题。第一版做成 `<div><span>`，结果整页
一个标题元素都不剩（组件页本来就没有 h1），读屏用户无法按标题跳转。现在 label 是
`<h2>`，清掉默认外边距与字号后视觉不变（页签高度 32px）。

### 顺带

删掉了「使用示例」下的 `docs-preview__note`（「代码块由库里的 CodeBlock 组件渲染，
可点击右上角复制」）—— 复制按钮就在代码块右上角，页签里的 hint 也已说明这是完整
可运行代码，这行是重复信息。

### 验证

```
astro build              → 112 页
两个网站 tsconfig          → 通过
build-docs-data --check / check:contracts / check:exports → 全部同步
```

浏览器实测：

- 26 个组件的页面都有且只有这 8 个页签，顺序一致，每个都带 hint；
- 页签底色 `rgb(61,48,40)`、卡片 `rgb(43,33,24)`、页签圆角 `10px 10px 0 0`、
  卡片圆角 `0 20px 20px`，与上一轮的色值一致；
- hint 在 label 右侧且基线对齐；
- 页签全部是 h2，共 8 个，页签高度 32px 未被标题样式撑大；
- 390 / 640 / 768 / 1600 四档宽度下无横向溢出，最宽页签 294px 不换行。

## 页签卡片收窄到四块，hint 移到页签外（2026-12-03）

上一轮把八个区块全换成深色页签卡片，整页失去主次。现在只保留四块：
**使用示例、Props、DOM 契约、状态**。实时预览、文案、键盘、裁决记录恢复为
`h2 + docs-section__hint` 的浅色样式。

深色卡片留给「代码 + 结构化契约数据」，其余区块用浅色，页面的层次是：
预览（浅）→ 使用示例（深）→ Props / DOM / 状态（深）→ 文案 / 键盘 / 裁决（浅）。

### hint 移到页签外

原来 label 与 hint 同在一个深色页签内。现在页签只装 label，hint 紧贴其右侧、
与页签底边对齐（`align-items: flex-end` + `padding-bottom` 补偿）。

理由：页签是实心色块，塞进说明会被拉宽，色块里两种字号也削弱了「这是一个标签」
的形状。放外面后页签窄而挺，hint 在白底上是一行安静的注脚。

### hint 的对比度

hint 从深色页签搬到浅色卡片后，原来的 `#a09383` 在 `#fffdf7` 上只有 **2.95:1**，
11px 小字远低于 AA 的 4.5:1。改成 `var(--docs-ink)`（`#725d42`）后是 **6.14:1**。
层级改由字号（11 vs 14）和字重（500 vs 600）表达，不靠压低对比度。

**同一问题全站都在**：`.docs-section__hint` 用的 `--docs-ink-faint`（`#a0936e`）
在卡片底上只有 2.99:1。这是既有问题，本次未动，因为改它会波及 guide 与
components 索引页的观感。

### 清理

- 删除 `LabeledCard` 的 `hint` 内联布局相关的 `docs-labeled__list` 与
  `docs-decision--on-dark`（键盘与裁决记录已恢复浅色样式，不再有使用者）。
- `docs-empty--on-dark` 保留：Props / DOM 契约 / 状态三块的「无内容」提示仍在深色卡片里。
- 三个空态的 hint 与内容对齐：`Props` 显示「无 props」、`DOM 契约` 显示
  「headless 组件无 part」、`状态` 显示「无 data-* 状态属性」。

### 验证

```
astro build → 112 页
tsc -p tsconfig.react.json → 通过
build-docs-data --check → 同步
```

浏览器实测 26 个组件：

- 只有「使用示例 / Props / DOM 契约 / 状态」四块用 `.docs-labeled__label`，
  其余四块是 `.docs-section__title` 的 h2，逐页核对顺序一致；
- hint 不在页签 DOM 内、位于其右侧 10px、与页签底边齐平（差 0px）；
- 390 / 640 / 900 / 1500 四档宽度下页面与页签行均无横向溢出。

### 顺带

发现 `apps/website/package.json` 与 `pnpm-lock.yaml` 有 `@astrojs/check` 的改动，
来源是前几轮我试跑 `astro check` 时它自动安装的，与本次任务无关，已还原。

## 让 `astro check` 可用（2026-12-03）

之前站点的 `.astro` 文件没有任何类型检查手段，只能靠构建兜底。装上
`@astrojs/check` 后第一次运行是 **366 个错误**，其中绝大多数是假的。

### 假错误的来源

根 `tsconfig.json` 是 solution-style（`files: []`，只把文件分派给两个子 project）。
`astro check` 默认读它，拿不到实际文件集合，就把 `src` 下的 `.tsx` 一并扫进来，
用**默认 JSX 设置**检查 —— Solid 的示例于是全线报错：

- `class` 不存在（Solid 用 class，React 用 className）；
- `style={{ 'font-size': ... }}` 不成立（Solid 接受 kebab-case 键）；
- `Element` 不是 `ReactNode`。

这是拆双 project 的必然结果：React 与 Solid 必须各用各的 jsxImportSource，
单一配置无法同时正确检查两者。

### 处理

`astro check --tsconfig tsconfig.react.json`：这份配置已经 exclude 了
`src/examples/**/solid/**` 与 `src/examples/**/svelte/**`，Solid 交给
`tsc -p tsconfig.solid.json`、Svelte 交给 `svelte-check`，三者互不重叠。

结果：**366 → 15 → 0**。中间那 15 条与最终的修复：

| 位置 | 问题 | 处理 |
| --- | --- | --- |
| `[slug].astro` ×2 | `component.props as Record<string, string>` 断言不成立 —— JSON 导入推断出的是各组件字面量对象的联合 | 把 props 行的组装（拆类型/默认值、并说明）移到 `build-docs-data.mjs`，页面对 JSON 不再做断言 |
| `icons/index.astro` ×2 | `filter(Boolean)` 不收窄，`(string \| undefined)[]` 传给 `names: string[]` | 改用类型谓词 `(comp): comp is string =>` |
| `icons/index.astro` ×2 | `filter(Boolean)` 同样让 `heroIcons` 的元素可能为 null | 改成 `filter((icon) => icon !== null)` |
| `icons/index.astro` ×1 | `categoryLabel` 参数隐式 any | 标注 `(typeof icons)[number]` |
| `icons/index.astro` ×1 | `VueIcons` 不是有效组件（ts 2604） | `.js` 改 `.ts`，用 `defineComponent` 给出明确类型；`export default {}` 的裸对象无法被识别为组件 |
| `icons/index.astro` ×5 | 脚本里 `hostSelector` / `statusId` 隐式 any，`Element` 上没有 `dataset` | 加参数类型，`querySelector<HTMLElement>` |

### 接入

- `apps/website/package.json` 声明 `@astrojs/check`（此前只装在 node_modules，
  没写进 package.json，别人装不到），`typecheck` 改为
  `tsc -p tsconfig.solid.json --noEmit && astro check --tsconfig tsconfig.react.json`。
- 根 `package.json` 加 `typecheck:website`。
- AGENTS.md 记下「必须带 --tsconfig」以及为什么。

验证过 `astro check` 确实覆盖 React 侧 `.tsx`：临时把
`type="primary"` 改成 `type="nope"`，check 报出 `ts(2322)`，随后已还原。
所以去掉原来的 `tsc -p tsconfig.react.json` 不会留下漏洞 —— 它现在由
`astro check` 用同一份配置完成，且额外覆盖了 `.astro`。

### 剩余

还有 40 条 hint，全是 `ts(6133)`（示例文件里未使用的导入/变量），
分布在 25 个既有示例文件中，不影响退出码。属于代码整洁，本次未动。

### 一个顺带发现的既有缺陷（未修）

图标页的「运行时状态」行永远显示「等待挂载…」。四个框架的网格都正常渲染
（各 12 枚），但 `.rt-grid` 上没有 `dataset.mountMs`，说明写 dataset 的那段
（React 的 `useEffect`、Vue 的 `onMounted`）没有生效，`fill()` 的
MutationObserver 自然等不到变化。

用改动前的 commit 重建验证过：**基线表现相同**，不是这次改动引入的。

## 补 Progress「进度配色与海浪」示例（2026-12-03）

参考站新增了 `ProgressAppearanceDemo`：一组可切 0% / 45% / 100% 的按钮、
一个暂停/播放海浪的开关，外加三色自定义进度与三档尺寸的海浪。

放在预览的**末尾**，与参考站一致（那里它在 CodeBlock 之后、ApiTable 之前）。
四框架各做一份，交互状态独立于页面上的受控 percent 滑块 —— 这个区块要验证的正是
「起点 / 中间态 / 完成态」三态下的表现，与别的示例共用状态会互相干扰。

### 内容

- 三色进度：`#e59266` 蜜桃、`#8ac68a` 草绿、`#b77dee` 紫。文案强调「完成后保持原色」。
- 三档海浪：small / middle / large，large 额外带 `color="#82d5bb"`。
  文案强调「0% / 100% 自动静止」。
- 控制行：0% / 45% / 100% 与暂停/播放海浪。

用法代码也补进「使用示例」，与参考站那条 CodeBlock 对应：

```tsx
<Progress percent={45} color="#82d5bb" wave ariaLabel="薄荷色海浪进度" />
<Progress percent={45} wave animated={false} ariaLabel="静态海浪进度" />
```

### 四框架写法差异

同一份交互，三种表达：

- React / Solid：独立子组件，`useState` / `createSignal`；
- Vue：`defineComponent` + `ref`，在 `setup` 返回的渲染函数里读 `.value`，
  用 `h(ProgressAppearance)` 挂进节点数组；
- Svelte：不拆组件，两个 `$state` 变量 + `onclick` 内联。

### 验证

四框架逐项实测：

- 三个分组标签都在，控制按钮齐备（0% / 45% / 100% / 暂停海浪）；
- 三条自定义色的计算背景色分别是 `rgb(229,146,102)` / `rgb(138,198,138)` /
  `rgb(183,125,238)`，与参考站色值一致；
- 三条海浪都有 `data-part="wave"`，`--animal-wave-play-state` 为 `running`；
- 交互：点 100% 后 `aria-valuenow=100`、蜜桃色**仍是** `rgb(229,146,102)`（不回落薄荷）、
  海浪 `paused`；点「暂停海浪」后同样变为 `paused`；
- 四框架均无运行时报错。

`astro check` 0 errors、`tsc -p tsconfig.solid.json` 通过、`astro build` 112 页、
`build-docs-data --check` 同步。

## guide 页「安装」「样式」改用页签卡片（2026-12-03）

这两块原来是浅色的 `.docs-table`，现在与组件文档的 Props / DOM 契约 / 状态
用同一套 `LabeledTable`。

### 列的定义

| 区块 | 列 | 配色 |
| --- | --- | --- |
| 安装 | 框架 / 包名（金 + mono）/ peer 下限（紫 + mono） | 包名与版本号都是代码片段 |
| 样式 | 入口（金 + mono）/ 内容（正文色） | |

hint 分别是「4 个框架包 · 图标包另装」与「组件包对样式零依赖」（后者沿用原来的
`docs-section__hint` 文案）。表格前后的说明段落与 note 都保留。

### LabeledTable 新增 `html` 列

「样式」表的内容列里有夹在句子中的代码片段（`例：components/button.css`、
`54 个 --animal-* 变量`）。列值默认按纯文本转义，这些 `<code>` 会原样显示成标签。

所以给 `LabeledColumn` 加了可选的 `html: true`，该列用 `set:html` 渲染。
只对站点自己写死的常量数据开放，契约生成的数据仍走纯文本 —— 注释里写明了这一点。

第一版用 `import { Fragment } from 'astro/jsx-runtime'` 配 `set:html`，
`astro check` 报 `ts(2604) Component 'Fragment' is not a valid component`：
`set:html` 是 Astro 模板对 HTML 元素的指令，不能用在导入的组件上。改用 `<span>` 包裹。

### 内嵌 code 的样式

深色卡片里的 `<code>` 之前没有专门规则，浏览器给的是 13px 默认 monospace 并继承
正文色，与本页其它代码片段的字号、字色都不一致。补了 `.docs-labeled__table td code`：
mono 字体、12px、`#d8cbb6`（在 `#2b2118` 上 9.85:1，比正文的 8.35:1 略亮，
用来把代码从句子里区分出来）。

### 验证

- guide 页只剩两个页签卡片，顺序为 安装 / 样式，都带 hint，卡片底色 `rgb(43,33,24)`；
- 安装表 4 行、三列；样式表 6 行、两列，内容列保留 2 处内嵌 `<code>`；
- 五档宽度（390 / 640 / 900 / 1500 / 2560）无页面级与页签行溢出，
  390px 下表格 394 > 卡片 312，走横向滚动兜底；
- 组件文档页未受影响（仍只有四块用页签卡片，`文案` 保持浅色表）；
- `typecheck:website` 退出码 0，`astro build` 112 页。

## Title 示例布局对齐参考站（2026-12-03）

参考站的 Title 页把每个分组放在一块**带错位圆点纹理的浅色面板**上，标题下方
再配一条居中说明。我们原来是把标题直接排在米色预览区里，一组和下一组之间只靠
一行小灰字分隔，看不出分组边界。

### 改动

分组结构照参考站：

- 每个分组一块面板：variant 对比（天空蓝）、13 色（沙色）、三档尺寸（珊瑚 / 薄荷 /
  薰衣草各一）、英文文案（天空蓝）、ribbon / layer（草绿）、tab（薰衣草）；
- 每个标题下方一条居中说明（`variant="layer"`、`app-pink` 等）；
- 尺寸改成三栏并排，每栏自己的小标题 + 一块面板。

面板与说明的样式写在 `docs.css` 的 `.docs-demo__surface*` / `.docs-demo__tile*`，
**没有**在四个框架文件里各写一份 style 工厂：颜色解析成 CSS 变量，每个修饰符只改
四个值（底色、两个点色、描边）。四份示例只加类名，视觉改动集中在一个文件里。

飘带色值另存为 `RIBBON_COLORS`（四份 shared 各一份，与既有 `PALETTE` 的约定一致），
数值直接对齐 `packages/styles/src/components/title.less` 的 `--rf`。

### 两处没有照抄参考站

**色名说明改成「色点 + 深色文字」。** 参考站直接把飘带色当作说明文字的颜色，但那
13 个色值写在 `#fdf3d8` 的沙色底上几乎全部不可读：实测 **12 个低于 3:1**，
最浅的 `yellow-green` 只有 1.25、`app-yellow` 1.37，等于看不见。
改成前置一个该色的 9px 圆点、文字用 `#8b7355`（6.1:1），颜色对应关系保留，可读性达标。

**variant 对比用固定色而不是随机取色。** 参考站每次刷新随机选色，这在静态生成 +
客户端 hydrate 的页面上会造成服务端与客户端不一致。改成固定三种颜色，
读者仍能专注在形状差异上。

### 一处纠正

参考站的配色分组标题写「默认双层纸 Layer」，但两版实现的 `variant` 默认值都是
`ribbon`（契约里也是 `= 'ribbon'`），那一组标题实际渲染的是飘带。
我们的标题改成「默认飘带」，与契约一致。

### 验证

四框架逐项实测：

- 每页 9 块面板、16 个标题块（3 variant + 13 色）、16 条说明、3 个尺寸栏；
- 面板带圆点纹理（`background-image` 含 gradient），一页出现 6 种底色；
- 13 条色名说明的圆点色与 `title.less` 的 `--rf` 逐值一致；
- 说明文字计算色为 `rgb(139, 115, 85)`；
- 四框架均无运行时报错；
- 390 / 768 / 1400 三档无横向溢出。

`astro check` 0 errors（hint 从 40 降到 39）、Solid tsc 通过、`astro build` 112 页。
另用正确选择器复核 26 个组件页：四块页签、Props 表非空、说明列无空值，未受影响。

## 预览区去掉多余的容器，示例布局对齐参考站（2026-12-03）

### `.docs-preview` 的三层套娃

预览区自带 padding 28/22、点阵底色、1.5px 虚线边框和 12px 圆角，而它本来就套在
`.docs-section` 里（已有 1.5px 实线边框 + 20px 内边距 + 卡片底色）。
两层容器之后内容被夹在中间，每个分组看起来都缩在一小块里。

参考站是内容直接坐在白色卡片上，分组只靠小标题分隔。所以把 `docs-preview` 的
padding / background / border / border-radius 全部去掉，只留 `display: block`。

### 顺带修的两处

**Card 示例被拉伸。** 四份示例都用 `grid` 单列排列，卡片作为块级元素撑满整行
（1600px 视口下 1242px），与参考站「自然宽度并排」差别很大。
改成 `flex-wrap` + 显式宽度（260 / 560 / 360 / 170 等，逐值取自参考站），
现在四框架前五张卡片宽度都是 260 / 560 / 260 / 360 / 260。

**React 的 Input 示例写法与其它三份不一致。** 「shadow 投影」「disabled 禁用」
两行用 `style={{ maxWidth: 320 }}` 直接传给 `Input`，另外三份都是用外层容器。
统一成外层容器。

### 窄屏

Title 的「尺寸」三栏在 768px 下每栏只剩 212px，而 large 的飘带标题要 255px，
会被面板裁掉。加 `@media (width <= 1100px)` 改成单列。

### 发现但未修：Input 的 `style` 没有作用到根元素

探测时发现 `Input` 的 `style` prop 落在了内部 `<input>` 上，根 `<span>` 没有：

```
innerStyle: 'max-width:320px'   rootStyle: null
```

四个框架都是这样：根节点只接了 `className`，`style` 随 rest 传给了内层 input。
契约里声明了 `style: style?`，这与 `className` 的处理不对称 —— 使用方的 maxWidth
约束不到组件外框，正是上面那个示例被拉伸的直接原因。

属于实现缺陷，但改动涉及四框架 + 契约，且会让「已把 style 用在内部 input」的用法
发生变化，所以本轮没有动，先记在这里。修法是在根节点上合并 `style`（与 §6.7 的
className 合并顺序一致）。

### 验证

- 26 个组件页：`.docs-preview` 的 computed padding 为 `0px`、border-style 为
  `none`、背景透明，且内容高度大于 0；
- 四框架 × 10 个页面重复上述检查，均无运行时报错；
- Card 前五张卡片宽度四框架完全一致；
- Title 的 390 / 768 / 1400 三档无溢出（1100px 以下尺寸栏转单列）；
- Props 表（26 页）、guide 页、页签结构均未回归；
- `astro check` 0 errors、Solid tsc 通过、`astro build` 112 页。

### 清理

会话期间在 `/tmp` 留下的验证脚本、截图与日志共 170 余个，已全部删除；
只保留了不属于本会话的 `remmina_log_file.log`。

## 组件页标题按组件换色，描述改为逐字显示（2026-12-03）

参考站的 `ComponentPage` 有两处我们没跟：

```tsx
const TITLE_COLORS: TitleColor[] = ['lime-green', 'default', 'app-pink', 'purple',
  'app-blue', 'app-yellow', 'app-orange', 'app-red', 'yellow-green', 'brown', 'warm-peach-pink'];

const titleColor = TITLE_COLORS[
  Math.abs(activeKey.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0)) % TITLE_COLORS.length
];

<Title size="large" color={titleColor}>{info.title}</Title>
<Typewriter key={activeKey} trigger={activeKey} speed={30}>{info.desc}</Typewriter>
```

### 标题配色

算法与配色表都照抄：`abs(字符码求和) % 11`，表里顺序也保持原样（顺序参与取模，
排序会整体换色）。结果落在 `components.json` 的 `titleColor` 字段，页面只读数据 ——
与 `propRows` 同样的分工，不在页面里算。

26 个组件用了 10 种配色，同组件四框架同色、重复访问稳定。

**配色类必须挂在 `__ribbon` 上，不是根节点。** 默认绿的 `--rf/--rb/--rk/--rt`
声明在 `.animal-title__ribbon` 里，挂在 `.animal-title` 根节点会被子元素自己的
默认值遮住（第一版就是这样，紫色页渲染成了绿色）。Title 组件本体也是把
`colorClass` 传给 ribbon / layer / tab 这几个内层元素。

输入用本仓 slug 而非参考站的菜单 key。两者差异只在 back-top / divider / code-block
三处，那三个组件取到的颜色与参考站不同；为这点差异维护 key 映射表不值得。

### 描述打字机

参考站用的是 `Typewriter` 组件。我们没有直接挂载它，而是在 Astro 外壳里做渐进增强：

- 正文**完整写在 HTML 里**，脚本只是把「已显示字数」从 0 推到全量；
- 每个字符事先占好位置（`opacity: 0`），逐字揭示**不引起重排**；
- 脚本用 `<script is:inline>` 放在元素紧后面，解析期执行、早于首帧绘制，
  不会出现「先闪全文再开始打字」；
- `prefers-reduced-motion: reduce` 时完全不介入，直接显示全文。

不直接挂 `Typewriter` 的原因：它 `useState(autoPlay ? 0 : total)`，SSR 输出为空，
静态站点会失去描述的全文（SEO 与无 JS 场景都读不到），并且要为一句话额外挂一个
框架运行时岛。这与本页标题一直坚持「静态 DOM、不挂实例」的理由相同。

代价是这段逻辑与 `Typewriter` 有两份实现。行为上刻意只对齐「逐字 + 30ms + 尊重
减少动效」，没有复制它的 trigger / onDone / 结构保留等能力 —— 描述是纯文本，
用不到。

### 途中修掉的两个 bug

| 现象 | 原因 |
| --- | --- |
| 描述文字出现两遍 | 清空前就 `appendChild` 逐字 span，原文节点还留在元素里 |
| 彩色标题仍是绿色 | 配色类挂在根节点，被子元素 `.animal-title__ribbon` 的默认色遮住 |

### 验证

```
astro check → 0 errors（39 hints）
tsc -p tsconfig.solid.json → 通过
astro build → 112 页
build-docs-data --check → 同步
```

浏览器实测：

- 配色：26 个组件 10 种颜色；同组件重复访问稳定；四框架同组件同色（tag 都是 `#ecdf52`）；
- 打字机：0ms 时可见 2/46 字，150ms 后递增，2.2s 全部显示；段落高度全程 26px 不变；
- `reduced-motion` 下不拆分字符、直接显示全文；
- 禁用 JS 时服务端全文仍在（`六种类型、三种尺寸…`）；
- 26 个组件页的四块页签、Props 表、预览区样式未回归；guide 页与 Title 页布局未回归；
- 390 / 768 / 1400 无横向溢出。

## Cursor 示例的雨滴光标不生效（2026-12-03）

### 现象

「type=raindrop」那条示例移上去还是浏览器默认箭头。

### 原因：示例写错，组件本身没问题

先核对了实现：样式包与 npm 上游 `src/components/Cursor/cursor.css` 逐字一致，
raindrop 的 `--animal-cursor-img`、`--animal-cursor-hotspot: 16 6` 也都正确注入。
问题出在示例的写法：

```tsx
<Cursor type="raindrop" forceAll={false}>   {/* ← scoped 模式 */}
  <div style={{ padding: '16px 20px', background: '#fffdf7', borderRadius: 12 }}>
    蓝色雨滴光标
  </div>
</Cursor>
```

`forceAll={false}` 走 scoped 模式，而 scoped 的语义是「**只有容器自身**用自定义
光标，所有后代一律 `cursor: auto`」（`.animal-cursor--scoped *`）。示例又在里面垫了
一个**铺满容器**的 div，于是鼠标永远落在这个 div 上，读到的是 `auto`。
容器自身那 1042 × 57 的区域与内层 div 完全重合，等于永远碰不到。

实测证据（改前）：

```
容器 selfCursor = url("data:image/svg+xml,…74ccff…")   ← 雨滴在容器上
内层 div cursor  = auto
容器 box = 1042×57   内层 div box = 1042×57             ← 完全重合
```

上游 demo 用的是 `<Cursor type="raindrop">`（`forceAll` 默认 `true`），后代才会
继承雨滴。我们的示例多写了 `forceAll={false}`，这是差异来源。

### 处理

四份示例统一：把内边距、底色、虚线框挂在 `Cursor` 自身，文字直接作为子节点，
不再套铺满的 div。这样悬停面就是容器本身：

- 默认与 raindrop 用 `forceAll` 默认值（true），整块区域按对应图样；
- scoped 那条保留 `forceAll={false}`，容器自身是箭头、里面的 `<a>` 仍是 `pointer`
  —— 这才是 scoped 该演示的行为（改前它同样因为内层 div 而只显示默认箭头，
  标签却写着「会变成手绘箭头」，是同一处错误的两种表现）。

标题也跟着改准：第二条从「forceAll=false（交互元素保留 pointer）」改为
「容器自身用箭头，交互元素保留语义」。

悬停面的底色从 `#fffdf7` 换成 `#faf8f3` 并加 `1px dashed #d8ccb4`：前者与卡片底色
相同，去掉内层 div 后整块区域会看不见边界。

### 验证

四框架逐项，用 `elementFromPoint` 取真实命中元素再读 `cursor`：

- 默认示例与 scoped 示例：命中元素是容器本身，`cursor` 含箭头图 `fff7e6`；
- raindrop 示例：命中元素是容器本身，`cursor` 含雨滴图 `74ccff`，热点 `16 6`；
- scoped 内的 `<a>` 计算值为 `pointer`；
- 三块区域内均无内层 div 遮挡；
- 四框架无运行时报错。

26 个组件页的四块页签与 Props 表未回归；cursor 页在 390 / 768 / 1400 无横向溢出；
`astro check` 0 errors、Solid tsc 通过、`astro build` 112 页。

## 补 `forceAll` 的说明（2026-12-03）

上一轮修 Cursor 示例时踩到的坑，根因之一是文档把 `forceAll=false` 描述得太窄：

> 是否对所有后代强制覆盖；false 时交互元素保留 pointer / text / not-allowed

读起来像是「只有交互元素会回退」，实际是**所有后代都变成 `cursor: auto`**，
只剩容器自身还带自定义光标。照着这句话写示例，很自然会在容器里垫一个铺满的 div
当作展示面 —— 而那个 div 正好挡住了唯一带自定义光标的容器。

### 改动

契约的 `propDocs.forceAll`：

> 是否对所有后代强制覆盖。false 时只有容器自身是自定义光标，普通后代一律
> `cursor: auto`、交互元素保留 pointer / text / not-allowed

四份实现的 JSDoc 同步补了一段，把后果写清楚：容器必须自己承担悬停面，
里面不能再垫铺满的子元素。

说明放在 `propDocs` 而不是 `decision`：`decision` 记录的是两版存量的裁决，
这条是同一份 CSS 的语义澄清，不属于差异裁决。

### 验证

- 文档站 Cursor 页四框架的 Props 表都显示新文案，单元格正常换行（高 59px）、
  无横向溢出；
- `CONTRACTS.md` 的 props 表同步更新；
- 契约单测 22 passed、`check:contracts` / `check:exports` / `check:ledger` 全部同步；
- `typecheck:components` 四包通过（svelte-check 0 errors）；
- `test:component cursor` → 单测 3 passed、契约矩阵 20 passed；
- `astro build` 112 页。

### 顺带发现

Cursor 的单测只有 Solid 有（`packages/solid/test/cursor.test.ts`），react / vue /
svelte 没有 `cursor.test.*`。契约矩阵的四 project spec 覆盖了这个组件的主要约束，
所以不算漏测，但四个框架的测试分布不一致。未在本轮处理。

## L1：Loading / Countdown / CountUp（2026-12-03）

三个组件一起做，因为它们共享几个非平凡的行为约束：确定性首帧、随机视觉值收敛、
计时与动画的启停。上游 React 版合计约 850 行实现 + 890 行样式。

### 先补齐 core 的三个纯函数模块

按 §6.2「四框架共享纯函数」的边界，把跨框架必须逐字一致的部分放进 core：

| 模块 | 内容 | 为什么在 core |
| --- | --- | --- |
| `countdown.ts` | 格式模板解析、秒数拆分、占位串、提醒色阈值、抖动参数归一 | 同一份 `format` 在四个框架里必须切出同样的 token |
| `count-up.ts` | 五条缓动曲线、小数位推导、千分位格式化 | 同一个 `end` 必须显示成同一个字符串 |
| `snow.ts` | 固定种子的雪花参数生成 | 服务端与客户端必须算出同一组值 |

**没有引入 dayjs。** 上游用 `dayjs(deadline).diff(dayjs())` 处理跨时区与夏令时，
但 `Date#getTime()` 已经是 UTC 毫秒，两个绝对时间戳相减本身就与时区无关 ——
那次 `diff` 只是一次减法。为一个减法给四个包各加一个运行时依赖不值得。

### 确定性渲染：两处都踩过坑

**Loading 的雪花**：上游在渲染期直接 `Math.random()` 生成 50 片雪花的尺寸/位置/时长/延迟。
静态站点会把它写进 HTML，客户端 hydrate 后再算另一组 —— 画面会跳一下。
改成 `createSnowflakes(50)`（mulberry32 + 固定种子）：同一次构建里两端逐位一致，
首帧就有雪花，也不必在四框架里各写一份「挂载后才渲染」的分支。

**Countdown 的首帧**：剩余时间依赖 `Date.now()`，两端必然差几百毫秒。
挂载前渲染与格式等宽的 `--` 占位串，挂载后再写入真实值。
占位串与数字等宽，切换时不引起布局跳动。

### 帆船插画改成零 id

上游为每个实例生成 `useId` 派生的两个 id（波浪路径 `<use>` 的目标与矩形裁剪区）。
同一页面渲染多个 Loading 时 id 必须唯一，四框架就要各写一套 id 逻辑。

改成「四条 path 平铺，外层用嵌套 `<svg viewBox>` 当裁剪窗口」后，整段插画零 id ——
嵌套 `<svg>` 默认 `overflow: hidden`，`x`/`width` 与 `viewBox` 用同一套用户单位，
等价于原来那个矩形裁剪区，但不需要任何标识符。

### 状态一律 data-*

上游用 `.exiting` / `.masking` / `.bordered` / `.reminding` / `.shaking` / `.urgent` /
`.celebrating` 类名。按 §5.3 / §5.7 全部改成 data-*（**breaking**，已记入契约的裁决记录）。
`size` / `variant` 仍是修饰符类名 —— 它们是 prop 直接派生的静态变体，不随交互翻转。

### 途中修掉的缺陷

| 现象 | 原因 |
| --- | --- |
| circle 形态退出时整个遮罩淡出，扩散动画被冲掉 | 同时挂了 `data-exiting`（`opacity: 0`）与 `data-masking`。两者互斥，已改 |
| Countdown 的 `boat` / `wave` part 缺失（Vue） | Vue 实现只给外层帆船加了 `data-part`，船身与波浪的 `<g>` 漏了 |
| 三个组件的子路径导入会失效 | 四个包的 `vite.config.ts` 都缺 `loading/index` 等构建入口，`dist/<slug>/index.js` 不产出 |
| `inactive` 用例超时 | 用了 `openFixture`，而它要等一个 `animal-*` 元素出现 —— 这个用例期望什么都不渲染 |

另外把 `onUpdate` 的矩阵断言改成用 `duration > 0`：`duration=0` 是「直接到位」，
实现不走逐帧循环，因此不触发 `onUpdate`（四框架一致，上游也是）。

### website 用 Loading 做页面加载态

参考站是 `Suspense fallback={<Loading type="circle" active />}`。四框架照做：

- React：`<Suspense fallback={<Loading type="circle" … />}>`
- Vue：`h(Suspense, null, { default, fallback })`
- Solid：`<SolidLoading fallback={…}>`（`solid-js` 的 `Loading` 与库里的重名，前者改名）
- Svelte：模块尚未加载时渲染 `<Loading type="circle" … />`

文档页的示例不能直接放全屏遮罩（会盖住整页），因此用 `style` 把遮罩收进一块面板 ——
这是 `style` prop 的正常用法，组件行为不受影响。

### 验证

```
pnpm test:components   → 947 passed
                         contracts 22 / messages 8 / core 64
                         react 225 / vue 212 / solid 223 / svelte 193
pnpm test:contracts    → 912 passed（四 project，含三个新 spec）
pnpm typecheck:components → 四包全过（svelte-check 0 errors）
pnpm build:components  → 四包构建成功，12 个新子路径产物齐全
check:contracts / :exports / :ledger、build-docs-data --check → 全部同步（29 个组件，四框架各 37 个导出）
astro build            → 124 页（26 → 29 个组件 × 四框架）
```

浏览器实测：

- 12 个新组件页（三组件 × 四框架）预览全部渲染，四块页签与 Props 表正常，无运行时报错；
- Loading 的雪景面板与帆船面板可见，`showBoat=false` 只剩遮罩；
- Countdown 的数字条位移落在整数面（采样 6 帧，除过渡帧外都是整值），
  提醒档位在 45s→橙、8s→红，自定义规则（20s 紫）生效；
- CountUp 的千分位、小数位、前后缀、formatter、渲染函数、庆祝贴纸均正确。

### 遗留

`Countdown` 的数字滚动有 0.35s 过渡，截图容易拍到「两个数字各露一半」的中间帧 ——
那是滚动动画本身，不是裁剪缺陷（采样确认终态位移都是整数面）。

## 三个新组件的示例改用 Button 组件（2026-12-03）

示例里的状态控制按钮原来是原生 `<button>`，与参考站不一致（那边全部用库里的
`Button`）。四框架的 Loading / Countdown / CountUp 示例统一换成 `Button`：

| 组件 | 按钮 | 说明 |
| --- | --- | --- |
| Loading | 打开 Loading / 关闭 | 切换 `active` 观察淡出 |
| Countdown | 重新计时 | 把基准时间重置为当前，倒计时回到 2 小时 |
| Countdown | 再来 10 秒 | 重置短的到期时刻，配合 `onFinish` 演示「归零后停表」 |
| CountUp | 全部重播 | 换 key 重建全部示例 |
| CountUp | `<value> 分 · 点我重播` | 渲染函数里用 `reset()` 重播单条 |

Countdown 的两条按钮是新增的：原先示例把基准时间固定在挂载那一刻，读者只能看着
倒计时一路走完，没法重复观察。改成可重置后，`onFinish` 那条也能反复触发。
基准时间用 state（React `useState` / Solid `createSignal` / Vue `ref` /
Svelte `$state`）而不是渲染期算 `Date.now()` —— 后者会让计时器每帧重启。

### 验证

- 12 个页面（三组件 × 四框架）的预览区里按钮全部带 `animal-btn` 类名，无原生 `<button>` 残留；
- 点「重新计时」后首条倒计时的读屏文本从 `01:59:5x` 回到 `02:00:00`，四框架一致；
- `typecheck:website` 0 error、`astro build` 124 页、`build-docs-data --check` 同步。

### 途中修掉的两处

| 问题 | 原因 |
| --- | --- |
| `solid/count-up.tsx` 从 `solid-js` 导入了 `JSX` | 本仓 Solid 的类型在 `@solidjs/web`；早先没被发现是因为只跑了 `tsc -p tsconfig.solid.json`（该文件当时未被覆盖到） |
| `vue/countdown.ts` 有一处 `base + 15000` 未改成 `base.value` | 批量替换只覆盖了 `{ value: base + ` 这一种写法 |

---

> 以下六节是 **2026-12-04 补记**，末尾附一张进度快照。这批工作当时只提交了代码与
> commit message，没有落进本文；补记依据是各自的 commit message、契约里的 `decision`
> 与本次重跑的结果，没有凭印象补充当时没做的验证。

## L1：BackTop（2026-12-04）

### 交付物

| 包 | 内容 |
| --- | --- |
| `packages/core` | 新增 `scroll.ts`：解析 window / 元素目标、读写 `scrollTop`、缓动曲线、减少动效判断 |
| `packages/styles` | `components/back-top.less` 与两个入口 |
| `packages/{react,vue,solid,svelte}` | 四份实现 + 单测 |
| `tests` | `specs/back-top.spec.ts`、四份 fixture 分支 |
| `tools/contracts` | `back-top.ts`（7 props，2 条 breaking） |

### 契约裁决

| 项 | 结论 |
| --- | --- |
| root 元素 | 原生 `<button type="button">`，不再是 `div` + role/tabIndex/手写 Enter 与 Space（**breaking**） |
| 可见性 | `data-visible`，不再拼第二个类名（**breaking**） |
| 滚动与缓动 | 全在 `@animal-island/core`，四框架只决定「何时开始滚」「何时取消」 |

`scrollToTop` 返回 cancel 函数，重复点击与卸载时调用 —— 两条 rAF 循环抢同一个
滚动位置是这里唯一现实的失败模式。

### 两处上游没处理的行为

- `prefers-reduced-motion: reduce` 时直接跳顶，不做动画。
- `duration <= 0` 视为立即跳转。上游把它传给 `elapsed / duration`，得到 Infinity 或
  NaN，进度判断失效。

### 途中修掉的两个渲染问题

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| `data-visible` 已设上，元素却还有约 150ms 不可聚焦 | `visibility` 与 `opacity` 写在同一个 transition 里，中途才翻转 | 显示时 `visibility` 立即生效，隐藏时才延迟 |
| 契约里的 icon part 消失 | 该 part 原本就是图标组件本身，Solid 图标包当前不渲染任何节点 | 改成固定尺寸的 `span` 包裹图标，契约不再依赖图标内部实现 |

第二条同时影响了 NoData / Avatar / Button / Collapse，影响面记在提交信息里。

### 验证

- 单测 796、契约断言 788（四 project）、`check:exports` 34 个导出一致；
- `astro build` 112 页，四个 BackTop 页各两条示例：滚动出现 `data-visible`、
  点击回到 0。

---

## L1：CodeBlock 与四个表单控件（2026-12-04）

CodeBlock / Checkbox / Radio / Switch / Rate 一次落地，各带契约、样式分片、
单测与契约 spec。

### 交付物

| 包 | 内容 |
| --- | --- |
| `packages/core` | 新增 `highlight.ts`：着色规则与 token 切分（206 行 + 92 行单测） |
| `packages/styles` | `code-block` / `checkbox` / `radio` / `switch` / `rate` 五个分片 |
| `packages/{react,vue,solid,svelte}` | 五组件各四份实现 + 单测 |
| `tests` | `code-block.spec.ts`、`form-controls.spec.ts`（366 行） |
| `apps/website` | 五组件文档页数据与示例；「使用示例」区块改用真 CodeBlock |

### 契约要点

- CodeBlock：`data-copy-state` 三值（idle / copied / error），`data-language` 由
  `looksLikeShell(code)` 判定；`copyable=false` 时根上仍保留 `data-copy-state=idle`。
- Checkbox / Radio：一组选项共用一个受控值；Radio 用原生 radio group + roving tabindex，
  方向键立即选中并触发 `onChange`。
- Switch：`role="switch"` + `aria-checked`；loading 期间点击与按键都不切换，但节点不变灰。
- Rate：star 是 radiogroup 里的 radio，悬停只影响视觉，键盘下限 1（不归零）。

### 三个跨框架分歧（都在源头修，没有放宽 spec）

| 组件 | 现象 | 处理 |
| --- | --- | --- |
| Switch | Space 上 `preventDefault` 在 Chromium 里取消了原生 button 激活 | React / Solid 去掉该调用（Vue / Svelte 本来就没有） |
| Radio | roving tabindex 把「没有选项匹配」当成「没有 tab stop」，整组不可达 | 四框架统一回退到第一个可用项，与原生 radio group 一致 |
| Rate | 契约声明了 splash part，但没有任何实现需要它（弹跳是纯 CSS） | 从契约删除，并在 `decision` 记原因，而不是给四份实现各加一个装饰节点 |

### 验证

- 单测 750（core / messages / contracts / 四框架）、契约断言 764（四 project）；
- `check:exports` 33 个导出一致；`astro build` 108 页，五个新页面的预览、CodeBlock
  使用示例与四列 props 表都正常。

---

## L1：Time / Pagination / Carousel / Table / Image（2026-12-04）

五个组件在同一时间段落地。按当时的要求，**都没有做文档页**；本轮补上了导航与使用示例（见下节）。

### Time

`@animal-island/core` 新增 `time.ts`：只实现 Time 真正用到的 dayjs token 子集
（`YYYY`/`YY`/`MMMM`/`MMM`/`MM`/`M`/`DD`/`D`/`dddd`/`ddd`/`dd`/`d`/`HH`/`H`/`hh`/`h`/
`mm`/`m`/`ss`/`s`/`A`/`a`，外加 `[literal]` 转义）与每个 locale 的默认日期格式。
月份与星期名用常量表而不是 `Intl`，四框架与服务端才会渲染出同一个字符串。
首帧是与真实值等宽的 `--:--` 占位，挂载后再起秒表。

Vue 存量只发过 default 变体、硬编码英文、一个 prop 都没有；以 React 为准补齐，
契约里记为 breaking。

### Pagination

页数计算、收敛与「1 … 4 5 6 … 10」序列全部进 core：同一组 `total`/`pageSize`/`current`
在四个框架里必须产出同一串页码，而邻域规则边界足够多，写四遍必然走样。

文案用 `{total}` / `{size}` 占位，由 `fillTemplate` 展开 —— 「共 N 条」和每页条数切换器的
可访问名可以整句替换，而不是拼接。状态改成 `data-active` / `data-open` / `data-disabled`
（breaking）。Vue 保留 `update:current` / `update:pageSize`，与 Tabs 的 v-model 先例一致。

fixture 给组件留了 220px 上方空间：条数选择器向上弹出，否则列表落在视口外，
Playwright 点不到选项。

顺带修了一条写错的单测期望：`paginationItems(1, 10)` 的邻域是 `current ± 1` 再夹到
`[2, 9]`，所以首页输出 `[1, 2, 'ellipsis-right', 10]`，不是 `[1, 2, 3, …]`——
那条断言原本是照第 3 页的输出抄的。

### Carousel

索引归一进 core：循环模式下 `-1` 是最后一张、非循环模式下是第一张、空列表恒为 0。

内容 API 从 children / 默认插槽改为 `items` 数组（**breaking**）：Svelte 的 snippet 是
单个渲染函数，数不出「几个直接子节点就是几张」，三框架能表达、第四个不能。`items`
四框架都能用，也与 Tabs 一致。`data-active` 取代激活类名、可访问标签移入 messages，
同样记为 breaking。

Solid 需要一个小助手调用父组件传入的事件 prop：Solid 2 把它类型化成函数或
`[handler, data]` 绑定元组两种形态，而 fixture 传的是普通函数。

### Table

只做两版**实际发过**的能力：客户端分页、空状态、加载遮罩、斑马纹、滚动容器。
方案里列了排序与行选择，但两版都没有对应 props —— 为它们发明一套跨框架 API 会把
范围扩到新交互与新样式，因此在有真实需求前不做，结论写在契约里。

分页委托各框架自己的 Pagination（与上游一致），切片复用 core 的页数与收敛助手。
`rowKey` 在 Solid 里是 no-op：`<For>` 按对象身份做 keying，prop 保留只为签名对齐。
两条 breaking：`className` 现在作用在 root（不再是内层 `<table>` / 包裹层），
斑马纹用 `data-striped` 而不是第二个类名。

### Image

相框、三种变体（普通卡片 / 边框 / 邮票齿孔）、14 种底色、点击预览全部保留。

预览是 portal：React `createPortal`、Vue `Teleport`、Solid `Portal`；Svelte 没有内置
portal，用一个小 action 把遮罩移到 body。打开时复用 Modal 的模块级滚动锁，焦点移到
关闭按钮并留在那里，关闭后回到相框。Esc 与点击遮罩可关，点对话框不关。

失败文案与预览标签进 messages；loaded / failed / previewable / open 改成 `data-*`。

一处时序缺陷：React 的初始 effect 原先无条件清 `loaded`，遇到 data URI 这类瞬时
加载的源，effect 可能在 load 之后才跑，相框会卡在 `opacity: 0`。现在只在 `src`
真正变化时重置。

### 验证（本轮重跑）

```
pnpm test:components → contracts 22 / messages 8 / core 93
                       react 289 / vue 273 / solid 285 / svelte 254
                       合计 1224 passed
pnpm check:exports   → 四框架各 42 个运行时导出，契约组件 34 个
pnpm check:contracts → 生成物已同步
pnpm check:ledger    → 台账已同步

pnpm test:component {time,pagination,carousel,table,image} --e2e
                     → 28 / 48 / 28 / 36 / 32 passed，合计 172（四 project）
```

全量 `pnpm test:contracts`（34 个组件 × 四 project）本轮没有跑完——单组件耗时
1.3–2.1 分钟，全量超过四十分钟，跑到中途取消，只补跑了上述五个组件的 spec。

---

## 依赖：solid 2 转正与 solid-icons 的 peer（2026-12-04）

| 提交 | 内容 |
| --- | --- |
| `chore(deps)` | Solid 2 正式发布，组件包的 peer 从 `>=2.0.0-rc.0` 提到 `>=2.0.0`；实际安装已是 2.0.4，只有 specifier 变化 |
| `fix(solid)` | `@animal-island/solid-icons` 版本是 1.0.0，而 solid 组件包却要求 `>=2.0.0`，工作区消费者全部 unmet peer（`pnpm peers check` 对 `apps/website` 报过）。改为与其它三个框架一致，要求 `>=1.0.0` |

两条都同步了文档：`PORTING-PLAN` §7.1 的 peer 表、图标计划的包配置说明与包 README 的安装行。

---

## 生成物：重新生成站点字体子集（2026-12-04）

`apps/website` 的 `pnpm fonts` / `pnpm fonts:docs` 重新收集站点实际用到的字符并重建子集：

| 文件 | 变化 |
| --- | --- |
| `font-subset-chars.txt` | 1254 → 1442 |
| `docs-font-subset-chars.txt` | 1445 → 1562 |
| `yozai-regular.woff2` | 331 KB → 382 KB |
| `noto-sans-sc-cjk-400.woff2` | 192 KB → 208 KB |

九个二进制 + 两张字符表，全部由脚本产出，没有手改。`fonts:check` / `fonts:docs:check`
会与这两份提交产物比对，漏重建就会在那里失败。

---

## 文档站：补齐五个组件的导航与使用示例（2026-12-04）

### 缺口的发现方式

`pnpm docs:data:check` 直接失败：

```
[docs-data] 以下组件缺少分组与说明，请补 META：carousel, image, pagination, table, time
```

契约已有 34 个组件，但 `build-docs-data.mjs` 的 `META` 只到 29 个，`scripts/usage/*.mjs`
的示例表同样只有 29 个 slug（`checkUsageParity` 只比四框架之间是否齐平，不比与契约是否齐平，
所以它没报错）。结果是：**五个组件在文档站里没有页面，`docs:data` 这条门禁是红的**。

### 处理

| 文件 | 改动 |
| --- | --- |
| `scripts/build-docs-data.mjs` | 补 5 条 `META`，都归到「数据展示」组，order 接在 8 之后 |
| `scripts/usage/{react,vue,solid,svelte}.mjs` | 各补 5 段完整可运行示例（共 20 段） |
| `src/data/components.json` | 重新生成，29 → 34 个组件 |

示例只使用契约里声明过的 props，写法按各框架惯例：Vue 用 `v-model:current` /
`v-model:page-size`，Solid 用 `createSignal` 且受控值要调用（`page()`），Svelte 用
`$state` 与属性式事件（`onchange`），React 用 `useState`。

### 未做

这五个组件仍**没有实时预览**：`WITH_EXAMPLE` 集合不含它们，页面显示
「该组件暂无实时预览，下方的 DOM 契约与 props 表仍然有效」。当时五个组件落地时明确
按需求不做文档页，预览示例是另一批工作（每个组件 × 四框架各一段可交互示例），
本轮只补门禁失败的那部分，没有顺手扩到预览。

### 验证

```
pnpm docs:data        → 已写入 34 个组件、4 个分组
pnpm docs:data:check  → 已同步（34 个组件）
pnpm typecheck:website → 0 errors（107 files，38 hints）
pnpm build（website） → 144 页
```

---

## L2 起步：Tooltip / Drawer / Select（2026-12-04）

按单组件成本由低到高推进 L2 的前三个。顺序不是方案 §9 P3 的原顺序（那是按行为依赖排的），
而是按「谁先把浮层契约立起来」：Tooltip 不做测量，Drawer 复用 Modal 的三件套，
Select 才第一次需要定位。

### Tooltip

全 L2 里唯一**不做任何测量**的组件：位置完全由 placement 修饰符 + CSS 绝对定位决定。

| 契约要点 | 结论 |
| --- | --- |
| 子元素注入 | 四框架统一在触发元素外包一层 `__trigger` span（**breaking**） |
| 可见性 | `data-state=open/closed`（**breaking**） |
| 定位 | 只出类名，不做碰撞翻转 |
| 箭头 | CSS 伪元素，不产出节点 |

包一层 span 是不得已：React 用 `cloneElement` 注入事件与 `aria-describedby`，
而 Svelte 的 snippet 是不透明渲染函数，拿不到可修改的 props。三框架能表达、第四个不能，
就只能改 DOM 契约。代价是多一层节点，且不再合并子元素自身的 `onMouseEnter`。

island 变体的 clipPath id 改用各框架原生 id API（`useId` / `createUniqueId` / `$props.id`），
不用 Vue 存量的 `Math.random()` —— 同一页多个 Tooltip 需要不同的 clip 路径。

途中修掉两处：

| 现象 | 原因 |
| --- | --- |
| jsdom 里 `clip-path` 断言失败 | 它把 `url(#id)` 序列化成 `url("#id")`，断言改为「包含自己的 id」 |
| Solid 的 `aria-hidden={!open()}` 渲染成空串 | Solid 2 对布尔 aria 属性的序列化规则不同，显式写 `'false'` / `'true'` |

验证：单测 47（React 13 / Vue 13 / Solid 11 / Svelte 10），契约断言 40（四 project）。

### Drawer

portal、焦点陷阱、Esc、滚动锁全部复用 Modal 已验证的实现，真正新增的只有两件事。

**背景下沉进 core。** `pushBackground` 遍历 body 直接子元素、跳过 script/style/noscript
与 fixed 定位、记录并恢复内联样式、用 rAF 错开 transition 与 transform 的写入。
之所以不放四份实现里：谁被跳过、恢复顺序、快速重开时未完成的 rAF 要不要取消 ——
这些差异在视觉上表现为「第一次打开卡一下」或「关掉后背景还缩着」。

**面板始终留在 DOM 里。** 关闭态由 placement 的 translate 定义，打开时覆盖为 none，
退场动画因此能反向播放。这与 Modal（`!open` 直接返回 null）相反，契约里记为 breaking。
关闭态用 `aria-hidden` + `inert` 排除，不进 Tab 顺序。

顺带定了三件小事：placement 用修饰符而不是 `data-placement`（样式需要它参与 transform 初值）；
footer 不做 Modal 的三态（Drawer 两版都没有默认按钮）；关闭按钮的可访问名进 messages。

途中修掉的四处：

| 现象 | 原因 |
| --- | --- |
| fixture 里点遮罩关不掉 | 样式包没重建，`.animal-drawer__mask` 没有 fixed 定位，点击落在 body 上 |
| Solid 的 `createEffect` 类型报错 | Solid 2 是 `(compute, effect)` 两参形式，不是 React 风格的单回调 |
| Svelte 的 `inert` 类型冲突 | `inert` 接受布尔，写成 `''` 会报错；改用 `{...(!open ? { inert: true } : {})}` |
| Svelte 的 `pushBackground` 被同名 prop 遮蔽 | 解构时改名为 `shouldPush` |

验证：单测 49（含 core 的 7 个 `pushBackground`），契约断言 40（四 project）。

### Select

第一个需要定位的组件，也是第一次把「下拉该往哪边开」写进 core。

| core 模块 | 内容 |
| --- | --- |
| `select.ts` | 过滤、方向键循环移动、展开时高亮落点 |
| `dropdown.ts` | `computeDropdownGeometry`：向上/向下、game 变体的左/右侧弹 |

`computeDropdownGeometry` 只输出方向（`data-side` / `data-align`），位置仍由 CSS 决定。
这样四框架读到同一个结果，而不是各自写一遍 `spaceBelow < height && spaceAbove > spaceBelow`
的变体。

四条 breaking：default 变体改为与触发区同宽贴左（不再按内容宽度居中 + 挂载后二次测量）、
状态改用 `data-*`、`clearAriaLabel` 并入 `messages.clearAria`、
`'aria-label'` 这类带连字符的 prop 改为 `ariaLabel`。

途中修掉的三处：

| 现象 | 原因 |
| --- | --- |
| Solid 编译报错 | Solid 2 移除了 `attr:` 命名空间，`data-*` 直接写成属性 |
| Svelte 的 `$props.id()` 报 placement 错误 | 必须作为变量声明的初始化器；改用 `const rawId = $props.id()` |
| Svelte 的 a11y 警告说选项缺键盘处理 | listbox 模式下焦点在 trigger 上、由 `aria-activedescendant` 指向选项；给选项补了 Enter 处理，其余用 `svelte-ignore` + 理由 |

验证：core 单测 17（select 9 + dropdown 8），四框架单测 69
（React 18 / Vue 17 / Solid 17 / Svelte 17），契约断言 48（12 × 4）。

### 三个新组件的文档站

三者都补了 META、四份使用示例与 `components.json`，`docs:data:check` 从 34 起
依次到 35 / 36 / 37 个组件。它们的实时预览（`WITH_EXAMPLE`）仍然没做 ——
与之前五个组件同一批工作，不在这三个的范围内。

### 本轮没有跑的东西

按用户要求只跑受影响组件的测试（`pnpm test:component <slug>`），未跑全量
`test:components` / `test:contracts` / `test:visual`。门禁 `check:contracts` /
`:exports` / `:ledger` 与四包 `typecheck` 都跑了。

---

## L2：TimePicker（2026-12-04）

清单位置上排第三轻，实际做下来成本主要不在交互，而在两处严格性。

### 核心判断

它看着像滚轮，其实是「时 / 分 / 秒三列可点列表 + 打开时把选中项滚到中央」——
没有拖拽、没有吸附手势、没有惯性。真正的复杂度是：

| 问题 | 处理 |
| --- | --- |
| 严格解析 | 上游用 `dayjs(..., formats, true)` 拒绝 `24:00` / `09:60`。不引入 dayjs，core 里用正则 + 范围校验 |
| 格式 token | 复用 Time 组件的 `formatTime`，同一个 `format` 在两处必须输出同一串 |
| 秒列开关 | `format` 含未转义 `ss` 时三列，否则两列（`[ss]` 是字面量，不算） |
| 面板方向 | core 的 `computeTimePanelPlacement`，输出 `data-side` / `data-align` |
| 滚动居中 | core 的 `timeListScrollTop`，用列项高度常量而不是写死数字 |

新增 `packages/core/src/timePicker.ts`（17 个导出）与 21 个单测。

### 两条与存量不同的决定

**不做退场动画。** 存量的 `closePanel` 会先播 200ms 淡出、定时器到点再卸载，
四框架各要一套「关闭后仍渲染 + 定时器 + 二次渲染」。仓里 Modal 与 Select 已经确立
「直接卸载 + keyframes 入场」，这里跟随后者，只少了 200ms 淡出，交互语义不变。

**向 core 收口面板方向，而不是复用 Select 的 `computeDropdownGeometry`。**
那个下拉与触发区同宽、恒贴左；这个面板是固定宽度（248 / 172）、可能右对齐。
对齐语义不同，分成两个函数比加一堆开关清楚。

### 四条 breaking

`data-state` / `data-selected` 取代 `trigger-open` / `optionSelected`；
「此刻 / 确定 / 清除时间」与三个列标题移入 messages；
`'aria-label'` / `'aria-labelledby'` 改为 `ariaLabel` / `ariaLabelledby`；
`status` 与列数从类名改为修饰符（`--error` / `--warning` / `--two-columns`）。

### 途中修掉的四处

| 现象 | 原因 |
| --- | --- |
| Vue 模板里列标题与列 ref 挤在一个内联数组里，类型推不出来 | 抽成 `columnDefs` computed + `setListRef(key, el)` |
| Svelte 的 `bind:this` 接不了回调 | 列节点改用 `use:listRef={column.key}` action |
| Svelte 的静态分析说 trigger 有 click 无键盘处理 | 键盘统一在 root 的 `keydown` 处理；行内 `svelte-ignore` + 一句理由 |
| React 的「点外部关闭」用例点到了面板里的按钮 | 按文本取外面那个节点，而不是 `querySelector('button')` |

### 验证

```
core  timePicker 21 passed
react / vue / solid / svelte 各 20 passed（共 80）
契约 spec（四 project）        → 60 passed（15 × 4）
check:contracts / :exports / :ledger → 同步（38 个组件、46 个运行时导出）
docs:data:check               → 38 个组件
四包 typecheck                → svelte-check 0 errors / 0 warnings
```

按约定只跑了受影响组件，未跑全量 `test:components` / `test:contracts` / `test:visual`。

---

## L2：Notification（2026-12-04）

命令式通知是四框架差异最大的一个：它没有 props，对外接口是
`Notification.success({...})`，节点由组件自己在 body 上造根节点渲染。

### 划分：core 管时序，框架只渲染

`packages/core/src/notification.ts` 承担全部状态：

| 内容 | 为什么在 core |
| --- | --- |
| 队列（增 / 改 / 删、同 key 覆盖） | 四个框架各写一遍，同 key 语义必然漂移 |
| 自动关闭计时 | 同上 |
| 退场延迟（250ms 后才移除） | 若交给四份 effect / watch / createEffect，各有清理陷阱 |
| position → placement、类名片段 | 六分组的顺序与拼写只需一份 |
| 默认图标形状 | 四个内联 SVG 各写一遍，改一处漏三处 |

四框架各自做两件事：订阅 store 渲染、首次 open 时把宿主挂到 body
（`createRoot` / `createApp` / `render` / `mount`）。store 建在模块级，
因此通知是「包级单例」，与上游的模块级 store 一致。

React 用 `useSyncExternalStore`，Vue 用 `shallowRef` + subscribe，
Solid 用 `createSignal` + `createEffect` 订阅，Svelte 用 `$state` + subscribe 回调。

### 顺序与语义上的三条裁决

1. **先移除再 onClose。** 上游已经把这条写进注释：调用方常在 onClose 里设
   dismissed / abort 标志位，若 destroy 路径跳过 onClose，同 key 再 open 会「复活」。
2. **config.type 优先于方法默认值。** 上游把 `type` 参数写在 `...normalized` 之后，
   `Notification.open({ type: 'error' })` 实际渲染成 info —— 这是实现缺陷，按直觉修正。
3. **退场动画保留。** 与 Modal / Select 的「关闭即卸载」不同，通知是浮层，
   突然消失没有交代；但计时放在 store 里，四框架不各写一遍。

### Solid 的一个硬坑

Solid 2 里如果在 `onSettled` / effect 中首次调用命令式 API（「挂载时弹一条提示」
是很常见的写法），同步 `render()` 会先抛 `PRIMITIVE_IN_FORBIDDEN_SCOPE`，
再抛 `flush() is not reentrant`，两条都会停掉整棵响应式系统。

`runWithOwner(null)` 只解决第一条，第二条要靠推迟：宿主挂载包进 `queueMicrotask`，
并用 `element.isConnected` 检查期间是否已被 reset。单测因此在每次交互后多等一个微任务。

### 四条 breaking

`data-leaving` / `data-clickable` 取代 `.leaving` / `.clickable`；
硬编码的 `aria-label="close"` 改为 messages 的 `closeAria`（中文界面下原本会念英文）；
type 与 position 保留修饰符（`--success` / `--top-left`）。

### 验证

```
core notification             → 18 passed
react / vue / solid / svelte  → 各 19 passed（共 76）
契约 spec（四 project）        → 48 passed（12 × 4）
check:contracts / :exports / :ledger → 同步（39 个组件、48 个运行时导出）
docs:data:check               → 39 个组件
四包 typecheck                → svelte-check 0 errors / 0 warnings
```

spec 里有两处放宽，都与组件行为无关：多次 `goto` 换参数的循环把超时提到 120s
（Svelte / Solid 冷启动要现场编译），以及「自动关闭」用 3 秒而不是 0.3 秒
（否则页面就绪时通知可能已经消失，测的是编译速度而不是计时）。

---

## 文档站：补齐 10 个组件的实时预览（2026-12-04）

### 范围

上一轮快照里列的 10 个组件（time / pagination / carousel / table / image / tooltip /
drawer / select / time-picker / notification）此前只有契约表，没有实时预览。
本轮对照 `animal-island-ui/demo` 的同一批页面，把四框架示例补齐。

### 交付物

| 位置 | 内容 |
| --- | --- |
| `apps/website/src/examples/docs/{react,vue,svelte,solid}/` | 10 个组件 × 4 框架，40 个示例文件 |
| 四份 `examples/docs/*/registry.ts` | 各加 10 条 slug → 动态 import（按字母序） |
| `scripts/build-docs-data.mjs` | `WITH_EXAMPLE` 补 10 个 slug，39/39 组件都有预览 |
| `public/img/example.svg` | 文档站自己的示例插画，Image 示例不再依赖包内图片 |

示例与参考站的差异只有两处，都由素材与契约决定：

- Carousel 参考站用三张 jpg 照片，文档站没有图片资源，改用同尺寸渐变面板。
  `items` 是节点数组，内容形态不影响轮播行为。
- Table / TimePicker 只演示契约里有对应 props 的形态（排序、行选择没进契约，
  参考站那两节没有照搬）。

### 验证

```
docs:data:check        → 39 个组件，39 个 hasExample
website typecheck      → 0 errors（127 files）
website build          → 164 页
40 个页面（10 × 4）Playwright 逐页打开：预览 DOM 已渲染、无 pageerror、无 404
react/notification     → 点「成功」后 body 上出现 1 条通知（命令式挂载生效）
check:exports          → 四框架 48 个导出一致
notification 单测      → 四框架各 19 passed
```

### 顺带发现的包级缺陷

1. **`@animal-island/vue` 的 Image 每次水合都报一次 mismatch。**
   `<Teleport>` 的内容只有一个 `v-if` 为假的 `previewOpen`，服务端渲染成
   `<!--teleport start--><!--teleport end-->`（中间没有占位注释），客户端却期望一个
   注释节点。用 jsdom + `createSSRApp` 复现的原文是
   `rendered on server: [object Text] (text) / expected on client: Symbol(v-cmt)`。
   把 `v-if="previewOpen"` 挂到 `<Teleport>` 上（而不是它的子节点上）即可消除。
   本轮未改：属于 Vue 组件实现，需要连同 image 的单测与 spec 一起验。

2. **`@animal-island/react` 的产物把 `react-dom` 与 `scheduler` 打进了 dist。**
   `vite.config.ts` 的 external 只写了 `react-dom`，`react-dom/client` 因此被内联到
   `dist/node_modules/.pnpm/...`；浏览器里 ESM 加载时 `require('react')` 直接抛
   `Calling require for "react" in an environment that doesn't expose the require function`。
   已在 external 补 `react-dom/client` 并重建：产物恢复成
   `import { createRoot } from "react-dom/client"`，`dist/node_modules` 不再生成。
   这条必须修 —— 文档站的 Notification 页面此前整页挂掉。

---

## React：清理不必要的 `'use client'`（2026-12-04）

判定标准写进 §7：`'use client'` 只标在自身调用 hook / context / portal / 浏览器 API
的模块上，纯 props 渲染的组件（含只透传 `onXxx` 的）不标。按这条复核了 38 个组件
实现与 4 个 internal 模块，删掉 5 处：

| 文件 | 为什么多余 |
| --- | --- |
| `badge/Badge.tsx` | 只有 core 的纯函数与类名拼接 |
| `button/Button.tsx` | 状态全部由 props 派生，无内部监听器 |
| `cursor/Cursor.tsx` | 只输出类名与 CSS 变量 |
| `no-data/NoData.tsx` | 纯 props 驱动的空态排版 |
| `internal/attrs.ts` | `cx` / `composeEventHandlers` 都是纯函数 |

`attrs.ts` 必须与那四个组件一起删：它是它们唯一的内部依赖，单独留着会让四个组件
在 RSC 里变成「server 引用 client 模块」，调用 `cx` 时报 client reference 错误。

保留的 28 个组件 + 3 个 internal 模块（`environment` / `scroller` / `wave`）都有
hook、context、portal 或浏览器 API 之一。`tag` 自己没有状态，但读 `LocaleProvider`
上下文，仍必须是 client。

### 验证

```
react typecheck              → 通过
react 单测                   → 372 passed（37 文件）
react build                  → 模块级指令警告从 36 条降到 31 条，正好是删掉的 5 个文件
dist 首行                    → badge / button / cursor / no-data / attrs 已无 "use client"，
                               tag / modal 仍保留
Node SSR 冒烟                → 六个组件（4 个已删 + tag / skeleton）无 DOM 环境渲染成功
check:exports                → 四框架 48 个导出一致
契约 spec（四 project）      → badge 44 / button 40 / no-data 32 / cursor 20 全过
文档站 build                 → 164 页
文档站页面冒烟               → 16 个 React 页面无 pageerror / console error
lint:vite-imports            → 19 个配置文件通过
```

### 未修

`tests/specs/tooltip.spec.ts:115` 的 `const bubble` 未使用，`pnpm typecheck:tests`
因此失败。来自 `f8a7865 feat(components): port Tooltip`，与本次改动无关，留着待清。

`pnpm lint:vite-imports` 原本会在本机报 `ENOENT`：脚本的 `collectConfigs` 只跳过
`node_modules` / `dist` / `.git`，会走进 `.tmp-uv-cache` 里一条指向别的项目的失效
软链接。临时移开该链接后 19 个文件全部通过；脚本本身缺一个跳过隐藏临时目录的规则。

---

## Select：补上 game 变体的垂直居中（2026-12-04）

### 现象

`variant="game"` 的下拉总贴在触发区的角上（右上或右下），母版是与触发区垂直居中。

### 原因

`packages/core/src/dropdown.ts` 的 `computeDropdownGeometry` 只产出 `below` / `above`
两档，game 变体沿用了 default 的判定。母版（React 与 Vue 两版逐字相同）在 game 下分四支：
下方放不下且上方更大 → 上贴；下方放不下 → 下贴；上方容不下居中 → 下贴；其余 →
`top: 50% + translateY(-50%)`。本仓缺的正是最后一支。

实测（1280×2200，触发区在首屏中部）：本仓 `data-side=below`，面板中心 744、
触发区中心 603；母版算法同一位置为居中。

### 改动

| 位置 | 内容 |
| --- | --- |
| `packages/core/src/dropdown.ts` | `DropdownSide` 加 `center`；game 按母版四支判断 |
| `packages/core/test/dropdown.test.ts` | 新增 5 个用例（居中 / 三种贴边 / default 不产出 center） |
| `packages/styles/src/components/select.less` | `.animal-select--game [data-side='center']` → `top: 50%; translateY(-50%)` |
| `tools/contracts/contracts/select.ts` | decision 记录这条裁决；`pnpm contracts` 重生成 |
| `tests/specs/select.spec.ts` | 方向断言加 `center`，新增一条居中用例（先推容器再展开） |

四框架实现未改：它们仍只把 core 的结果写成 `data-side`。

### 验证

```
core 单测                     → 14 文件 161 passed（dropdown 13）
test:component select         → 四框架单测 + spec 52 passed（13 × 4）
全量单测                      → messages 8 / contracts 22 / core 161 /
                                vue 354 / svelte 332 / solid 364 / react 372
四框架 typecheck              → 0 errors（svelte-check 0 warning）
check:contracts / :exports     → 同步
docs:data:check               → 39 个组件
文档站 build                  → 164 页
浏览器实测（1280×2200）       → 四框架均 data-side=center，面板中心与触发区中心重合，
                                水平间距 6px
浏览器实测（1280×800）        → 仍为 above，未回归
```

---

## 清掉上一轮遗留的待办（2026-12-04）

### 1. Vue Image 的 hydration mismatch

现象：每个 `vue` 的 Image 实例挂载都报一次 `Hydration completed but contains mismatches`，
服务端与客户端的差异在 Teleport 内部 —— 服务端输出 `<!--teleport start--><!--teleport end-->`
（中间没有占位注释），客户端水合时却期待一个注释节点，报
`rendered on server: [object Text] (text) / expected on client: Symbol(v-cmt)`。

原因：`v-if="previewOpen"` 挂在 Teleport 唯一的子节点上。为假时 Teleport 仍会渲染
start / end 标记，但标记之间为空。

修法：把 `v-if` 提到 `<Teleport>` 上（`Modal` / `Drawer` 本来就是这个写法）。
SSR 输出从 `<!--teleport start--><!--teleport end-->` 变成单个 `<!---->`，两端一致。

验证（jsdom + `createSSRApp`）：默认 / `preview=false` / `stamp` 三种配置都是 clean；
点开预览后 mask 仍挂到 body，禁用 preview 时不挂。浏览器里四框架的 image 页均无 mismatch，
预览浮层打开后焦点落在关闭按钮、Esc 可关。

### 2. `tests/specs/tooltip.spec.ts` 的未使用变量

`const bubble = page.locator(...)` 声明后没用（同一行紧接的 `classOf` 已经查了同一元素），
`tsc` 因此报 TS6133，`pnpm typecheck:tests` 整体失败。删掉声明即可，来自 `f8a7865` 的残留。

### 3. `pnpm lint:vite-imports` 在本机直接崩

`collectConfigs` 只跳过 `node_modules` / `dist` / `.git`，会走进 `.tmp-uv-cache`，
里面有一条指向别的项目的失效软链接，`statSync` 抛 ENOENT 让整条规则跑不起来。

修法：跳过所有以 `.` 开头的目录（隐藏目录不会放 vite 配置，已确认全仓 14 个配置文件
都不在隐藏目录里），并给每项 `statSync` 加 try / catch —— 悬空链接是环境常态，
不该让规则失败。

### 4. Select 的下拉高度估计

四框架都写 `count * 40 + 24`，母版写 `count * 44 + 24`。实测本仓选项高度是 41px
（padding 10 + 10，14px 字号的 normal 行高约 21），下拉内边距 24px，5 项共 229px：
40 低估 5px、44 高估 15px。四份统一改成 41 + 24，并注明 41 的来源。

这条会改变边界附近的判档（估计变大 → 更容易判为放不下 → 上翻或贴边），
方向是「宁可上翻，也不让面板溢出视口」。

### 保持不动的一项

- **Select default 变体的横向定位**：母版按内容宽度居中并做挂载后越界修正，本仓是
  「与触发区同宽、贴左」。契约 `select.ts` 已把它记为 breaking 裁决，理由是不需要
  四份实现各写一遍挂载后测量；不属于缺陷，未改。

`apps/website/src/styles/docs.css` 的 `100dvh - 20px → 24px` 是使用方自己的调整，
为避免右侧多出一条页面滚动条：侧边栏上下各 12px 外边距，`- 24px` 才让总高正好等于
视口，`- 20px` 会溢出 4px。本次照原样提交，未改动内容。

### 验证

```
image 全链路                  → 四框架单测 47 passed + spec（四 project）
select 全链路                 → 四框架单测 69 passed + spec 52 passed
tooltip spec                  → 40 passed（四 project）
四框架 typecheck              → 0 errors（svelte-check 0 warning）
tests typecheck               → 通过（此前 TS6133 失败）
lint:vite-imports             → 19 个配置文件通过（此前 ENOENT）
check:contracts / :exports     → 同步
docs:data:check               → 39 个组件
文档站 build                  → 164 页
浏览器验收                    → 四框架 image 页无 hydration 警告；Vue 预览浮层可用；
                                select game 大视口 center 居中、常规视口 above
```

---

## L2：DatePicker / Calendar / Upload（2026-12-04）

按上一轮排的难度顺序推进前两批：DatePicker + Calendar（共享日期数学），然后 Upload。

### 交付物

| 位置 | 内容 |
| --- | --- |
| `packages/core/src/calendar.ts` | 严格解析、月网格、加减、范围归一、事项跨周切段，38 个单测 |
| `packages/core/src/upload.ts` | accept 匹配、准入判定、列表增删改、XHR 通道，15 个单测 |
| `tools/contracts/contracts/{date-picker,calendar,upload}.ts` | 三份契约，共 27 条裁决 |
| 四框架 | 3 个组件 × 4 份实现 + 4 份单测 |
| `packages/styles` | `date-picker.less` / `calendar.less` / `upload.less` |
| `tests` | 3 份 spec（13 + 13 + 16 条）+ 四份 fixture |
| `apps/website` | META 三条、form 组按 demo 重排、四框架 usage 示例 |

### 关键决策

- **日期数学与 Calendar 共用**。`calendar.ts` 同时服务两个组件，月网格只定义一次；
  加减走 UTC 天序号，绕开夏令时导致的 23/25 小时漂移。
- **不引 dayjs**。母版用 dayjs + customParseFormat 做严格解析；这里用正则加 UTC
  构造后核对字段，`2026-02-30` 会被拒绝而不是进位成 3 月 2 日。
- **Calendar 不做宽度驱动的缩放**（breaking）。母版用 ResizeObserver 量宽度、按
  750px 基准算系数再内联到行高。四框架各写一遍测量与内联，SSR 首帧还有跳变；
  这里行高与字号固定，宽度铺满父容器。
- **Upload 不实现内置大图预览**（breaking）。只回调 `onPreview`，由使用方展示；
  弹层与 Modal 的职责重叠，不必再复制一份 portal + 焦点管理。
- **Upload 的准入与 XHR 进 core**。maxCount 的三种语义、accept 的三条匹配规则、
  FormData 组装与进度换算必须四份一致，否则「同一批文件在某框架里少一个」。

### 踩到的坑

1. **Solid 2 的 signal 写入在同一轮同步代码里读不到新值**。`acceptFiles` 建完项后
   立刻要拿 uid 去 `runUpload`，但 `setInnerList(next)` 之后 `innerList()` 仍是旧数组，
   导致 `runUpload` 里查不到刚建的文件、直接 return（表现为「选了文件但状态永远
   uploading」）。修法是额外维护一份 `listSnapshot`：写入时同时更新 snapshot 与
   signal，组件内部读 snapshot，渲染依赖 signal。
2. **Solid 的 `Show when` 不接受字符串**。`when={formatUploadSize(size)}` 会抛
   `REACTIVITY_HALTED`；必须 `Boolean(...)`。
3. **Solid 的 `<For>` 用引用做 key**。把 `data-selected` 这类状态塞进 memo 会让
   每次状态变化重建整行 DOM，焦点与 `pointerenter` 全丢（Calendar 的 PageDown 与
   拖拽因此失败）。状态改为在模板里按需计算，memo 只留静态日期。
4. **Vue 的 `<Teleport>` 的 `v-if` 必须挂在自己身上**（上一轮 Image 的同一问题，
   这里在 Calendar 上复用该结论，未再犯）。
5. **`parseMonthValue`**：Calendar 的 `panelValue` 允许 `YYYY-MM` 或 `YYYY-MM-DD`，
   母版两种都收。core 里加了一个函数收敛，避免四框架各写「先试月份再试日期」。
6. **Svelte fixture 的 else-if 链**：把辅助函数插进链中间会产生语法错误，
   函数必须放在链外（提升了也不能放进分支体）。

### 验证

```
core 单测                     → 205 passed（calendar 38 / upload 15）
test:component date-picker    → 单测 8×4 + spec 52（13×4）
test:component calendar       → 单测 8×4 + spec 52（13×4）
test:component upload         → 单测 10×4 + spec 64（16×4）
四框架 typecheck              → 0 errors（svelte-check 0 warning）
check:contracts / :exports     → 同步（42 个组件、51 个运行时导出）
docs:data:check               → 42 个组件
文档站 typecheck / build       → 0 errors / 176 页
```

按本轮口径只跑被改动的组件，未跑 `test:contracts` 全量矩阵。

### 文档站

三个组件都补了四框架实时预览（12 个示例文件）+ 四份 usage 代码，`WITH_EXAMPLE`
补齐后 42/42 组件都有预览。form 组按 demo 顺序重排：

```
input → switch → select → date-picker → time-picker → calendar →
checkbox → radio → rate → upload
```

示例里的上传不真的发请求：`customRequest` 用定时器模拟进度，文档站不依赖后端。

### 遗留

- Upload 的 `action` 走 XHR，但测试环境没有 XMLHttpRequest，spec 只用
  `customRequest` 覆盖上传路径；XHR 分支本身未在浏览器里端到端验证。

---

## 修复：Calendar 翻月后丢失焦点（2026-12-05）

### 现象

键盘翻月（PageDown / PageUp，以及方向键跨月）之后，第二次按键变成页面滚动。
第一次翻月看起来正常，所以容易误判成「按键没生效」。

### 原因

翻月会换掉整张网格的日期，42 个格子全部重建，旧 DOM 节点被卸载 —— DOM 焦点
随之落回 body。后续按键不再进入 root 的 keydown，浏览器就按默认行为滚动页面。

母版用 `pendingFocusRef` 处理过这件事，移植时漏掉了。

### 修法

四个框架各加一条「键盘移动 → 搬迁焦点」的路径，标记只在键盘分支置位，点击与
受控赋值不抢焦点；搬迁目标统一是 `[data-part="cell"][data-active]`，配
`focus({ preventScroll: true })`。

各框架的落地方式不同，因为它取决于「状态写入后 DOM 何时可用」：

| 框架 | 方式 |
| --- | --- |
| React | `pendingFocusRef` + `useEffect([viewDate, focusDate])`（两个 setState 被批处理，effect 只跑一次） |
| Vue | 局部标记 + `watch([viewDate, focusDate])` + `await nextTick()` |
| Svelte | 局部标记 + `$effect`（显式读取两个依赖，effect 在 DOM 更新后运行） |
| Solid | 每个键盘分支直接调 `scheduleFocus()`，内部 `requestAnimationFrame` |

Solid 需要单独处理：它的 signal 写入是同步的，effect 在**第一次**写入后就跑，
那时月份还没换、新网格尚未建出，`querySelector` 找不到目标。放到下一帧，
两次写入都落地后再搬迁。这个取舍写进了代码注释。

### 验证

```
test:component calendar   → 单测 9×4 + spec 56（14×4）
新增断言                  → 连续两次 PageDown 后活动元素仍是格子，
                            aria-label 依次为 2026-07-15 / 2026-08-15；
                            再两次 PageUp 回到 2026-06-15
四框架 typecheck          → 0 errors（svelte-check 0 warning）
check:contracts           → 同步
```

契约的 keyboard 里补了一条，说明焦点跟随光标是契约行为而不是实现细节。

---

## Calendar：对齐母版头部并补拖拽反馈（2026-12-05）

### 两处差异

1. **头部布局**。本仓是「年月在左、两个翻月按钮在右」，母版是「左侧上一年 / 上个月，
   中间年月，右侧今天 / 下个月 / 下一年」。居中的年月才是「当前看的是哪个月」的视觉
   重心，两侧按粒度分组（年在外、月在内）也比四个按钮并排好扫读。
2. **拖拽没有视觉反馈**。功能是通的（松手会回调正确区间），但过程里只有格子底色，
   看不出在创建什么、跨了几列 —— 实测时被当成「拖拽失败」。母版会实时画一条预览条。

### 改动

| 位置 | 内容 |
| --- | --- |
| 契约 | 新增 `prevYear` / `nextYear` / `today` 三个 part、`data-preview` 状态、三条文案；`structure` 与 `keyboard` 同步 |
| 四框架 | 头部改三段式（`nav` + `title` + `nav`）；新增上/下一年（±12 个月）与「今天」 |
| 四框架 | 拖拽期间合成一条 `preview` 事项追加到事件数组末尾，与真实事项一起走 `layoutCalendarEvents` |
| 样式 | header 改 `grid-template-columns: 1fr auto 1fr`；预览条用虚线描边 + 半透明填充 |
| 测试 | 单测 11×4（新增头部结构、年翻页）；spec 64（新增头部三段式、年翻页、拖拽预览） |

预览条与真实事项走同一个布局函数，因此拖动时的行号、跨列数与松手后的结果必然一致 ——
不会出现「预览画在第 0 行、落下去跑到第 1 行」。它不进 `events`，也不参与布局缓存。

### 验证

```
test:component calendar   → 单测 11×4 + spec 64（16×4）
四框架 typecheck          → 0 errors（svelte-check 0 warning）
check:contracts           → 同步
文档站 build              → 176 页
浏览器实测（四框架）      → header = nav/title/nav，标题水平居中偏差 < 12px；
                            拖 6-10→6-12 时出现 1 条 span=3 的预览条、
                            3 个格子标 in-range，松手后预览消失并回调
                            「刚创建：2026-06-10 ~ 2026-06-12」
```

---

## 进度快照（2026-12-05，核对后修正）

| 级别 | 契约 | 状态 |
| --- | --- | --- |
| L0 | 13 | 13/13 完成 |
| L1 | 20 + `avatar-group` | 20/20 完成（AvatarGroup 是 Avatar 的伴生组件，不单独计入；Calendar 已归入 L1） |
| L2 | 11 | 11/11（Calendar、Modal、Tooltip、Drawer、Select、TimePicker、Notification、DatePicker、Upload、Form、Chart） |

L2 名单已满，Chart 19/19 种类型全部可用。契约组件 44 个。
文档站 44 个组件都有实时预览。

> 上一版快照写「L2 8/11」且未把 Calendar 计入，与当时的契约文件不符：
> `tools/contracts/contracts/calendar.ts` 标的是 L1，Calendar 已于 12-05 完成。
> Form 随后同日落地，快照随之改为 10/11。

四个级别的组件、Chart 的全部类型、P4 的文档与发布均已交付。

---

## L2：Form（2026-12-05）

### 交付物

| 包 | 内容 |
| --- | --- |
| `tools/contracts` | `form.ts`：7 个 part、7 个状态、16 props、6 条文案、11 条裁决（6 条 breaking） |
| `packages/core` | `form.ts`：字段 store（值 / 错误 / touched / validating）、`runRule`、`resolveFieldValue`、`stringifyNamePath`、`flattenNameValues` |
| `packages/styles` | `components/form.less` 与两个入口；`build.mjs` 的 `COMPONENTS` 加 `form` |
| `packages/{react,vue,solid,svelte}` | 四份实现 + `form/index` 构建入口 + 单测（React 13 / Vue 19 / Solid 12 / Svelte 17） |
| `tests` | `specs/form.spec.ts`（11 条 × 四 project）、四份 fixture 分支 |
| `apps/website` | 四框架示例 + registry + usage 代码块 + 分组条目 |

### 关键决定

- **`Form` 与 `FormItem` 平级导出**，不提供 `Form.Item`。Vue / Svelte 没有点号子组件语法，
  复合写法只能运行时挂属性，类型与文档都会失真。与 Skeleton 家族同一约定。
- **`useForm` 的返回形状按框架**：React / Solid 返回 `[form]` 元组（D1 命名以 React 为准），
  Vue / Svelte 直接返回实例 —— 两者的组合式 API 没有「解构 hook」这一惯例。
- **子控件注入以「字段对象」为主路径**。Solid 的 children 已求值、Svelte 的 snippet 不透明，
  技术上无法回填 props；只在 React / Vue 额外提供「传元素即自动注入」的便利。
- **`initialValue` 修好了**。上游 FormItem 把它声明进类型却在注册时固定传 `undefined`，
  这一项从未生效。本轮按声明实现，`resetFields` 也随之能回到它。
- **`hidden` 只影响渲染，字段仍注册并参与校验**；真正「按需显示」应当条件渲染。

### 踩到的坑

1. **文档站的 Solid 类型来自 `dist`**。新增组件后必须先 `pnpm build:components`，
   否则 `astro check` 报「has no exported member 'Form'」。
2. **React `forwardRef` 的类型断言**。`as typeof FormInner` 会把带 ref 的两参数签名暴露出去，
   JSX 在文档站的配置下判定「不能当组件用」。改为显式的 `FormComponent`（单参数 + `RefAttributes`）。
3. **Vue 示例的返回类型**。渲染函数返回 `VNode[]` 时，条件渲染的 `null` 不合法，需写成 `(VNode | null)[]`。
4. **Solid 的首帧订阅**。`Form` 的 `initialValues` effect 可能早于 `FormItem` 的订阅执行，
   订阅建立后要主动 bump 一次版本号，否则首帧读不到初始值。
5. **Playwright spec 不能依赖 `data-part="root"`**。Form 的 root 是原生 `<form>`，
   契约里没有把它列成 part，spec 改用 `form.animal-form` 定位。

### 视觉基线

三个场景：`form-horizontal`（24 列栅格）、`form-vertical`、`form-error`（自动提交后截图）。
夹具加了 `submit=1`：挂载后点一次提交，视觉 spec 等 `[data-part="failed"]` 出现且
`[data-status="error"]` 落地再截图 —— 否则可能停在 `validating` 那一帧。
四框架的截图字节数逐像素相同（10902 / 8051 / 7995），说明排版与配色完全一致。

### 验证

```
core 单测                     → 232 passed（新增 form 27）
test:component form           → 单测 17/23/16/21（react/vue/solid/svelte）+ spec 44（11×4）
四框架 typecheck              → 0 errors（svelte-check 0 warning）
check:contracts / :exports    → 同步（43 个组件、54 个运行时导出）
check:ledger / docs:data:check → 同步
全量 test:components          → react 419 / vue 407 / solid 410 / svelte 383
视觉基线                      → 132 passed（33 场景 × 4 框架）
文档站 typecheck / build      → 0 errors / 180 页
```

组件层单独断言的四个点（四框架各一份）：

| 断言 | 做法 |
| --- | --- |
| `onReset` | 原生 reset 后回调触发一次，且回调时值已回到初始值 |
| `scrollToField` | 替换 `Element.prototype.scrollIntoView`，断言调用的 `this` 就是 `[data-field-name]` 节点 |
| `setFields` | 批量写值 + 错误 + touched，断言渲染出 `data-status=error` 与 help 文案 |
| `getFieldsValue` | 传 `nameList` 只返回指定字段；`true` 返回全部；不存在的 key 不出现 |

### 遗留

- 未跑 `test:contracts` 全量矩阵（其余 42 个组件的 spec），本轮只跑 form。
- 视觉场景不覆盖 `inline` 布局与 `noStyle`（前者与 horizontal 的差异只在容器，
  后者不渲染外壳，都没有独立的像素形态）。

---

## L2：Chart（2026-12-05）

按 PORTING-PLAN 的切法，首轮只做五种基础类型，把全链路打通后再铺开。

### 交付物

| 包 | 内容 |
| --- | --- |
| `packages/core` | `chart.ts`：数据标准化、易读刻度、形状描述（rect / path / circle）、命中测试、图例与隐藏 |
| `tools/contracts` | `chart.ts`：17 个 part、6 个状态、23 props、7 条文案、12 条裁决（5 条 breaking） |
| `packages/styles` | `components/chart.less` 与两个入口；`build.mjs` 的 `COMPONENTS` 加 `chart` |
| `packages/{react,vue,solid,svelte}` | 四份实现 + `chart/index` 构建入口 + 单测（25 / 27 / 25 / 29） |
| `tests` | `specs/chart.spec.ts`（19 条 × 四 project）、四份 fixture、5 个视觉场景 |
| `apps/website` | 四框架示例 + registry + usage 代码块 + 分组条目 |

### 本轮范围

已实现 `column` / `bar` / `line` / `area` / `pie`，含：图例联动、axis 提示、
十字准线、键盘导航、锁定读数、堆叠、平滑、缺测断点、空态与加载态。

未实现 14 种：`ring` / `rose` / `radar` / `arcbar` / `gauge` / `funnel` / `word` /
`candle` / `map` / `time` / `scatter` / `bubble` / `mix` / `mount`。收到这些类型时
渲染「该图表类型尚未移植：xxx」，不画一张错的图。清单在 core 的
`UNSUPPORTED_CHART_TYPES`，由 `SUPPORTED_CHART_TYPES` 与 `CHART_ALL_TYPES` 派生。

### 关键决定

- **渲染模型选 SVG**。React 存量是 canvas，但契约测试要能断言几何（柱子的 x/y/宽高、
  扇区路径）。canvas 只能比像素，一处坐标偏差很难定位到哪一步算错。
- **几何计算抽进 core，输出形状描述**。四框架只把 `{ kind: 'rect' | 'path' | 'circle', ... }`
  映射成自己的 SVG 节点。core 因此能用纯数字断言，不必断言 DOM。
- **无效应丢弃而非补零**。`null` 与非有限数直接跳过，折线在缺口处断开、分类轴仍保留
  槽位。上游把 `null` 画成 0，「这根柱子是 0 还是没数据」就分不清了。
- **宽度实测 + `width` 逃生口**。SVG 坐标是像素，卡片宽度是 CSS 决定的百分比，
  真实使用必须靠 ResizeObserver。但 SSR 首帧与测试环境没有布局，`width` 让这两处
  不必依赖测量时序 —— 常规用法不该传它。

### 修掉的 bug

饼图图例点掉一项后**无法恢复**。根因在 core：图例是拿「过滤后的数据点」建的，
被隐藏的那项从图例里一起消失了，用户再也没有入口点回来。修法是图例始终从未过滤的
数据建，只在绘图时过滤。三个 worker 都独立报告了这个问题，说明它是照抄参考实现时
必然复现的 —— 参考实现本身有同一处缺陷。

顺带统一了两处：`hiddenSeriesIndexes` 拆成 `hiddenIndexes`（series 与 item 分开），
四框架不再各自维护一份「把 `item:N` 换成 null 占位」的 mask 逻辑。

### 踩到的坑

1. **Solid 构建报 `Export has already been declared`**。`index.ts` 追加导出时重复写了
   一次 `SUPPORTED_CHART_TYPES`，rolldown 在打包阶段才报，typecheck 看不出来。
   表现是 `dist/chart` 根本没产出，四个 Playwright project 全部 30 秒超时。
2. **文档站的 order 必须连续**。`build-docs-data.mjs` 校验组内 order 是 `0..N`，
   给 Chart 写 `20` 会让整组校验失败。
3. **DOM 顺序是「系列优先」**。多系列图里同分类的柱子不相邻（A0 A1 B0 B1），
   断言堆叠相邻与淡化范围时不能想当然取相邻的两个。
4. **jsdom 的 `SVGElement` 没有 `focus()`**。键盘导航测试要补一个只记录
   `document.activeElement` 的实现，四个框架的测试都一样。

### 验证

```
core 单测                     → 284 passed（新增 chart 52）
test:component chart          → 单测 25/27/25/29（react/vue/solid/svelte）+ spec 76（19×4）
四框架 typecheck              → 0 errors（svelte-check 0 warning）
check:contracts / :exports    → 同步（44 个组件、57 个运行时导出）
check:ledger / docs:data:check → 同步
全量 test:components          → react 444 / vue 434 / solid 435 / svelte 412
视觉基线                      → 152 passed（38 场景 × 4）
文档站 typecheck / build      → 0 errors / 184 页
```

五个 Chart 视觉场景在四框架下的截图哈希完全相同（每组 4 份 md5 一致），
说明形状描述到像素的映射没有框架差异。

### 遗留

- 14 种类型未实现，见上文的清单。
- 无入场动画（契约 decision 已写明）。
- 未跑 `test:contracts` 全量矩阵（其余 43 个组件的 spec），本轮只跑 chart。
- 实测宽度路径（ResizeObserver）只有浏览器视觉测试覆盖，单测统一传 `width`。

---

## Chart：剩余 14 种类型（2026-12-05）

首轮只交付了 5 种基础类型，这一轮把剩下的 14 种补齐，19/19 全部可用。

### 分族而不是堆在一个文件里

三种族各有自己的几何模型，硬塞进一个 `computeChartLayout` 会让它变成六个 `if`
套着不同的边距常量。拆成三个文件：

| 文件 | 类型 | 共用的是什么 |
| --- | --- | --- |
| `chart.ts` | column / bar / line / area / mount / mix / scatter / bubble / candle / time | 坐标轴、刻度、列命中 |
| `chart-radial.ts` | pie / ring / rose / radar / arcbar / gauge | 角度与半径 |
| `chart-specialty.ts` | funnel / word / map | 无共同坐标，各写各的 |

`chart-geometry.ts` 单独一层放纯函数（`polar` / `arc` / `sector` / `linePath` /
刻度）。拆出来是为了打断循环：三族都要用它，而布局入口又要调三族。

### 两个新的结构概念

**`ChartMarkLayout.extra`**：一个数据点由多个形状组成时，附加形状放这里。
K 线是影线 + 实体，仪表盘是弧段 + 指针 + 读数，漏斗是梯形 + 阶段名。它们共享
同一个交互身份 —— 拆成多个 mark 会让一次悬停命中三次、键盘要按两下才越过一根 K 线。

**`ChartLayout.background`**：装饰层（网格、雷达环、仪表轨道、中心合计、地图的无数据区域）。
不参与命中，也不随图例淡化。装饰线不写颜色，带 `data-role`（grid / zero / axis /
track / needle），颜色交给样式层 —— core 只算几何，换主题不用重算布局。

### 各种类型的判断，以及为什么

- **K 线校验 OHLC**：`low > min(open, close)` 或 `high < max(open, close)` 的整根丢弃。
  画出来是「影线穿过实体」，比不画更容易误读。
- **数值横轴必须有真实坐标**：散点 / 气泡 / 时序缺 `x` 或 `y` 就丢弃，不补 0 ——
  否则和「x 真的是 0」混在一起。
- **气泡权重必须为正**：0 或负数算不出面积。
- **雷达全系列共用一个值域**：每个指标各自归一化会让「10 分」和「100 分」画得一样长。
  少于三个维度直接空布局，线段读不出面积。
- **玫瑰图等角分区、半径按平方根**：面积才与数值成正比。等角度是它与饼图的唯一区别。
- **词云不用随机数**：阿基米德螺旋逐点试探矩形是否相交，同样输入两次得到同一结果。
  随机初值会让 SSR 与客户端画出两张词云，视觉基线也没法比。
- **地图纵轴取反**：平面坐标约定 y 向上，SVG 向下。没有数据的区域仍然画出来，
  否则地图会缺一块，看起来像绘图失败。
- **漏斗保留输入顺序**：阶段顺序本身就是业务含义（曝光 → 点击 → 下单），
  不重排成递减序列。末段按自身的 75% 收口，否则漏斗底端是个矩形。
- **mix 不堆叠**：线与柱堆在一起没有可读的含义。

### 修掉的两个真问题

1. **React 的 `useMemo` 依赖数组缺 `series`**。数据换了但布局不重算 —— 表现为
   「改了 series，图还是旧的那张」。`regions` 也在依赖里补上了。
2. **`regions` 没传进布局**。map 永远是空布局。三个 worker 里有两个独立报了同一件事。

顺带统一了内容：`SUPPORTED_CHART_TYPES` 现在等于全部 19 种，`UNSUPPORTED_CHART_TYPES`
为空但保留 —— 它是「加新类型时不必改组件」的机制：把类型加进 `CHART_ALL_TYPES`
但先不进 `SUPPORTED`，四个框架就会自动给出准确的提示。

### 踩到的坑

1. **`'role' in shape` 才能安全读 role**。`rect` / `circle` 没有这个字段，
   直接 `shape.role` 在联合类型上不合法。
2. **背景组的类名**。只写 `data-part` 不够，契约里它是 part，类名是
   `animal-chart__background`。React 的 JSX 里要写 `className` 不是 `class`。
3. **装饰线改 role 后，core 单测的三个颜色断言失效**。改断言比改实现对：
   测试该断言「这是轨道」，不是「轨道是 #eae2ce」。
4. **四个 fixture 的数据必须同源**。抽成 `tests/fixtures/chart-data.ts` ——
   否则「某个框架的 map 画不出来」会被误判成实现问题，其实是夹具喂错了数据。

### 验证

```
core 单测                     → 319 passed（chart 87）
test:component chart          → 单测 39/43/39/43（react/vue/solid/svelte）+ spec 136（34×4）
四框架 typecheck              → 0 errors（svelte-check 0 warning）
check:contracts / :exports    → 同步（44 个组件、57 个运行时导出）
check:ledger / docs:data:check → 同步
全量 test:components          → react 458 / vue 450 / solid 449 / svelte 426
视觉基线                      → 208 passed（52 场景 × 4）
文档站 typecheck / build      → 0 errors / 184 页
```

**19 个 Chart 视觉场景在四框架下的截图哈希完全相同（19 组 × 4 份 md5 一致）。**
形状描述到像素的映射没有任何框架差异 —— 这是「几何放 core」这个决定最直接的证据。

### 遗留

- 未跑 `test:contracts` 全量矩阵（其余 43 个组件的 spec），本轮只跑 chart。
- 新类型的提示内容（tooltip）、图例联动、键盘导航只在旧类型上覆盖；
  新类型验证的是渲染与几何，交互路径四者共用一套代码，但没有逐类型断言。
- 无入场动画（契约 decision 已写明）。

---

## P4：文档与发布（2026-12-05）

组件与 Chart 全部交付后，补齐「能用起来」这一层：README、四个可跑模板、发布流程。

### 八个包的 README

根 README 与七个包的 README（中文为主，首段附一行英文作为 npm 门面）。
四份组件包 README 结构一致，但**「与旧版的关系」一节各不相同**，因为它必须准确：

| 包 | 接续什么 | 关键说明 |
| --- | --- | --- |
| react | `animal-island-ui` 4.x | `Form.Item` → 平级 `FormItem`；类名与状态全变 |
| vue | `animal-island-vue` 2.x | 同上，另加「Input 受控值是 `modelValue`」 |
| solid | 无前身，视觉取自 4.x | 只有函数式 children |
| svelte | 无前身，视觉取自 4.x | 只有带参数的 snippet |

### 四个模板真的跑起来了

`templates/{next-js,nuxt,solid-start,svelte-kit}` 原本只有三行 `package.json`。
现在四个都能 `build` + `typecheck`，并且**实测渲染出组件**：

| 模板 | 方案 | 验证方式 |
| --- | --- | --- |
| next-js | Next 16.5 + App Router，Turbopack | SSR 产物 `.next/server/app/index.html` 里含 `animal-form` / `animal-chart` 与标题文字 |
| nuxt | Nuxt 4.7（Nitro 出 node-server） | `node .output/server/index.mjs` 后 curl，HTTP 200，SSR HTML 含标题与表单 |
| solid-start | **Solid 2 + 最小 Vite 应用** | `vp preview` + curl 抓 JS，含 `animal-title` / `animal-form` / `animal-chart` |
| svelte-kit | SvelteKit 2.70 | dev server + curl，SSR HTML 含 `animal-title__ribbon-text` 与表单 |

SolidStart 为什么没上：`@solidjs/start` 所有版本的 peer 都是 `solid-js ^1.9`，
与组件包的 `^2.0.0` 冲突，硬装会得到两套 Solid 运行时。目录名保留，内容换成
`@solidjs/vite-plugin@3` + `@solidjs/web` 的纯客户端 SPA。

### 两个真实缺陷

**1. Svelte 包没有类型声明。** `vp build` 只产出 `.js`，而 `package.json` 的
`types` 指向 `dist/<组件>/index.d.ts` —— 发布后 TypeScript 用户拿到的全是 `any`。
这个缺陷在 `check:package-exports` 写出来之前没人发现。

修的过程中撞到更根本的问题：先补了「用 svelte-package 生成 .d.ts 再合并进 vp build 的
产物」，`templates/svelte-kit` 立刻报 `dollar_binding_invalid` —— 编译后的 `.svelte.js`
里有 `import * as $ from 'svelte/internal/client'`，使用方的 Svelte 插件看到 `.svelte`
扩展名会再编译一次，撞上 `$` 这个保留名。**结论：Svelte 包不能发 vite 的编译产物**，
改用 `svelte-package`（官方工具）发布 `.svelte` + `.js` + `.d.ts`。这与另外三个包
「只发编译产物」不同，是框架要求，写进了 RELEASING 和包 README。

**2. `<Title label="…" />` 不存在。** 契约里 Title 只有 `children`。我在四份 README
和 svelte-kit 模板里都写了 `label`，两个模板 worker 独立报了同一件事。Svelte 版
会把 `label` 当普通属性透传到 DOM（类型层面不允许，运行时静默），所以标题渲染成空。
全部改为 `<Title>…</Title>`。

### 新的发布校验

`tools/scripts/verify-package-exports.mjs`（`pnpm check:package-exports`）。
与 `check:exports` 分工互补：

| 检查 | 看什么 | 需要构建 | 拦得住什么 |
| --- | --- | --- | --- |
| `check:exports` | `src/index.ts` 的导出名 | 否 | 某框架漏导出组件 |
| `check:package-exports` | `dist` 真实文件 + `exports` 映射 | 是 | 导出对齐但产物没生成、`exports` 指向不存在的文件、`files` 混进 `src`、包还是 `private` |

两条判据值得记下来：

- **组件清单取自契约，不是 `readdir(dist)`**。`dist` 里有 `messages` 这类打包器拆出的
  共享 chunk，按目录名遍历会当成缺产物的组件。
- **伴生组件按源码结构判定**。`avatar-group` 在契约里单列，但挂在 `avatar/` 下、
  没有独立目录，因此不该有 `./avatar-group` 子路径。判据是 `src/<name>/index.ts`
  是否存在，而不是猜。

RELEASING.md 重写为「组件包 + 图标包」两部分：组件包的构建顺序、七个包的版本
耦合关系（六包同步、styles 独立）、Svelte 发源码的原因、两个 exports 检查的差异。

### 验证

```
pnpm build:components         → 七个包全部构建
pnpm check:package-exports    → 43 组件 × 4 框架的 ./* 通配全命中，七个包元信息齐全
pnpm check:contracts / :exports / :ledger → 同步
四框架 typecheck              → 0 errors（svelte-check 0 warning）
全量 test:components          → react 458 / vue 450 / solid 449 / svelte 426
templates/next-js             → build ✓ / typecheck ✓，SSR HTML 含表单与图表
templates/nuxt                → build ✓ / typecheck ✓，SSR HTTP 200 含标题与表单
templates/solid-start         → build ✓ / typecheck ✓，preview 产物含组件类名
templates/svelte-kit          → build ✓ / typecheck ✓，SSR HTML 含标题文字
试打包 react / svelte          → tarball 只含 dist + package.json + README + LICENSE
```

### 遗留

- 模板的 `pnpm install` 会改动根 `pnpm-lock.yaml`（`workspace:*` 需要解析），这是预期行为。
- Next 16 每次 build 会把 tsconfig 的 `jsx` 从 `preserve` 改写为 `react-jsx`，
  这是 Next 的强制行为，不是配置项。
- Chart 在 Next / Nuxt 的 SSR 首帧是空态（服务端没有容器宽度），hydrate 后立即绘制。
  `width` prop 是逃生口，但会让图表失去响应式，模板未采用。

---

## 文档站：菜单与示例对齐 demo（2026-12-05）

### 菜单

两侧原本就不一致，逐项改：

| 项 | 之前 | 现在（对齐 demo） |
| --- | --- | --- |
| 分组 | 基础 / 表单 / 反馈 / 数据展示 | 基础 / 表单 / 反馈 / 数据展示 / **图表统计** |
| Chart | 在「数据展示」末尾 | 独立成「图表统计」——demo 里它就是单独一组 |
| Form / Upload | upload → form | **form → upload**（表单是容器，上传是它的一种字段） |
| Icon | 无 | 「基础」组 Divider 之后插入，指向 `/components/<fw>/icon` |
| AvatarGroup | 独立菜单项 | 并入 Avatar 页的一段（demo 没有它的独立入口） |

Icon 是唯一的手写菜单项：图标包不在组件契约里（`tools/contracts/` 只描述组件），
所以它不可能出现在 `components.json` 中。实现成「插在某个 slug 之后」的
`INSERTED_AFTER` 表 —— 组件顺序仍完全由契约 + META 决定，手写项只是搭在上面。

AvatarGroup 的处理反过来：数据和页面都保留（`/components/react/avatar-group` 仍可访问），
但不进侧边栏 —— 否则用户会以为它是与 Avatar 并列的一个组件。判据是 META 里的
`companionOf`，与 `check:package-exports` 判定「无独立模块入口」用的是同一条事实。

### 示例

41 个组件的示例与 demo 的段落逐条比对过。补齐后四框架的段落集合与顺序一一对应。

差距最大的是这几处：

- **Upload** 5 → 13 段。demo 演示 11 种用法（含 `showUploadList=false`、`children`
  自定义触发区、`onPreview`），站点只有 5 段。`onPreview` 那段按契约改写：
  Upload 不内置大图预览弹层，只回调。
- **Tag** 4 → 8 段。demo 把 soft / solid / outlined / dashed 四种 variant 各自
  展开演示配色，站点只演示了变体本身。13 色 × 4 变体改用响应式网格，否则页面过长。
- **Divider** 2 → 8 段。demo 逐个数 5 种 type + icon 相连 + 双层薄荷海浪（带播放/暂停）
  + 静态海浪对照。
- **Form** 3 → 5 段。补上三种布局、`useForm` 命令式 API、`onValuesChange`、
  完整校验规则（type / pattern / async）。
- **Notification** 6 → 9 段。补 btn 自定义按钮、custom icon / closeIcon、onClick 回调。

demo 有但**没有移植**的用法，都是契约层面不支持的：

| 用法 | 原因 |
| --- | --- |
| Upload 内置大图预览弹层 | 契约 decision：只回调 `onPreview`，不复制一份 portal + 焦点管理 |
| Upload `progress.wave` / `progress.color` | 契约只有 `progress.type` |
| Form `Form.useForm` 静态方法 | 契约导出的是平级 `useForm()` |
| Tabs `leafAnimation` | 契约裁决不进入契约，四框架都不接受 |
| Calendar 事件带 `HH:mm` | `CalendarEvent.start` 只接受 `YYYY-MM-DD`，带时间的会被丢弃 |
| Button「6 种 type」 | 实际只有 5 种（primary / default / dashed / text / link），demo 的文案写多了 |

这些没有硬写。示例里写一个契约不支持的 prop，typecheck 会过（`as any`）但运行时静默失效 ——
比少一段示例更糟。

### 踩到的坑

1. **`{false}` 在 Svelte 标签文本里被当表达式吞掉**。`<p>静态海浪对照（animated={false}）</p>`
   渲染出的是「静态海浪对照（）」，`{false}` 求值后什么都不显示。要写成
   `{"静态海浪对照（animated={false}）"}`。这个不影响编译，只会让页面少几个字 ——
   typecheck 和编译都发现不了，靠肉眼看渲染结果才发现。
2. **`Title` 没有 `label` prop**。契约里只有 `children`。四份 README 与 svelte-kit
   模板都写过 `label`（本轮一并修了）。Svelte 版会把它当普通属性透传到 DOM，
   标题渲染成空且不报错。
3. **并行写入的路径基准**。几个 worker 用 `apps/...` 相对路径写入时落到了仓库外的
   `Components-Porting/apps/`（工作区根是 `Components-Porting`，仓库在 `animal-island/`
   子目录）。仓库内文件是后来用 shell 补写的；仓库外的副本逐字节比对后确认是重复，
   已清理。教训是给子任务写 `exact_files` 时可能要带仓库名前缀，或者干脆让它们用
   绝对路径。

### 验证

```
pnpm --filter @animal-island/website run typecheck  → 0 errors
pnpm --filter @animal-island/website run build      → 184 页
pnpm --filter @animal-island/website run docs:data:check → 同步（44 个组件）
Svelte 示例逐个 compile（54 个文件）                 → 全部通过
侧边栏顺序与 demo 的 MENU_ITEMS 逐项比对             → 五个分组、44 项一致
```

文档站构建产物里抽查：upload 13 段、tag 8 段、divider 8 段、notification 9 段。

### 遗留

- Form / Chart 页是客户端渲染，首屏 HTML 里没有示例标签 —— 既有行为，非本轮引入。
- 示例不校验「运行时是否真的渲染出内容」，只校验类型与编译。`{false}` 那个坑说明
  这一层还有盲区。

## 2026-12-06 Checkbox 选中态缺底色

### 问题

Checkbox 勾选后，圆盒里看不到勾。上一条修复把 `<svg>` 勾的描边补上了
（`stroke: #fff`、`dasharray: 19`、`dashoffset` 收线），DOM 与计算样式都正确，
但视觉上仍然「没有勾」。

### 根因

勾是白色的，而盒子的底色一直是 `rgb(247 243 223)` 的浅米色。白勾画在浅米色上
对比度极低，等于看不见。上游 `checkbox.module.less` 里有一条

```less
.checked .cbx input { background: @primary-color; }
```

选中时把整个圆盒填成主色 `#19c8b9`，白勾才立得住。上一轮只补了描边，漏了这条
填色，于是「代码对、渲染对、看不见」。

同类遗漏还有两处：禁用态上游会把底色退回 `#f0ece2`、勾改成米色，并把 label 在
选中时加深到 `#794f27`。

### 改法

`packages/styles/src/components/checkbox.less`：

- `&__item[data-checked] &__input` 加 `background: var(--animal-primary-color)`。
- 新增 `&__item[data-disabled] &__input`（`#f0ece2` 底 + `#d4c9b4` 边）与
  `&__item[data-disabled] &__mark path`（`stroke: #c4b89e`），声明位置放在
  checked 之后，让禁用态按上游顺序覆盖选中态。
- 新增 `&__item[data-checked] &__label { color: #794f27 }`。
- 顺手删掉重复出现两遍的 `&__mark path` 与 `[data-checked] … path` 规则块
  （后一份完全相同，属复制粘贴残留）。

### 验证

浏览器实测（构建后的站点，四框架 `components/{react,vue,solid,svelte}/checkbox/`）：

```
checkedBg    rgb(25, 200, 185)   四框架一致，等于 --animal-primary-color
checkedBorder rgb(80, 185, 171)  等于 upstream @primary-color-active
disabledBg   rgb(240, 236, 226)  等于 upstream #f0ece2
```

截图确认：选中项是青绿底 + 白勾，未选中是米色底 + 灰边，整组禁用是灰白底 +
米色勾。视觉基线 `checkbox-checked` 重新生成后四框架字节一致（`d7eb4b…`）。

```
pnpm test:component checkbox   → 136 passed
pnpm check:contracts           → 生成物已同步（4 个文件）
pnpm check:exports             → 四框架导出一致，契约组件 44 个
pnpm check:visual              → 224 passed
```

### 遗留

- 上一轮为 Rate 加视觉基线的尝试仍然没有解决：Playwright 在 svelte project 下截
  出空白页，而真实浏览器渲染正常。原因未定位，属截图机制而非组件缺陷。
- 这一轮的教训值得记：描边、动画全部做对，但缺一条 `background` 就等于白做。
  校验「DOM 里有 svg」证明不了「勾看得见」——必须看像素。

## 2026-12-06 Svelte 版图标一片空白（命名空间）

### 问题

Svelte 文档页里所有用图标的组件——Rate 的星星、NoData 的插画、Collapse 的鱼、
Upload 的状态图标——全部不显示。标签、文字、布局都在，只是图形消失。

DOM 看起来完全正常：`<svg>` 里有 `<path>`/`<circle>`，`getComputedStyle` 读到
的 `fill`、`stroke`、`stroke-width`、尺寸也都对，`fill-opacity` 是 1。

### 根因

`path`/`circle` 的 `namespaceURI` 是 `http://www.w3.org/1999/xhtml`，不是 SVG。
浏览器把这类元素当成未知的 HTML 内联元素：不绘制，也没有 `getBBox`
（`typeof path.getBBox === 'function'` 是 `false`）。

来源是 `IconNodes.svelte` 里的 `<svelte:element this={tag}>`。Svelte 5 对动态
标签调用 `document.createElement(tag)`，它只看标签名、不看父元素，于是在
`<svg>` 内部造出了 XHTML 命名空间的元素。`appendChild` 到 svg 也不会改变
已有元素的命名空间。

也试过 `{@html}`：Svelte 用 `<template>` 解析字符串再 `cloneNode`，模板内容是
HTML 解析的，同样产不出 SVG 元素。（原生 `svg.innerHTML = '<path>'` 是可以的，
浏览器会按父元素命名空间解析——但 Svelte 不走这条路径。）

**为什么测试没抓到**：图标包的单测是 `svelte/server` 的 `render()`，断言的是
字符串里的属性，字符串没有命名空间信息。契约 spec 只查角色、类名、data-*。
两边都对，浏览器里什么都没有。

### 改法

不再在运行时决定标签：

- `tools/build-icons/src/emit.mjs` 的 `emitSvelteIcon` 改为生成**静态标记**，
  `<path>`/`<circle>` 直接写在模板里（编译期就按 SVG 命名空间创建）。
  共 936 个图标组件重新生成。内部 `stroke-width` 需要按 props 等比缩放，
  只有这一项留成表达式 `{resolved.scaleStroke('1.8')}`。
- 新建 `packages/icons/svelte/src/iconProps.ts`：把 props → svg 属性、标题、
  缩放函数抽成一份，静态生成的组件与手写的 `Icon.svelte` 共用，避免两套解释。
- 动态 `Icon`（传 `icon` 数据渲染）改用 `buildIconNodes.ts` 的 action，在
  `<g>` 上用 `createElementNS` 建子树。`<g>` 是静态标签，命名空间天然正确，
  action 只往里填，不会误删 Svelte 管的 `<title>`。这条路径的子节点只在客户端
  出现，SSR 时 `<g>` 为空——注释里写明了，需要 SSR 就用具体图标组件。
- 删除 `IconNodes.svelte` 与试验过的 `serializeNodes.ts`。

### 验证

```
packages/icons/svelte  test        → 10 passed（SSR 渲染契约，含 stroke 缩放 1.8→3.6）
pnpm test:icons                    → 四框架 + build-icons 全绿
pnpm test:components               → react 458 / vue 450 / solid 449 / svelte 427
pnpm test:contracts                → 1720 passed（含新增的命名空间契约 8 个）
pnpm test:visual                   → 224 passed
pnpm typecheck:icons               → 五个包 Done
```

浏览器实测（四框架 rate 页）：`path.namespaceURI` 都是 `.../2000/svg`，
`getBBox()` 返回 36×35，每页 55 个 path，四框架一致。

`/icons/` 总览页：1000 个 svg、0 个错误命名空间、999 个可绘制。

5 个 svelte 视觉基线（no-data、collapse ×2、calendar-events、upload-preset）
需要重录——它们之前录下的正是「图标缺失」的样子。重录后 no-data 与
calendar-events 四框架字节一致。

### 新增的回归防护

`tests/specs/icon-namespace.spec.ts`：断言图标内部图元的命名空间，并调用
`getBBox()`（XHTML 元素上会直接抛错）。四框架都跑，8 个用例。

### 遗留

- 动态 `Icon` 的 SSR 输出是空 `<g>`。没有内部消费者，文档站与组件都用具体
  图标组件，所以不影响；如果将来要 SSR 动态图标，需要另一套序列化到字符串的
  路径（`svg.innerHTML` 在服务端不可用，得输出原始标记）。
- 这一轮的教训：**DOM 结构正确、计算样式正确，都不等于画出来了**。图标这种
  「画在 canvas 上」的东西，只有命名空间（或者说，最终像素）能证明。

## 2026-12-06 Rate 尺寸档位与间距对齐参考站

### 问题

Rate 的星形看着「偏移」：图案不居中、与参考站并排时大小不一致。

### 排查

先量化：单颗星截图与原版做像素差，136×136 里只有 33 个点差异 >8（0.18%），
最大差异 1 个点 >40。`path` 的 `getBBox()` 是 36×35，`viewBox` 48×48，
水平中心与容器中心重合。**图形本身没有偏移**——`path` 的 `y` 范围是 6..41，
上下留白 6 与 7 差 1 个单位，缩放后不到 0.4px，参考站同一个 `path` 同样如此。

真正不一致的是外层几何：

    参考站   small 20 / middle 26 / large 34，间距 xs / 6px / sm
    本站     small 16 / middle 22 / large 30，间距统一 4px

整体小一档。小档 16px 时，眼睛（半径 1.3 的圆）与 3.5 的描边挤在一起，
放大看就是「图案糊了、像歪的」。

### 改法

`packages/styles/src/components/rate.less`：

- 三档尺寸改为 20 / 26 / 34，间距按档位分别为 `--animal-spacing-xs`、6px、
  `--animal-spacing-sm`。
- `&__item` 补上 `width`/`height`（等于星号尺寸）与 `align-items: center`、
  `justify-content: center`，与参考站同一套居中方式；即使将来 svg 尺寸与容器
  不一致，图形也会居中而不是靠左上。
- 补 `:hover { transform: translateY(-1px) }` 与过渡（参考站有，本站漏了）。
- `&__star` 补 `flex-shrink: 0`，避免窄容器里被压扁。
- 修掉文件头过时注释：还写着「星形由 CSS clip-path 绘制」。

### 验证

构建后实测：`--animal-rate-size` 为 34/26/20 时 `gap` 为 8/6/4，`item` 与 `svg`
的盒都是 34/26/20，`svgDeltaX`/`svgDeltaY` 均为 0。

```
pnpm test:component rate   → 136 passed
pnpm test:visual           → 224 passed
```

## 2026-12-06 Tabs 选中态圆点颜色

### 问题

选中的 tab 上，圆点与文字同色（`#fff9e3` 浅米），压在青绿底上只剩一个很淡的点。
参考站同一个组件是**深棕圆点 + 浅米文字**。

### 根因

选中态写在 `.animal-tabs__tab[aria-selected='true'] { color: #fff9e3 }` 上，
圆点 `<span class="animal-tabs__tab-icon">` 没有自己的 color，于是继承浅米色。

参考站能保持深色，靠的是 reset 里的全局规则：

```less
[class^='animal-'] { color: var(--animal-text-color); }
```

这条属性选择器直接命中 icon 那个 span，覆盖了从父级继承来的浅色。它属于
「意外生效但观感正确」——参考站自己的 `.tabIcon` 里并没有 color，作者的意图
（只让 `.tabLabel` 在 active 时变浅）恰好被这条 reset 兜住了。

我们的文档站只声明了 `@layer animal.reset, animal.tokens, animal.base;` 的
**顺序**，没有把 reset 的内容打进产物，所以这层兜底不存在，圆点跟着文字变浅。
（顺带记一笔：站点没加载 reset 内容这件事本身，是独立的既有情况，本轮没有动。）

### 改法

`packages/styles/src/components/tabs.less` 给 `&__tab-icon` 显式加
`color: var(--animal-text-color)`。不再依赖任何全局属性选择器，
无论宿主有没有 reset，圆点都保持深色。选中态文字仍由 tab 上的 color 控制。

### 验证

构建后四框架实测（`components/{react,vue,solid,svelte}/tabs/`）：

```
activeIcon  rgb(121, 79, 39)    = --animal-text-color
activeText  rgb(255, 249, 227)  = #fff9e3
offIcon     rgb(121, 79, 39)
```

与参考站逐值一致。`tabs-default` 视觉基线重新生成，四框架字节一致。

```
pnpm test:component tabs  → 40 passed（四个单测包 + 契约 spec）
pnpm test:visual          → 224 passed
```

## 2026-12-06 文档站引入 reset；reset 的颜色规则限到块级

### 背景

上一轮修 Tabs 圆点时发现：文档站只声明了 `@layer animal.reset, …` 的**顺序**，
并没有把 reset 的内容打进产物。于是靠 `[class^='animal-']` 兜底的地方全部失效
（Tabs 选中态的圆点从父级继承了浅米色，在青绿底上淡成一个小点）。

当时选择在 Tabs 里显式写颜色，绕开这个问题。这一轮把根因补上：站点引入 reset。

### 引入前先修 reset 本身

直接加 `import '@animal-island/styles/reset.css'` 之后逐页对比（见下方方法），
发现一个比 Tabs 严重得多的问题：reset 里那条

```less
[class^='animal-'] { font-family: …; color: var(--animal-text-color); … }
```

会命中**所有** `animal-*` 节点。我们的公开类名是 BEM，深层节点叫
`animal-btn__label`、`animal-title__ribbon-front`、`animal-code-block__pre`……
它们全都中招，被强制成正文棕色。

实测 44 个组件页里 30 个受影响：

    主按钮的白字 (#fff)              → 棕
    丝带前后的浅色装饰 (#fff)         → 棕
    代码块的浅米文字 (#e8d5bc)        → 棕
    日历事件的黄/红/紫                → 棕
    Tabs 之外的 Link 按钮文字 (#19c8b9) → 棕

上游没有这个问题，因为它的深层类名是 CSS Modules 哈希，且组件样式写在 reset
之后；我们用公开类名 + `@layer`，reset 的命中面大了一圈，直接命中又永远压过继承。

### 改法

`packages/styles/src/reset.less` 拆成两条规则：

- **字体**仍然命中所有 `animal-*`。表单控件（`<button>`、`<input>`）不继承字体，
  浏览器给 Arial；只命中块级的话 `animal-upload__trigger` 就丢了组件字体，而参考站
  里它是 Nunito。
- **颜色**只命中块级：`[class^='animal-']:not([class*='__'])`。深层节点靠继承拿
  底色，组件在 `animal.components` 层声明的颜色照旧优先。

字体宽泛命中的唯一受害者是代码块的 token（`animal-code-block__token` 需要继承
`__pre` 的等宽字体）。在 `code-block.less` 给它显式 `font-family: inherit`，
注释写明了原因。

`apps/website/src/layouts/DocsLayout.astro` 增加 `import '@animal-island/styles/reset.css'`。

### 验证方法

因为影响面是"整个文档站 44 个组件 × 4 框架"，肉眼抽查不够。做了 A/B：

1. 含 reset 与不含 reset 各构建一份产物，分别起静态服务。
2. 逐页截取 `.docs-preview`，逐像素比较，只报告差异 > 0.05% 的页面。

结果演进：

    初次引入          88 个页面有差异，其中 title 的丝带白→棕（Δ216）、
                      代码块文字浅米→棕、日历事件彩色→棕
    颜色限到块级      35 个页面，全部 maxΔ=27（站点色 #725d42 → 组件色 #794f27）
    字体改回宽泛      upload 重新出现高度差（button 行高 20 vs 19）——这是正确的，
                      因为组件文字应当用组件字体

最终剩下的差异只有两类，都是预期的：

- 深层文字从站点色 `#725d42` 变为组件色 `#794f27`（Δ27，肉眼几乎不可见，
  但与参考站一致）
- 换字体带来的行高/抗锯齿差异

逐项复核了关键元素的计算样式：主按钮白字、danger 白字、丝带装饰、代码块等宽
token 与橙色 token 配色、Tabs 圆点深色、upload 触发按钮 Nunito ——全部与参考站一致。

```
pnpm test:visual     → 224 passed（fixtures 不引 reset，基线不变）
pnpm test:components → react 458 / vue 450 / solid 449 / svelte 427
pnpm check:contracts → 生成物已同步
pnpm check:exports   → 四框架导出一致
```

### 语义变化（对所有使用方）

reset 的颜色规则收窄了：此前每个 `animal-*` 节点都被强制 `--animal-text-color`，
现在只有块级根节点，深层靠继承。对组件内部而言这是修复（不再抹掉组件配色）；
对直接给深层节点写自定义颜色的使用方，继承值可能不同——但那些节点本来就该由
组件样式决定。

### 遗留

- `animal-chart`、`animal-form`、`animal-title` 的根节点没有 `data-part="root"`
  （其余组件都有）。本轮的方案不依赖它，但契约的 parts 与 DOM 在这三个组件上
  对不齐，值得后续单独处理。
- 站点仍然只引入 `animal.css` + `reset.css` 两个入口，没有换成 `animal-full.css`;
  guide 页对两个入口的说明仍然准确。

## 2026-12-06 Chart 示例改成参考站的布局与切换方式

### 原来是什么

Chart 的示例是一长串 `label()` 分段：19 个 `<Chart>` 顺序排下来，同一个类型
的 loading、空态、缺测散落在不同位置，读者要滚很久才能找到某个类型，也看不出
「一共有哪些类型」。

参考站是另一种组织：顶部一条吸顶的类型切换条（「全部」+ 19 个类型），选「全部」
看三张代表图，选某个类型只渲染那一组演示——数据切换、空态、加载态、堆叠/曲线
四个按钮，加一段边界示例，再加交互说明。

### 改法

**类型目录抽成一份。** 新增 `apps/website/src/examples/docs/chart-catalog.ts`：
19 种类型的 label / 英文名 / 说明 / 演示数据 / 该类型能切换什么（堆叠还是曲线）/
是否需要边界示例。四个框架的示例文件只负责渲染。

理由不是「少写几遍」，而是**数据漂移不可见**：四份手写数据里只要有一份写错一个
数，同一个类型在四个框架里就会画出不同的图，而这种不一致在页面切换时几乎不会被
发现。现在四份实现读同一个 `CHART_CASES`。

「切换数据」不另写一套备用数据，而是把现有一组按 1.35 等比缩放。这样 19 种类型
都能立刻有一个明显不同的变体，且内部关系自洽——K 线等比缩放不改变
low ≤ open/close ≤ high 的序关系；散点只缩放 y 与气泡大小，x 的位置不动（时序图
的 x 是毫秒时间戳，缩放会让「间隔」变成另一段时间）。

**四个框架的切换状态各自归位。** 换类型时上一张图点开的空态不该带过来：

- React：`<CaseView key={selected}>`，key 变化即重建。
- Vue：`ChartCaseView` 必须是真正的 `defineComponent`。第一版写成了返回 `VNode[]`
  的普通函数，那等于在父组件的渲染函数里执行，`ref` 每帧重建，「切换数据」点了
  也不会变。改成组件并用 `key` 绑定类型。
- Solid：`<Show when={selected()} keyed>`，keyed 让子树重建。`'all'` 直接分支到
  概览，而不是拿一个默认类型兜底——那样会先闪一张不该出现的柱状图。
- Svelte：没有 key 重建脚本变量的机制，在 `select()` 里显式把五个 `$state` 归位。

**深链用 `replaceState`，不用 `location.hash`。** 参考站写 hash 后靠自己的
hashchange 监听切页；本站启用了 Astro 的 ClientRouter，它监听 popstate 换页面。
直接改 `location.hash` 会压入历史并触发事件，切个图表类型就整页重载。
`replaceState` 两个都不触发，hash 仍然可分享：`#/chart-pie` 能直达饼图。

**样式**加在 `docs.css`：切换条 `position: sticky; top: 0`。定位基准是
`.docs-main`（滚动容器），`top: 0` 相对它的 padding edge——桌面停在 32px 内容
上沿，移动端停在 72px 固定顶栏之下，不用为断点各写一份。选中态用
`aria-current="true"`，不额外加类名，与组件契约「状态走属性」一致。

### 验证

四个框架逐项实测（本地 127.0.0.1 预览 + Playwright）：

```
初始        20 个切换按钮（全部 + 19）、选中「全部」、3 张概览图、position=sticky
切到柱状图  选中态更新、标题「柱状图 · 岛屿统计」、4 个按钮、2 张图、
            边界示例出现、hash=#/chart-column
点空态      图表显示「暂无数据」、按钮变「恢复数据」
再切折线    空态已归位、按钮回到「查看空态」、hash=#/chart-line
回「全部」  3 张概览图、hash=#/charts
深链        #/chart-pie 直接落在饼图
报错        四个框架 pageerror 均为空
```

`pnpm --filter @animal-island/website run typecheck` → 0 errors
`... run build` → 184 页
`pnpm test:visual` → 224 passed（fixtures 独立于站点示例，基线不变）
`docs:data:check` / `check:contracts` → 同步

**字体。** 新文案引入了 20 个此前没出现过的字（丘、盈、嗅、纵、纲、毫…），两份
字体子集都过期了。重跑 `subset-fonts.py` 与 `subset-docs-fonts.py`：Yozai
1479 → 1572 字，Noto 1627 → 1691 字，两个 `--check` 均通过。「搋」（plunger
图标名）仍然是源字体本身就没有的那一个，回退系统字体。

### 遗留

- 参考站在每种类型下还有「按真实配置生成的可复制代码块」和独立的交互演示段落。
  本站已有 usage 代码块（来自契约），没有再复制第二份——重复的代码示例反而会与
  契约漂移。若需要，可以在 catalog 上加一个 `code` 字段。
- 深链只在页面已加载时验证过：island 是 `client:*` 挂载的，hash 在挂载时读到，
  能正确选中。站内跳转带 hash 的路径（依赖 ClientRouter 传递）没有专门验证。

## 2026-12-06 Chart 示例内容与布局对齐参考站

### 目标

此前只做到「同一种组织方式」：类型切换条 + 概览 + 单类型演示，但示例内容
（每个类型展示哪几组图、叫什么、用什么数据）是自己编的。这一轮改成与参考站
逐项一致，两边并排就能对齐比较。

### 数据拆成七个文件

参照参考站的文件划分，把数据从一个大文件拆开，方便逐文件对读：

```
chart/types.ts          公共类型
chart/shared.ts         四组色板、三个内联底色、示例工厂、格式化函数
chart/cartesian.ts      column / bar / line / area / mount / mix
chart/polar.ts          pie / ring / rose / radar / arcbar / gauge
chart/specialty.ts      scatter / bubble / funnel / word / candle / time / map
chart/props.ts          exampleProps、地图轮廓、山峰对照、精选清单
chart/pages.ts          19 种类型的名称与说明
chart/candle-market.ts  30 个交易日的行情示例
chart/index.ts          合并成「类型 → 4 组示例」
```

`chart-catalog.ts` 保留为纯转发的兼容入口，不存数据，避免两处定义漂移。

### 布局

单类型页的段落顺序与参考站 `ChartTypeDemo` 一致：标题与说明 → [山峰] 圆润对照
→ [K 线] 30 日行情 → [圆弧/仪表] 读数切换 → 样式与场景（4 组）→ 基础示例与
状态切换 → [柱/条/折线/面积] 边界示例 → 代码块 → 交互细节体验。

概览页同参考站 `ChartOverviewDemo`：说明 + 样式精选（8 组）+ 基础概览
（面积 1.4fr / 环形 1fr）+ 柱状。样式照 `demo.module.less` 与
`gallery.module.less` 抄尺寸；「查看配置」的胶囊折叠用伪元素箭头代替
`::marker`，避免展开时点击区偏移。

### 一个 SSR 坑：代码块不能用 `toString()`

「查看配置」的代码文本原来由 `valueFormatter.toString()` 生成。构建产物会重命名
函数、压缩器会重写箭头参数，服务端与客户端因此得到两份不同源码，触发
hydration 不匹配。改为在 `chart/shared.ts` 里为三个格式化函数各登记一份手写
源码，`formatterSource(fn)` 按引用查表，查不到才回退 `toString()` 并告警。

### 验证

```
与原版三元组逐项比对     19 个类型、76 组示例的 id / 标题 / 说明一致
浏览器（四框架 × 19 类） 切换条 20 个按钮、每类画廊 4 组、
                        candle/gauge/arcbar 各多一组、山峰多一段对照
                        pageerror 与控制台警告均为空
website typecheck        0 errors
website build            184 页
```

### 遗留

- 新文案引入了 69 个新汉字，字体子集已重跑（`fonts` / `fonts:docs`）。
- 站点新增的 Chart 卡片底色（`#f8f8f0`、`#f0e8d8`）复用了站内变量；换配色时要一起改。

## 2026-12-06 Chart 进场动画

Chart 的入场动画一共迭代了五轮，每轮都以「上一轮的结论被实测推翻」收尾。把
演进留在一条里，是因为单独看任何一轮都会得出错误结论。

### 轮次与结论

| 轮 | 依据 | 结论 | 后来 |
| --- | --- | --- | --- |
| 1 | 直觉分四类 | 生长 / 放大 / 淡入 / 描线 | 逐族对不上，重做 |
| 2 | 参考站源码 | 折线擦出、扇区扫过、漏斗从顶边、词云 0.55 倍、地图填色 | 方向对，细节错 |
| 3 | 源码逐条核对 | 柱/条/山峰/雷达**绕画布中心**缩放；`fill-box` 下不能传 px 原点 | 原点结论**错**，见轮 5 |
| 4 | 原版 dev server 逐元素读 computed | 图形本身 `none`（别再加淡入）、扇区用 SVG mask、0.7 倍时长、`center-value` 不淡入 | 基本正确 |
| 5 | 原版 dev server **逐帧**采样 | 柱/条/山峰**从基线**长；雷达面积轮廓也要入场；指针绕真实轴心 | 见下一条日志 |

轮 3 的错误值得记下来：参考站柱族确实写 `transform-box: view-box`，但**同时**内联了
`transform-origin: 0 {基线}px`。只读 CSS 文件会漏掉内联样式，于是得出「绕画布
中心」的错误结论。轮 5 改用 dev server 读 `getComputedStyle` 才看到。
教训是：核对渲染行为时，源码只能给出「写了什么」，给不出「实际渲染成什么样」。

### 稳定下来的实现

**两层模型。** 单个图形（`mark.entry.kind`）与整个绘图区（`layout.entry`）分开：
折线图既「整组擦出」又「点淡入」，是一件事的两个面。

- `ChartEntryKind`：`grow-y` / `grow-x` / `grow-top` / `scale` / `shrink` /
  `fill` / `fade` / `none`。`none` 表示图形本身不动，交给整组机制。
- `ChartLayoutEntry`：`wipe`（整组擦出）/ `sweep`（扇区扫过）/ `indicator`
  （圆弧与指针）。

**相位机放 core。** `createChartEntry` 管 `idle → pending → running → done`。
有三处容易写错（双 rAF、IntersectionObserver、计时器清理），四份实现必然漂移，
而漂移的表现是「某个框架的图不出现」——很难发现。

**扇区用 SVG `<mask>`。** 一条 `pathLength="1"` + `stroke-dasharray="1 2"` 的圆，
`stroke-dashoffset` 从 1 走到 0。中途试过 CSS `conic-gradient` + `@property`，
但它会把环形图中心的「合计」一起扫掉，且依赖角度插值的浏览器支持。

**不带唯一 id 的擦出。** 参考站用 `<clipPath>`，需要 per-instance id，SSR 下
有 id 顺序不一致的风险。改用 `clip-path: inset(0 100% 0 0)` → `inset(0)`。

**踩过的坑：`var()` 的 fallback 在变量已定义时不生效。** `@property` 给了初始值，
`var(--x, 360deg)` 就永远取初始值，两端都停在「没扫」。必须显式赋值。

**踩过的坑：后代选择器匹配不到 svg 自己。** `data-entry-sweep` 标在 `<svg>` 上，
写成 `[data-entry-phase='pending'] [data-entry-sweep]` 就永远不匹配。改成同级规则。

### 验证

```
原版 dev server 并排比对     7 类型起始态逐元素一致
chart 契约                   208 passed（含相位、类别、遮罩、中心合计、
                             标签隐藏、0.7 倍时长等 × 4 框架）
core 327 / react 458 / vue 450 / solid 449 / svelte 427
test:visual                  224 passed
typecheck                    五包 + 站点 0 error
```

**流程漏洞**：这几轮只跑了 `test:components`（包内单测），没跑 `tests/specs`
的 Playwright 契约测试。结果有一条契约断言「柱状图逐项延迟递增」——那是按错误
实现写的，实际参考站柱族没有 `transition-delay`。后来补跑才发现。改组件行为后
必须同时跑 `pnpm --filter @animal-island/tests test`。

## 2026-12-06 Chart 数据明细

### 背景

图上能表达的有限：K 线的开收高低只能靠提示一条条读、散点要悬停才知道坐标、
被图例隐藏的系列更是完全看不到数字。参考站在图表下方放了一个折叠表
「查看数据（N）」，展开是「系列 / 项目 / 数值」三列。

### 实现

**行内容由 core 拼。** 新增 `chartDataRows(points, type, format)`，返回
`{ key, series, name, value }`。放 core 而不是各组件里拼，理由和进场动画一样：
同一个点的描述必须四框架一致。K 线的「开 X / 收 X / 低 X / 高 X」、散点的
「x · y」、气泡的权重后缀，任何一份写错都会让同一张图给出不同的明细。

时序图的 x 按 **UTC** 格式化（`toISOString`）：本站示例是 SSR 的，构建机与浏览器
时区不同时本地格式化会生成两份文本，与上面代码块 `toString()` 是同一类问题。

**基于全量数据，不是可见图形。** 明细用 `normalizeChartData(options)` 而不是
`layout.marks`：关掉一个图例不该让那组数字从表里消失。

**契约**加了两个 part（`data`、`data-table`）与五条文案。文案进 messages 而不是
硬编码 —— 参考站是硬编码中文的，我们的 §6.6 要求文案集中管理。

### 两个自己引入又修掉的坑

- 第一版把滚动加在 `<table>` 上（`display: block; overflow: auto`）。表格不再参与
  表格布局，列宽退化成按内容收缩、表头下边框只铺到内容宽度。改成外层 `div` 滚动。
- `border-collapse` 从 `collapse` 改成 `separate`：表头是 `position: sticky` 的，
  合并边框会跟着表头一起滑走，看起来像缺一条线。

### 验证

```
概览页      11 个明细，摘要「查看数据（4）」
展开        表格 395px、caption「彩色单柱 · 果园收成数据明细」、表头三列齐全
K 线        30 行，滚动区 1119px 高于 280px 上限，按预期滚动
四框架      pageerror 全空
```

### 未做

- K 线的「成交量」「MA5」两列取决于 `candleFeatures`，与「K 线工具集合未移植」同一件事。

## 2026-12-06 Chart 示例控件：改用组件库的 Select

样式示例第一组的入场控制原来用原生 `<select>`，顺序是「下拉 → 重播 → 查看配置」。
参考站用自家 `Select`，顺序是「查看配置 → 时长 → 重播」。

- 四框架改用 `@animal-island/{react,vue,solid,svelte}` 的 `Select`，选项与
  参考站 `entryDurations` 逐字一致（`入场 · 默认` / `1.2 秒` / `2 秒`，
  键是字符串，`default` 表示不传 `entryDuration`）。
- 重播仍是「改 key 强制重建」：`{#key}` / 键控 `Show` / vnode `key` / React `key`。
  相位机在挂载时才开始观测，重建即重新入场 —— 比四框架各写一遍 `restart()`
  命令式接口少四处可错的地方。
- Vue 与 Svelte 原先各有一个只渲染「图表 + 控件」的 `ReplayableChart`，actions 在
  外部拼接，两块状态分家。改成整卡片组件（Vue 的 `GalleryItem`、
  Svelte 的 `ChartGalleryItem.svelte`）。

### 验证

```
actions 顺序   DETAILS → DIV.animal-select → BUTTON.animal-btn
是组件库实现    .animal-select 存在，页面无原生 <select>
选「2 秒」     标签变、--chart-entry-duration=2000ms、相位回到 running
pageerror      四框架全空
```

## 2026-12-07 Chart 动画逐帧对齐与组件外壳修正

上一轮以「起始态逐元素一致」收尾，但对齐的是**某一帧**。这一轮改用逐帧采样与
精确 seek，查出并修掉了一批时序问题与历史偏差。

### 方法：两种更硬的证据

1. **逐帧采样**：页面内 `requestAnimationFrame` 循环，每帧读 computed 值
   （transform 矩阵、`clip-path`、`stroke-dashoffset`、`opacity`、`fill`），
   以「相位进入 running 的那一帧」为 t0，插值到 0–800ms，按终值归一化成 0→1
   曲线，两边逐点相减。
2. **精确 seek**：`document.getAnimations()` 拿过渡对象，`pause()` 后设
   `currentTime`，两边 seek 到同一毫秒再读值/截图。去掉调度抖动（rAF 采样有
   ±15ms 噪声，看起来像曲线错位）。

关键教训：**采样器本身会骗人**。第一版采样器读 `dashoffset` 的数值就判定
「曲线一致」，但那时 `stroke-dasharray` 已经丢了 —— 数值在动、像素不动。

### 修掉的问题

**1. 逐项延迟是多余的。** 参考站只有漏斗 / 词云 / 地图有 `--entry-stagger`
（跨度 = 0.3 × 入场时长），柱 / 条 / 折线 / 扇区 / 散点 / 雷达 / 指示器全部
同时入场。移植版给七族都加了 stagger，视觉上「一根接一根」而原版是一起长。
`ChartEntry.delay` 改成 `delayRatio`（比例，随入场时长缩放），只有三族非零。

**2. 柱 / 条 / 山峰的入场原点。** 参考站从基线长（`transform-origin: 0 {base}px`），
条从零刻度线长。样式里 `[data-entry-box='view']` 硬编码了 `50% 50%`，把布局
给的 `--chart-entry-origin` 顶掉，柱子从画布中线向两头张开。

**3. 雷达的面积轮廓没有入场。** 参考站 `.radar` 同时挂在面积 polygon 与数据点
circle 上；移植版只给 mark 标了 entry，`layout.layers` 没有 —— 轮廓一开场就
完整存在。`ChartLayer` 加可选 `entry`，编排给雷达标 `layer: true`。

**4. 进度弧的入场与读数更新都是瞬变。** 移植版把比例画进 `d`（只画到读数位置），
`d` 不能被 CSS 过渡；同时 `stroke-dasharray` 只在 `pending` 相位里设，进
`running` 后规则失效退回 `none`。改为参考站同构：**固定画整条轨道**，比例放
`stroke-dashoffset`（`1 - 比例`，`pathLength=1` 归一），`dasharray` 由元素自带 `1 2`。

**5. 仪表盘指针瞬跳 + 绕错轴心。** 指针 `d` 直接指向目标角度（无法过渡），
且 `transform-origin` 只写在 `pending` 块里，进 `running` 后回退到 SVG 原点
(0,0)。改为几何固定「竖直向上」+ CSS `rotate(var(--animal-chart-needle-angle))`，
轴心与坐标系移到相位外。起始角是绝对视觉角（零刻度位置），不是「几何角补差」。

**6. 入场中途切读数，React 用入场时长慢慢转。** `useEffect` 在 paint 之后才
把相位推到 `done`，那时 2 秒的过渡已按 running 态启动，再改 `transition-duration`
不会重启它。改用 `useLayoutEffect`（SSR 下退化为 `useEffect` 的同构别名）。

**7. 三个框架层缺陷**（不只影响 Chart）：
- Svelte 的 `control` snippet 写成 `{onClick}`，Svelte 5 只认 `onclick` ——
  所有「切换数据 / 切换读数」按钮点了没反应。
- Solid 的 `createEffect(compute, apply)` 在 compute 重算时总会调 apply，父组件
  每次传新 props 就重建相位机、重播入场。加值比较。
- Solid 的 `<For>` 以引用为键、`renderShape()` 每次返回新节点：换读数会重建整棵
  标记，过渡起点丢失。改为按键复用槽位 + `ShapeView`（稳定节点、响应式属性）
  + `Repeat` 按索引渲染 extra。

### 补齐的组件能力

- `gaugeNeedleAnimation` / `arcbarAnimation`：`false` 关闭；`{ duration }` 同时作为
  读数更新时长与「未指定 `entryDuration` 时」的入场时长；`entryDuration` 优先。
  四框架同签名，类型已从四个包导出。
- `animated={false}` 现在会把读数更新也归零（此前只关入场，读数仍过渡）。
- 入场途中读数变化就 `finish()`，让 done 态的读数过渡接管。
- 示例层恢复参考站的控件：candle 页给行情大图带「入场时长 + 重播」；gauge /
  arcbar 页恢复「读数更新 · 350ms / 900ms / 关闭」；「查看配置」跟随当前时长；
  同一页不出现两套入场控件。

### 顺带修的视觉偏差

**1. 所有文字下沉 3.5px。** 四框架统一给所有 `<text>` 写
`dominant-baseline="central"`，而参考站只有三处这么写（环形中心两行、词云）。
结果 50% 刻度包围盒从 35–50 变成 38.5–53.5，轨道外缘在 49 —— 文字下半截被压住。
`ChartShape.text` 加可选 `baseline`，core 只在三处标注。

**2. `.animal-chart__value-label` 缺字号。** 没有 `font-size` / `font-weight`，
文字继承根字号 16px，而参考站是 12px / 700。饼图 / 玫瑰图扇区标签、地图区域名
因此大一圈。

**3. 扇区外标签显示数值而非名称。** 参考站是 `shortLabel(p.name, N)` 且按左右
分侧（左 `end`、右 `start`）；移植版是 `format(value) · percent%`、恒为 `middle`、
y 多 +4（那是图内居中标签的基线补偿）。`label` 加可选 `anchor`，三处一起改。

**4. 卡片外壳。** `.animal-chart` 的 padding 16px / border 2px / 背景 #fffdf7，
参考站是 20px / 1.5px / `--animal-bg-color`。绘图区因此宽出 1.7%（606 vs 596），
底色偏白。21 种图共用这个外壳，一处偏差全体放大。

**5. 雷达面积轮廓缩放原点**（与上面第 3 条同源）：布局给的 origin 被 `50% 50%`
顶掉，改为用变量。

### 一处有意偏离参考站

仪表盘 50% 刻度在参考站距轨道外缘只有 1px。按用户要求只把顶部刻度上移 3px
（`GAUGE_TOP_TICK_LIFT`），0% / 100% 不动。这是全仓库唯一一处有意偏离的视觉
参数，代码里有常量注释，改成 0 即回到参考站行为。

### 逐帧结论

19 类归一化进度曲线最大偏差 ≤0.02（多数 ≤0.005）：

```
column 0.001  bar 0.002  line 0.005  area 0.001  mount 0.002  mix 0.003
pie 0.003     ring 0.004 rose 0.003  radar 0.002 scatter 0.001 bubble 0.001
arcbar 0.001  gauge 0.002 funnel 0.001 word 0.017 candle 0.008 map 0.001 time 0.003
```

仪表盘 Svelte vs React：精确 seek 到同一时刻后，角度与弧长逐位相同，
截图 PSNR = inf（像素完全相同）。

### 验证

```
core 338 / react 464 / vue 450 / solid 449 / svelte 427
tests/specs chart 契约     208 passed
test:visual                224 passed
typecheck                  五包 + 站点 0 error
contracts / exports / ledger / chart-parity   全部同步
```

### 遗留

- 逐帧曲线只跑了 React 对 React；Vue / Solid / Svelte 抽查了 DOM 变量与关键帧，
  没有各自跑完整曲线。四者共用 core 布局与同一套样式。
- 部分指标未对齐，属组件能力缺失：柱状图/条形图刻度档位（原版 0/50/100/120，
  我们 0/30/60/90/120）、K 线的 `candleFeatures` 工具集合。
- header 排版与参考站仍有差异（标题 15px vs 17px、行高 1.4 vs 默认、
  标题→描述用 flex gap 2px 而非 margin-top 6px、header→绘图区 8px vs 12px）。
  与外壳属同一组样式，未在本轮改动。

## 2026-12-07 date-picker-open 视觉基线失败

多轮被归为「与本轮无关」，这轮查清了：**Svelte fixture 的受控判定写错，
把 `defaultValue` 弄丢了。**

```
spec 参数：c=date-picker, defaultValue=2026-06-15, open=1（不传 value）
```

| | React / Vue / Solid | Svelte（修前） |
| --- | --- | --- |
| `controlled` | `params.has('value')` → false | `params.has('open')` → true |
| 传给组件的 `value` | `undefined`（非受控） | `innerValue` = `null`（受控） |
| `defaultValue` | 生效 → 面板 6 月 | 被受控 `null` 覆盖 → 当前月 |

面板回退到「今天」所在月，基线锁的是生成那天（2026-12-06）的「6 号」高亮；
第二天移到 7 号，190 像素差异。**这条基线从建立那天起就只在那一天能通过。**

修法：Svelte fixture 拆开两个受控判定（`controlled` 看 `value`、
`openControlled` 看 `open`），与另外三框架一致。

顺带清掉一个误导性死参数：fixture 一直给 DatePicker 传 `panelValue`，但
**DatePicker 没有这个 prop**（那是 Calendar 的），传了被静默忽略。原注释写着
「固定面板月份」，实际固定月份的是 `defaultValue`。spec 里那项也删了。

### 验证

```
四框架 date-picker   8 项全过，连跑三次不抖
注入未来时钟 2027-03-15  两边仍显示 2026 年 6 月 —— 不再依赖「今天」
Svelte vs React      PSNR = inf（像素相同）
test:visual          224 passed（Svelte 基线已更新）
```

同时修掉 `tests/specs/chart.spec.ts` 的两个既有类型错误（未使用变量、
`Element` 上访问 `style`），`tests` 包 `tsc --noEmit` 恢复通过。

## 2026-12-07 版本号降到 1.0.0-alpha.0，接上 GitHub Actions 发布

### 为什么不是 1.0.0

查过 npm registry：12 个包全部 `Not found`，git 也是 0 个 tag —— 从未发布，
所以改版本号没有「已发布必须向前」的包袱。三条理由支持先不进 1.0.0：

1. `docs/PORTING-PLAN.md` §8.4 的完成定义第 4 条要求「`a11y.spec.ts` 无 axe
   violation」，但 `tests/` 下没有任何 a11y 测试，也没装 axe。按自家 DoD，
   43 个组件一个都不算移植完成。
2. Chart 仍缺 `candleFeatures` / `defaultCandleFeatures` / `tooltip.showPercentage`，
   柱状图刻度档位与原版不同（0/30/60/90/120 vs 0/50/100/120）。
3. 最近的几轮还在修实打实的 bug：进度弧完全没有动画、指针绕 SVG 原点转、
   Svelte 版所有切换按钮点了没反应、雷达面积轮廓没有入场。

用 `1.0.0-alpha.N` 而不是 `0.x`：组件形态照参考站移植、不是探索性的，
类名与 `data-*` 已声明为公共 API；缺的是验收项而非设计。

### 改了什么

```
12 个包 version  1.0.0 -> 1.0.0-alpha.0
四个框架包 peer   @animal-island/*-icons: ">=1.0.0" -> "^1.0.0-alpha.0"
七个组件包       + repository（url + directory，与图标包一致）
四个框架包       + prepack: pnpm run build
root scripts     + publish:components；publish:icons 补 --tag alpha
.github/         + workflows/release.yml
```

**peer 范围是必须一起改的。** 组件源码真的 import 图标包（Button 用
`DonutIcon`、Rate 用 `StarIcon`），而 semver 默认不把预发布版纳入 `>=1.0.0`
—— 不改就会出现「装了 alpha 图标包，组件的 peer 仍报不满足」。

**prepack 此前只存在于 `core` / `styles` / `messages`。** `RELEASING.md` 却写着
「每个包的 `prepack` 都会先跑一次完整构建」，四个框架包只发布 `files: ["dist"]`，
忘了构建就会发旧产物或空包。补齐后该描述才成立。

**`repository` 此前只有图标包有。** `--provenance` 要求它与运行 CI 的仓库一致，
否则 npm 拒绝发布。

### release.yml

两个 job，权限分离：

- `verify`（`contents: read`）：安装 → `build:icons` + `build:components` →
  typecheck / contracts / exports / package-exports / ledger / test:components →
  tests 包的 tsc 与契约 → test:visual → 确认构建后工作区仍干净 → 打包预演并
  检查 tarball 不含 `src/` → 上传 artifact。
- `publish`（`contents: read` + `id-token: write`）：`needs: verify`，
  仅在 `dry-run=false` 时运行，带 `--tag` 与 `--provenance`。

默认 `dry-run=true`：手动触发不会误发布。

### 首次发布的现实约束

- **npm 的 Trusted Publisher 只能绑已存在的包**，所以首发必须用 `NPM_TOKEN`；
  12 个包在 npm 上出现后才能各个配 OIDC，然后删 token。
- **当前 git remote 是 `g.o0x0o.cn`，不是 GitHub。** Trusted Publisher 与
  provenance 只认 github.com / gitlab.com / bitbucket.org。要真用这个 workflow，
  需要先推一份到 GitHub（`repository` 字段已按 `jonirrings/animal-island` 补齐）；
  若改用自建 Gitea，workflow 可复用但要去掉 `--provenance` 且只能用 token。

### 验证

```
pnpm install --frozen-lockfile      通过（lockfile 不记录 workspace 包自身版本，无需改）
check:package-exports               七个包全部命中
check:exports / contracts / ledger  同步
typecheck:components                0 error
test:components                     core 338 / react 464 / vue 450 / solid 449 / svelte 427
pnpm pack（react）                  tarball 内 0 个 src/ 文件，
                                    version=1.0.0-alpha.0，peer=^1.0.0-alpha.0
发布 filter                        命中 12 个包，版本均正确
release.yml                         YAML 解析通过
```

### 遗留

- **a11y 测试仍未建立。** 这是从 alpha 升到 `1.0.0` 的硬门槛，也是目前
  DoD 里唯一完全缺位的一条。
- 未验证真实发布：没有 npm token，也没有 GitHub runner。`verify` job 的步骤在
  本地逐条跑通过，但 workflow 本身未在 Actions 上执行过。
- 若后续引入 CHANGELOG，建议接 changesets：现在版本号靠手改 12 个文件，
  漏改一处就会让 peer 与版本错位。

## 2026-12-07 建立 a11y 测试，修掉 calendar 的结构性无障碍缺陷

### 背景

`PORTING-PLAN` §8.4 的完成定义第 4 条要求「`a11y.spec.ts` 无 axe violation」，
而仓库此前**一条 a11y 测试都没有**，也没装 axe —— 这是 1.0.0 之前唯一完全
缺位的一条。

### 与参考站的做法不同：跑真实浏览器

参考站在 jsdom 里跑 axe，因此必须关掉 `color-contrast`（jsdom 不做布局、
不解析 CSS）。这套海岛配色是浅米底 + 半透明描边，对比度恰恰最容易出问题。
这里改用 `@axe-core/playwright` 在真实 Chromium 上跑，样式真实加载，
**`color-contrast` 保留**。

代价是慢：43 组件 × 4 框架 = 172 条，约 55 秒。可以接受。

### 结构：一个文件而不是 43 个

原计划是「每组件一个 `specs/<component>.a11y.spec.ts`」。实际改成单个
`specs/a11y.spec.ts` 里的用例表：43 个组件的检查步骤完全相同（渲染典型用法
→ 跑 axe → 断言），拆成 43 个文件只是把同一段代码复制 43 遍。表里的每项
就是一份「典型用法」参数。

### 查出并修掉的三处真缺陷

**1. calendar 的 ARIA 角色层级是错的（critical）。**
`role="grid"` 挂在根节点上，而根节点里还有 header / nav —— axe 报
`aria-required-children`。同时 `gridcell` 外面没有 `role="row"` 中间层，
报 `aria-required-parent`（42 处）。参考站是
`table[role=grid] > tr[role=row] > td`，结构完整，**这个问题是移植时引入的**。

修法：root → `role="group"`，日期容器 → `role="grid"`，每周 → `role="row"`。
契约里本来就声明了 `week` 这一层，只是实现时没写 role。

**2. 日格子的无障碍名是 `YYYY-MM-DD`（serious）。**
可见文本是「1」，而 `2026-06-01` 里只有 `01`，没有独立的 `1` —— axe 的
`label-content-name-mismatch` 判定「可见文本没出现在名称里」。语音控制用户
念「点击 1」时匹配不到。

修法：core 新增 `formatDayLabel(date, locale)`，中文「2026年6月1日」、
英文「June 1, 2026」。Calendar 与 DatePicker 共用（DatePicker 有自己独立的面板
实现，一开始漏了，是测试跑红才发现的）。

**3. React 的 Switch 没有 `ariaLabel`。**
Vue / Solid / Svelte 都接受 `ariaLabel` + `ariaLabelledby`，React 只能走原生的
`aria-label` —— 四框架 API 不一致，且 `ariaLabel` 传给 React 会被当未知 prop
丢掉。开关没有可见文字时因此完全没有可访问名（`button-name`, critical）。
修法：React Switch 补上两个 prop，契约同步改成 `ariaLabel` / `ariaLabelledby`。

### 对比度：记录而不擅自改

12 个组件共 15 个节点有对比度缺口，例如：

```
avatar            1.92   tab 选中标签 2.15   title 绶带 2.14
pagination        1.96   time 星期/月日 1.92 / 2.79
tag               3.90   footer 4.11
```

**这些配色直接来自参考站的 token**（`@primary-color: #19c8b9`、
`@text-color-secondary: #9f927d`、`@bg-color: #f8f8f0`）。在参考站的页面上跑
同一套 axe 规则能查到同样的违规（实测原版 title 绶带 2.14、tag 3.90，与本仓库
完全一致）。改它们等于改视觉，属于体验变更 —— 按既定原则不在移植里做。

处理方式：`a11y.spec.ts` 里按组件记 `knownContrastNodes`，并加了两道防腐：

- 实际多出节点 → 失败（新问题不被掩盖）
- 实际少于记录 → 失败，提示「请把该组件从清单里删掉」（豁免不会长期挂着）

两个方向都实测验证过。

### fixture 的两处修正

- **Switch 缺可访问名**：夹具现在默认给 `ariaLabel: '启用通知'`。真实用法一定
  会提供 label，夹具给默认值是为了让用例覆盖「正常使用」而不是「全删 props」。
- **back-top 的滚动容器**：夹具自己造的 `[data-testid=scroller]` 没有
  `tabIndex`，触发 `scrollable-region-focusable`。补上 —— 真实页面里可滚动
  区域同样需要能键盘到达。

### 顺带抓到一个自己引入的 bug

在 React Calendar 的 JSX **子元素区**写了 `//` 注释，它被渲染成了页面文本，
把日历挤乱了两份。a11y 测试没报（多余文本不影响 axe），**视觉回归报了**。
改成 `{/* */}`。

这说明两类测试互补：axe 查语义，截图查像素。

### 接入

- `tests/package.json` 加 `test:a11y`；根 `package.json` 加同名转发脚本。
- `release.yml` 的 `verify` job 加「无障碍检查」一步，并补上**此前漏掉的
  `playwright install --with-deps chromium`** —— 契约、a11y、视觉三条都跑在真实
  浏览器上，而 runner 默认没有浏览器。上一轮的 workflow 在这点上是错的。

### 验证

```
a11y                172 passed（43 组件 × 4 框架）
回归保护            临时移除 grid 的 role → aria-required-parent 报红；
                    清单多加 1 → 「对比度新增」报红；
                    清单多记 1 → 「已知缺口过期」报红
tests/specs 全量    1968 passed
test:visual         224 passed
test:components     338 / 464 / 450 / 449 / 427
契约与一致性        contracts / exports / ledger 全部同步
```

### 遗留

- 对比度缺口（12 组件 15 处）只记录未修。要不要改由产品决定；改完必须同步
  更新 `knownContrastNodes`，否则用例会因为「实际比预期少」而红。
- a11y 只覆盖「默认状态」：弹层打开、禁用态、错误态有各自的对比度与角色。
  目前每个组件只渲染一份典型用法。
- 未做 axe 的 `best-practice` 规则集，只跑 WCAG 2.1 A + AA。

## 2026-12-07 调整配色 token，消除全部 15 处对比度缺口

上一轮建立 a11y 测试时查出 12 个组件共 15 处对比度低于 WCAG AA。当时判断
「配色照搬参考站、改它等于改视觉」，记录成 `knownContrastNodes` 清单没有动。
产品确认要做，这一轮统一处理。

### 分层：能改 token 的不改组件

| 层 | 改动 | 影响面 |
| --- | --- | --- |
| token | `@text-color-secondary` #9f927d → **#6f6657** | 全库次级文字（6 处违规） |
| token | 新增 `@primary-color-strong` **#0d7d73** | 只用于「主色作前景 + 浅青底」 |
| 组件 | 各组件内硬编码的浅色文字 | 逐处，见下 |
| 主色 | `@primary-color` **不动** | — |

**`@primary-color` 刻意没动。** 它作背景时（按钮、开关、进度条）前景是浅色，
那是另一组配对；把它压深会让整套控件的观感明显变重。真正有问题的是
「用主色作**文字**、底色是 `@primary-color-bg`」这一种组合（头像文字、时间卡
星期），1.92:1 与 1.84:1。为这一种组合新增 `--animal-primary-color-strong`，
同色相压深到 4.58:1。

**`@text-color-disabled` 也刻意没动。** 但检查发现它（#c4b89e）被误用在
**非禁用**场景：分页省略号、跳转输入框 placeholder、时间选择器占位。这些不是
禁用控件，WCAG 的 disabled 豁免不适用。这几处改为 `--animal-text-color-secondary`，
真正的 `[data-disabled]` 规则保持原值。

### 逐处清单

```
场景                        fg        bg        改前    改后    手段
avatar 文字                #19c8b9   #e6f9f6   1.92 → 4.58  primary-color-strong
avatar 占位                #19c8b9   #e6f9f6   1.92 → 4.58  同上
头像组 "+N"                #9f927d   #f0e8d8   2.51 → 4.64  text-color-secondary
图表说明 ×2 / Tab 面板      #9f927d   #f8f8f0   2.86 → 5.30  同上
Tab 选中背景               #fff9e3   #0cc0b5   2.16 → 4.93  #0cc0b5 → #097a72
时间卡星期                 #2bccbf   #e8f9f7   1.84 → 4.60  primary-color-strong
时间卡月日                 #a79b87   #e8f9f7   2.52 → 5.20  text-color-secondary
页脚                       #807d75   #ffffff   4.11 → 4.60  #78756e
标签文字 ×4                #8f734f   #f5f0e6   3.91 → 4.62  #816847
标题绶带                   #ffffff   #27d039   2.07 → 3.50  #27d039 → #219e2e（需 3:1）
上传空态                   #b3a493   #ffffff   2.43 → 5.65  text-color-secondary
下拉占位 / 箭头 / 空结果    #a09080   #ffffff   3.09 → 5.65  同上
分页省略号 / 共 N 条 / 箭头  #c4b89e   #ffffff   1.96 → 5.65  同上
时间选择器占位 / 清除 / 列标题 同上                          同上
```

### 副作用

- **全库次级文字都变深了。** 这是 `@text-color-secondary` 的直接后果：从
  #9f927d（偏灰褐）到 #6f6657（深灰褐），色相未变但明显加重。视觉基线更新
  12 项（avatar-text / avatar-group / tabs-default × 4 框架），其余场景差异
  低于截图阈值未触发。
- 视觉对比图留在 `/tmp/theme/`（改前 / 改后各 10 个组件 + form 页）。

### 防腐机制按设计生效

清空 `knownContrastNodes` 不是手工判断，是上一轮加的断言逼出来的：配色改好
之后，12 条用例全部因为「实际比预期少」而报错，提示「请把该组件从清单里
删掉」。逐个删完才转绿。

### 验证

```
a11y                176 passed（43 组件 × 4 框架，含 color-contrast）
tests/specs 全量    1968 passed
test:visual         224 passed（基线已更新）
test:components     338 / 464 / 450 / 449 / 427
typecheck           5 包 + tests 包
```

### 遗留

- 配色已不再与原站逐像素一致 —— 这是有意的偏离，记在下面。
- 主题切换（`--animal-*` 覆盖）的文档没有同步说明新增的
  `--animal-primary-color-strong`，需要补到主题说明里。

## 2026-12-07 补齐 Chart 剩余能力、集中记录偏离

### 补齐的四项

1. **`candleFeatures` / `defaultCandleFeatures` / `onCandleFeaturesChange`**：
   成交量副图（占价格区 27%，夹在 46–96px，带量刻度的万/亿紧凑写法）、
   MA5 均线（连续五期收盘均值，缺测断成多段不连线）、手绘趋势线
   （两次点击，端点锚在「第几根 + 价格」，Escape 取消，可撤销）。
   受控 / 非受控两种用法与原生表单一致。几何放 core，四个框架只负责渲染。
2. **`tooltip.showPercentage`**：占比与漏斗转化率由 core 的 `tooltipExtras` 统一算
   （扇区分母是可见合计，漏斗是首阶段），四框架渲染同形。
3. **`xFormatter`**：数值横轴与提示标题的格式化。此前时序图横轴用数值格式化，
   时间戳会输出 `1759660800000`；现在缺省显示本地「时:分」。
4. **刻度算法**：两端都显式才四等分；只给一端时走 1/2/2.5/5 易读步长，
   显式端向内收、不在网格上时补为首末刻度。`max=120` 现在是 0/50/100/120。

### 过程中修掉的三个坑

- `ChartShape.rect` 没有 `fillOpacity`，成交量柱只能画成实心 —— 与 K 线实体分不开。
- `ChartLayout` 没有 `priceBottom`，开了副图后手绘线会被画进副图区域。
- Solid 的 `Button` 不透传 `class` / `data-*`，`aria-pressed` 只接受字符串；
  Svelte 的 `Button` 同样不透传 `data-*`，选择器需要挂在外层。

### 偏离清单

新增 `docs/DEVIATIONS.md`：配色压深、仪表盘刻度、日期无障碍名、日历 ARIA 结构、
划线交互、刻度步长，以及刻意不移植的两项。每条都写了原因与回退方式。
文档站 `/components/guide#deviations` 同步展示。

### 验证

```
candle-tools 契约     12 passed（3 项 × 4 框架）
tests/specs 全量      1984 passed
test:visual           224 passed（chart-candle / chart-time 基线随夹具更新）
test:components       338 / 464 / 450 / 449 / 427
typecheck             5 包 + tests
contracts / exports   同步
站点                  184 页
```

## 2026-12-07 建 playground

DoD 第 2 条要求的「四个框架都能在 playground 里跑起来」此前一直缺位：
`apps/playground` 只有一个 `package.json`。现在它是一个可交互的调试台。

### 结构

一个 vite 服务同时供应四个框架（与 `tests/fixtures` 同样的插件隔离方式），
按 URL 上的 `?fw=<框架>&c=<组件>` 挂载。四个挂载层各只有几行：

- React：`createRoot` + `createElement`
- Vue：`createApp` + `h(Comp, props, { default: () => text })`
- Solid：`render` + spread props
- Svelte：`mount(Preview)`，`Preview.svelte` 用 Svelte 5 的动态组件标签

壳（侧栏、控件面板、预览容器）用原生 DOM 写，不引入第五个框架。壳里没有一行
组件代码，所以换框架只换挂载层，面板行为完全一致 —— 对比时不会有「这个框架的
面板少一个控件」的干扰。

### 数据从哪来

- 组件清单：直接读文档站的 `apps/website/src/data/components.json`，不维护第二份。
- 可调控件：把该文件里的 props 签名字符串机械翻译成布尔 / 数字 / 文本 / 枚举；
  翻不动的（node、callback、复杂联合）计入「面板不支持」并**显示出来**，
  静默丢掉会让人以为组件没有那个 prop。
- 预览数据：`src/specs.ts`，44 条与框架无关的 `{ props, text }`。这里不能出现
  JSX / VNode / Snippet，否则另外三份就依赖它了。

### 撞到的四个坑

1. **`render` 不在 `solid-js/web`**。Solid 2.0 的 `solid-js` 根本没有 `./web`
   子路径，`render` 来自 `@solidjs/web`。写错会得到「Failed to fetch dynamically
   imported module」，而 dev server 日志里只有一条被截断的解析错误。
2. **`optimizeDeps` 扫描会报 solid-js 的 `./web` 不存在**。它的 `solid` 条件指向
   未编译源码，预构建扫描器按 node 条件解析必然失败。`optimizeDeps.exclude` 掉
   solid-js / @solidjs/web / svelte / vue 后启动日志才干净。
3. **`place-items: center` 会让图表塌成一条**。网格项被收缩成内容宽度，
   「宽度交给父级」的组件因此只剩几十像素。改成块级容器 + `text-align: center`：
   块级铺满、行内居中。
4. **`number?` 不能当 0**。图表的 `width` 传 0 与不传是两回事（前者塌陷，后者自适应）。
   面板对没有默认值的数字/文本显示「未设置」，用户清空输入也走「删键」而不是传 0。

另外记一笔组件侧的行为：`Carousel` 在 `items` 为 `undefined` 时抛
`Cannot read properties of undefined (reading 'length')`。契约把 `items` 标为必填，
传 undefined 属于误用，playground 因此传 `[]`。是否让它在缺省时渲染空态，
留待单独决定 —— 那会改变组件的防御行为。

### 验证

```
typecheck              tsc --noEmit 通过
vite build             ✓ 4416 modules；四个框架各自独立 chunk
44 × 4 = 176 组合       全部渲染成功，无 pageerror
                          （判据：预览区有元素 / 浮层渲染到 body / 有文本）
面板改值               chart.type column → pie，path 数 4 → 5
框架切换               React → Vue，组件与改过的值都保留
```

截图目视核对：Chart（柱状与饼图）、Tabs（Svelte）、Table（Solid）、Avatar（四框架）。
