# @animal-island/solid

Animal Island 组件库的 Solid 2 实现。输出契约规定的 DOM、类名与 `data-*`，不写样式。

Solid 2 implementation of the Animal Island component library. Renders the
contract-defined DOM and ships no CSS of its own.

接替 `animal-island-ui` 4.x 的视觉与交互。类名与 API 有 breaking 变更，见下方。

## 安装

```sh
pnpm add @animal-island/solid @animal-island/solid-icons
pnpm add @animal-island/styles
```

| 包 | 是否必装 | 说明 |
| --- | --- | --- |
| `@animal-island/solid` | 必装 | 组件本体 |
| `@animal-island/styles` | 必装 | 样式在独立包里，组件包不 import 任何 CSS |
| `@animal-island/solid-icons` | 必装 | peer 依赖，8 个组件（Avatar / BackTop / Button / Calendar / Collapse / Form / NoData / Upload）在用 |

`@animal-island/core` 与 `@animal-island/messages` 会被自动带上，不要手动升级其中一个。

运行时要求 `solid-js` `^2.0.0`。

## 快速开始

```tsx
import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/solid';
import '@animal-island/styles/animal.css';

export function Page() {
  return (
    <>
      <Title>Animal Island</Title>

      <Form
        requiredMark
        labelCol={{ span: 6 }}
        wrapperCol={{ span: 14 }}
        onFinish={(values) => console.log(values)}
      >
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => (
            <Input
              id={field.id}
              value={String(field.value ?? '')}
              status={field.status === 'error' ? 'error' : undefined}
              onChange={field.onChange}
            />
          )}
        </FormItem>

        <FormItem wrapperCol={{ offset: 6, span: 14 }}>
          <Button type="primary" htmlType="submit">提交</Button>
        </FormItem>
      </Form>

      <Chart
        type="column"
        title="月度访问"
        series={[{ name: '访问量', data: [120, 200, 150, 280] }]}
        categories={['一月', '二月', '三月', '四月']}
        height={240}
      />
    </>
  );
}
```

**Solid 只支持函数式 children。** Solid 的 JSX 在传进组件前已经求值成元素，
无法像 React 那样回填 props，所以没有「直接传元素、自动注入 `value`」这条便利路径。
字段对象（`field.value` / `field.onChange`）是四框架统一的主路径。

## 按需引入

```ts
import { Button } from '@animal-island/solid/button';
import { Chart } from '@animal-island/solid/chart';
```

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

Solid 版是新增实现，没有前身；视觉基线取自 `animal-island-ui` 4.x。因此：

- 类名用 `animal-<组件>` BEM，与 React 版的新类名一致 —— 迁移时两边的样式覆盖可以复用。
- 状态一律 `data-*`，状态选择器不区分框架。
- 样式在独立的 `@animal-island/styles`，不随组件包发布。
- 文案可覆盖，默认中文内联。

## 另外三个框架

| 包 | 框架 | 相对本包的差异 |
| --- | --- | --- |
| `@animal-island/react` | React `>=19` | 支持直接传元素并自动注入 `value` / `onChange` |
| `@animal-island/vue` | Vue `>=3.5` | 插槽式字段对象；Input 受控值是 `modelValue` |
| `@animal-island/svelte` | Svelte `>=5.33` | 带参数的 snippet 取字段对象 |

四份实现的 DOM 契约一致，由同一套 Playwright spec 在四份 fixture 上跑通来保证。

## License

MIT
