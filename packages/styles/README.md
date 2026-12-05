# @animal-island/styles

Animal Island 的样式包：54 个 `--animal-*` token、42 个组件分片、可选拉丁字体。
纯 CSS/Less，零 JS 依赖，不 import 任何组件代码。

The stylesheet layer of Animal Island. Pure CSS/Less, no JavaScript.

四个组件包（`@animal-island/react` / `vue` / `solid` / `svelte`）共用这一份样式。
组件包只输出契约里的类名与 `data-*`，样式装不装、装哪几片由使用方决定。

## 安装

```sh
pnpm add @animal-island/styles
```

## 入口

| 入口 | 内容 | 何时用 |
| --- | --- | --- |
| `animal.css` | token + 全部组件分片，不含 reset | 默认选择 |
| `animal.min.css` | 同上，压缩版 | 生产环境 |
| `animal-full.css` | reset + token + 全部组件 | 不打算自己引 reset |
| `tokens.css` | 只有 54 个 CSS 变量 | 只要变量，组件样式自己写 |
| `reset.css` | 只有 reset | 配合 `animal.css` 用 |
| `components/*.css` | 单个组件的分片 | 按需裁剪 |
| `fonts.css` | `@font-face`（6 个拉丁子集） | 需要内置字体 |

```ts
import '@animal-island/styles/animal.css';
```

按组件裁剪时，`components/` 下每个文件独立可用（自带 token 与层顺序声明）：

```ts
import '@animal-island/styles/components/button.css';
import '@animal-island/styles/components/form.css';
```

## 覆盖

所有视觉都走 CSS 变量，改主题不用改选择器：

```css
:root {
  --animal-primary-color: #19c8b9;
  --animal-border-color-light: #e8e2d6;
  --animal-font-family: system-ui, sans-serif;
}
```

组件状态一律是 `data-*`（`data-status="error"`、`data-disabled`、`data-checked`），
所以状态样式不需要猜类名，也不随组件包版本变化：

```css
.animal-form__item[data-status='error'] .animal-form__help {
  color: #c94444;
}
```

分片都在 `@layer animal.components` 里，使用方写不带 layer 的规则即可覆盖，
不需要 `!important`。

## Less 源

`less/` 目录随包发布，供需要按变量裁剪的使用方编译：

```less
@import '@animal-island/styles/less/tokens.less';
@import '@animal-island/styles/less/components/button.less';
```

## 字体与插画

字体（`fonts.css`）与场景插画都是**可选**的独立入口 —— 基础样式包不含它们，
避免「装个按钮带进 7 MB 资源」。`Background` 组件的插画通过 CSS 变量传入，
包本身不带图片。

## 深色主题

尚未提供。48 个 token 已全部变量化，加主题是纯 CSS 增量，不需要改组件实现。

## License

MIT
