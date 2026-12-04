# Project Agent Instructions

本文件给在这个仓库里工作的 AI agent（Codewhale、Claude Code 等）使用。

## 项目是什么

Animal Island 是一套手绘风格组件库，正在从「两套独立实现」迁移到「一套契约 + 四个框架实现」：

- 上游母版：`../animal-island-ui`（React 4.0.1）与 `../animal-island-vue`（Vue 2.0.0）
- 本仓：`animal-island/`，产出 `@animal-island/{react,vue,solid,svelte}` 四个包
- 图标已完成（`packages/icons/*`）；组件库 L0 13/13、L1 19/19 完成，L2 6/11
  （Modal / Tooltip / Drawer / Select / TimePicker / Notification）；契约组件共 39 个
  （含伴生的 `avatar-group`）

完整方案见 `docs/PORTING-PLAN.md`，实施进度见 `docs/IMPLEMENTATION-LOG.md`。

## 常用命令

在 `animal-island/` 下执行。包管理器是 pnpm 12，Node >= 26。

```bash
pnpm install

# 契约（所有跨框架约束的单一来源）
pnpm contracts            # 由契约生成文案表 / 类型 / 测试白名单 / 文档
pnpm check:contracts      # 生成物是否与契约一致
pnpm check:exports        # 四框架运行时导出是否对齐
pnpm ledger               # 生成两版 43 组件的 API 差异台账
pnpm check:ledger         # 台账是否与两版源码一致

# 组件库
pnpm test:component <slug>  # 只跑该组件：四框架单测 + 契约 spec（新增组件时的默认做法）
pnpm test:components      # 单测：contracts + messages + core + 四框架（全量）
pnpm typecheck:components
pnpm build:components     # messages/core/styles 先行，再构建四框架包

# 跨框架契约矩阵（Playwright，四 project × 每组件 spec）
pnpm test:contracts

# 视觉基线（Playwright，26 个稳定场景 × 四框架）
pnpm test:visual
pnpm test:visual:update   # 视觉改动确认后更新基线

# 图标
pnpm test:icons
pnpm build:icons

# 文档站（Astro）
pnpm typecheck:website    # Solid 走 tsc，其余（含 .astro）走 astro check

# 规则检查
pnpm lint:vite-imports    # 配置文件必须从 vite-plus 导入
pnpm typecheck:tests
```

> 站点的 `astro check` 必须带 `--tsconfig tsconfig.react.json`（脚本里已写好）。
> 根 `tsconfig.json` 是 solution-style（`files: []`），直接跑 `astro check` 不会
> 把 Solid 文件分派给 `tsconfig.solid.json`，会把它们按默认 JSX 检查，
> 产生三百多条假错误（`class` 不存在、`RenderedElement` 不是 `ReactNode` 等）。
> 拆成两个子 project 正是为了让 React 与 Solid 各用各的 jsxImportSource。

## 验证范围：只跑被影响的组件

改动一个组件时，**不要**跑全量。全量的成本主要在 Playwright 矩阵
（`pnpm test:contracts` 约 6 分钟）。单组件全链路约 20 秒。

```bash
pnpm test:component back-top          # 四框架单测 + 该组件 spec（推荐）
pnpm test:component back-top --unit   # 只跑四框架单测
pnpm test:component back-top --e2e    # 只跑 Playwright spec（仍跑四 project）
```

脚本按文件名找 `packages/<fw>/test/<slug>.test.*` 与 `tests/specs/<slug>.spec.ts`，
不存在的那一侧自动跳过。若没有同名 spec（如 `form-controls.spec.ts` 同时覆盖
checkbox / radio / switch / rate），脚本按 spec 内容里的 `c: '<slug>'` 反查归属，
并如实提示「合并 spec，会连同其它组件一起跑」。

适用场景：新增组件、修改单个组件的实现 / 样式 / 契约 props。

**以下情况必须跑全量**，因为这些改动会横切所有组件：

| 改了什么 | 必须跑 |
| --- | --- |
| `tools/contracts/**`（生成器、校验规则） | `pnpm contracts` + `pnpm test:components` + `pnpm test:contracts` |
| `packages/core/**`（受控解析、焦点、滚动、高亮） | `pnpm test:components` + `pnpm test:contracts` |
| `packages/messages/**`（文案表） | `pnpm test:components` |
| `packages/styles/**`（样式包） | 无单测，需人工看受影响的组件页 |
| 提交前 | 至少 `pnpm check:contracts` + `pnpm check:exports` |

