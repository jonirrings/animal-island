/**
 * Chart 组件的文档示例（React）。
 *
 * 布局与内容与参考站 animal-island-ui 的 Chart 页一一对应：
 *
 *   类型切换条（吸顶，全部 + 19 种）
 *   ├─ 全部  → 岛屿统计手账 = 说明 + 样式精选(8) + 基础概览(面积/环形) + 柱状
 *   └─ 某类型 → {label} · 海岛统计 = 说明 + [山峰对照] + 样式与场景(4) +
 *               基础示例与状态切换 + [边界示例] + 交互细节体验
 *
 * 所有数据、标题、说明、配色与内联样式都从 `../chart` 取——和参考站同源，
 * 四个框架也共用同一份，便于两边并排比较差异。
 */

import { Chart, CodeBlock, Select, Switch } from '@animal-island/react';
import type { CSSProperties } from 'react';
import { useState } from 'react';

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

/** 切换条的选择：某一种类型，或「全部」。 */
type Selection = ChartTypeName | 'all';

const HINT = '点击图形查看数据；点击图例隐藏或恢复系列。';

/**
 * 从 hash 读深链：`#/chart-column` 定位到该类型，其余回到全部。
 *
 * 与参考站同一个 hash 形式。写回用 `replaceState` 而不是改 `location.hash`：
 * 后者会压入历史并触发 popstate，而本站启用了 Astro 的 ClientRouter，
 * 它监听 popstate 换页面 —— 切图表类型不该整页重载。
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

/**
 * 从实际绘制配置生成可直接复制的代码，保留格式化函数。
 *
 * 格式化函数是函数值，`JSON.stringify` 会丢掉它，参考站因此单独把它拼回
 * 字符串里。这里沿用同一做法，保证「看到的」与「复制到的」一致。
 */
function exampleCode(example: ChartGalleryExample): string {
  const { valueFormatter, ...props } = example.props;
  const data = JSON.stringify(props, null, 4);
  const config = valueFormatter
    ? `${data.slice(0, -2)},\n    valueFormatter: ${formatterSource(valueFormatter).replace(/\n/g, '\n    ')}\n}`
    : data;
  return [
    "import { Chart, type ChartProps } from '@animal-island/react';",
    '',
    `const chartProps: ChartProps = ${config};`,
    '',
    '<Chart {...chartProps} />',
  ].join('\n');
}

/** 把 catalog 的 style 转成 React 的内联样式类型。 */
const styleOf = (props: ChartExampleProps): CSSProperties | undefined =>
  props.style as CSSProperties | undefined;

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
 * 重播靠改 `key` 把图表整个重建 —— 相位机在挂载时才开始观测，重建即重新
 * 入场。比各框架各写一遍 `restart()` 命令式接口更少东西可错。
 */
function GalleryItem({
  example,
  linked = false,
  replayable = false,
  children,
}: {
  example: ChartGalleryExample;
  linked?: boolean;
  /** 第一组示例额外带入场控制：换时长与重播 */
  replayable?: boolean;
  /** 额外控件，放在图与操作区之间（读数切换演示用） */
  children?: React.ReactNode;
}) {
  const page = pageOf(example.props.type);
  const [duration, setDuration] = useState('default');
  const [round, setRound] = useState(0);

  // `default` 不传 prop，让组件用自己的默认值；其余转成数字。
  const entryDuration = duration === 'default' ? undefined : Number(duration);
  // 「查看配置」要跟着当前时长走：选了 2 秒，复制的代码里也该是 2 秒。
  const currentProps =
    entryDuration === undefined ? example.props : { ...example.props, entryDuration };

  return (
    <article className="docs-chart-gallery__item" aria-label={`${example.props.title}示例`}>
      <Chart
        // key 与 replayable 解耦：换时长 / 重播靠它重建，但「关闭读数动画」
        // 只是换 props，不该把图重建一遍（原版也不重建）。
        key={`${duration}-${round}`}
        {...example.props}
        style={styleOf(example.props)}
        entryDuration={replayable ? entryDuration : undefined}
      />
      {children}
      <div className="docs-chart-gallery__actions">
        <details className="docs-chart-gallery__code">
          <summary>查看配置</summary>
          <CodeBlock code={exampleCode({ ...example, props: currentProps })} />
        </details>

        {replayable && (
          <Select
            options={ENTRY_DURATIONS}
            value={duration}
            ariaLabel="入场动画时长"
            onChange={(next) => {
              setDuration(next);
              setRound((value) => value + 1);
            }}
          />
        )}

        {replayable && (
          <button
            type="button"
            className="animal-btn animal-btn--default animal-btn--small"
            onClick={() => setRound((value) => value + 1)}
          >
            重播入场动画
          </button>
        )}

        {linked && <a href={`#/chart-${page.type}`}>更多{page.label}示例</a>}
      </div>
    </article>
  );
}

