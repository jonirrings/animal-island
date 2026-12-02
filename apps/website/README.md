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
  components/index.astro               组件索引
  components/[framework]/[slug].astro  四框架文档路由
src/content.config.ts                  组件文档集合（MDX + frontmatter schema）
src/content/components/*.mdx           一份 MDX 服务四个框架路由
src/components/docs/Example.astro      按当前框架选预览与源码
src/components/docs/registry.ts        示例源码登记
src/components/docs/previews/          静态 import + client:load 的预览包装
src/examples/                          过渡期示例（后续移到组件包内）
```

## 组件文档

当前是机制验证阶段，示例暂放在 `src/examples/`。新增一个示例：

1. 在 `src/examples/<component>/<framework>/<id>.*` 写示例组件；
2. 在 `src/components/docs/registry.ts` 登记 `?raw` 源码与是否可挂载；
3. 在 `src/components/docs/previews/<component>/` 加静态 import 的 Astro 包装；
4. 在 `src/content/components/<component>.mdx` 用 `<Example id="..." />` 引用。

Astro 的 `client:*` 指令需要静态组件，所以预览不能靠运行时选组件：包装文件负责静态 import，
`Example.astro` 只负责按框架挑包装。四个框架都有对应的预览包装。

组件包落地后，示例按约定移到
`packages/<framework>/src/components/<component>/examples/`，`registry.ts` 改由脚本生成。

## 本地开发

```sh
# 首次需要先生成图标组件（dist 不进 git）
pnpm build:icons

# 启动开发服务器
pnpm --filter @animal-island/website dev
```

`dev` / `build` 都会先跑 `scripts/build-data.mjs`，把 `icons/*.svg` +
`icons/*.json` + `categories/*.json` 合成 `src/data/icons.json`。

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
| 构建命令 | `pnpm install && pnpm build:icons && pnpm --filter @animal-island/website build` |
| 输出目录 | `apps/website/dist` |
| Node 版本 | `22.23.4` 或更高（Astro 7 要求），在环境变量里设 `NODE_VERSION` |

注意构建命令里必须带 `pnpm build:icons` —— 图标包的 `dist` 不进 git，
新检出的仓库里没有这些文件，站点构建会失败。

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
