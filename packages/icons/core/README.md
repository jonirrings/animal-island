# @animal-island/icon-core

四个 Animal Island 图标包共享的、与框架无关的 props 逻辑。

这里的代码不 import 任何框架，也不出现任何 SVG 属性名 —— `strokeWidth` ↔
`stroke-width` 的拼写差异留给各包的渲染器。这样同一套取值规则在 React、Vue、
Solid、Svelte 四个包里逐字节一致，不会出现「这个框架传 0 能隐藏图标、那个框架
不行」这类漂移。

如果你只是想用图标，装对应框架的包即可，不需要直接依赖这个包：

```sh
pnpm add @animal-island/react-icons    # 或 vue-icons / solid-icons / svelte-icons
```

## 为什么需要它

图标是 48×48 的多色手绘 SVG，描边基准宽度是 **3.5**。看起来直接改根 `<svg>` 的
`stroke-width` 就够了，但实际上**936 枚图标里有 740 枚至少有一个节点自带
`stroke-width`，合计 1483 个节点**。自带值的元素不再继承父级，所以只改根的话，
外轮廓变粗、内部线条仍然很细。

`scaleStrokeAttributes` 就是为这件事存在的：遍历每个节点的属性，把自带的宽度
按同样的比例一起放大。

## API

```ts
import {
  BASE_STROKE_WIDTH,
  NAIVE_PALETTE,
  pickStrokeWidth,
  resolveStrokeWidth,
  safeDimension,
  scaleStrokeAttributes,
  scaledStroke,
} from '@animal-island/icon-core';
```

### 常量

| 名称 | 值 | 说明 |
| --- | --- | --- |
| `BASE_STROKE_WIDTH` | `3.5` | 所有图标的设计描边宽度。缩放比例都以它为 1 |
| `NAIVE_PALETTE` | 10 色对象 | 图标使用的墨 / 藏青 / 橙 / 黄 / 粉 / 绿 / 青 / 棕 / 米 / 白 |
| `PaletteColor` | 类型 | `NAIVE_PALETTE` 的键名联合 |

### `resolveStrokeWidth(strokeWidth?)`

把用户传的描边宽度归一成可用数字。

| 输入 | 结果 | 原因 |
| --- | --- | --- |
| `7` | `7` | 正常数值 |
| `"7"` | `7` | 字符串也会被解析；`" 7 "` 同样 |
| `0` | `0` | **有效**，表示不描边 |
| `""` | `3.5` | 空串被当作缺失，而不是 `Number('')` 的 0 —— 否则会静默变成「不描边」 |
| `-1` / `NaN` / `Infinity` | `3.5` | 非有限或负值回退到基准 |
| `undefined` / `null` | `3.5` | 回退到基准 |

### `safeDimension(value, fallback)`

归一尺寸类取值（`size`、`width` 等）。

- `undefined` / `null` → `fallback`
- 数值：有限且 `>= 0` 原样返回，否则 `fallback`
- `0` **保留** —— 它是隐藏图标的正当方式
- 字符串：去掉首尾后为空则 `fallback`，否则**原样返回**（`'2em'`、`'100%'` 都不动，
  包括原有的前后空格）

### `pickStrokeWidth(props)`

从 props 对象里读描边宽度，同时认 `strokeWidth` 与 `stroke-width` 两种拼写 ——
JSX 习惯前者，Vue 模板和裸 SVG 习惯后者。两者都没有时返回 `undefined`。

### `scaleStrokeAttributes(attributes, factor)`

把一组 SVG 属性里的 `stroke-width` / `strokeWidth` 乘以 `factor`，保留两位小数。
`factor === 1` 时**返回同一个对象**，这样默认输出在字节层面保持完全一致。

### `scaledStroke(strokeWidth?)`

返回一个 `(designed: number) => number` 的缩放函数，比例是
`resolveStrokeWidth(strokeWidth) / 3.5`。

```ts
const scale = scaledStroke(7);   // 7 / 3.5 = 2
scale(2);                        // 4
```

> 四个渲染器目前走的是上面 `resolveStrokeWidth` + `scaleStrokeAttributes` 那条
> 路径（在节点属性层缩放），没有使用这个函数。它保留是为了给「在设计值层面缩放」
> 的场景用，两者算出的结果一致。

## 测试

```sh
pnpm test        # 在这个包目录下
```

边界条件是这里的重点：`0` 与「缺失」的区别、空字符串、负数、非有限值、
`factor === 1` 的零拷贝。这些在各包的渲染器里都会被复用，改坏了四个包一起坏。

## 许可

MIT，见 [LICENSE](./LICENSE)。

图标设计与 SVG 版权归 [Naive Icons](https://github.com/guokaigdg/naive-icons)；
本包只包含我们自己的取值逻辑，不含任何 SVG 数据。