/**
 * 读数切换演示：指针 / 圆弧从零转到当前值。
 *
 * 与参考站的 `ReadingAnimationDemo` 同构：额外带「读数更新时长」下拉，
 * 选 350 / 900 / 关闭；关闭时入场控制也一起隐藏（原版 `replayable` 的判定）。
 */
function ReadingDemo({ type }: { type: 'gauge' | 'arcbar' }) {
  const isGauge = type === 'gauge';
  const levels = isGauge ? [25, 85] : [25, 85, 0];
  const [step, setStep] = useState(0);
  const [duration, setDuration] = useState('default');
  const next = (step + 1) % levels.length;
  const tool = isGauge ? '指针动画' : '圆弧动画';

  // 与参考站逐字一致：默认 350 ms、900 ms、关闭。
  const durations = [
    { key: 'default', label: '读数更新 · 350 ms' },
    { key: 'slow', label: '读数更新 · 900 ms' },
    { key: 'off', label: `关闭${tool}` },
  ];
  const animation = duration === 'default' ? true : duration === 'slow' ? { duration: 900 } : false;

  const example: ChartGalleryExample = {
    id: type,
    props: {
      type,
      title: isGauge ? '蓄水池水位' : '果园采收进度',
      description: isGauge
        ? '指针从零刻度转到当前水位，切换按钮可更新读数。'
        : '圆弧从零增长到当前进度，切换按钮可更新或归零。',
      height: 260,
      legend: false,
      series: [{ name: isGauge ? '水位' : '采收进度', data: [levels[step]!] }],
      valueFormatter: formatPercent,
      ...(isGauge ? { gaugeNeedleAnimation: animation } : { arcbarAnimation: animation }),
    },
  };

  return (
    <GalleryItem example={example} replayable={animation !== false}>
      <div className="docs-chart-gallery__actions">
        <button
          type="button"
          className="animal-btn animal-btn--default animal-btn--small"
          onClick={() => setStep(next)}
        >
          切换至 {levels[next]}%
        </button>
        <Select
          options={durations}
          value={duration}
          ariaLabel={`${tool}时长`}
          onChange={setDuration}
        />
      </div>
    </GalleryItem>
  );
}

/** 样式与场景：4 组独立示例，桌面并排、窄屏折行。 */
function GalleryDemo({ type }: { type: ChartTypeName }) {
  const examples = galleryOf(type);
  return (
    <>
      {/* candle 页最前面还有一组 30 个交易日的行情示例。 */}
      {type === 'candle' && (
        <section className="docs-chart-gallery" aria-label="行情示例">
          <GalleryItem example={candleMarketExample} replayable />
        </section>
      )}
      {/* gauge / arcbar 页最前面是读数切换演示。 */}
      {(type === 'gauge' || type === 'arcbar') && (
        <section className="docs-chart-gallery" aria-label="读数切换示例">
          <ReadingDemo type={type} />
        </section>
      )}
      <section className="docs-chart-gallery" aria-label="图表样式与场景示例">
        <header className="docs-chart-gallery__header">
          <h2>样式与场景</h2>
          <p>
            {examples.length} 种独立示例，比较配色、布局和数据表达；悬浮读数，点击图例筛选，展开配置即可复用。
          </p>
        </header>
        <div className="docs-chart-gallery__grid">
          {examples.map((example, index) => (
            <GalleryItem
              key={example.id}
              example={example}
              // 只有第一组带入场控制，且不让同一页出现两套：
              // candle 页已给行情大图，gauge / arcbar 页已给读数演示。
              replayable={
                index === 0 && type !== 'candle' && type !== 'gauge' && type !== 'arcbar'
              }
            />
          ))}
        </div>
      </section>
    </>
  );
}

/** 总览精选：从趋势、构成到分布与转化各取一组。 */
function ShowcaseDemo() {
  const picks = showcaseExamples();
  return (
    <section className="docs-chart-gallery" aria-label="图表样式精选">
      <header className="docs-chart-gallery__header">
        <h2>图表样式精选</h2>
        <p>从趋势、构成到分布与转化。每种图表另有 4 组样式示例，所有数据与地图均为虚构演示。</p>
      </header>
      <div className="docs-chart-gallery__grid">
        {picks.map((example) => (
          <GalleryItem key={`${example.props.type}-${example.id}`} example={example} linked />
        ))}
      </div>
    </section>
  );
}

