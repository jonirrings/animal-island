# Animal Island 文档站

同一个 Astro 静态站承载两块内容：

- `/` landing；
- `/icons` —— 936 枚手绘图标的浏览器，同时挂载 React / Vue / Svelte 运行时验证各框架包；
- `/components` —— 组件索引；`/components/{framework}/{component}` 是四框架文档路由。

技术栈：Astro 7 静态构建（React / Vue / Svelte / MDX 集成）+ naive-icons 的视觉资产。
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
`Example.astro` 只负责按框架挑包装。Solid 在 `@astrojs/solid-js` 发布 Solid 2 支持前只登记源码。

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

产物在 `website/dist/`。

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

### 重新生成

```sh
pip install fonttools brotli          # 一次性依赖
pnpm --filter @animal-island/website fonts
```

脚本会扫描 `src/**/*.{astro,js,jsx,svelte}` 与 `src/data/icons.json`（936 个
图标中文名），汇总成当前文案用到的字符（本次为 1234 个），然后裁出 4 个字体文件写回 `public/fonts/`，
并把字符清单存到 `scripts/font-subset-chars.txt`（供 review 与 diff）。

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
`website/scripts/.venv` 里（Python 3.14 + fonttools 4.69.1），两者不是同一个解释器。
仓库不把 venv 写进脚本，所以直接跑 `pnpm fonts` 会落到没有依赖的系统 Python 上。

不改脚本的三种处理方式：

1. **直接用 venv 的解释器跑同一份脚本**（最省事，效果与 `pnpm fonts` 一致）：

   ```sh
   website/scripts/.venv/bin/python website/scripts/subset-fonts.py
   ```

2. **激活 venv 后再跑 pnpm 命令**（适合连续执行多条 pnpm 脚本）：

   ```sh
   source website/scripts/.venv/bin/activate
   pnpm --filter @animal-island/website fonts
   deactivate
   ```

3. **给系统 Python 安装依赖**（会改全局环境，通常不推荐）：

   ```sh
   pip install fonttools brotli
   ```

> `fonts:check` 只比对字符清单，不需要 fonttools，可以直接跑。
> 如果 `.venv` 丢失，可以重建：`python3 -m venv website/scripts/.venv`，再
> `website/scripts/.venv/bin/pip install fonttools brotli`（需要网络）。

### 改文案后

```sh
pnpm --filter @animal-island/website fonts:check   # 清单是否过期，不需要 fonttools
```

返回非零就说明文案里出现了新字，跑一次 `fonts` 重新生成。CI 可以接这个命令。

只想先把字符清单固定下来（比如暂时没有源字体）而不裁字体：

```sh
python3 website/scripts/subset-fonts.py --manifest-only
```

> `Dynamix-1.ttf`（品牌字）不参与子集化 —— 它只有 16 KB，且只用于品牌名。

## 部署到 Cloudflare Pages

| 设置项 | 值 |
| --- | --- |
| 构建命令 | `pnpm install && pnpm build:icons && pnpm --filter @animal-island/website build` |
| 输出目录 | `website/dist` |
| Node 版本 | `22.23.4` 或更高（Astro 7 要求），在环境变量里设 `NODE_VERSION` |

注意构建命令里必须带 `pnpm build:icons` —— 图标包的 `dist` 不进 git，
新检出的仓库里没有这些文件，站点构建会失败。

## 结构

```
website/
  astro.config.mjs        三个框架集成（Solid 见下）
  scripts/build-data.mjs  SVG + 元数据 → src/data/icons.json
  public/fonts/           LXGW Yozai（SIL OFL 1.1）与 Dynamix
  src/
    components/           React / Vue / Svelte 图标挂载组件 + Solid 占位
    i18n/messages.js      中英双语文案
    layouts/BaseLayout    顶栏、页脚（含 naive-icons 署名与导流）
    pages/index.astro     Explorer + 运行时验证 + 详情弹窗
    scripts/site.js       语言/主题/搜索/筛选/弹窗/运行时切换
    styles/               naive.css（复刻） + site.css（本站补充）
```

## 关于 Solid

`@astrojs/solid-js` 已发布版本（7.1.6）的 peer 是 `solid-js ^1.9.13`，而本仓库的
`@animal-island/solid-icons` 面向 Solid 2。上游 main 分支已改为 `^2.0.0`，但尚未发版。

因此站点上 Solid 标签页是占位说明，不挂载运行时。Solid 图标包本身可用，已通过
`@solidjs/vite-plugin` 编译与 SSR 渲染校验。

待 `@astrojs/solid-js` 支持 Solid 2 后，把 `astro.config.mjs` 加上 `solid()` 集成，
并在 `index.astro` 里把 `SolidPlaceholder` 换成真实的 Solid 组件即可。

## 图标来源

全部图标设计与 SVG 来自 [Naive Icons](https://github.com/guokaigdg/naive-icons)，
MIT 许可。字体 LXGW Yozai 遵循 SIL OFL 1.1。本站仅做多框架封装与展示。
