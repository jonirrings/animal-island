# @animal-island/svelte

Animal Island 组件库的 Svelte 5 实现。输出契约规定的 DOM、类名与 `data-*`，不写样式。

Svelte 5 implementation of the Animal Island component library. Renders the
contract-defined DOM and ships no CSS of its own.

接替 `animal-island-ui` 4.x 的视觉与交互。类名与 API 有 breaking 变更，见下方。

## 安装

```sh
pnpm add @animal-island/svelte @animal-island/svelte-icons
pnpm add @animal-island/styles
```

| 包 | 是否必装 | 说明 |
| --- | --- | --- |
| `@animal-island/svelte` | 必装 | 组件本体 |
| `@animal-island/styles` | 必装 | 样式在独立包里，组件包不 import 任何 CSS |
| `@animal-island/svelte-icons` | 必装 | peer 依赖，8 个组件（Avatar / BackTop / Button / Calendar / Collapse / Form / NoData / Upload）在用 |

`@animal-island/core` 与 `@animal-island/messages` 会被自动带上，不要手动升级其中一个。

运行时要求 Svelte `>=5.33`（需要 `$props.id()` 提供 SSR 安全的组件级 id）。

## 快速开始

```svelte
<script lang="ts">
  import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/svelte';
  import '@animal-island/styles/animal.css';

  let submitted = $state('');
  const series = [{ name: '访问量', data: [120, 200, 150, 280] }];
  const categories = ['一月', '二月', '三月', '四月'];
</script>

<Title>Animal Island</Title>

<Form
  requiredMark
  labelCol={{ span: 6 }}
  wrapperCol={{ span: 14 }}
  onFinish={(values) => (submitted = JSON.stringify(values))}
>
  <FormItem name="username" label="用户名" rules={[{ required: true }]}>
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>

  <FormItem wrapperCol={{ offset: 6, span: 14 }}>
    <Button type="primary" htmlType="submit">提交</Button>
  </FormItem>
</Form>

{#if submitted}
  <p>提交成功：{submitted}</p>
{/if}

<Chart type="column" title="月度访问" {series} {categories} height={240} />
```

**Svelte 只支持带参数的 snippet。** snippet 在组件内部不透明，无法像 React 那样
回填 props，所以没有「直接传元素、自动注入 `value`」这条路径。字段对象
（`field.value` / `field.onChange`）是四框架统一的主路径。

`label` 与 `help` 接受 `string | Snippet`（不是任意节点）—— 同样因为 snippet 需要显式渲染。

## 按需引入

```ts
import { Button } from '@animal-island/svelte/button';
import { Chart } from '@animal-island/svelte/chart';
```

## 打包方式

本包发布 **`.svelte` 源文件 + `.js` + `.d.ts`**，由 `svelte-package` 产出。

这是 Svelte 生态的常规做法：`.svelte` 需要由使用方的编译器处理，无法预编译成
通用 JS（编译产物依赖 `svelte/internal` 的运行时，并且 Svelte 插件会按 `.svelte`
扩展名再处理一次已编译文件，撞上保留变量名）。所以：

- 使用方需要能编译 Svelte 的构建链（SvelteKit、`vite-plugin-svelte` 或
  `@sveltejs/vite-plugin-svelte` 都可以）。
- React / Vue / Solid 三个包发布的是编译产物，Svelte 是这四个里唯一发源码的 ——
  这是框架本身的要求，不是不一致。

## 样式

```ts
import '@animal-island/styles/animal.css';
```

需要 reset 用 `animal-full.css`，只要 token 用 `tokens.css`，按组件裁剪用
`@animal-island/styles/components/button.css`。深色主题尚未提供。

## 组件

44 个组件，与另外三个框架逐字一致（同样的类名、`data-*`、键盘行为）。
完整清单与裁决记录见仓库的 `docs/CONTRACTS.md`。

## 与旧版的关系

Svelte 版是新增实现，没有前身；视觉基线取自 `animal-island-ui` 4.x。因此：

- 类名用 `animal-<组件>` BEM，与 React 版的新类名一致 —— 迁移时两边的样式覆盖可以复用。
- 状态一律 `data-*`，状态选择器不区分框架。
- 样式在独立的 `@animal-island/styles`，不随组件包发布。
- 文案可覆盖，默认中文内联。

## 另外三个框架

| 包 | 框架 | 相对本包的差异 |
| --- | --- | --- |
| `@animal-island/react` | React `>=19` | 支持直接传元素并自动注入 `value` / `onChange`；`label` 接受任意节点 |
| `@animal-island/vue` | Vue `>=3.5` | 插槽式字段对象；Input 受控值是 `modelValue` |
| `@animal-island/solid` | Solid `^2.0.0` | 函数式 children |

四份实现的 DOM 契约一致，由同一套 Playwright spec 在四份 fixture 上跑通来保证。

## License

MIT
