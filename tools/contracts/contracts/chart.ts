import { defineContract } from '../src/define.mjs';

/**
 * Chart —— L2，统计图。
 *
 * 存量：React `animal-island-ui/src/components/Chart`（canvas，含 K 线绘制与工具栏）、
 * Vue `animal-island-vue/src/components/Chart`（SVG，938 行）。
 *
 * 两版的实现模型不同：React 画 canvas，Vue 拼 SVG。SVG 的优势是契约测试能直接
 * 断言几何（柱子的 x/y/宽高、扇区路径），canvas 只能比像素；因此本轮以 Vue 版
 * 的 SVG 模型为准，几何计算抽进 `@animal-island/core` 的 `chart.ts`。
 *
 * 19 种类型全部实现，按三类组织：
 *   - 笛卡尔：column / bar / line / area / mount / mix / scatter / bubble / candle / time
 *   - 极坐标：pie / ring / rose / radar / arcbar / gauge
 *   - 特殊：funnel / word / map
 *
 * 三类共用同一套「形状描述 → 框架渲染」管线，差异只在几何。
 */
export const chart = defineContract({
  name: 'chart',
  level: 'L2',

  parts: {
    root: 'animal-chart',
    header: 'animal-chart__header',
    title: 'animal-chart__title',
    description: 'animal-chart__description',
    plot: 'animal-chart__plot',
    svg: 'animal-chart__svg',
    background: 'animal-chart__background',
    axisLabel: 'animal-chart__axis-label',
    valueLabel: 'animal-chart__value-label',
    crosshair: 'animal-chart__crosshair',
    legend: 'animal-chart__legend',
    legendItem: 'animal-chart__legend-item',
    swatch: 'animal-chart__swatch',
    tooltip: 'animal-chart__tooltip',
    tooltipTitle: 'animal-chart__tooltip-title',
    tooltipItem: 'animal-chart__tooltip-item',
    tooltipValue: 'animal-chart__tooltip-value',
    empty: 'animal-chart__empty',
    loading: 'animal-chart__loading',
    data: 'animal-chart__data',
    dataTable: 'animal-chart__data-table',
  },

  state: {
    loading: ['data-loading'],
    empty: ['data-empty'],
    hidden: ['data-hidden'],
    active: ['data-active'],
    selected: ['data-selected'],
    horizontal: ['data-horizontal'],
    entry: ['data-entry-phase'],
  },

  props: {
    type:
      "'column' | 'bar' | 'line' | 'area' | 'mount' | 'mix' | 'scatter' | 'bubble' | 'pie' | " +
      "'ring' | 'rose' | 'radar' | 'arcbar' | 'gauge' | 'funnel' | 'word' | 'candle' | 'map' | 'time' = 'column'",
    series: 'ChartSeries[]',
    categories: 'string[]?',
    title: 'node',
    description: 'node',
    height: 'number = 300',
    width: 'number?',
    colors: 'string[]?',
    legend: 'boolean = true',
    tooltip: 'boolean | ChartTooltipOptions = true',
    highlight: 'boolean = true',
    selectable: 'boolean = true',
    stacked: 'boolean = false',
    smooth: 'boolean = false',
    showAxes: 'boolean = true',
    showLabels: 'boolean = false',
    min: 'number?',
    max: 'number?',
    valueFormatter: 'callback?',
    xFormatter: 'callback?',
    regions: 'ChartMapRegion[]?',
    loading: 'boolean = false',
    emptyText: 'node',
    messages: 'DeepPartial<Messages.chart>?',
    ariaLabel: 'string?',
    className: 'string?',
    style: 'style?',
    animated: 'boolean = true',
    entryDuration: 'number?',
    candleFeatures: "'advanced' | ChartCandleFeature[]?",
    defaultCandleFeatures: "'advanced' | ChartCandleFeature[]?",
    onCandleFeaturesChange: 'callback?',
    arcbarAnimation: 'boolean | ChartArcbarAnimationOptions = true',
    gaugeNeedleAnimation: 'boolean | ChartGaugeNeedleAnimationOptions = true',
  },
  propDocs: {
    type: '图表类型，19 种全部可用；按笛卡尔 / 极坐标 / 特殊三类组织',
    series: '数据系列；饼图只读第一个系列',
    categories: '分类标签；缺省时取数据点自带的名字，再缺省用从 1 开始的序号',
    title: '标题',
    description: '辅助说明',
    height: '绘图区高度，最小 180',
    width: '绘图区宽度；缺省时实测容器宽度，仅在无布局环境（SSR 首帧、测试）需要显式传',
    colors: '配色组；系列色与单点色优先于此值',
    legend: '是否显示可点击图例',
    tooltip: '数据提示开关；对象形式可关掉十字准线或改触发方式',
    highlight: '高亮当前数据或图例并淡化其他图形',
    selectable: '点击 / Enter / Space 锁定读数，Escape 解除',
    stacked: '柱状 / 条状图采用正负分开的堆叠',
    smooth: '折线 / 面积使用平滑曲线',
    showAxes: '显示坐标轴与网格',
    showLabels: '在图形上标数值',
    min: '数值轴下限',
    max: '数值轴上限',
    valueFormatter: '刻度、提示与数值中心共用的格式化',
    regions: '地图轮廓，仅 map 使用；组件不内置也不请求任何地理数据',
    loading: '加载状态',
    emptyText: '空态内容',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    ariaLabel: '无可见标题时的无障碍名',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
    animated: '首次可见时的入场动画；系统开启减少动效时自动关闭',
    entryDuration: '入场时长（毫秒），默认 800；显式传 0 跳过动画',
    arcbarAnimation: 'arcbar 进度弧从空轨道过渡到当前进度；对象形式可改读数更新时长，false 关闭',
    gaugeNeedleAnimation: 'gauge 指针首次从零刻度转到目标，之后随读数平滑转动；对象形式可改读数更新时长，false 关闭',
  },

  messages: {
    ariaLabel: '统计图',
    empty: '暂无数据',
    loading: '加载中',
    legend: '图例',
    hidden: '已隐藏',
    unsupported: '该图表类型尚未移植：{type}',
    total: '合计',
    data: '查看数据',
    dataCaption: '{label}数据明细',
    dataSeries: '系列',
    dataItem: '项目',
    dataValue: '数值',
  },

  keyboard: [
    '绘图区是 role=group：Tab 进入后按 DOM 顺序聚焦第一个数据图形',
    'ArrowRight / ArrowDown 移动到下一个数据点，ArrowLeft / ArrowUp 移动回上一个，两端不循环',
    'Home / End 跳到第一个 / 最后一个数据点',
    'Enter 与 Space 锁定当前读数，再次激活或 Escape 解除锁定',
    '图例项是原生 button：Enter 与 Space 切换该系列或数据项的显隐',
    '数据图形是 role=img，aria-label 依次给出系列名、分类名与数值；图形本身可聚焦',
  ],

  structure: {
    root: ['header', 'plot', 'legend', 'data'],
    header: ['title', 'description'],
    plot: ['svg', 'tooltip', 'empty', 'loading'],
    svg: ['background', 'axisLabel'],
    legend: ['legendItem'],
    legendItem: ['swatch'],
    tooltip: ['tooltipTitle', 'tooltipItem'],
    tooltipItem: ['tooltipValue'],
    data: ['dataTable'],
    order:
      'root（div）> header?（title + description?）+ plot（div > svg + tooltip? + empty? + loading?）' +
      '+ legend?（ul > li > button > swatch + 文本）+ data?（details > table）；数据图形在 svg 内，' +
      '不单独成为 part，用 `data-mark` 标记以便命中与断言',
    wrapper:
      'root 的 `--<type>` 是静态修饰符；plot 在横向条形图（bar）上带 `data-horizontal`；' +
      'legend item 被隐藏时按钮带 `data-hidden`；当前悬停 / 聚焦的图形与图例带 `data-active`，' +
      '锁定后带 `data-selected`。装饰层（网格、刻度、雷达环、中心文字）在 svg 内单独成组，' +
      '带 `data-part="background"`，不参与命中也不随图例淡化。',
  },

  decision: [
    {
      topic: '渲染模型：canvas 还是 SVG',
      verdict: 'SVG（**breaking**，React 存量是 canvas）',
      reason:
        '契约测试要能断言几何：柱子的 x/y/宽高、扇区路径、刻度位置。canvas 只能比像素，' +
        '一处坐标偏差在像素图上很难定位到是哪一步算错。SVG 还能让屏幕阅读器与键盘访问' +
        '落到具体图形上。绘制量在图表这个尺寸下不构成性能问题。',
      breaking: true,
    },
    {
      topic: '几何计算的归属',
      verdict: '`@animal-island/core` 的 `chart.ts` 输出形状描述，四框架只负责渲染',
      reason:
        '刻度步长、柱宽、分组偏移、缺测断点这些必须逐字一致；写在组件里必然四份漂移。' +
        '形状描述（rect / path / circle + 坐标）不带任何框架类型，四框架各自映射成 SVG 节点，' +
        'core 也因此能用纯数字断言。',
      breaking: false,
    },
    {
      topic: '19 种类型的组织方式',
      verdict: '按笛卡尔 / 极坐标 / 特殊三族分文件，共用同一套形状描述管线',
      reason:
        '十种笛卡尔图共用坐标轴、刻度与列命中，差异只在「每个点画成什么」；' +
        '五种极坐标图共用角度与半径；funnel / word / map 各自独立。' +
        '三族都输出同一种 `ChartShape`（rect / path / circle / polygon / text），' +
        '四框架因此只写一份渲染器，加新类型不必改四个包。',
      breaking: false,
    },
    {
      topic: '一个数据点由多个形状组成',
      verdict: '`ChartMarkLayout.extra` 承载附加形状（K 线影线 + 实体、仪表盘弧段 + 指针 + 读数）',
      reason:
        '这些形状共享同一个交互身份与提示锚点。拆成多个 mark 会让一次悬停命中三次、' +
        '键盘要按两下才越过一根 K 线。',
      breaking: false,
    },
    {
      topic: '装饰层的归属',
      verdict: '网格、刻度、雷达环、中心合计放进 `background`，不参与命中也不随图例淡化',
      reason:
        '它们不是数据。放进 marks 会让提示在同一条网格线上冒出来，图例点击时也会跟着变淡。',
      breaking: false,
    },
    {
      topic: '数据点的无效值',
      verdict: 'null 与非有限数一律丢弃，不补零（**breaking**，React 存量把 null 画成 0）',
      reason:
        '「这根柱子是 0 还是没数据」在业务上是两件事。缺测要能被看见：折线在缺测处断开，' +
        '分类轴仍然保留那个槽位（`dataIndex` 不重排）。',
      breaking: true,
    },
    {
      topic: '状态表达',
      verdict:
        '隐藏 / 激活 / 锁定走 `data-hidden` / `data-active` / `data-selected`，类型走 `--<type>`（**breaking**）',
      reason:
        '§5.3：状态一律 data-*。存量的 `chart-mark-active`、`is-hidden` 是第二套类名。' +
        '类型是静态变体，仍用修饰符。',
      breaking: true,
    },
    {
      topic: '类名',
      verdict: '存量的 `chart-*` 前缀改为 `animal-chart` + BEM（**breaking**）',
      reason: '§5.2：所有组件统一 `animal-` 前缀。存量的类名没有作用域，容易与业务样式撞车。',
      breaking: true,
    },
    {
      topic: '文案的来源',
      verdict: '空态、加载中、图例、合计、未支持类型全部进 messages（**breaking**）',
      reason: '§6.6：组件内不出现硬编码 UI 文案。存量的「暂无数据」「加载中」写在实现里。',
      breaking: true,
    },
    {
      topic: '提示的触发与锁定',
      verdict: '悬停 / 聚焦显示，点击或 Enter 锁定，Escape 解除；锁定后移动指针不改变读数',
      reason:
        '触摸屏没有悬停，必须靠点击；键盘用户需要不依赖指针的路径。锁定是为了' +
        '「读完再对比」：不锁定时鼠标一移开数字就没了，没法抄下来。',
      breaking: false,
    },
    {
      topic: 'axis 与 item 两种提示',
      verdict: '分类图默认 axis（同分类的全部系列一起列出），饼图固定 item',
      reason:
        '悬停一根柱子时想知道「这个月所有系列各是多少」，逐个系列去悬停太慢。' +
        '饼图同分类没有意义（每个扇区就是一项），固定 item。',
      breaking: false,
    },
    {
      topic: '图例点击的语义',
      verdict: '切换该系列 / 数据项的显隐，隐藏项在提示与数值范围里都不参与',
      reason:
        '隐藏后必须重算数值范围，否则「隐藏了最大的一项，柱子还是贴着顶部」看起来像 bug。' +
        '全部隐藏时走空态。',
      breaking: false,
    },
    {
      topic: '动画',
      verdict:
        '`animated` / `entryDuration` 控制入场，`gaugeNeedleAnimation` / `arcbarAnimation` 控制指示器；相位走 `data-entry-phase`，图形入场类别走 `data-entry`',
      reason:
        '进场动画不承载信息，但能让读者看出「哪根柱是新长出来的」。三件事必须同时正确：' +
        '只在首次可见时播（否则长页面上半屏以外的图会提前播完）、减少动效时立刻结束、' +
        '入场中途交互就提前结束（否则动画盖住用户正在读的图形）。这三处时序写成四份' +
        '必然漂移，所以相位机 `createChartEntry` 与「哪个图形怎么长」的编排都在 core，' +
        '四框架只负责把 `data-entry-phase`、`data-entry` 与两个自定义属性写到 DOM 上。' +
        '“怎么长”按图形族定，且与参考站同构：柱 / 条 / 山峰绕画布中心缩放' +
        '（`transform-box: view-box`，不是绕自身底部）；折线族整组从左擦出而图形本身不动' +
        '（只有数值标签淡入）；扇区族用 SVG `<mask>` 里 `pathLength=1` 的圆靠 ' +
        '`stroke-dashoffset` 沿圆周扫过，中心合计与坐标层因此不会被一起扫掉；' +
        '散点与气泡绕自身中心放大；漏斗从顶边展开；词云放到 0.55 倍；地图填充色渐变。' +
        '柱 / 条 / 折线 / 扇区 / 散点 / 雷达 / 指示器全部同时入场（参考站没有逐项延迟）；' +
        '只有漏斗 / 词云 / 地图逐项错开，跨度是入场时长的 0.3 倍、每项只用 0.7 倍时长。' +
        '仪表盘指针绕真实轴心（`cx`, `cy`）转、从零刻度而不是量程起点出发。' +
        '读数（环形合计、圆弧数字）标 `center-value`，入场全程可见。' +
        '`gaugeNeedleAnimation` / `arcbarAnimation` 传 `false` 时指示器不播入场；' +
        '`animated={false}` 时入场与读数更新都归零。' +
        '有一处**有意偏离**参考站：仪表盘 50% 刻度在参考站只距轨道外缘 1px，' +
        '这里上移 3px（`GAUGE_TOP_TICK_LIFT`），0% / 100% 不动。',
      breaking: false,
    },
    {
      topic: '尺寸的来源',
      verdict: '宽度优先取 `width` prop，缺省时实测容器宽度；高度取 `height` prop（最小 180）',
      reason:
        '图表必须铺满父容器，CSS 的百分比宽度无法在 SVG 里换算成坐标，所以真实使用时靠' +
        ' ResizeObserver 实测。但 SSR 首帧与测试环境没有布局：图表宽度是 0，算出来的柱宽也是 0。' +
        '`width` 因此是「无布局环境」的逃生口，不是常规用法 —— 常规用法传了它反而会' +
        '在容器变窄时溢出。',
      breaking: false,
    },
  ],
});