## 仓库地图

```
packages/
  messages/           @animal-island/messages     默认中文文案 + mergeMessages，零依赖
  core/               @animal-island/core         共享行为核：受控解析、焦点陷阱、滚动锁、ID
  styles/             @animal-island/styles       54 个 token + 组件切片，纯 CSS/Less
  react|vue|solid|svelte/                         四框架实现，只输出契约规定的 DOM/类名/data-*
  icons/{core,react,vue,solid,svelte}/            已完成的图标包
apps/
  website/            Astro 文档站（四框架示例）
  playground/         交互调试（骨架）
tests/                @animal-island/tests        独立 workspace 包
  specs/              Playwright 契约测试，一份 spec 跑四框架
  visual/             Playwright 截图基线（8 场景 × 四框架）
  fixtures/{react,vue,solid,svelte}/               各框架的挂载入口，props 由 URL 参数驱动
  icons/              图标体积基线单测
tools/
  contracts/          @animal-island/contracts    契约定义与生成器
  build-icons/        @animal-island/build-icons  svg → 四框架图标组件
  scripts/            check-exports-parity / lint-vite-imports
docs/
  PORTING-PLAN.md     方案定稿（决策与依据）
  IMPLEMENTATION-LOG.md  实施记录（做了什么、验证了什么、遗留什么）
  CONTRACTS.md        由契约生成的组件 DOM/类名/props 表
  API-DIFF-LEDGER.md  两版 43 组件的字段级 API 差异台账（生成物）
```

## 架构：契约优先

**契约是四个框架之间唯一共享的东西。** `tools/contracts/contracts/<component>.ts`
声明一个组件的 parts（类名）、state（`data-*`）、props、messages、keyboard、structure，
然后被喂给四处：文档表、Playwright 断言白名单、各框架 Props 类型、`packages/messages`
的默认文案表。后两者是生成物，不手改。

依赖方向是单向的：

```
react|vue|solid|svelte ──可选──▶ core
        │
        ├──必选──▶ messages（构建期内联，使用方无需安装）
        │
        └──无依赖──▶ styles（只由使用方 import）
```

组件包**不**依赖 styles：不 `import` CSS、不写默认样式、不带字体与插画。

### 四条不可协商的约束

1. **组件包对样式零依赖**。样式装不装、装哪几片由使用方决定。
2. **四框架 DOM 契约逐字一致**，由同一套 Playwright spec 跑四份 fixture 保证。
3. **类名与 `data-*` 一旦冻结就是公共 API**，改名等于 breaking change。
4. **文案默认值不可缺席**。不传 `messages` 时必须有完整中文默认值。

### 写新组件时

1. 读两版存量实现（`../animal-island-ui`、`../animal-island-vue`），按 §4.4 规则裁决 API 差异，
   把裁决写进契约的 `decision` 字段——差异结论只写这一处。
2. 跑 `pnpm contracts` 生成，再写四份实现与四份 fixture。
3. 四框架都过 `spec.ts` 才算移植完成（DoD 见 `docs/PORTING-PLAN.md` §8.4）。

### 级别的含义

- **L0** 无内部状态，纯 props 渲染（Button / Tag / Card…）
- **L1** 局部状态、动画、受控值，无浮层（Collapse / Input / Tabs…）
- **L2** 浮层、焦点陷阱、日历、上传、表单、画布（Modal / Select / Form…），抽 core

## 环境限制

- `vp lint` 的 type-aware 检查依赖 `tsgolint`（`@tsrs` 原生二进制），要求 glibc >= 2.34。
  本机若是 glibc 2.28，`vp lint` 整体不可用，用 `tools/scripts/lint-vite-imports.mjs`
  跑单条规则（见下节）。
- `typescript` 全仓锁 `^6.0.3`，原因见「依赖约定」。

## Vite+ 导入规则（强制）

本仓使用 Vite+（`vite-plus`）统一工具链，根 `vite.config.ts` 已开启规则
`vite-plus/prefer-vite-plus-imports`。

**要求**：所有 `vite.config.*` / `vitest.config.*` 里的 `defineConfig` 必须从
`vite-plus` 导入，不要从 `vite` 或 `vitest/config` 导入。

```ts
// 正确
import { defineConfig } from 'vite-plus';

// 错误
import { defineConfig } from 'vite';
import { defineConfig } from 'vitest/config';
```

