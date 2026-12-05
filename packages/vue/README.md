# @animal-island/vue

Animal Island 组件库的 Vue 3 实现。输出契约规定的 DOM、类名与 `data-*`，不写样式。

Vue 3 implementation of the Animal Island component library. Renders the
contract-defined DOM and ships no CSS of its own.

接替 `animal-island-vue` 2.x。类名与 API 有 breaking 变更，见下方「与旧版的关系」。

## 安装

```sh
pnpm add @animal-island/vue @animal-island/vue-icons
pnpm add @animal-island/styles
```

| 包 | 是否必装 | 说明 |
| --- | --- | --- |
| `@animal-island/vue` | 必装 | 组件本体 |
| `@animal-island/styles` | 必装 | 样式在独立包里，组件包不 import 任何 CSS |
| `@animal-island/vue-icons` | 必装 | peer 依赖，8 个组件（Avatar / BackTop / Button / Calendar / Collapse / Form / NoData / Upload）在用 |

`@animal-island/core` 与 `@animal-island/messages` 会被自动带上，不要手动升级其中一个。

运行时要求 Vue `>=3.5`。

## 快速开始

```vue
<script setup lang="ts">
import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/vue';
import '@animal-island/styles/animal.css';

const series = [{ name: '访问量', data: [120, 200, 150, 280] }];
const categories = ['一月', '二月', '三月', '四月'];
</script>

<template>
  <Title>Animal Island</Title>

  <Form
    required-mark
    :label-col="{ span: 6 }"
    :wrapper-col="{ span: 14 }"
    @finish="(values) => console.log(values)"
  >
    <FormItem name="username" label="用户名" :rules="[{ required: true }]">
      <template #default="field">
        <Input
          :id="field.id"
          :model-value="String(field.value ?? '')"
          :status="field.status === 'error' ? 'error' : undefined"
          @update:model-value="field.onChange"
        />
      </template>
    </FormItem>

    <FormItem :wrapper-col="{ offset: 6, span: 14 }">
      <Button type="primary" html-type="submit">提交</Button>
    </FormItem>
  </Form>

  <Chart type="column" title="月度访问" :series="series" :categories="categories" :height="240" />
</template>
```

两点与 React 版不同，都是框架惯例而非语义差异：

- **Input 的受控值是 `modelValue`**（`v-model`），不是 `value`。传 `value` 只会成为根元素上的
  普通 attr，不驱动显示值。
- **`useForm()` 直接返回实例**：`const form = useForm()`，不是 `const [form] = useForm()`。
  方法名与校验时机四框架一致。

## 按需引入

```ts
import { Button } from '@animal-island/vue/button';
import { Chart } from '@animal-island/vue/chart';
```

## 样式

```ts
import '@animal-island/styles/animal.css';
```

需要 reset 用 `animal-full.css`，只要 token 用 `tokens.css`，按组件裁剪用
`@animal-island/styles/components/button.css`。深色主题尚未提供。

## 组件

44 个组件，分三级（纯展示 13 / 轻状态 21 / 重交互 10）。完整清单与每个组件的
props、DOM 结构、`data-*`、键盘行为、API 裁决记录见仓库的 `docs/CONTRACTS.md`。

## 与旧版的关系

本包接替 `animal-island-vue` 2.x。视觉与交互一致，但**类名与部分 API 是 breaking 的**：

- 类名改为 `animal-<组件>` BEM（`.animal-form` / `.animal-form__item`）。
- 状态收敛到 `data-*`，不再用 `has-error` / `is-validating` 这类第二套类名。
- 样式不再随组件包发布，改为独立的 `@animal-island/styles`。
- 文案不再硬编码，改为 `messages` / `LocaleProvider` 覆盖。
- 与 React 版的行为差异按「取并集、props 最小充分集、命名以 React 为准」裁决，
  逐条见 `docs/API-DIFF-LEDGER.md`。

## 另外三个框架

| 包 | 框架 | 相对本包的差异 |
| --- | --- | --- |
| `@animal-island/react` | React `>=19` | `useForm()` 返回 `[form]`；Input 受控值是 `value` |
| `@animal-island/solid` | Solid `^2.0.0` | 只有函数式 children；`useForm()` 返回 `[form]` |
| `@animal-island/svelte` | Svelte `>=5.33` | 只有带参数的 snippet；`useForm()` 返回实例 |

四份实现的 DOM 契约一致，由同一套 Playwright spec 在四份 fixture 上跑通来保证。

## License

MIT
