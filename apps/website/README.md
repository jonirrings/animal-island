# Animal Island 文档站

同一个 Astro 静态站承载两块内容：

- `/` landing；
- `/icons` —— 936 枚手绘图标的浏览器，同时挂载 React / Vue / Svelte / Solid 运行时验证各框架包；
- `/components` —— 组件索引；`/components/{framework}/{component}` 是四框架文档路由。

技术栈：Astro 7 静态构建（React / Vue / Svelte / Solid / MDX 集成）+ naive-icons 的视觉资产。
选型过程、技术约束与部署方式见 [`WEBSITE_PLAN.md`](./WEBSITE_PLAN.md)。

## 结构

```
src/pages/
  index.astro                          landing
  icons/index.astro                    图标 explorer
  components/index.astro               组件索引（按功能分组）
  components/guide.astro               使用说明（手写，不来自契约）
  components/[framework]/[slug].astro  契约驱动的组件文档（四框架路由）
  components/[framework]/icon.astro    图标包的机制验证页（手写）
src/layouts/DocsLayout.astro           组件文档布局：侧边栏 + 正文 + 移动端抽屉
src/components/docs/DocsMenu.astro     侧边栏菜单（桌面与抽屉共用）
src/pages/components/guide.astro       使用说明：安装 / 样式 / 图片 / 按需 / SSR / 文案
src/data/components.json               由契约生成的文档数据（不手改）
src/examples/docs/<framework>/         文档示例实现（一个文件按 slug 分支）
src/components/docs/ComponentPreview.astro  按框架选预览包装
src/components/docs/previews/          静态 import + client:* 的预览包装
```

## 组件文档

组件文档由**契约**驱动，不是手写页面：

```
tools/contracts/contracts/*.ts
        │ pnpm contracts
        ▼
tools/contracts/generated/contracts.json
        │ pnpm --filter @animal-island/website docs:data
        ▼
apps/website/src/data/components.json
        │ 页面在构建期读取
        ▼
/components/<framework>/<slug>    props / parts / state / messages / keyboard / 裁决记录
```

因此新增一个组件只需要：写契约 → `pnpm contracts` → 跑 `docs:data`。菜单、索引页、
文档页的表格都会自动多出这一项，不需要改站点代码。

菜单最上方另有一组「使用」，指向 `components/guide.astro`。这页讲跨组件的约定
（安装、样式入口、图片变量、按需引入、SSR、文案覆盖），契约里的单组件字段容纳不下，
因此是手写的；新增指南页时在 `DocsMenu.astro` 里加一行即可。

站点脚本只补契约里没有的两类信息（写在 `scripts/build-docs-data.mjs`）：

- **分组**：侧边栏的「基础 / 表单 / 反馈 / 数据展示」；
- **一句话说明**：契约记录决策，不写展示文案。

新增组件时如果没有在 `META` 里登记，`docs:data` 会直接失败并列出缺的 slug —— 这是有意的，
避免导航里悄悄少一项。

### 实时预览

预览用 `src/examples/docs/<framework>/Examples.*` 一个文件按 slug 分支，外层
`previews/component.<framework>.astro` 静态 import 并挂载。一个组件四份实现，
而不是 20 × 4 个包装文件。

两个框架必须用 `client:only`：

| 框架 | 指令 | 原因 |
| --- | --- | --- |
| React / Vue | `client:load` | 可以 SSR，首屏就有 HTML |
| Svelte | `client:only="svelte"` | `@animal-island/svelte` 只发布客户端构建，Node 里没有 `document` |
| Solid | `client:only="solid-js"` | 产物直接调 `@solidjs/template` 等客户端 API，SSR 会抛错 |

预览必须引入组件样式包，否则只剩浏览器默认样式：

```ts
// DocsLayout.astro
import '@animal-island/styles/animal.css';
```

### 示例的组织方式

每个组件的示例按「props 维度」分组：每组一个 `docs-demo__label` 标签，下面一行变体。
结构与参考站 `animal-island-ui/demo` 一致，便于对照。

页面主标题不挂载 Title 组件实例，而是直接输出契约 `title.ts` 的 DOM（ribbon / large）——
标题需要首屏可见，而 Svelte / Solid 的组件包只发布客户端构建。

### 新增一个示例

1. 在 `src/examples/docs/<framework>/Examples.*` 加一个 `case` / 分支；
2. 把 slug 加进 `scripts/build-docs-data.mjs` 的 `WITH_EXAMPLE`；
3. 跑 `docs:data`，页面会自动显示预览。

## 本地开发

```sh
# 首次需要先生成图标组件（dist 不进 git）
pnpm build:icons

# 在仓库根目录启动：会先构建组件包，再起 astro dev
pnpm dev

# 或分两步
pnpm build:components
pnpm --filter @animal-island/website dev
```

