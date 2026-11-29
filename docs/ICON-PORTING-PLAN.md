# 图标层补齐计划（build-icons）

> 状态：方案定稿，已实施 P1–P4（含四包渲染测试、数据体检与体积预算）
> 日期：2026-11-28
> 上游：`naive-icons`（React）+ `naive-icons/vue`（Vue 3）
> 现状：`animal-island/packages/icons/{react,vue,solid,svelte}` 已生成，但功能与上游有差距
> 相关：组件库移植方案见 `PORTING-PLAN.md`；本文只覆盖图标层

## 0. 决策摘要

| # | 决策 | 结论 |
| --- | --- | --- |
| 1 | 共享 core 的落地 | **新增 `@animal-island/icon-core`**，四包写进 `dependencies`（方案 A） |
| 2 | 导出命名 | **只保留 `*Icon`**（`AbacusIcon`），不提供无后缀别名 |
| 3 | 改动位置 | 导出契约改**生成器**，props 语义改**运行时 `createIcon`**，数据层不动 |
| 4 | 生成物 | 文件名改 PascalCase + `Icon` 后缀；继续不入库 |

---

## 1. 生成器的职责边界（已核实）

`tools/build-icons`（1066 行）：

- `cli.mjs` 解析 `icons/*.svg` → `icon = { name, componentName, viewBox, root, node }`；
  `emit.mjs` 产出四个包的 `src/icons/*.ts|svelte` 与 `src/icons/index.ts`（barrel）。
- **运行时是手写源码**：`createIcon.tsx`（React）、`createIcon.ts`（Vue）、`Icon.svelte`、
  `types.ts`。生成器不碰，README 明确写了这条边界。
- **生成物不入库**：`.gitignore` 忽略 `packages/icons/*/src/icons/*.ts` 与 `*.svelte`；
  刚 clone 下来 `src/icons/` 只有 `.gitkeep`，构建前必须先 `pnpm build:icons`。
- `--check` 只校验数据与 SVG 源逐节点一致（`diffTrees`）；`sync-icons.py` 只同步 SVG 与元数据。

因此：

1. **导出契约**（命名、`iconNames`、`NAIVE_PALETTE`）→ 改生成器；
2. **props 语义**（`color`、`strokeWidth`、`fill`、`title`、`size` 边界）→ 改运行时；
3. **数据层不动**：内层 `stroke-width` 存的字符串就是设计值，缩放运行时算。

---

## 2. 与上游的缺口

### 2.1 导出契约（会打断迁移）

- 导出名是 `Abacus`，上游是 `AbacusIcon`；`animal-island-ui` 有 18 个文件引用图标。
- 缺 `iconNames`（936 个 id，按名动态取图标而不打全包）与 `NAIVE_PALETTE`（10 色）。
- 子路径是 `icons/abacus.js`，上游是 `icons/AbacusIcon`。
- `createIcon` 签名是 `(iconData)`，上游是 `(id, nodes)`，且上游用 `sw()` 控制描边缩放。

### 2.2 props 语义（实测，统一 React 19.2.3 实例 + SSR）

| 输入 | 上游行为 | 当前移植 |
| --- | --- | --- |
| `color="#f00"` | 根 `stroke` 变红 | 只输出 `color` 属性，描边不变 |
| `title="算盘"` | `<title>` + `role="img"` | 只剩 svg 的 `title` 属性 |
| `size={null}` | 回落 24 | 宽高属性消失 |
| `size={-10}` | 回落 24 | 输出 `width="-10"` |
| `size={0}` | 保留 0 | 保留 0（一致） |
| `width={64} height={40}` | 各自生效 | 各自生效（一致） |
| `strokeWidth={7}` | 根与内层一起加倍 | 只改根，内层仍 1.8 / 2.6 |

`displayName` 是 `abacusIcon`（kebab 开头），上游是 `AbacusIcon`。

### 2.3 质量保障

四个包 **0 个测试文件**。上游 9 个：
`svg-parity`、`stroke-eaten`、`margin`、`jsx-attrs`、`iconProps`、`createIcon`、
`exports`、`bundle-size`、`version-sync`。

---

## 3. 实施设计

