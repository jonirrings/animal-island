/**
 * Chart 组件的文档示例（Vue）。
 *
 * 布局与内容与参考站一一对应，与 React 版同构：
 *
 *   类型切换条（吸顶，全部 + 19 种）
 *   ├─ 全部  → 岛屿统计手账 = 说明 + 样式精选(8) + 基础概览(面积/环形) + 柱状
 *   └─ 某类型 → {label} · 海岛统计 = 说明 + [山峰对照] + 样式与场景(4) +
 *               基础示例与状态切换 + [边界示例] + 交互细节体验
 *
 * 数据与示例配置在 `../chart`，四个框架共用。
 */

import { Chart, CodeBlock, Select, Switch } from '@animal-island/vue';
import { defineComponent, h, ref, type PropType, type VNode } from 'vue';

import {
  CHART_PAGES,
  EDGE_CASE,
  EDGE_TYPES,
  MOUNT_COMPARISON,
  candleMarketExample,
  exampleProps,
  formatPercent,
  formatterSource,
  galleryOf,
  pageOf,
  showcaseExamples,
  type ChartExampleProps,
  type ChartGalleryExample,
  type ChartTypeName,
} from '../chart/index';

type Selection = ChartTypeName | 'all';

const HINT = '点击图形查看数据；点击图例隐藏或恢复系列。';

/**
 * 深链与写回同 React：`#/chart-<type>`。写回用 `replaceState`，避免
 * `hashchange` / `popstate` 触发 ClientRouter 换页。
 */
function readSelection(): Selection {
  if (typeof window === 'undefined') return 'all';
  const match = /^#\/chart-([a-z]+)$/.exec(window.location.hash);
  if (!match) return 'all';
  return CHART_PAGES.some((page) => page.type === match[1]) ? (match[1] as Selection) : 'all';
}

function writeSelection(selection: Selection): void {
  if (typeof window === 'undefined') return;
  window.history.replaceState(
    null,
    '',
    selection === 'all' ? '#/charts' : `#/chart-${selection}`,
  );
}

function scrollToTop(): void {
  document.querySelector('.docs-main')?.scrollTo({ top: 0 });
}

/** 从实际绘制配置生成可直接复制的代码，保留格式化函数。 */
function exampleCode(example: ChartGalleryExample): string {
  const { valueFormatter, ...props } = example.props;
  const data = JSON.stringify(props, null, 4);
  const config = valueFormatter
    ? `${data.slice(0, -2)},\n    valueFormatter: ${formatterSource(valueFormatter).replace(/\n/g, '\n    ')}\n}`
    : data;
  return [
    "import { Chart, type ChartProps } from '@animal-island/vue';",
    '',
    `const chartProps: ChartProps = ${config};`,
    '',
    '<Chart v-bind="chartProps" />',
  ].join('\n');
}

/** 状态按钮：借用组件库的 Button 类名，与页面其它示例一致。 */
const control = (text: string, onClick: () => void): VNode =>
  h(
    'button',
    { type: 'button', class: 'animal-btn animal-btn--default animal-btn--small', onClick },
    text,
  );

/**
 * 入场时长选项 —— 与参考站的 `entryDurations` 逐字一致：键是字符串，
 * `default` 表示用组件默认值（800ms）。
 */
const ENTRY_DURATIONS = [
  { key: 'default', label: '入场 · 默认' },
  { key: '1200', label: '入场 · 1.2 秒' },
  { key: '2000', label: '入场 · 2 秒' },
];

/**
 * 一组样式示例：Chart + 「查看配置」折叠块（+ 可选的「更多」入口）。
 *
 * 第一组示例额外带入场控制（时长选择 + 重播），位置与顺序照参考站的
 * `ChartGalleryItem`：查看配置在左，时长与重播在右。
 *
 * 必须是组件：`ref` 写在普通函数里每次渲染都会重建，换时长与重播都不会生效。
 */
