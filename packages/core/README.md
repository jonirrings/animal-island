# @animal-island/core

四个组件包共用的**行为核**：受控值解析、焦点陷阱、滚动锁、id 兜底、日历与图表几何、
表单状态机、上传准入。零 DOM 直接访问（除少数带 `typeof document` 保护的辅助），零依赖。

The framework-agnostic behaviour core shared by all four component packages.

`@animal-island/core` 不是一个「通用工具库」——它只装「写四遍必然不一致」的东西。
准入规则是：**同一行为在四个框架里必须得到同一个结果**，且不依赖框架的响应式原语。
凡是能用三五行写完、或者依赖框架惯用法的，都不进这里。

## 安装

通常**不需要单独安装**：四个组件包都把它声明为依赖，会自动带上。

只有两种情况需要直接依赖它：

- 要在框架之外复用某段纯逻辑（如服务端预校验表单值）；
- 要读图表或日历的几何结果自己渲染。

```sh
pnpm add @animal-island/core
```

## 内容

| 模块 | 提供什么 | 为什么必须共享 |
| --- | --- | --- |
| `form` | 字段状态机（值 / 错误 / touched / validating）、校验规则执行、`useForm` 的全部方法 | 四框架的字段上下文注入方式不同，但「什么时候标 touched、校验失败的拒绝值长什么样」必须一致 |
| `chart` | 数据标准化、易读刻度、形状描述（rect / path / circle / polygon / text） | 刻度步长与柱宽算四遍必然漂移；形状描述让四框架只写一份渲染器 |
| `calendar` | 月矩阵、事件分段布局、区间拖拽、日期解析 | 跨天事件的切段规则复杂，写四遍会有四种边界 |
| `upload` | 准入判断（maxCount 三种语义）、accept 三条匹配规则、XHR 通道 | 「同一批文件在某个框架里少一个」是最难排查的那类 bug |
| `focus` | 焦点陷阱、可聚焦元素收集、Tab 循环 | 浮层组件的无障碍行为必须逐字一致 |
| `controllable` | 受控 / 非受控判定与取值 | 四框架对「受控」的判定惯例不同，统一成一条规则 |
| `select` / `pagination` / `highlight` / `time` | 过滤、分页项计算、代码分词、日期格式化 | 纯函数，但输出必须逐字一致 |
| `scrollLock` / `scroll` / `dropdown` / `timePicker` | 滚动锁、滚动目标解析、浮层几何 | 几何计算依赖视口，四份实现会差一像素 |

## 用法示例

图表几何可以直接用，不必经过组件：

```ts
import { computeChartLayout, CHART_COLORS } from '@animal-island/core';

const layout = computeChartLayout({
  options: {
    type: 'column',
    series: [{ name: '访问量', data: [120, 200, 150] }],
    categories: ['一月', '二月', '三月'],
  },
  width: 420,
  height: 240,
  format: (value) => String(value),
});

// layout.marks 里每个 mark 是一个形状描述，渲染成自己的 SVG 节点即可
for (const mark of layout.marks) {
  console.log(mark.point.name, mark.shape);
}
```

表单值可以在框架之外校验（比如提交前在服务端复核）：

```ts
import { createFormStore, runRule } from '@animal-island/core';

const form = createFormStore({ initialValues: { username: '' } });
form.registerField('username', { rules: [{ required: true }] });
await form.validateFields(); // 失败时 reject，errorFields 里有全部错误
```

## 与框架的关系

`core` 不 import 任何框架，也不假设有 DOM。少数函数需要在浏览器里跑
（`scrollToField` 查选择器、XHR 上传），都带 `typeof document` / `globalThis`
保护，SSR 与测试环境不会崩。

订阅模型只有一个：`subscribe` + 版本号。React 用 `useSyncExternalStore` 直接吃版本号，
Vue / Solid / Svelte 各自把版本号喂给自己的响应式原语 —— 这样「什么时候通知」
只有一处实现。

## License

MIT
