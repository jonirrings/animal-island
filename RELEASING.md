# 发布说明

`@animal-island` scope 下有两批包，发布模型不同：

| 批次 | 包 | 数量 | 版本 |
| --- | --- | --- | --- |
| 组件 | `react` / `vue` / `solid` / `svelte` | 4 | 同步，当前 `1.0.0` |
| 组件 | `core` / `messages` | 2 | 与组件包同步 |
| 组件 | `styles` | 1 | 独立 |
| 图标 | `react-icons` / `vue-icons` / `solid-icons` / `svelte-icons` | 4 | 同步，当前 `1.0.0` |

组件包的 `core` 与 `messages` 必须与四个框架包同版本：契约生成的文案表与类型
是同一个发布物的一部分，版本错位会让「组件期望的文案键」与「messages 提供的键」
对不上。`styles` 独立版本 —— 它只有 CSS，改样式不该触发组件包升版。

---

# 组件包（七个）

## 产物形态

四个框架包都只发布构建产物（`files: ["dist"]`），不含 `src`：

| 包 | 产物 | 说明 |
| --- | --- | --- |
| react | `dist/*.js` + `.d.ts` | JSX 已编译成 `createElement` |
| vue | `dist/*.js` + `.d.ts` | 纯 `h()`，无 JSX |
| solid | `dist/*.js` + `.d.ts` | 保留 JSX，由消费方的 Solid 插件编译 |
| svelte | `dist/*.svelte` + `.js` + `.d.ts` | 由 `svelte-package` 产出，**发源码** |
| styles | `dist/*.css` + `less/` + `fonts/` | 一份 Less 源，多种 CSS 产物 |
| core | `dist/*.js` + `.d.ts` | 纯 TS |
| messages | `dist/*.js` + `.d.ts` | 纯 TS，由契约生成 |

### Svelte 为什么发源码

其余三个框架发布编译产物，Svelte 发布 `.svelte` 源文件。这不是不一致，是框架要求：

- 编译后的 `.svelte.js` 里有 `import * as $ from 'svelte/internal/client'` 这样的绑定。
  使用方的 Svelte 插件看到 `.svelte` 扩展名会再编译一次，撞上 `$` 这个保留名，
  报 `dollar_binding_invalid`。这条在 `templates/svelte-kit` 上实测到。
- 因此 Svelte 包改用 `svelte-package`（官方工具），产物是 `.svelte` + `.js` + `.d.ts`，
  由使用方的编译器处理。这是 Svelte 生态的常规做法。

代价：使用 Svelte 包需要能编译 Svelte 的构建链（SvelteKit 或 `vite-plugin-svelte`）。
其余三个包不需要额外配置。

### exports 与子路径

四个框架包都开放 `./*`：

```ts
import { Button } from '@animal-island/react/button';
```

这条路径解析到 `dist/button/index.js`。`check:package-exports` 会按**契约里的
每一个组件**逐个试这个通配 —— 某个组件漏了产物就在这里失败，不必等到发布后。

`avatar-group` 是唯一的例外：它在契约里单列（有自己的 parts 与 props），但挂在
`avatar/` 下，没有独立目录，所以也没有 `./avatar-group` 子路径。消费方从主入口拿。

## 构建

```sh
pnpm build:components
```

按依赖顺序构建：`messages` → `core` → `styles` → 四个框架包。
单独重建某一个：

```sh
pnpm --filter @animal-island/svelte run build
```

每个包的 `prepack` 都会先跑一次完整构建，因此即使忘了 `build:components`
也不会发空包。

## 发布前检查

```sh
pnpm build:components
pnpm typecheck:components     # 五个包 tsc / vue-tsc / svelte-check
pnpm check:contracts          # 契约生成物（CONTRACTS.md / 文案 / 类型）是否同步
pnpm check:exports            # 四框架源码导出名是否一致
pnpm check:package-exports    # exports 与 files 是否命中真实产物
pnpm check:ledger             # 两版差异台账是否同步
pnpm test:components          # 四框架单测 + 契约 + 文案
```

`check:exports` 与 `check:package-exports` 分工不同，两个都要跑：

| 检查 | 看什么 | 不需要构建 | 拦得住什么 |
| --- | --- | --- | --- |
| `check:exports` | `src/index.ts` 的导出名集合 | 是 | 某个框架漏导出一个组件 |
| `check:package-exports` | `dist` 里的真实文件 + `package.json` 的 `exports` | 否 | 导出对齐了但产物没生成、`exports` 指向不存在的文件、`files` 里混进 `src` |