const GalleryItem = defineComponent({
  name: 'ChartGalleryItem',
  props: {
    example: { type: Object as PropType<ChartGalleryExample>, required: true },
    linked: { type: Boolean, default: false },
    replayable: { type: Boolean, default: false },
  },
  setup(props, { slots }) {
    const duration = ref('default');
    const round = ref(0);

    return (): VNode => {
      const page = pageOf(props.example.props.type);
      // `default` 不传 prop，让组件用自己的默认值；其余转成数字。
      const entryDuration =
        duration.value === 'default' ? undefined : Number(duration.value);
      // 「查看配置」要跟着当前时长走：选了 2 秒，复制的代码里也该是 2 秒。
      const currentProps =
        entryDuration === undefined
          ? props.example.props
          : { ...props.example.props, entryDuration };

      return h(
        'article',
        {
          class: 'docs-chart-gallery__item',
          'aria-label': `${props.example.props.title}示例`,
        },
        [
          h(Chart, {
            // key 与 replayable 解耦：换时长 / 重播靠它重建，但「关闭读数动画」
            // 只是换 props，不该把图重建一遍（原版也不重建）。
            key: `${duration.value}-${round.value}`,
            ...props.example.props,
            entryDuration: props.replayable ? entryDuration : undefined,
          }),
          ...(slots.default?.() ?? []),
          h('div', { class: 'docs-chart-gallery__actions' }, [
            h('details', { class: 'docs-chart-gallery__code' }, [
              h('summary', null, '查看配置'),
              h(CodeBlock, { code: exampleCode({ ...props.example, props: currentProps }) }),
            ]),
            props.replayable
              ? h(Select, {
                  options: ENTRY_DURATIONS,
                  value: duration.value,
                  ariaLabel: '入场动画时长',
                  'onUpdate:value': (next: string) => {
                    duration.value = next;
                    round.value += 1;
                  },
                })
              : null,
            props.replayable
              ? control('重播入场动画', () => {
                  round.value += 1;
                })
              : null,
            props.linked
              ? h('a', { href: `#/chart-${page.type}` }, `更多${page.label}示例`)
              : null,
          ]),
        ],
      );
    };
  },
});

/** 一行示例卡片。`galleryItem` 只是 `GalleryItem` 的简写，保持调用处可读。 */
const galleryItem = (
  example: ChartGalleryExample,
  linked = false,
  replayable = false,
): VNode => h(GalleryItem, { example, linked, replayable });

/**
 * 读数切换演示：指针 / 圆弧从零转到当前值。
 *
 * 与参考站的 `ReadingAnimationDemo` 同构：额外带「读数更新时长」下拉，
 * 选 350 / 900 / 关闭；关闭时入场控制也一起隐藏（原版 `replayable` 的判定）。
 */
const ReadingDemo = defineComponent({
  name: 'ChartReadingDemo',
  props: { type: { type: String as PropType<'gauge' | 'arcbar'>, required: true } },
  setup(props) {
    const isGauge = props.type === 'gauge';
    const levels = isGauge ? [25, 85] : [25, 85, 0];
    const step = ref(0);
    const duration = ref('default');
    const tool = isGauge ? '指针动画' : '圆弧动画';

    // 与参考站逐字一致：默认 350 ms、900 ms、关闭。
    const durations = [
      { key: 'default', label: '读数更新 · 350 ms' },
      { key: 'slow', label: '读数更新 · 900 ms' },
      { key: 'off', label: `关闭${tool}` },
    ];

    return (): VNode => {
      const next = (step.value + 1) % levels.length;
      const animation =
        duration.value === 'default'
          ? true
          : duration.value === 'slow'
            ? { duration: 900 }
            : false;
      const example: ChartGalleryExample = {
        id: props.type,
        props: {
          type: props.type,
          title: isGauge ? '蓄水池水位' : '果园采收进度',
          description: isGauge
            ? '指针从零刻度转到当前水位，切换按钮可更新读数。'
            : '圆弧从零增长到当前进度，切换按钮可更新或归零。',
          height: 260,
          legend: false,
          series: [{ name: isGauge ? '水位' : '采收进度', data: [levels[step.value]!] }],
          valueFormatter: formatPercent,
          ...(isGauge
            ? { gaugeNeedleAnimation: animation }
            : { arcbarAnimation: animation }),
        },
      };

      return h(
        GalleryItem,
        { example, replayable: animation !== false },
        {
          default: () => [
            h('div', { class: 'docs-chart-gallery__actions' }, [
              control(`切换至 ${levels[next]}%`, () => {
                step.value = next;
              }),
              h(Select, {
                options: durations,
                value: duration.value,
                ariaLabel: `${tool}时长`,
                'onUpdate:value': (value: string) => {
                  duration.value = value;
                },
              }),
            ]),
          ],
        },
      );
    };
  },
});

