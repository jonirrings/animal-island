# `@animal-island/solid-start`

Solid 2 模板：用一个最小 Vite 应用验证 `@animal-island/solid` 的客户端使用路径。

## 为什么不是 SolidStart

`@solidjs/start` 全系列（1.5.x 依赖 vinxi，2.0–2.2.x 的 peer 为
`solid-js: ^1.9.15` + `@solidjs/router < 2.0.0-0`）都只支持 **Solid 1**，
而组件包的 peer 是 `solid-js ^2.0.0`。两者同时安装会得到两套 Solid 运行时，
因此模板走「Solid 2 + 最小 Vite 应用」：

- `@solidjs/vite-plugin@3`（peer：`solid-js ^2.0.0`、`vite ^8`）编译 JSX；
- 入口 `src/main.tsx` 用 `@solidjs/web` 的 `render` 挂载（Solid 2 的
  `render` 已从 `solid-js/web` 移到 `@solidjs/web`）；
- 目录名保留 `solid-start`，若日后 SolidStart 支持 Solid 2 可直接迁移路由层。

## 脚本

```bash
pnpm install --filter @animal-island/solid-start
pnpm --filter @animal-island/solid-start run dev        # vp dev
pnpm --filter @animal-island/solid-start run build      # vp build → dist/
pnpm --filter @animal-island/solid-start run preview    # vp preview
pnpm --filter @animal-island/solid-start run typecheck  # tsc --noEmit
```

脚本一律用 `vp`：仓根 `overrides` 把 `vite` 指到 `@voidzero-dev/vite-plus-core`，
没有独立的 `vite` 可执行文件。

## 模板内容

- `Title`：`Animal Island × Solid`（可见文本走 children，契约无 `label` prop）。
- `Form` + 两个 `FormItem`（用户名必填 / 年龄 ≥ 18），**函数式 children**
  拿 `field` 后显式绑到 `Input`。
- `Chart type="column"`，四个月度数据，`height={240}`。
- `onFinish` 结果存进 `createSignal` 并在页面上回显。

## 已知差异

组件包只输出 DOM / 类名 / `data-*`，不引样式。样式需使用方自行引入
（`src/main.tsx` 里 `import '@animal-island/styles/animal.css'`）。