`check:package-exports` 也检查包元信息（`license` / `description` / `files` /
`exports` / `publishConfig.access: public`）与 `private: true` —— 发不出去的包在
发布当天才发现就晚了。

### 试打包看内容

```sh
cd packages/react && pnpm pack --pack-destination ../../.packs
tar -tzf ../../.packs/animal-island-react-1.0.0.tgz | head -20
```

预期：`dist/` 下的文件 + `package.json` + `README.md` + `LICENSE`，不含 `src/`。

## 发布

```sh
npm login                    # 需要 @animal-island scope 的权限
pnpm -r --filter "./packages/react" --filter "./packages/vue" \
        --filter "./packages/solid" --filter "./packages/svelte" \
        --filter "./packages/core" --filter "./packages/messages" \
        --filter "./packages/styles" publish --access public
```

`publishConfig.access: public` 已写在每个包里 —— scoped 包默认 restricted，这一项
保证是公开包。

只发某一个（先发依赖）：

```sh
pnpm --filter @animal-island/core publish --access public
pnpm --filter @animal-island/react publish --access public
```

## 版本策略

`react` / `vue` / `solid` / `svelte` / `core` / `messages` **六个包必须同版本**。
`messages` 的键是公共 API（改键名等于 breaking），`core` 的类型出现在四个包的
公开声明里，版本错位会让类型对不上。

```sh
pnpm -r --filter "./packages/react" --filter "./packages/vue" \
        --filter "./packages/solid" --filter "./packages/svelte" \
        --filter "./packages/core" --filter "./packages/messages" \
        exec npm version patch --no-git-tag-version
```

`styles` 独立升版，只在 CSS 真的变了时动：

```sh
pnpm --filter @animal-island/styles exec npm version patch --no-git-tag-version
```

`npm version` 不改 git tag（`--no-git-tag-version`），由发布者自己打 tag。

### 接续关系

版本从 `1.0.0` 起算，不接续前身的 4.x / 2.x。原因写在 PORTING-PLAN 的 D4：
四个包需要同版本号，而接续 React 的 4.x 会让 Vue 的 2.x 显得跳跃。
接续关系写在各自的 README 里（「接替 `animal-island-ui` 4.x」）。

---

# 图标包（四个）

| 包 | 框架 |
| --- | --- |
| `@animal-island/react-icons` | React 18+ |
| `@animal-island/vue-icons` | Vue 3.3+ |
| `@animal-island/svelte-icons` | Svelte 5 |
| `@animal-island/solid-icons` | Solid 2 |

## 产物形态

四个包都只发布构建产物（`files: ["dist"]`），不含 `src`、不含 `icons/*.svg`。
`dist` 由 `pnpm build:icons` 生成，不进 git。

| 包 | 产物 | 说明 |
| --- | --- | --- |
| react | `dist/*.js` + `.d.ts` | JSX 已编译成 `createElement` |
| vue | `dist/*.js` + `.d.ts` | 纯 `h()`，无 JSX |
| solid | `dist/*.js` / `*.jsx` + `.d.ts` | 保留 JSX（`jsx: preserve`），由消费方的 Solid 插件编译 |
| svelte | `dist/*.svelte` + `.svelte.d.ts` | 由 `svelte-package` 产出，消费方编译 |

源码里的 import 刻意不带扩展名（`from '../types'`）。编译成 ESM 后 Node 需要完整
说明符，所以构建末尾跑 `fix-esm-extensions` 补 `.js` / `.jsx` / `.svelte`。这一步
是必须的，删掉会导致 `ERR_MODULE_NOT_FOUND`。

## tsconfig 分层

每个包两份配置，职责分开：

| 文件 | 用途 | 特点 |
| --- | --- | --- |
| `tsconfig.json` | IDE / 编辑器 | `noEmit`，供 VSCode、WebStorm 等自动发现 |
| `tsconfig.build.json` | 构建与 typecheck | extends 前者，只管 emit |

两者都 extends 仓库共享的 `packages/tsconfig.json`，所以 `strict`、
`verbatimModuleSyntax`、`noUnusedLocals` 等规则只有一份。`build` 只覆盖
emit 相关的选项。