`dev` / `build` 都会先跑 `scripts/build-data.mjs`，把 `icons/*.svg` +
`icons/*.json` + `categories/*.json` 合成 `src/data/icons.json`。

> **组件包必须先构建。** `@animal-island/{core,styles,react,vue,solid,svelte}` 的
> `exports` 全部指向 `dist`，网站页面读的是构建产物，不是 `src`。跳过
> `build:components` 会静默用旧产物 —— 典型症状是 Chart 的指针与进度弧与
> 数据对不上（新 core 输出的字段旧渲染器不认识，被丢掉了）。
>
> 改了 `packages/*/src` 之后要重新构建并重启 dev server：`astro dev` 只监听
> 网站目录，不会替你重建组件包。可以用 `pnpm build:components` 单独重建。

## 构建

```sh
pnpm --filter @animal-island/website build
```

产物在 `apps/website/dist/`。

## 类型检查（React + Solid 的 tsconfig）

站点同时有 React 和 Solid 的 JSX，而 `jsxImportSource` 每个 tsconfig 只能设一套。
所以这里用 **solution-style tsconfig**：

- `tsconfig.json` —— 只有 `files: []` + `references`，把文件分派给下面两个；
- `tsconfig.react.json` —— `jsx: react-jsx` + `jsxImportSource: react`，包含除 Solid 外的所有文件；
- `tsconfig.solid.json` —— `jsx: preserve` + `jsxImportSource: @solidjs/web`，只包含
  `src/components/SolidIcons.tsx` 与 `src/examples/icon/solid/**`。

VS Code / IntelliJ 的 TS 服务会根据文件归属选对应配置，所以打开 Solid 的 `.tsx`
不会按 React 的 JSX 规则报错。新增 JSX 文件时记得放对范围：
React 的文件别落进 `tsconfig.solid.json` 的 include，反之亦然。

```sh
pnpm --filter @animal-island/website typecheck
```

两个 project 分别跑一遍 `tsc --noEmit`。不要改用 `astro check` —— 当前的
`astro check` 不支持 TypeScript 7。

两个容易踩的坑：

1. **`@types/react` / `@types/react-dom` 必须装。** 只装 `react` 运行时包时，
   连 React 自己的 `.tsx` 都会报 `Could not find a declaration file for module
   'react/jsx-runtime'`（TS7016）—— 这与 Solid 无关，纯粹是缺类型包。
2. **`tsconfig.solid.json` 不 include `.astro/types.d.ts`。** 那份类型会传递引用
   `src/content.config.ts`，导致它同时属于两个 project。Solid 的文件不依赖 Astro
   全局类型，所以没必要。

原配置里的 `~/*` 别名已移除：TypeScript 7 删除了 `baseUrl`，而仓库里没有任何文件
用到这个别名。以后要加别名，建议在 `astro.config.mjs` 的 `vite.resolve.alias` 里配。

### 为什么挂载组件是 `.tsx` 而不是 `.jsx`

`ReactIcons.tsx` 与 `SolidIcons.tsx` 曾经是 `.jsx`。当时 tsconfig 开了 `allowJs`、
没开 `checkJs`，所以这两个文件**根本没被类型检查** —— 改名成 `.tsx` 之后才真正
纳入 strict 检查，代价是要补类型：

- `props` 用显式 interface（`names: string[]`、`size?: number`）；
- `Icons[name]` 的字符串索引需要收窄，因为 namespace 导入没有索引签名：
  `Icons as unknown as Record<string, IconComponent | undefined>`；
- 组件类型不手写，直接取 `(typeof Icons)['AbacusIcon']`，跟 `createIcon` 的签名
  自动保持一致。

好处是 typo、传错 `props`、组件不存在这类问题现在会在 `pnpm typecheck` 里暴露，
而不是等到运行时才发现图标渲染不出来。

## 字体

站点有两套字体，分工不同、来源不同：

| 用途 | 字体 | 位置 | 来源 |
| --- | --- | --- | --- |
| landing / 图标页的手写体 | LXGW Yozai | `public/fonts/` | `scripts/subset-fonts.py` 裁剪 |
| 组件文档正文与界面 | Nunito + Noto Sans SC 中文子集 + GROBOLD | `public/docs/fonts/` | 中文与品牌字由 `scripts/subset-docs-fonts.py` 裁剪 |
| 组件文档的拉丁子集 | Nunito + Noto Sans SC 拉丁 | `@animal-island/styles/fonts.css` | 样式包内置（108 KB） |

### 组件文档字体