/** 山峰对照：同一组数据，尖顶与圆弧峰顶并排。 */
function MountCurveDemo() {
  const code = [
    "import { Chart, type ChartProps } from '@animal-island/react';",
    '',
    `const chartProps: ChartProps = ${JSON.stringify(MOUNT_COMPARISON, null, 4)};`,
    '',
    '<Chart {...chartProps} smooth title="圆润山峰" />',
  ].join('\n');
  return (
    <section className="docs-chart-gallery" aria-label="山峰弧度对照示例">
      <header className="docs-chart-gallery__header">
        <h2>新增示例：圆润山峰</h2>
        <p>同一组数据，对照尖顶与圆弧峰顶。圆润轮廓从山脚平滑过渡至峰顶，数值高度保持一致。</p>
      </header>
      <div className="docs-chart-gallery__grid">
        <Chart {...MOUNT_COMPARISON} title="默认尖顶" description="保留原有山峰轮廓。" />
        <Chart
          {...MOUNT_COMPARISON}
          smooth
          title="圆弧峰顶"
          description="平滑的坡面与圆润峰顶，适合柔和的海岛统计。"
        />
      </div>
      <div className="docs-chart-gallery__actions">
        <details className="docs-chart-gallery__code">
          <summary>查看圆润山峰配置</summary>
          <CodeBlock code={code} />
        </details>
      </div>
    </section>
  );
}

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
 * 交互细节体验：同分类对比、悬浮高亮、点击锁定、坐标辅助线。
 *
 * 原版还有一个「比例明细」开关，对应 `tooltip.showPercentage`；本站 Chart 的
 * tooltip 选项目前只有 `trigger` / `crosshair`，所以这里没有那一项。
 */
function InteractionDemo({ type }: { type: ChartTypeName }) {
  const [shared, setShared] = useState(true);
  const [highlight, setHighlight] = useState(true);
  const [selectable, setSelectable] = useState(true);
  const [crosshair, setCrosshair] = useState(true);
  const [message, setMessage] = useState('尚未点击数据');

  const axis = ['column', 'bar', 'line', 'area', 'mount', 'mix', 'candle', 'time', 'radar'].includes(
    type,
  );
  const toggles = [
    { name: '同分类对比', value: shared, change: setShared, show: axis },
    { name: '悬浮高亮', value: highlight, change: setHighlight, show: true },
    { name: '点击锁定', value: selectable, change: setSelectable, show: true },
    {
      name: '坐标辅助线',
      value: crosshair,
      change: setCrosshair,
      show: (axis && type !== 'radar') || type === 'scatter' || type === 'bubble',
    },
  ].filter((item) => item.show);

  const tooltip = {
    trigger: shared ? ('axis' as const) : ('item' as const),
    crosshair,
  };

  return (
    <section className="docs-chart-interaction" aria-label="新增图表交互示例">
      <div className="docs-chart-title">新增示例：悬浮对比与锁定读数</div>
      <p className="docs-chart-note">
        {INTERACTION_DETAILS[type] ??
          '移入绘图区即可读取同分类的多个系列，无需精确碰到柱体或折线点。'}
      </p>
      <div className="docs-chart-controls">
        {toggles.map((item) => (
          <label className="docs-chart-toggle" key={item.name}>
            {item.name}
            <Switch
              size="small"
              checked={item.value}
              onChange={(next) => item.change(next)}
              aria-label={item.name}
            />
          </label>
        ))}
      </div>
      <Chart
        {...exampleProps(type)}
        highlight={highlight}
        selectable={selectable}
        tooltip={tooltip}
        title="交互细节体验"
        height={320}
        description="悬浮图例突出数据；点击图例筛选。聚焦图形后可用方向键逐项浏览。"
        onDatumClick={(point) =>
          setMessage(`${point.seriesName} / ${point.name}：${point.value}`)
        }
      />
      <p className="docs-chart-note" role="status">
        最近点击：{message}。Enter / 空格锁定，Esc 解除。
      </p>
      <CodeBlock
        code={[
          `<Chart {...chartProps}`,
          `    highlight={${highlight}}`,
          `    selectable={${selectable}}`,
          `    tooltip={${JSON.stringify(tooltip, null, 4)}}`,
          '/>',
        ].join('\n')}
      />
    </section>
  );
}

