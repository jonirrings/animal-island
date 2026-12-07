# Playground

四个框架的交互调试台：左边选组件，下面改 props，右边立刻看到结果。

```sh
pnpm dev:playground      # 先在仓根构建组件与样式，再启动
# 或
pnpm --filter @animal-island/playground run dev
```

打开 <http://localhost:5175/>，URL 上带着状态：`?fw=react&c=chart`。

## 它和其他几个「看组件的地方」的分工

| | 看什么 |
| --- | --- |
| 文档站 `/components/*` | 设计好的示例与 props 表 —— 想知道「这个组件该怎么用」 |
| **playground** | 随便改 props 看反应 —— 想知道「这样写会怎样」 |
| `tests/` | 断言 DOM 契约、无障碍、视觉基线 —— 想知道「改坏了没有」 |

三处的组件清单是同一份数据：playground 读文档站的 `src/data/components.json`，
不维护第二份，否则迟早对不上。

## 结构

```
src/
  catalog.ts      读 components.json，把 props 签名解析成可调控件
  specs.ts        44 个组件的预览数据（与框架无关）
  shell.ts        侧栏 / 控件面板 / 预览容器，原生 DOM
  main.ts         入口，按 URL 挂载
  mounts/
    react.tsx     四个挂载层，每个只有几行
    vue.ts
    solid.tsx
    svelte.ts
    Preview.svelte
```

### 为什么壳是原生 DOM

壳里没有一行组件代码。四个框架的差异全部收在 `mounts/` 里，换框架只换挂载层。
这样对比四个框架时，面板行为完全一致 —— 不会出现「这个框架的面板少一个控件」
这类干扰因素。

### 为什么 `specs.ts` 与框架无关

`specs.ts` 里不能出现 JSX、VNode、Snippet，否则另外三份实现就依赖它了。
children 统一用 `text: string` 表达；需要节点数组的组件（AvatarGroup、Carousel、
Form）在面板上标注说明并指向文档站示例。

### props 从哪来

两段拼起来：

1. `specs.ts` 里的必需数据（chart 的 `series`、table 的 `columns` 等）
2. 面板上改过的值

签名里**没有默认值**的 props（`number?`）初始显示「未设置」，不传 —— 0 与
「不传」在很多组件里是两回事：图表的 `width` 传 0 会塌成一条。

## 已知的取舍

- **改任一值会整体重挂**。这是有意的：playground 要「看到组件的样子」，
  改值时原生状态重来是符合预期的，也免得四个框架各写一套增量更新。
  代价是输入焦点会跳 —— 所以输入框合并到下一帧才重挂。
- **URL 只记 `fw` 与 `c`**，不记改过的值。分享「这个组件在 Vue 下的样子」可以，
  分享「我调出来的这个状态」不行。
- **浮层组件**（Modal / Drawer / Notification / Loading）的预览会盖住面板，
  面板上会显示提醒。
- **BackTop** 需要页面滚动才出现，预览区不滚动，所以看不到按钮。