**拉丁子集来自样式包**：`DocsLayout.astro` 引 `@animal-island/styles/fonts.css`，
它带 6 个 `@font-face`（Nunito 500/700/900 + Noto Sans SC 拉丁 400/500/700），
使用方装了样式包就能拿到，文档站不必自己再存一份。

**本站只补中文与品牌字**（`public/docs/fonts/`）：

- `noto-sans-sc-cjk-{400,500,700}.woff2`：由上游 1.1 MB 的全量字体按本站文案裁剪，各 ~190 KB；
- `grobold.ttf`：品牌名与页面主标题。

中文不进样式包：它要按使用方文案裁剪，库无法预知（§5.6）。

`src/styles/docs-fonts.css` 用 `unicode-range` 把拉丁与中文子集拆成同族的两个 `@font-face`，
浏览器只下载命中的那一份。

```sh
# 重新生成（需要 fonttools + brotli，仓库自带 scripts/.venv）
apps/website/scripts/.venv/bin/python apps/website/scripts/subset-docs-fonts.py

# CI：只检查字符清单与产物是否最新
apps/website/scripts/.venv/bin/python apps/website/scripts/subset-docs-fonts.py --check
```

脚本会回读字体的 cmap 自检：汉字缺失超过 3% 直接失败，符号缺失只提示（回退系统字体）。

### 手写体（`public/fonts/`）

手写体用的是 LXGW Yozai（SIL OFL 1.1）。`public/fonts/` 里的是**子集化**后的
字体，只包含本站实际用到的字符。

这一点容易踩坑：站点最初直接拷了 naive-icons 的子集字体，而那份只覆盖了
naive-icons 自己页面的 715 个字符。两站文案不同，结果 `--font-hand` 区块
（首屏主标题、引导语、页脚品牌）缺字回退到系统黑体，同一行里字形会跳。

字体栈决定了影响范围：

```css
--font-sans: …, "PingFang SC", "Microsoft YaHei", "Naive Sans", sans-serif;  /* 手写体排最后 */
--font-hand: "Naive Sans", "PingFang SC", …;                                /* 手写体排第一 */
```

正文与图标中文名走 `--font-sans`，中文由系统字体先命中，所以不受影响。

### 三个字重

`src/styles/fonts.css` 把三份 Yozai 子集注册到同一个 `Naive Sans` 家族：

| 文件 | `font-weight` 声明 | 对应字重 |
| --- | --- | --- |
| `yozai-light` | `100 300` | Light（usWeightClass 300） |
| `yozai-regular` | `400` | Regular（400） |
| `yozai-medium` | `500 700` | Medium（500）撑起 500–700 |

写 `100 300` 是为了让 `font-weight: 100 / 200 / 300` 都落到 Light：regular 是 400，
距离比 Light 远，浏览器按「就近且更轻」会选 Light。

> **注意：目前没有元素用到 300 及更轻的字重。** 样式表里最低的元素级字重是 500，
> 所以真实页面只会下载 regular 与 medium，Light 不会被请求（不耗流量，但也没被使用）。
> 要让某类文本用手写体轻字重，给它加 `font-weight: 300` 即可，无需改字体文件。

### 重新生成

```sh
pip install fonttools brotli          # 一次性依赖
pnpm --filter @animal-island/website fonts
```

脚本会扫描 `src/**/*.{astro,js,jsx,ts,tsx,svelte}` 与 `src/data/icons.json`（936 个
图标中文名），汇总成当前文案用到的字符（本次为 1254 个），然后为每个字重裁出
`.woff2` 与 `.woff` 两份，共 6 个文件写回 `public/fonts/`，并把字符清单存到
`scripts/font-subset-chars.txt`（供 review 与 diff）。

扫描包含 `.ts` / `.tsx`：注释里的中文也会进子集（体积成本很低），换来
「UI 文案写在组件里」时不会缺字。