/** 样式与场景：4 组独立示例。candle 与 gauge/arcbar 在前面多一段。 */
const galleryDemo = (type: ChartTypeName): VNode[] => {
  const examples = galleryOf(type);
  const extra: VNode[] = [];

  if (type === 'candle') {
    extra.push(
      h('section', { class: 'docs-chart-gallery', 'aria-label': '行情示例' }, [
        galleryItem(candleMarketExample, false, true),
      ]),
    );
  }
  if (type === 'gauge' || type === 'arcbar') {
    extra.push(
      h('section', { class: 'docs-chart-gallery', 'aria-label': '读数切换示例' }, [
        h(ReadingDemo, { type }),
      ]),
    );
  }

  return [
    ...extra,
    h('section', { class: 'docs-chart-gallery', 'aria-label': '图表样式与场景示例' }, [
      h('header', { class: 'docs-chart-gallery__header' }, [
        h('h2', null, '样式与场景'),
        h(
          'p',
          null,
          `${examples.length} 种独立示例，比较配色、布局和数据表达；悬浮读数，点击图例筛选，展开配置即可复用。`,
        ),
      ]),
      h(
        'div',
        { class: 'docs-chart-gallery__grid' },
        examples.map((example, index) =>
          // 只有第一组带入场控制，且不让同一页出现两套：
          // candle 页已给行情大图，gauge / arcbar 页已给读数演示。
          galleryItem(
            example,
            false,
            index === 0 && type !== 'candle' && type !== 'gauge' && type !== 'arcbar',
          ),
        ),
      ),
    ]),
  ];
};

/** 总览精选：从趋势、构成到分布与转化各取一组。 */
const showcaseDemo = (): VNode => {
  const picks = showcaseExamples();
  return h('section', { class: 'docs-chart-gallery', 'aria-label': '图表样式精选' }, [
    h('header', { class: 'docs-chart-gallery__header' }, [
      h('h2', null, '图表样式精选'),
      h('p', null, '从趋势、构成到分布与转化。每种图表另有 4 组样式示例，所有数据与地图均为虚构演示。'),
    ]),
    h(
      'div',
      { class: 'docs-chart-gallery__grid' },
      picks.map((example) => galleryItem(example, true)),
    ),
  ]);
};

/** 山峰对照：同一组数据，尖顶与圆弧峰顶并排。 */
const mountCurveDemo = (): VNode => {
  const code = [
    "import { Chart, type ChartProps } from '@animal-island/vue';",
    '',
    `const chartProps: ChartProps = ${JSON.stringify(MOUNT_COMPARISON, null, 4)};`,
    '',
    '<Chart v-bind="chartProps" smooth title="圆润山峰" />',
  ].join('\n');
  return h('section', { class: 'docs-chart-gallery', 'aria-label': '山峰弧度对照示例' }, [
    h('header', { class: 'docs-chart-gallery__header' }, [
      h('h2', null, '新增示例：圆润山峰'),
      h('p', null, '同一组数据，对照尖顶与圆弧峰顶。圆润轮廓从山脚平滑过渡至峰顶，数值高度保持一致。'),
    ]),
    h('div', { class: 'docs-chart-gallery__grid' }, [
      h(Chart, {
        ...MOUNT_COMPARISON,
        title: '默认尖顶',
        description: '保留原有山峰轮廓。',
      }),
      h(Chart, {
        ...MOUNT_COMPARISON,
        smooth: true,
        title: '圆弧峰顶',
        description: '平滑的坡面与圆润峰顶，适合柔和的海岛统计。',
      }),
    ]),
    h('div', { class: 'docs-chart-gallery__actions' }, [
      h('details', { class: 'docs-chart-gallery__code' }, [
        h('summary', null, '查看圆润山峰配置'),
        h(CodeBlock, { code }),
      ]),
    ]),
  ]);
};

/** 按统计口径补充提示说明，强调数据含义而非装饰效果。 */
const INTERACTION_DETAILS: Partial<Record<ChartTypeName, string>> = {
  pie: '提示包含当前可见数据的占比；隐藏图例后占比随可见合计更新。',
  ring: '圆心展示可见合计，提示展示单项占比；锁定后可稳定对照数值。',
  rose: '扇区面积表示数值，提示同时列出数值与可见数据占比。',
  funnel: '保持业务阶段顺序，提示展示相对首阶段比例与相对上一可见阶段的转化率。',
  candle: '提示保留开、收、低、高四个值，辅助线便于按日期对照。',
  time: '同时间戳的数据才参与对比，不同采样时间不会按数组下标混合。',
  scatter: '提示展示横纵坐标，双向辅助线帮助定位散点。',
  bubble: '提示保留横纵坐标和权重，气泡面积仍与权重成正比。',
  radar: '同一维度可同时比较各系列；悬浮图例可单独突出对应多边形。',
  map: '悬浮区域或对应图例可突出分区，点击可锁定统计值。轮廓为虚构岛屿。',
  word: '悬浮词条或图例突出权重，未放入图面的词条仍保留在数据明细中。',
  gauge: '指针限定在量程内，提示保留原始读数；点击锁定后可继续查看明细。',
  arcbar: '每个可见系列的首个有效值作为指标，提示保留原始数值。',
};

