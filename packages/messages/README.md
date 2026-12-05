# @animal-island/messages

Animal Island 的内置中文文案表与深合并工具。零依赖、无副作用。

The built-in Chinese message catalogue and merge helper for Animal Island.

## 为什么单独成包

四个组件包的文字（「暂无数据」「此项为必填」「返回顶部」……）必须同源 —— 否则
同一个空态在 React 里写「暂无数据」、在 Vue 里写「还没有数据」。所以文案表和契约
一起生成，四份实现都从同一份表取。

通常**不需要单独安装**：组件包把它声明为依赖，并在构建期内联默认中文表，
使用方开箱即用。只有需要读取文案表或自行合并时才直接依赖。

```sh
pnpm add @animal-island/messages
```

## 内容

| 导出 | 说明 |
| --- | --- |
| `zhCN` | 默认中文文案，按组件命名空间分组（`zhCN.form.required`） |
| `mergeMessages` | 深合并覆盖文案，返回新对象，不修改入参 |
| `defaultMessages` | 等价于 `zhCN`，语义更明确 |

```ts
import { mergeMessages, zhCN } from '@animal-island/messages';

const text = mergeMessages(zhCN.form, { required: '必填' });
// { required: '必填', typeMismatch: '类型应为 {type}', ... }
```

## 三层覆盖

组件取文案的顺序是固定三层，后一层覆盖前一层：

1. 内置默认值（本包的 `zhCN`，构建期内联进组件包）
2. `LocaleProvider` 提供的 `messages`（整站级）
3. 组件自己的 `messages` prop（单点覆盖）

```tsx
import { LocaleProvider } from '@animal-island/react';

<LocaleProvider value={{ messages: { form: { required: '这个必须填' } } }}>
  <App />
</LocaleProvider>
```

组件内部的默认值是内联的，所以**不需要为了用中文单独装语言包**；
`@animal-island/messages` 只在你要读表或自己合并时才需要。

## 带占位符的文案

部分文案含 `{name}` 形式的占位符，由组件用当前值填充：

| 键 | 默认值 |
| --- | --- |
| `form.required` | 此项为必填 |
| `form.typeMismatch` | 类型应为 `{type}` |
| `form.min` / `max` / `len` | 不能少于 `{min}` / 不能多于 `{max}` / 长度必须为 `{len}` |
| `calendar.overflow` | 还有 `{count}` 条 |
| `chart.unsupported` | 该图表类型尚未移植：`{type}` |

覆盖时可以保留占位符，替换后依然生效。

## 键名是公共 API

`messages` 的键一经发布**只能追加，不能重命名或改变含义** —— 改名等于让所有
已发布的语言包失效。新增文案先加进契约（`tools/contracts/contracts/*.ts` 的
`messages` 字段），再跑 `pnpm contracts` 重新生成本包，不要手改 `zh-CN.ts`。

## 英文与其他语言

目前只内置中文。英文及其它语言通过 `LocaleProvider` 或 `messages` prop 覆盖，
本包不内置翻译表 —— `LocaleProvider` 只做深合并，不做语言检测。

## License

MIT