### 3.1 新增 `packages/icons/core` → `@animal-island/icon-core`

```
packages/icons/core/
  package.json           name @animal-island/icon-core, version 与四个图标包同步
  tsconfig.json          extends ../tsconfig.json（IDE）
  tsconfig.build.json    emit 配置，outDir dist
  src/index.ts           公共导出
  src/icon-props.ts      框架无关逻辑
  test/icon-props.test.ts
```

导出内容（与上游 `naive-icons/core/iconProps.ts` 语义一致）：

```ts
export const BASE_STROKE_WIDTH = 3.5
export const NAIVE_PALETTE = { ink: '#2A2A2A', navy: '#264653', ... } as const
export type PaletteColor = keyof typeof NAIVE_PALETTE
export function safeDimension(value: unknown, fallback: number): number | string
export function resolveStrokeWidth(value?: number | string | null): number
export function scaledStroke(value?: number | string | null): (designed: number) => number
```

关键规则（照搬上游，别重新发明）：

- `safeDimension`：`null` / `NaN` / `Infinity` / 负数回落 fallback；`0` 合法；字符串原样返回。
- `resolveStrokeWidth`：非法值回落 3.5；`0` 合法（不描边）；空串单独挡掉
  （`Number('')` 是 0，不挡会静默变成不描边）。
- `scaledStroke`：`scale = resolved / 3.5`，输出 `round(v * scale * 100) / 100`。

**为什么单独成包**：四包用 `tsc`（Svelte 用 `svelte-package`）直出，不 bundle。
跨包 import 会变成真实运行时依赖；这段逻辑有边界要单测，不能靠四份生成副本。

### 3.2 生成器改动

`tools/build-icons/src/emit.mjs`：

- 新增 `componentExportName = (icon) => `${toPascalCase(icon.name)}Icon``。
- `sharedBody` 里的 `const ${componentName} = createIcon(...)` 改用 `componentExportName`。
- `emitBarrel` 的导出行改为 `export { default as ${componentExportName} } from ...`，
  并在末尾追加：

```ts
export { iconNames, type IconId } from './iconNames';
export { NAIVE_PALETTE, type PaletteColor } from './palette';
```

- 新增 `emitIconNames(icons)`：按 `name` 排序的字符串数组 + `IconId` 类型。
- 新增 `emitPalette()`：10 个色值 + `PaletteColor`。内容与 `icon-core` 的常量一致，
  由 `--check` 保证不漂移。
- `outputPaths` 增 `iconNames`、`palette` 两个路径，落在 `src/icons/` 下，
  复用现有 gitignore 规则，不改 `.gitignore`。

`tools/build-icons/src/cli.mjs`：

- 写文件名改为 `${componentExportName(icon)}${extension}`（`AbacusIcon.ts` / `AbacusIcon.svelte`）。
- 组件名冲突检测改用带 `Icon` 后缀的名字。
- `--check` 增两项：`iconNames` 与 icons 目录一致、`palette` 与 `icon-core` 常量一致。

`tools/build-icons/scripts/verify-exports.mjs`：

- 增一条检查：barrel 里的导出名必须以 `Icon` 结尾。

**不动的部分**：`icon.root` / `icon.node` 的数据格式；`sync-icons.py`；`parseSvg.mjs`。

### 3.3 四份运行时 `createIcon`

统一消费 `@animal-island/icon-core`，语义逐条对齐上游：

- **尺寸**：`size` 经 `safeDimension(size, 24)`；`width` / `height` 优先于 `size`，
  单边缺失回落 `size`。`size` 不再直接进 DOM。
- **颜色**：`color` → 根 `stroke`，默认 `#2A2A2A`，支持 `currentColor`。
- **描边**：根 `stroke-width = resolveStrokeWidth(strokeWidth)`；
  渲染每个节点时，若属性里有 `stroke-width`（字符串或数字），用 `scaledStroke` 换算。
- **填充**：`fill` → 根 `fill`，默认 `none`。
- **无障碍**：`title` → 渲染 `<title>` + `role="img"`；
  无 `title` / `aria-label` / `role` → `aria-hidden="true"`；
  `aria-label` 或 `role` 也算已标注。