/**
 * 交互细节体验。
 *
 * 原版还有一个「比例明细」开关，对应 `tooltip.showPercentage`；本站 Chart 的
 * tooltip 选项目前只有 `trigger` / `crosshair`，所以这里没有那一项。
 */
const InteractionDemo = defineComponent({
  name: 'ChartInteractionDemo',
  props: { type: { type: String as PropType<ChartTypeName>, required: true } },
  setup(props) {
    const shared = ref(true);
    const highlight = ref(true);
    const selectable = ref(true);
    const crosshair = ref(true);
    const message = ref('尚未点击数据');

    return (): VNode => {
      const type = props.type;
      const axis = [
        'column',
        'bar',
        'line',
        'area',
        'mount',
        'mix',
        'candle',
        'time',
        'radar',
      ].includes(type);
      const toggles = [
        { name: '同分类对比', value: shared, show: axis },
        { name: '悬浮高亮', value: highlight, show: true },
        { name: '点击锁定', value: selectable, show: true },
        {
          name: '坐标辅助线',
          value: crosshair,
          show: (axis && type !== 'radar') || type === 'scatter' || type === 'bubble',
        },
      ].filter((item) => item.show);

      const tooltip = {
        trigger: (shared.value ? 'axis' : 'item') as 'axis' | 'item',
        crosshair: crosshair.value,
      };

      return h('section', { class: 'docs-chart-interaction', 'aria-label': '新增图表交互示例' }, [
        h('div', { class: 'docs-chart-title' }, '新增示例：悬浮对比与锁定读数'),
        h(
          'p',
          { class: 'docs-chart-note' },
          INTERACTION_DETAILS[type] ??
            '移入绘图区即可读取同分类的多个系列，无需精确碰到柱体或折线点。',
        ),
        h(
          'div',
          { class: 'docs-chart-controls' },
          toggles.map((item) =>
            h('label', { class: 'docs-chart-toggle', key: item.name }, [
              item.name,
              h(Switch, {
                size: 'small',
                checked: item.value.value,
                'aria-label': item.name,
                onChange: (next: boolean) => {
                  item.value.value = next;
                },
              }),
            ]),
          ),
        ),
        h(Chart, {
          ...exampleProps(type),
          highlight: highlight.value,
          selectable: selectable.value,
          tooltip,
          title: '交互细节体验',
          height: 320,
          description: '悬浮图例突出数据；点击图例筛选。聚焦图形后可用方向键逐项浏览。',
          onDatumClick: (point: { seriesName: string; name: string; value: number }) => {
            message.value = `${point.seriesName} / ${point.name}：${point.value}`;
          },
        }),
        h(
          'p',
          { class: 'docs-chart-note', role: 'status' },
          `最近点击：${message.value}。Enter / 空格锁定，Esc 解除。`,
        ),
        h(CodeBlock, {
          code: [
            '<Chart v-bind="chartProps"',
            `    :highlight="${highlight.value}"`,
            `    :selectable="${selectable.value}"`,
            `    :tooltip="${JSON.stringify(tooltip)}"`,
            '/>',
          ].join('\n'),
        }),
      ]);
    };
  },
});

/**
 * 单个类型的完整演示。
 *
 * 必须是真正的组件：写成返回 VNode[] 的普通函数，`ref` 会每帧重建，
 * 「切换数据」点了不会变。用 `key: type` 让切换类型时整体重建。
 */