其他包（`@vitejs/plugin-vue`、`@sveltejs/vite-plugin-svelte`、`solid-js` 等）照常导入，
规则只约束 `defineConfig` 的来源。`vite-plus` 的 `defineConfig` 同时接受 `build`、`plugins`、
`test`、`lint`、`fmt` 等字段，`vite.config.ts` 与 `vitest.config.ts` 都用它。

### 如何检查

```bash
pnpm lint:vite-imports        # 检查全部配置文件
pnpm lint:vite-imports:fix    # 自动修复
```

标准命令是 `vp lint`（规则已在根配置里设为 `error`）。若 type-aware 检查因
环境跑不起来（`tsgolint` 需要 glibc >= 2.34，旧系统上会直接报 `GLIBC_2.34 not found`），
用上面两条脚本：它们直接调用 Vite+ 自带的 oxlint 跑这一条规则，不触发类型检查。

### 例外

Vite+ 文档允许 `templates/**` 与 `examples/**` 保留上游导入（这些目录的内容要能被
复制到别的项目里）。若本仓将来出现这类目录，在根 `vite.config.ts` 的 `lint.overrides`
里对该规则设为 `off`，而不是逐个文件加 disable 注释。

## 依赖约定

工具链统一由 `vite-plus` 提供，**不要重复声明它已内置的依赖**。

### 测试相关（不要单独装 vitest）

`vite-plus` 已把 `vitest` 作为自身依赖（当前 5.1.1），转成三个子路径：

| 用法 | 从 | 到 |
| --- | --- | --- |
| `describe` / `it` / `expect` / `vi` | `vitest` | `vite-plus/test` |
| 配置文件 `defineConfig` | `vitest/config` | `vite-plus/test/config` |
| `tsconfig` 的 `types` | `vitest/globals` | `vite-plus/test/globals` |
| 命令 | `vitest run` | `vp test run` |

因此：`package.json` 里不写 `vitest`，`pnpm-workspace.yaml` 的 `catalog` 与 `overrides`
里也不要有 `vitest` 条目。新增测试直接 `import { describe } from 'vite-plus/test'`。

例外：`@testing-library/jest-dom/vitest` 内部 `require('vitest')`。它把 vitest 声明为
**optional** peer，靠 pnpm 默认 hoist 解析到 `vite-plus` 带来的那一份，所以不需要我们声明。
若将来把 pnpm 改成 `hoist=false` + `node-linker=isolated`，这里会碎——那时需要在
用到 jest-dom 的包里显式加 `vitest`。

### TypeScript 统一 ^6.0.3

全仓 `typescript` 保持 `^6.0.3`，**不要升到 7.x**：

- `@volar/typescript`（`vue-tsc` 的依赖）要求 `<7`；
- `svelte2tsx` 对 7 只接受 `^7.1.0-0` 预发布；
- 升到 7 会让 `vue-tsc` / `svelte-check` 直接起不来（TS 7 是原生编译器，没有 `lib/tsc`）。

`pnpm outdated` 会把 typescript 7 列为可升级项，这是**预期内的忽略项**。

### 保留 vite

即使代码里已没有 `import from 'vite'`，仍保留 `vite` devDependency：
`@vitejs/plugin-vue` / `@vitejs/plugin-react` / `@solidjs/vite-plugin` /
`@sveltejs/vite-plugin-svelte` 都把 vite 声明为 peer，全靠它满足。

### 根 package.json 只放三样东西

根只声明三项，其余一律下沉到具体包：

| 包 | 为什么必须在根 |
| --- | --- |
| `vite-plus` | 根 `vite.config.ts`（lint/fmt）与根脚本用 |
| `vite` | 四个框架插件把它声明为 peer，根需满足 |
| `@typescript/lib-dom` | `modern-web-types` 的 alias，配合 `packages/tsconfig.json` 的 `libReplacement: true`；所有包 extends 它，而 `packages/` 下没有 node_modules |

**不要再用 `pnpm add -D -w` 装属于子包的东西。** 那会同时留下根与子包两份声明，
掩盖子包漏声明（幽灵依赖）：子包忘了写 `react` 也能 import 成功，单独安装时才炸。

### tests 是独立 workspace 包

`tests/` 有自己的 `package.json`（`@animal-island/tests`），在 `pnpm-workspace.yaml`
里注册为 `- tests`。它承担两类测试：

- `tests/specs/` + `tests/fixtures/` — Playwright 跑的四框架契约矩阵，`pnpm test:contracts`
- `tests/icons/` — 图标体积基线的纯 Node 单测，`pnpm test:icons`

