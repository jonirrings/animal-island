# @animal-island/next-js

Animal Island 组件库在 **Next.js App Router** 下的最小模板：一个表单（校验 + 提交）
与一张柱状图，覆盖 `@animal-island/react` 的主要使用路径。

## 用法

```bash
# 在仓库根执行
pnpm install --filter @animal-island/next-js

cd templates/next-js
pnpm dev        # http://localhost:3000
pnpm build
pnpm typecheck  # tsc --noEmit
```

## 结构

```
app/layout.tsx   引 @animal-island/styles/animal.css，<html lang="zh-CN">
app/page.tsx     'use client'：Title / Form + FormItem / Chart
next.config.mjs  transpilePackages 转译两个只发 ESM 的包
```

## 三个必须注意的点

1. **`transpilePackages`**：`@animal-island/react` 与 `@animal-island/react-icons`
   只发 ESM `dist/*.js`。App Router 默认不转译 `node_modules`，漏配会在构建期
   报导出解析错误。
2. **样式单独引**：组件包自身不 import 任何 CSS（PORTING-PLAN 的不可协商约束）。
   `animal.css` 含 token + 全部组件分片；也可以按需引
   `@animal-island/styles/components/<name>.css`。
3. **`jsx` 由 Next 决定**：Next 16 构建时会把 `tsconfig.json` 的 `jsx` 强制改成
   `react-jsx`（React automatic runtime），`preserve` 会被自动覆盖并打印提示。
   其余要求（`strict` / `moduleResolution: bundler` / `plugins: [{ name: "next" }]`）
   保持原样。

## 与 SvelteKit 模板的差异

- `Title` 的文案走 `children`，不是 `label`（`packages/react` 的 `TitleProps`
  只有 `children`；README 里的 `label` 写法已过时）。
- Form 的 `onFinish` / `onFinishFailed` 是 props 回调，不是 DOM 事件。
- `FormItem` 的 children 传函数时拿到 `field` 上下文，与 Solid / Svelte 的
  显式展开写法一致；React / Vue 也可以直接传元素由组件自动注入。