const TypeDemo = defineComponent({
  name: 'ChartTypeDemo',
  props: { type: { type: String as PropType<ChartTypeName>, required: true } },
  setup(props) {
    const alternate = ref(false);
    const empty = ref(false);
    const loading = ref(false);
    const enhanced = ref(false);
    const message = ref(HINT);

    return (): VNode[] => {
      const type = props.type;
      const page = pageOf(type);
      const example = exampleProps(type, alternate.value);
      const supportsStack = type === 'column' || type === 'bar';
      const supportsSmooth = ['line', 'area', 'mix', 'time'].includes(type);
      const showsEdge = EDGE_TYPES.includes(type);

      const controls: VNode[] = [
        control('切换数据', () => {
          alternate.value = !alternate.value;
        }),
        control(empty.value ? '恢复数据' : '查看空态', () => {
          empty.value = !empty.value;
        }),
        control(loading.value ? '结束加载' : '查看加载态', () => {
          loading.value = !loading.value;
        }),
      ];
      if (supportsStack || supportsSmooth) {
        const label = supportsStack
          ? enhanced.value
            ? '切换分组'
            : '切换堆叠'
          : enhanced.value
            ? '切换直线'
            : '切换曲线';
        controls.push(
          control(label, () => {
            enhanced.value = !enhanced.value;
          }),
        );
      }

      const nodes: VNode[] = [
        h('div', { class: 'docs-chart-title' }, `${page.label} · 海岛统计`),
        h(
          'p',
          { class: 'docs-chart-note' },
          `以下为虚构演示数据。${type === 'map' ? '地图为自绘岛屿分区，不代表真实行政区。' : page.desc}`,
        ),
      ];

      if (type === 'mount') nodes.push(mountCurveDemo());
      nodes.push(...galleryDemo(type));
      nodes.push(h('p', { class: 'docs-demo__label' }, '基础示例与状态切换'));
      nodes.push(h('div', { class: 'docs-chart-controls' }, controls));
      nodes.push(
        h(Chart, {
          ...example,
          series: empty.value ? [] : example.series,
          title: `岛屿${page.label}`,
          description: page.desc,
          stacked: supportsStack && enhanced.value,
          smooth: supportsSmooth && enhanced.value,
          loading: loading.value,
          height: 320,
          onDatumClick: (event: { seriesName: string; name: string; value: number }) => {
            message.value = `${event.seriesName} / ${event.name}：${event.value}`;
          },
        }),
      );
      nodes.push(h('p', { class: 'docs-chart-note', role: 'status' }, message.value));

      if (showsEdge) {
        nodes.push(
          h('p', { class: 'docs-demo__label' }, '边界示例：负值、零值与缺测'),
          h(Chart, {
            type,
            title: EDGE_CASE.title,
            categories: [...EDGE_CASE.categories],
            series: EDGE_CASE.series.map((item) => ({ ...item, data: [...item.data] })),
            height: 240,
          }),
        );
      }

      nodes.push(
        h(CodeBlock, {
          code: [
            "import { Chart, type ChartProps } from '@animal-island/vue';",
            '',
            `const chartProps: ChartProps = ${JSON.stringify(
              { ...example, valueFormatter: undefined },
              null,
              4,
            )};`,
            '',
            '<Chart v-bind="chartProps" />',
          ].join('\n'),
        }),
        h(InteractionDemo, { type }),
      );

      return nodes;
    };
  },
});

/** 概览页。 */
const Overview = (): VNode[] => {
  const area = exampleProps('area');
  const ring = exampleProps('ring');
  const column = exampleProps('column');

  return [
    h('div', { class: 'docs-chart-title' }, '岛屿统计手账'),
    h(
      'p',
      { class: 'docs-chart-note' },
      '19 种统计图形，共用岛屿配色、数据提示、图例筛选和键盘操作。以下均为演示数据。',
    ),
    showcaseDemo(),
    h('p', { class: 'docs-demo__label' }, '基础概览'),
    h('div', { class: 'docs-chart-overview' }, [
      h(Chart, { ...area, title: '一周到访趋势', smooth: true, height: 280 }),
      h(Chart, { ...ring, title: '岛屿分区占比', height: 280 }),
    ]),
    h(Chart, {
      ...column,
      title: '每日活动参与',
      description: '点击图例可单独查看一组数据',
      height: 280,
    }),
  ];
};

export default defineComponent({
  name: 'ChartExample',
  setup() {
    const selected = ref<Selection>(readSelection());

    const select = (next: Selection) => {
      selected.value = next;
      writeSelection(next);
      scrollToTop();
    };

    return (): VNode[] => [
      h('nav', { class: 'docs-chart-switcher', 'aria-label': '图表类型切换' }, [
        h(
          'button',
          {
            type: 'button',
            class: 'docs-chart-switcher__button',
            'aria-current': selected.value === 'all' ? 'true' : undefined,
            onClick: () => select('all'),
          },
          '全部',
        ),
        ...CHART_PAGES.map((page) =>
          h(
            'button',
            {
              key: page.type,
              type: 'button',
              class: 'docs-chart-switcher__button',
              title: `${page.englishLabel} ${page.label}`,
              'aria-current': selected.value === page.type ? 'true' : undefined,
              onClick: () => select(page.type),
            },
            page.label,
          ),
        ),
      ]),
      ...(selected.value === 'all'
        ? Overview()
        : [h(TypeDemo, { key: selected.value, type: selected.value })]),
    ];
  },
});