/** 单个类型的完整演示。外层用 key 绑定类型，切换时整块重建、状态归位。 */
function TypeDemo({ type }: { type: ChartTypeName }) {
  const page = pageOf(type);
  const [alternate, setAlternate] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [loading, setLoading] = useState(false);
  const [enhanced, setEnhanced] = useState(false);
  const [message, setMessage] = useState(HINT);

  const example = exampleProps(type, alternate);
  // 状态按钮只改变本页示例，不会改动其它图表或已有组件演示。
  const supportsStack = type === 'column' || type === 'bar';
  const supportsSmooth = ['line', 'area', 'mix', 'time'].includes(type);
  const showsEdge = EDGE_TYPES.includes(type);

  return (
    <>
      <div className="docs-chart-title">
        {page.label} · 海岛统计
      </div>
      <p className="docs-chart-note">
        以下为虚构演示数据。
        {type === 'map' ? '地图为自绘岛屿分区，不代表真实行政区。' : page.desc}
      </p>

      {type === 'mount' && <MountCurveDemo />}
      <GalleryDemo type={type} />

      <p className="docs-demo__label">基础示例与状态切换</p>
      <div className="docs-chart-controls">
        <button
          type="button"
          className="animal-btn animal-btn--default animal-btn--small"
          onClick={() => setAlternate(!alternate)}
        >
          切换数据
        </button>
        <button
          type="button"
          className="animal-btn animal-btn--default animal-btn--small"
          onClick={() => setEmpty(!empty)}
        >
          {empty ? '恢复数据' : '查看空态'}
        </button>
        <button
          type="button"
          className="animal-btn animal-btn--default animal-btn--small"
          onClick={() => setLoading(!loading)}
        >
          {loading ? '结束加载' : '查看加载态'}
        </button>
        {(supportsStack || supportsSmooth) && (
          <button
            type="button"
            className="animal-btn animal-btn--default animal-btn--small"
            onClick={() => setEnhanced(!enhanced)}
          >
            {supportsStack
              ? enhanced
                ? '切换分组'
                : '切换堆叠'
              : enhanced
                ? '切换直线'
                : '切换曲线'}
          </button>
        )}
      </div>

      <Chart
        {...example}
        series={empty ? [] : example.series}
        title={`岛屿${page.label}`}
        description={page.desc}
        stacked={supportsStack && enhanced}
        smooth={supportsSmooth && enhanced}
        loading={loading}
        height={320}
        onDatumClick={(event) =>
          setMessage(`${event.seriesName} / ${event.name}：${event.value}`)
        }
      />
      <p className="docs-chart-note" role="status">
        {message}
      </p>

      {showsEdge && (
        <>
          <p className="docs-demo__label">边界示例：负值、零值与缺测</p>
          <Chart
            type={type}
            title={EDGE_CASE.title}
            categories={[...EDGE_CASE.categories]}
            series={EDGE_CASE.series.map((item) => ({ ...item, data: [...item.data] }))}
            height={240}
          />
        </>
      )}

      <CodeBlock
        code={[
          "import { Chart, type ChartProps } from '@animal-island/react';",
          '',
          `const chartProps: ChartProps = ${JSON.stringify(
            { ...example, valueFormatter: undefined },
            null,
            4,
          )};`,
          '',
          '<Chart {...chartProps} />',
        ].join('\n')}
      />

      <InteractionDemo type={type} />
    </>
  );
}

/** 停靠在某个类型时，进入页面滚到顶部（切换条本身是吸顶的）。 */
function scrollToTop(): void {
  document.querySelector('.docs-main')?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
}

function Overview() {
  const area = exampleProps('area');
  const ring = exampleProps('ring');
  const column = exampleProps('column');

  return (
    <>
      <div className="docs-chart-title">岛屿统计手账</div>
      <p className="docs-chart-note">
        19 种统计图形，共用岛屿配色、数据提示、图例筛选和键盘操作。以下均为演示数据。
      </p>
      <ShowcaseDemo />
      <p className="docs-demo__label">基础概览</p>
      <div className="docs-chart-overview">
        <Chart {...area} title="一周到访趋势" smooth height={280} />
        <Chart {...ring} title="岛屿分区占比" height={280} />
      </div>
      <Chart
        {...column}
        title="每日活动参与"
        description="点击图例可单独查看一组数据"
        height={280}
      />
    </>
  );
}

export default function ChartExample() {
  const [selected, setSelected] = useState<Selection>(readSelection);

  const select = (next: Selection) => {
    setSelected(next);
    writeSelection(next);
    scrollToTop();
  };

  return (
    <>
      <nav className="docs-chart-switcher" aria-label="图表类型切换">
        <button
          type="button"
          className="docs-chart-switcher__button"
          aria-current={selected === 'all' ? 'true' : undefined}
          onClick={() => select('all')}
        >
          全部
        </button>
        {CHART_PAGES.map((page) => (
          <button
            key={page.type}
            type="button"
            className="docs-chart-switcher__button"
            title={`${page.englishLabel} ${page.label}`}
            aria-current={selected === page.type ? 'true' : undefined}
            onClick={() => select(page.type)}
          >
            {page.label}
          </button>
        ))}
      </nav>

      {selected === 'all' ? (
        <Overview />
      ) : (
        <TypeDemo key={selected} type={selected} />
      )}
    </>
  );
}