源字体默认从 [lxgw/yozai-font](https://github.com/lxgw/yozai-font) 的 v0.868
release 下载到 `scripts/fonts-src/`（已 gitignore）；离线环境可用
`--fonts-src <dir>` 指定已有目录。

生成完会**回读字体的 cmap 自检覆盖**，任一字符缺字形就报错退出 —— 子集化
最容易出的错是「以为覆盖了其实没有」。

### 常见问题：`pnpm fonts` 报缺少 fonttools

症状：

```
缺少 fonttools。安装：pip install fonttools brotli
[ELIFECYCLE] Command failed with exit code 1.
```

原因：`fonts` 脚本调用的是系统的 `python3`，而 `fonttools` 只装在仓库自带的
`apps/website/scripts/.venv` 里（Python 3.14 + fonttools 4.69.1），两者不是同一个解释器。
仓库不把 venv 写进脚本，所以直接跑 `pnpm fonts` 会落到没有依赖的系统 Python 上。

不改脚本的三种处理方式：

1. **直接用 venv 的解释器跑同一份脚本**（最省事，效果与 `pnpm fonts` 一致）：

   ```sh
   apps/website/scripts/.venv/bin/python apps/website/scripts/subset-fonts.py
   ```

2. **激活 venv 后再跑 pnpm 命令**（适合连续执行多条 pnpm 脚本）：

   ```sh
   source apps/website/scripts/.venv/bin/activate
   pnpm --filter @animal-island/website fonts
   deactivate
   ```

3. **给系统 Python 安装依赖**（会改全局环境，通常不推荐）：

   ```sh
   pip install fonttools brotli
   ```

> `fonts:check` 只比对字符清单，不需要 fonttools，可以直接跑。
> 如果 `.venv` 丢失，可以重建：`python3 -m venv apps/website/scripts/.venv`，再
> `apps/website/scripts/.venv/bin/pip install fonttools brotli`（需要网络）。

### 改文案后

```sh
pnpm --filter @animal-island/website fonts:check   # 清单是否过期，不需要 fonttools
```

返回非零就说明文案里出现了新字，跑一次 `fonts` 重新生成。CI 可以接这个命令。

只想先把字符清单固定下来（比如暂时没有源字体）而不裁字体：

```sh
python3 apps/website/scripts/subset-fonts.py --manifest-only
```

> `Dynamix-1.ttf`（品牌字）不参与子集化 —— 它只有 16 KB，且只用于品牌名。

## 部署到 Cloudflare Pages

| 设置项 | 值 |
| --- | --- |
| 构建命令 | `pnpm install && pnpm build:icons && pnpm build:components && pnpm --filter @animal-island/website build` |
| 输出目录 | `apps/website/dist` |
| Node 版本 | `22.23.4` 或更高（Astro 7 要求），在环境变量里设 `NODE_VERSION` |

注意构建命令里必须带 `pnpm build:icons` 与 `pnpm build:components` —— 图标包与组件包的
`dist` 都不进 git，新检出的仓库里没有这些文件，站点构建会失败。

## 结构

```
apps/website/
  astro.config.mjs        四个框架集成（React / Vue / Svelte / Solid）
  tsconfig.json           solution-style：只按文件分派到下面两个
  tsconfig.react.json     React 侧（jsxImportSource: react）
  tsconfig.solid.json     Solid 侧（jsxImportSource: @solidjs/web）
  scripts/build-data.mjs  SVG + 元数据 → src/data/icons.json
  public/fonts/           LXGW Yozai（SIL OFL 1.1）与 Dynamix
  src/
    components/           React / Vue / Svelte / Solid 图标挂载组件
    i18n/messages.js      中英双语文案
    layouts/BaseLayout    顶栏、页脚（含 naive-icons 署名与导流）
    pages/index.astro     Explorer + 运行时验证 + 详情弹窗
    scripts/site.js       语言/主题/搜索/筛选/弹窗/运行时切换
    styles/               naive.css（复刻） + site.css（本站补充）
```

## 关于 Solid

`@astrojs/solid-js@8.0.0` 起 peer 改为 `solid-js ^2.0.0` + `@solidjs/web ^2.0.0`，
站点已接入（`solid-js` / `@solidjs/web` 均为 `^2.0.4`）。

两个必须注意的点：

1. **React 与 Solid 共处一页要划清编译范围。** 两个集成都编译 JSX，所以
   `astro.config.mjs` 里用 `include` 把 React 的文件（`ReactIcons.tsx`、`examples/icon/react/**`）
   与 Solid 的文件（`SolidIcons.tsx`、`examples/icon/solid/**`）分开，否则两个插件抢同一个文件，
   Astro 也会警告。
2. **`@animal-island/solid-icons` 发布的是未编译的 `.jsx`**（包内 tsconfig 为 `jsx: preserve`）。
   而 `@solidjs/vite-plugin` 默认只编译 `src/**`，因此 Solid 的 `include` 必须显式包含
   `packages/icons/solid/dist/**/*.{jsx,tsx}`。漏掉这一步不会报错 —— 图标会静默渲染成空节点，
   SSR 输出 `<!--$--><!--/-->`。

Solid 2 的 API 差异也已在 `SolidIcons.tsx` 里体现：`onMount` → `onSettled`，
JSX 类型来自 `@solidjs/web`。

## 图标来源

全部图标设计与 SVG 来自 [Naive Icons](https://github.com/guokaigdg/naive-icons)，
MIT 许可。字体 LXGW Yozai 遵循 SIL OFL 1.1。本站仅做多框架封装与展示。