因为 `tests/` 不在 `packages/*` 下，四个框架插件、react/vue/solid-js/svelte、
`@playwright/test`、`rolldown` 这些依赖都写在 `tests/package.json` 里，不在根。

`tests/tsconfig.json` 只检查 `.ts`（specs / icons / 配置文件），**不检查 fixtures 入口**：
`fixtures/{react,solid}/*.tsx` 需要两套不同的 jsx 配置，`fixtures/{vue,svelte}/*` 需要
SFC 工具链，它们由各自 vite 插件编译时验证。这与 ui-sdk 的 `tests/tsconfig.json`
（`include: ["**/*.ts"]`）策略一致。

Playwright 的自定义 `framework` 选项由 `tests/specs/playwright-options.d.ts` 通过
module augmentation 补类型。**不要**用宽松结构类型（如
`{ project: { use: { framework?: unknown } } }`）绕过，那种写法在 `use` 类型变化时
会静默失效。

### 升级后的验收

改完依赖必须跑：

```bash
pnpm install
pnpm peers check          # 应输出 No peer dependency issues found
pnpm test:components      # 406 个（contracts/messages/core/react/vue/solid/svelte）
pnpm test:icons           # 图标四包 + build-icons + tests/icons
pnpm typecheck:components
pnpm typecheck:tests
pnpm build:components
pnpm test:contracts       # 476 条跨框架契约测试
```

## 配置文件在哪里

| 文件 | 作用 |
| --- | --- |
| `pnpm-workspace.yaml` | workspace 成员（含 `tests`）、catalog（vite / vite-plus）、overrides |
| 根 `vite.config.ts` | 只放 lint / fmt 配置（oxlint 插件与规则） |
| `packages/tsconfig.json` | 共享编译选项，所有包 extends 它 |
| `packages/<pkg>/vite.config.ts` | 库构建：多入口 + `preserveModules` + peer 包 external |
| `packages/<pkg>/vitest.config.ts` | 单测：jsdom 环境，`defineConfig` 从 `vite-plus/test/config` 导入 |
| `tests/playwright.config.ts` | 四 framework project + 内部 vite 服务 |
| `tests/fixtures/vite.config.ts` | 一个服务供四框架 fixture；插件必须按目录 + 扩展名隔离 |
| `tools/contracts/contracts/*.ts` | 组件契约（唯一手写源） |

两个容易踩的点：

- **Solid 与 React 插件都接管 `.tsx`**。`tests/fixtures/vite.config.ts` 里的 `include`
  必须同时限定目录与扩展名，否则 solid 插件会把 React fixture 编译成 Solid。
- **Svelte 插件不能匹配 `.ts`**。只写 `svelte({ include: [/\/svelte\//] })` 会把同目录的
  `main.ts` 当 SFC 编译并报语法错（Svelte 5 的 `$props` 语法）。

## 扩展点

### 新增一个组件

1. 写 `tools/contracts/contracts/<name>.ts`，用 `defineContract`；类名、`data-*`、
   keyboard 断言都在这里定。与存量不一致的地方写进 `decision`。
   不渲染 DOM 的组件（如 Typewriter）声明 `headless: true`，`parts` 留空对象。
2. `pnpm contracts` 生成文案表 / 类型 / 白名单 / 文档。
3. 四份实现在 `packages/{react,vue,solid,svelte}/src/<name>/`，各自加 `index.ts`
   并在包 `src/index.ts` 导出，同时加进 `vite.config.ts` 的 entries。
4. 样式分片 `packages/styles/src/components/<name>.less`，并在 `animal.less`、
   `animal-full.less` 里 import。
5. 四个 fixture 分支 + `tests/specs/<name>.spec.ts`。
6. `pnpm check:exports` 确认四包都导出了它。

### 新增一个框架包

参照 `packages/react` 的四件套：`package.json`（`exports` 的双入口 + `./*` 子路径、
peer 声明）、`vite.config.ts`（多入口 + `preserveModules`）、`tsconfig.build.json`、
`vitest.config.ts`。再加入 `tools/scripts/check-exports-parity.mjs` 的 `FRAMEWORKS`
与 `tests/playwright.config.ts` 的 project 列表。

### 改类名或 `data-*`

改之前先想清楚：这些已经是公共 API。新增状态用新属性，不要复用旧名表达新语义。
改完必须同步：契约、四份实现、样式选择器、spec 断言、`docs/CONTRACTS.md`（生成）。

## Commit Messages

Use conventional commits: `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`