- **displayName**：`AbacusIcon`。
- **`createIcon` 重载**：保留 `(iconData)`，新增 `(id, nodes)`，
  让用户能照上游写法自建图标，并用 `sw()` 控制描边。

框架差异：

- React：`forwardRef` 保留（图标包 peer 仍是 `>=18`，与组件库的 `>=19` 不同）。
- Vue：函数组件已实测能拿到透传属性（`size` / `class` / `aria-label` 正常），
  `ref` 拿不到 DOM；本轮不改 `defineComponent`，记为已知差异。
- Solid：`omit` 的逻辑不变，只接 core。
- Svelte：`Icon.svelte` 接 core，`children` snippet 保留。

### 3.4 包配置

- 四个图标包 `dependencies` 加 `"@animal-island/icon-core": "workspace:*"`。
- `peerDependencies` 不变（`react >=18`、`vue >=3.3`、`solid-js >=2.0.0-rc.0`、`svelte >=5`）。
- `exports` 的 `./icons/*` 通配符不动；文件名改 PascalCase 后自然变成
  `@animal-island/react-icons/icons/AbacusIcon`。
- `sideEffects: false` 保持。

---

## 4. 测试

- **`icon-core`**：搬上游 `iconProps.test.ts` —— 默认 24、字符串尺寸、
  `null` / 负数 / `NaN` 回落、`0` 保留、单边 width、描边归一化、层次保持（4→8）。
- **四包各自**：`createIcon` 渲染测试
  - 默认 props 输出与现在的 SVG 逐字节一致（防止回归）
  - `color` / `title` / `strokeWidth` / `size` 边界
  - `displayName`
- **跨框架一致性**：同一组 props 下，四框架渲染出的 SVG 属性集合与 `<title>` 文本相等。
- **生成器**：`--check` 增 `iconNames` / `palette`；`verify-exports` 增 `*Icon` 命名。
- **数据层**：保留 `diffTrees`；补 `stroke-eaten`、`margin` 两类检查。
- **体积**：`size-budget`，防止内联 core 后体积失控。

注意：生成物不入库，CI 必须先 `pnpm build:icons` 再跑测试。

---

## 5. 实施顺序

1. 新建 `packages/icons/core` + 单测，跑通 `tsc` 与 vitest。
2. 改 `emit.mjs` / `cli.mjs` / `verify-exports.mjs`，重建四个包，确认：
   - 936 个 `*Icon.ts|svelte` 文件
   - barrel 导出 `*Icon` + `iconNames` + `NAIVE_PALETTE`
   - `--check` 全绿
3. 改四份 `createIcon` 接 core，逐框架跑渲染测试。
4. 补跨框架一致性与体积预算。
5. 重建四个包 `dist`，用 `pnpm pack` 校验产物。

## 6. 验收标准

- `import { AbacusIcon, iconNames, NAIVE_PALETTE } from '@animal-island/react-icons'` 可用。
- `@animal-island/react-icons/icons/AbacusIcon` 子路径可用。
- §2.2 表格里的 5 条差异全部对齐上游。
- 不传任何 props 时，四框架输出的 SVG 与当前版本逐字节一致（默认视觉零变化）。
- 四框架在同一组 props 下的输出属性一致。
- `pnpm check:icons` 与 `pnpm build:icons --check` 全绿。

## 7. 风险

| 风险 | 影响 | 应对 |
| --- | --- | --- |
| 文件名改 PascalCase | 已发布的 `dist` 子路径会变 | 四个图标包尚未发版，此时改无成本；发版后即为 breaking |
| 新增 `icon-core` | 安装图多一个包 | 版本与四包同步；零依赖，体积极小 |
| 内层描边缩放 | 视觉变化 | 默认 3.5 时 scale = 1，只有显式传 `strokeWidth` 才生效 |
| Vue `ref` 差异 | 与上游 `ref.value.$el` 不一致 | 记录为已知差异；需要时再改 `defineComponent` |
| 生成物不入库 | CI 必须先 build | 既有约束，文档与脚本已提示 |

## 8. 实施记录（2026-11-28）

### 已完成