`target` / `lib` 刻意在 `tsconfig.build.json` 里重复声明为 `ES2020`，不继承开发
配置的 `ESNext`。这是发布产物的兼容性承诺，不应随开发配置漂移。

三个覆盖点，都来自实际报错：

- `allowImportingTsExtensions: false` —— 基础配置开了它，但它只在 `noEmit`
  时合法，直接 emit 会报 TS5096
- `rootDir: "src"` —— 不给会让产物落到 `dist/src/`（TS5011）
- `types: []` —— 基础配置带 `types: ["vitest/globals"]`，图标包没有测试，
  不该依赖 vitest。`svelte` 包例外，用 `types: ["svelte"]`，因为要注入
  svelte 的全局声明供 IDE 解析 `.svelte` 文件

`packages/icons/vue/src/createIcon.ts` 里有一处 `slots['default']` 而非
`slots.default` —— 基础配置开了 `noPropertyAccessFromIndexSignature`，
Vue 的 `Slots` 带索引签名，点号访问会被判为错误。

## 发布前检查

```sh
pnpm build:icons          # 生成 936×4 组件 + tsc 编译 + 补扩展名
pnpm typecheck:icons      # 四个包 tsc --noEmit
pnpm check:icons          # 图标数据与元数据校验
pnpm check:icons:exports  # exports / files 是否都指向真实文件
```

`check:icons:exports` 会把 `exports` 里的每个通配模式换成 `bear` 做样本，确认命中
真实文件。这类错误在发布后才会被消费者发现，所以在发布前拦一次。

试打包看内容（不发布）：

```sh
pnpm pack:icons           # 产物在仓库根的 .packs/
tar -tzf .packs/animal-island-react-icons-*.tgz | head
```

预期：约 3763 个文件（dist + `package.json` + `README.md` + `LICENSE`），
不含任何 `src/`。

## 发布

```sh
npm login                 # 需要 @animal-island scope 的发布权限
pnpm publish:icons        # 等价于 pnpm -r --filter "./packages/icons/*" publish --access public
```

`publishConfig.access: public` 已写在每个包里，scoped 包默认 restricted，这一项保证
是公开包。`prepack` 会先跑一次完整构建，因此即使忘了 `build:icons` 也不会发空包。

只发某一个：

```sh
pnpm --filter @animal-island/react-icons publish --access public
```

## 版本策略

四个包版本各自独立（当前都是 `1.0.0`），但图标集是同一份，建议同步升级：

```sh
pnpm -r --filter "./packages/icons/*" exec npm version patch --no-git-tag-version
```

`npm version` 不改 git tag（`--no-git-tag-version`），由发布者自己打 tag。

---

# 图标来源

图标来自 [naive-icons](https://github.com/guokaigdg/naive-icons)（MIT）。上游更新后：

```sh
pnpm sync:icons           # 看差异
pnpm sync:icons:apply     # 同步 SVG + 元数据
pnpm build:icons          # 重新构建
```

发布前建议跑一次 `pnpm sync:icons` 确认没有落后于上游。

# 常见问题

**`ERR_PNPM_GIT_UNCLEAN`**：pnpm publish 默认要求工作区干净。先提交改动，或加
`--no-git-checks`（不推荐，会跳过「待发布内容是否已提交」的检查）。

**`svelte-package` 报 TypeScript 7 不兼容**：组件包与图标包的 svelte 包都固定用
`typescript ^6`，因为 `svelte2tsx` 的 d.ts 生成不支持 TS 7。其余包用 TS 7。

**tarball 里出现 `0.0.0` 的 devDependency**：`workspace:*` 在打包时会被替换成实际
版本号。devDependencies 不会被消费者安装，无实际影响。

**Svelte 包发布后使用方报 `dollar_binding_invalid`**：说明产物里出现了编译后的
`.svelte.js`。Svelte 包必须发 `.svelte` 源（`svelte-package`），不能发 `vite build`
的产物 —— 详见上文「Svelte 为什么发源码」。

**组件包发布后使用方拿不到类型**：检查 `dist` 里有没有 `.d.ts`。
四个框架包的 `types` 都指向 `dist/<组件>/index.d.ts`；缺这一步时整个包对
TypeScript 用户是不可见的（所有 props 变成 `any`）。`check:package-exports` 会拦住它。
