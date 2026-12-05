# @animal-island/react

Animal Island 组件库的 React 19 实现。输出契约规定的 DOM、类名与 `data-*`，不写样式。

React 19 implementation of the Animal Island component library. Renders the
contract-defined DOM and ships no CSS of its own.

接替 `animal-island-ui` 4.x。类名与 API 有 breaking 变更，见下方「与旧版的关系」。

## 安装

```sh
pnpm add @animal-island/react @animal-island/react-icons
pnpm add @animal-island/styles
```

| 包 | 是否必装 | 说明 |
| --- | --- | --- |
| `@animal-island/react` | 必装 | 组件本体 |
| `@animal-island/styles` | 必装 | 样式在独立包里，组件包不 import 任何 CSS |
| `@animal-island/react-icons` | 必装 | peer 依赖，8 个组件（Avatar / BackTop / Button / Calendar / Collapse / Form / NoData / Upload）在用 |

`@animal-island/core` 与 `@animal-island/messages` 会被自动带上：前者提供与框架无关的行为核，
后者提供默认中文文案（构建期内联）。两者的类型都出现在公开声明里，因此不要手动升级其中一个。

运行时要求 React `>=19`。

## 快速开始

```tsx
import { Button, Chart, Form, FormItem, Input, Title } from '@animal-island/react';
import '@animal-island/styles/animal.css';

export function Page() {
  return (
    <>
      <Title>Animal Island</Title>

      <Form requiredMark labelCol={{ span: 6 }} wrapperCol={{ span: 14 }}
            onFinish={(values) => console.log(values)}>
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

表单的字段用**函数式子节点**（`(field) => ...`）拿上下文：`field` 里有 `id` / `value` /
`onChange` / `status` / `disabled` / `size` / `aria-errormessage`，四个框架逐字一致。
React 与 Vue 另外支持直接传元素、由组件自动注入 `value` 与 `onChange`；Solid 与 Svelte
技术上做不到（children 已求值 / snippet 不透明），因此示例统一用字段对象。

## 按需引入

每个组件都有子路径入口，打包器可以只取用到的那几个：

```ts
import { Button } from '@animal-island/react/button';
import { Chart } from '@animal-island/react/chart';
```

## 样式

一个入口含全部内容（token + 所有组件分片）：

```ts
import '@animal-island/styles/animal.css';
```

需要 reset 时用 `animal-full.css`；只要 token 用 `tokens.css`；按组件裁剪用
`@animal-island/styles/components/button.css`（见 `@animal-island/styles` 的 README）。
深色主题尚未提供。

## 组件

44 个组件，分三级（纯展示 13 / 轻状态 21 / 重交互 10）。完整清单与每个组件的
props、DOM 结构、`data-*`、键盘行为、API 裁决记录见仓库的 `docs/CONTRACTS.md`。

区间：Avatar / AvatarGroup / BackTop / Background / Badge / Button / Calendar / Card /
Carousel / Chart / Checkbox / CodeBlock / Collapse / CountUp / Countdown / Cursor /
DatePicker / Divider / Drawer / Footer / Form / Image / Input / Loading / Modal / NoData /
Notification / Pagination / Progress / Radio / Rate / Scrollbar / Select / Skeleton /
Switch / Table / Tabs / Tag / Time / TimePicker / Title / Tooltip / Typewriter / Upload

## 与旧版的关系

本包接替 `animal-island-ui` 4.x。两者的视觉与交互一致，但**类名与部分 API 是 breaking 的**：

- 类名从 CSS Modules 的哈希类名改为 `animal-<组件>` BEM —— 比如 `.animal-form` /
  `.animal-form__item`，而不再是 `.island-form` / `.island-form-item`。
- 状态从第二套类名（`has-error` / `is-validating`）收敛到 `data-*`（`data-status="error"`）。
- 样式不再随组件包发布，改为独立的 `@animal-island/styles`。
- 文案不再硬编码，改为 `messages` / `LocaleProvider` 覆盖。
- `Form.Item` 改为平级的 `FormItem`（Vue 与 Svelte 没有点号子组件语法，四个框架取一致）。

逐条差异与裁决依据见 `docs/API-DIFF-LEDGER.md`。

## 另外三个框架

| 包 | 框架 | 相对本包的差异 |
| --- | --- | --- |
| `@animal-island/vue` | Vue `>=3.5` | `useForm()` 直接返回实例；Input 受控值是 `modelValue` |
| `@animal-island/solid` | Solid `^2.0.0` | 只有函数式 children；`useForm()` 返回 `[form]` |
| `@animal-island/svelte` | Svelte `>=5.33` | 只有带参数的 snippet；`useForm()` 直接返回实例 |

四份实现的 DOM 契约一致，由同一套 Playwright spec 在四份 fixture 上跑通来保证。

## License

MIT