- **`@animal-island/icon-core`**：`src/icon-props.ts` 提供 `BASE_STROKE_WIDTH`、`NAIVE_PALETTE`、
  `safeDimension`、`resolveStrokeWidth`、`scaledStroke`、`pickStrokeWidth`、
  `scaleStrokeAttributes`；28 个单测全绿。构建走 `tsc + fix-esm-extensions`。
- **生成器**：`toComponentName` 统一 `*Icon` 命名，文件名改为 `AbacusIcon.ts|svelte`；
  `emitIconNames` 生成 936 个 id 与 `IconId`；`--check` 通过。
- **四份运行时**：`createIcon` 消费 core，`color → stroke`、`strokeWidth` 根与内层一起缩放、
  `title → <title> + role="img"`、尺寸归一化、`displayName` 修正。
- **包配置**：四包 `dependencies` 加 `icon-core`；`index.ts` re-export `NAIVE_PALETTE` 与
  `PaletteColor`；`verify-exports.mjs` 样本从 `bear` 改为 `BearIcon`。

### 与原计划的偏离

- **palette 不再由生成器 emit**：它已经属于 `icon-core`，四包直接 re-export，
  避免同一份常量有两个来源。原计划 §3.2 的 `emitPalette` 取消。
- **新增两个 core 函数**：`pickStrokeWidth`（兼容 camelCase / kebab-case）与
  `scaleStrokeAttributes`（factor 为 1 时返回原对象，保证默认输出逐字节不变）。

### 实测结果

React（统一 React 19.2.3 + SSR）与 Vue（SSR）均验证通过：

- `size` / `width` / `height`，`null` 与负数回落 24，`0` 保留
- `color` 映射到 `stroke`
- `title` 渲染 `<title>` 并设 `role="img"`
- `strokeWidth={7}`：根 `7`，内层 `1.8 → 3.6`；kebab 写法同样生效
- `displayName` 为 `AbacusIcon`；`iconNames` 936；`NAIVE_PALETTE.ink = #2A2A2A`

Solid 与 Svelte 已通过 `tsc` / `svelte-package` 构建与类型检查，产物结构正确；
运行时渲染测试已在下方补齐。

### 已完成（2026-11-30 补测）

- **四包渲染测试**：共享契约 `packages/icons/core/test/svg-contract.ts`，10 组用例
  （默认 props、size/color/strokeWidth、title、aria-label、`null` / 负数 / `0` / 字符串 size、
  width/height、fill），四个框架各自用 SSR 渲染并对同一张表断言；
  React/Vue 额外断言 `displayName`。Solid 没有实现 `displayName`，Svelte 组件也没有该字段，
  这两处记为已知差异，不假装一致。
- **跨框架一致性**：实现方式是「四包对同一份契约负责」，而不是在运行时把四份输出互相比较。
  断言前把 SVG 解析成属性 map，避开属性顺序、反引号/双引号、class/className 这类序列化差异。
- **数据体检**：把上游 `stroke-eaten` / `margin` 检测器移植到 `tools/build-icons/test/`，
  当前 936 枚图标 0 违规；测试同时包含检测器自检，防止空转。
- **体积预算**：根 `tests/icons/bundle-size.test.ts` 用 rolldown 真实打包（不是查文件大小或配置文本）。
  单图标预算 4 KB（实测 React 2.1 / Vue 2.0 / Solid 2.2 KB），12 个图标预算 12 KB
  且必须小于单图标的 8 倍，防止 barrel 退化成全量打包。
  Svelte 是源码分发（`.svelte`），改查结构：936 个独立文件、barrel 只 re-export、单文件 < 8 KB。
- **命令**：`pnpm test:icons` 跑全部；也可分开跑 `test:icons:units`、`test:icons:data`、
  `test:icons:bundle`。生成物不入库，先 `pnpm build:icons`。

### 复现命令

```sh
cd animal-island
pnpm build:icons                 # 生成四包 src/icons（936 × 4）
pnpm test:icons                  # core + 四包渲染 + 数据体检 + 体积预算
node tools/build-icons/src/cli.mjs --check
node tools/build-icons/scripts/verify-exports.mjs
```
