# Animal Island

一套海岛风的组件库，覆盖 **React 19 / Vue 3 / Solid 2 / Svelte 5** 四个框架。
44 个组件、936 个图标，四份实现输出同一份 DOM —— 同样的类名、同样的 `data-*`、
同样的键盘行为。样式独立成包，一份 CSS 服务四个框架。

An island-themed component library for React 19, Vue 3, Solid 2 and Svelte 5.
Forty-four components, nine hundred and thirty-six icons, one DOM contract.

## 包

| 包 | 内容 |
| --- | --- |
| [`@animal-island/react`](packages/react) | React 19 实现 |
| [`@animal-island/vue`](packages/vue) | Vue 3 实现 |
| [`@animal-island/solid`](packages/solid) | Solid 2 实现 |
| [`@animal-island/svelte`](packages/svelte) | Svelte 5 实现 |
| [`@animal-island/styles`](packages/styles) | 样式：54 个 token、42 个组件分片、可选字体 |
| [`@animal-island/core`](packages/core) | 四框架共享的行为核（通常不需要单独装） |
| [`@animal-island/messages`](packages/messages) | 内置中文文案（组件构建期内联，通常不需要单独装） |
| `@animal-island/{react,vue,solid,svelte}-icons` | 936 个图标，四个框架各一份 |

四个组件包版本同步，当前是 `1.0.0-alpha.0` —— 预发布阶段，见
[`RELEASING.md`](RELEASING.md#预发布版本)。`styles` 独立版本。

## 安装

```sh
pnpm add @animal-island/react @animal-island/react-icons @animal-island/styles
```

```tsx
import { Button, Chart, Form, FormItem, Input } from '@animal-island/react';
import '@animal-island/styles/animal.css';
```

各框架的完整用法见对应包的 README。表单的字段状态、图表的几何、上传的准入规则都在
`@animal-island/core`，四份实现只是薄适配。

## 设计

四条不可协商的约束，决定了这个仓库的几乎所有结构：

1. **组件包对样式零依赖**。不 `import` CSS、不写默认样式、不带字体与插画，只输出契约
   里的类名与 `data-*`。样式装不装、装哪几片，由使用方决定。
2. **四框架的 DOM 契约逐字一致**，由同一套 Playwright spec 在四份 fixture 上跑通来保证。
   不是靠人工纪律。
3. **类名与 `data-*` 是公共 API**。改它们等于发布 breaking change。
4. **文案默认值不可缺席**。组件依赖 `@animal-island/messages` 并在构建期内联默认中文表，
   使用方无需单独安装语言包。

行为分层是混合的：纯展示与轻状态组件（L0 / L1，34 个）四个框架各写一遍；
重交互组件（L2，10 个）把状态机与几何抽进 `@animal-island/core`，框架侧只负责渲染。

## 仓库结构

```
packages/
  core/          行为核：表单状态机、图表几何、日历布局、上传准入
  messages/      文案表（由契约生成，勿手改）
  styles/        样式包：Less 源 + 多种产物 + 组件分片
  react/ vue/ solid/ svelte/
                 四份实现，每个组件一个目录
  icons/         936 个图标 × 四框架
apps/
  website/       文档站（Astro，四框架实时预览）
  playground/    本地试验
templates/       next-js / nuxt / solid-start / svelte-kit 四个可跑模板
tools/
  contracts/     契约定义与生成器（唯一接口来源）
  build-icons/   图标生成与同步
  scripts/       台账、导出一致性、产物校验
tests/
  specs/         Playwright 契约矩阵（一份 spec × 四个框架）
  fixtures/      四框架 fixture，同一组 URL 参数
  visual/        视觉基线
docs/
  CONTRACTS.md   全部组件的 parts / props / data-* / 键盘 / 裁决（自动生成）
  PORTING-PLAN.md      移植方案与决策依据
  API-DIFF-LEDGER.md   两版差异台账
  IMPLEMENTATION-LOG.md  逐轮的实施记录与踩坑
```

## 开发

```sh
pnpm install
pnpm build:components        # 七个包按依赖顺序构建
pnpm test:components         # 四框架单测 + 契约 + 文案
pnpm test:component form     # 只跑一个组件（四框架单测 + 契约 spec）
pnpm test:contracts          # Playwright 契约矩阵
pnpm test:visual             # 视觉基线
pnpm typecheck:components
pnpm check:contracts         # 契约生成物是否同步
pnpm check:exports           # 四框架源码导出是否一致
pnpm check:package-exports   # exports 与 files 是否命中真实产物（需先 build）
pnpm check:ledger            # 两版差异台账是否同步
```

契约是唯一来源：改组件 API 先改 `tools/contracts/contracts/<组件>.ts`，再跑
`pnpm contracts` 生成 `docs/CONTRACTS.md`、文案表与类型，然后才改实现。
生成物与契约不一致时 `check:contracts` 会失败。

## 文档

- `docs/CONTRACTS.md` —— 每个组件的完整接口（自动生成，中文）
- `apps/website` —— 文档站，四框架实时预览
  （`pnpm --filter @animal-island/website dev`）
- `docs/PORTING-PLAN.md` —— 为什么这样分层、为什么不引 zag、为什么样式要独立打包

## 与旧版的关系

本仓库接替 `animal-island-ui`（React 4.x）与 `animal-island-vue`（Vue 2.x）。
视觉与交互保留，**类名与部分 API 是 breaking 的**：

- 类名统一为 `animal-<组件>` BEM。旧的 `.island-form`、散乱的 `chart-*` 前缀都不再用。
- 状态一律 `data-*`，不再有 `has-error` / `is-validating` 这样的第二套类名。
- 样式从组件包里拆出，成为独立的 `@animal-island/styles`。
- 文案不再硬编码，走 `messages` 三层覆盖。
- 版本从 `1.0.0` 重新起算，不接续 4.x / 2.x 的数字 —— 四个包需要同版本号，
  而接续旧版本号会让 Vue 的 2.x 显得跳跃。目前停在 `1.0.0-alpha.0`：
  组件形态已定，但 a11y 审计与若干 Chart 能力尚未补齐，还没到 `1.0.0`。

逐条差异与裁决依据见 `docs/API-DIFF-LEDGER.md`。

## License

MIT
