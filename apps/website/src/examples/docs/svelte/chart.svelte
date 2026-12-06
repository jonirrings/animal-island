<script lang="ts">
  /**
   * Chart 组件的文档示例（Svelte）。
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
  import { Chart, CodeBlock, Select, Switch } from '@animal-island/svelte';
  import ChartGalleryItem from './ChartGalleryItem.svelte';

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
    return CHART_PAGES.some((page) => page.type === match[1])
      ? (match[1] as Selection)
      : 'all';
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
      "import { Chart, type ChartProps } from '@animal-island/svelte';",
      '',
      `const chartProps: ChartProps = ${config};`,
      '',
      '<Chart {...chartProps} />',
    ].join('\n');
  }

  /** 按统计口径补充提示说明。 */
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

  let selected = $state<Selection>(readSelection());

  // 单类型演示的状态。Svelte 没有「按 key 重建、脚本变量随之归位」的机制，
  // 所以在切换类型时显式重置 —— 否则从柱状图切到饼图会带着上一张图的空态。
  let alternate = $state(false);
  let empty = $state(false);
  let loading = $state(false);
  let enhanced = $state(false);
  let message = $state(HINT);

  // 读数切换演示（gauge / arcbar）。
  let readingStep = $state(0);
  let readingDuration = $state('default');

  // 交互细节体验的四个开关。
  let shared = $state(true);
  let highlight = $state(true);
  let selectable = $state(true);
  let crosshair = $state(true);
  let interactionMessage = $state('尚未点击数据');

  const page = $derived(selected === 'all' ? null : pageOf(selected));
  const example = $derived(selected === 'all' ? null : exampleProps(selected, alternate));
  const gallery = $derived(selected === 'all' ? [] : galleryOf(selected));
  const showcase = showcaseExamples();

  const supportsStack = $derived(selected === 'column' || selected === 'bar');
  const supportsSmooth = $derived(
    selected !== 'all' && ['line', 'area', 'mix', 'time'].includes(selected),
  );
  const showsEdge = $derived(selected !== 'all' && EDGE_TYPES.includes(selected));

  const axisType = $derived(
    selected !== 'all' &&
      ['column', 'bar', 'line', 'area', 'mount', 'mix', 'candle', 'time', 'radar'].includes(
        selected,
      ),
  );

  const isReading = $derived(selected === 'gauge' || selected === 'arcbar');
  const readingLevels = $derived(selected === 'gauge' ? [25, 85] : [25, 85, 0]);
  const readingNext = $derived((readingStep + 1) % readingLevels.length);
  const readingTool = $derived(selected === 'gauge' ? '指针动画' : '圆弧动画');
  const readingAnimation = $derived(
    readingDuration === 'default' ? true : readingDuration === 'slow' ? { duration: 900 } : false,
  );
  const readingDurations = $derived([
    { key: 'default', label: '读数更新 · 350 ms' },
    { key: 'slow', label: '读数更新 · 900 ms' },
    { key: 'off', label: `关闭${readingTool}` },
  ]);
  const readingExample = $derived<ChartExampleProps>({
    type: selected === 'arcbar' ? 'arcbar' : 'gauge',
    title: selected === 'gauge' ? '蓄水池水位' : '果园采收进度',
    description:
      selected === 'gauge'
        ? '指针从零刻度转到当前水位，切换按钮可更新读数。'
        : '圆弧从零增长到当前进度，切换按钮可更新或归零。',
    height: 260,
    legend: false,
    series: [
      {
        name: selected === 'gauge' ? '水位' : '采收进度',
        data: [readingLevels[readingStep]!],
      },
    ],
    valueFormatter: formatPercent,
    ...(selected === 'gauge'
      ? { gaugeNeedleAnimation: readingAnimation }
      : { arcbarAnimation: readingAnimation }),
  });

  function select(next: Selection) {
    selected = next;
    alternate = false;
    empty = false;
    loading = false;
    enhanced = false;
    message = HINT;
    readingStep = 0;
    readingDuration = 'default';
    shared = true;
    highlight = true;
    selectable = true;
    crosshair = true;
    interactionMessage = '尚未点击数据';
    writeSelection(next);
    scrollToTop();
  }
</script>

{#snippet control(text: string, onClick: () => void)}
  <!-- Svelte 5 的事件属性是小写 `onclick`；写 `onClick` 会被当成普通属性，
       点击不会有任何反应（读数切换、切换数据、查看空态都会失灵）。 -->
  <button type="button" class="animal-btn animal-btn--default animal-btn--small" onclick={onClick}>
    {text}
  </button>
{/snippet}

{#snippet galleryItem(item: ChartGalleryExample, linked = false, replayable = false)}
  <ChartGalleryItem
    example={item.props}
    code={exampleCode(item)}
    codeOf={(props) => exampleCode({ ...item, props })}
    {linked}
    {replayable}
    moreHref={`#/chart-${item.props.type}`}
    moreLabel={`更多${pageOf(item.props.type).label}示例`}
  />
{/snippet}

{#snippet gallerySection(
  title: string,
  intro: string,
  items: ChartGalleryExample[],
  linked = false,
  replayable = false,
)}
  <section class="docs-chart-gallery" aria-label={title}>
    <header class="docs-chart-gallery__header">
      <h2>{title}</h2>
      <p>{intro}</p>
    </header>
    <div class="docs-chart-gallery__grid">
      {#each items as item, index (item.id)}
        {@render galleryItem(item, linked, replayable && index === 0)}
      {/each}
    </div>
  </section>
{/snippet}

<nav class="docs-chart-switcher" aria-label="图表类型切换">
  <button
    type="button"
    class="docs-chart-switcher__button"
    aria-current={selected === 'all' ? 'true' : undefined}
    onclick={() => select('all')}
  >
    全部
  </button>
  {#each CHART_PAGES as item (item.type)}
    <button
      type="button"
      class="docs-chart-switcher__button"
      title={`${item.englishLabel} ${item.label}`}
      aria-current={selected === item.type ? 'true' : undefined}
      onclick={() => select(item.type)}
    >
      {item.label}
    </button>
  {/each}
</nav>

{#if selected === 'all'}
  <div class="docs-chart-title">岛屿统计手账</div>
  <p class="docs-chart-note">
    19 种统计图形，共用岛屿配色、数据提示、图例筛选和键盘操作。以下均为演示数据。
  </p>

  {@render gallerySection(
    '图表样式精选',
    '从趋势、构成到分布与转化。每种图表另有 4 组样式示例，所有数据与地图均为虚构演示。',
    showcase,
    true,
  )}

  <p class="docs-demo__label">基础概览</p>
  <div class="docs-chart-overview">
    <Chart {...exampleProps('area')} title="一周到访趋势" smooth height={280} />
    <Chart {...exampleProps('ring')} title="岛屿分区占比" height={280} />
  </div>
  <Chart
    {...exampleProps('column')}
    title="每日活动参与"
    description="点击图例可单独查看一组数据"
    height={280}
  />
{:else if page && example}
  <div class="docs-chart-title">{page.label} · 海岛统计</div>
  <p class="docs-chart-note">
    以下为虚构演示数据。{selected === 'map'
      ? '地图为自绘岛屿分区，不代表真实行政区。'
      : page.desc}
  </p>

  {#if selected === 'mount'}
    <section class="docs-chart-gallery" aria-label="山峰弧度对照示例">
      <header class="docs-chart-gallery__header">
        <h2>新增示例：圆润山峰</h2>
        <p>同一组数据，对照尖顶与圆弧峰顶。圆润轮廓从山脚平滑过渡至峰顶，数值高度保持一致。</p>
      </header>
      <div class="docs-chart-gallery__grid">
        <Chart {...MOUNT_COMPARISON} title="默认尖顶" description="保留原有山峰轮廓。" />
        <Chart
          {...MOUNT_COMPARISON}
          smooth
          title="圆弧峰顶"
          description="平滑的坡面与圆润峰顶，适合柔和的海岛统计。"
        />
      </div>
      <div class="docs-chart-gallery__actions">
        <details class="docs-chart-gallery__code">
          <summary>查看圆润山峰配置</summary>
          <CodeBlock
            code={`import { Chart, type ChartProps } from '@animal-island/svelte';\n\nconst chartProps: ChartProps = ${JSON.stringify(MOUNT_COMPARISON, null, 4)};\n\n<Chart {...chartProps} smooth title="圆润山峰" />`}
          />
        </details>
      </div>
    </section>
  {/if}

  {#if selected === 'candle'}
    <section class="docs-chart-gallery" aria-label="行情示例">
      {@render galleryItem(candleMarketExample, false, true)}
    </section>
  {/if}

  {#if isReading}
    <section class="docs-chart-gallery" aria-label="读数切换示例">
      <ChartGalleryItem
        example={readingExample}
        code={exampleCode({ id: selected ?? 'gauge', props: readingExample })}
        codeOf={(props) => exampleCode({ id: selected ?? 'gauge', props })}
        replayable={readingAnimation !== false}
      >
        {#snippet children()}
          <div class="docs-chart-gallery__actions">
            {@render control(
              `切换至 ${readingLevels[readingNext]}%`,
              () => (readingStep = readingNext),
            )}
            <Select
              options={readingDurations}
              value={readingDuration}
              ariaLabel={`${readingTool}时长`}
              onChange={(value) => (readingDuration = value)}
            />
          </div>
        {/snippet}
      </ChartGalleryItem>
    </section>
  {/if}

  {@render gallerySection(
    '样式与场景',
    `${gallery.length} 种独立示例，比较配色、布局和数据表达；悬浮读数，点击图例筛选，展开配置即可复用。`,
    gallery,
    false,
    // 只有第一组带入场控制，且不让同一页出现两套：
    // candle 页已给行情大图，gauge / arcbar 页已给读数演示。
    selected !== 'candle' && selected !== 'gauge' && selected !== 'arcbar',
  )}

  <p class="docs-demo__label">基础示例与状态切换</p>
  <div class="docs-chart-controls">
    {@render control('切换数据', () => (alternate = !alternate))}
    {@render control(empty ? '恢复数据' : '查看空态', () => (empty = !empty))}
    {@render control(loading ? '结束加载' : '查看加载态', () => (loading = !loading))}
    {#if supportsStack || supportsSmooth}
      {@render control(
        supportsStack
          ? enhanced
            ? '切换分组'
            : '切换堆叠'
          : enhanced
            ? '切换直线'
            : '切换曲线',
        () => (enhanced = !enhanced),
      )}
    {/if}
  </div>

  <Chart
    {...example}
    series={empty ? [] : example.series}
    title={`岛屿${page.label}`}
    description={page.desc}
    stacked={supportsStack && enhanced}
    smooth={supportsSmooth && enhanced}
    {loading}
    height={320}
    onDatumClick={(event) =>
      (message = `${event.seriesName} / ${event.name}：${event.value}`)}
  />
  <p class="docs-chart-note" role="status">{message}</p>

  {#if showsEdge}
    <p class="docs-demo__label">边界示例：负值、零值与缺测</p>
    <Chart
      type={selected}
      title={EDGE_CASE.title}
      categories={[...EDGE_CASE.categories]}
      series={EDGE_CASE.series.map((item) => ({ ...item, data: [...item.data] }))}
      height={240}
    />
  {/if}

  <CodeBlock
    code={`import { Chart, type ChartProps } from '@animal-island/svelte';\n\nconst chartProps: ChartProps = ${JSON.stringify(
      { ...example, valueFormatter: undefined },
      null,
      4,
    )};\n\n<Chart {...chartProps} />`}
  />

  <section class="docs-chart-interaction" aria-label="新增图表交互示例">
    <div class="docs-chart-title">新增示例：悬浮对比与锁定读数</div>
    <p class="docs-chart-note">
      {INTERACTION_DETAILS[selected] ??
        '移入绘图区即可读取同分类的多个系列，无需精确碰到柱体或折线点。'}
    </p>
    <div class="docs-chart-controls">
      {#if axisType}
        <label class="docs-chart-toggle">
          同分类对比
          <Switch
            size="small"
            checked={shared}
            aria-label="同分类对比"
            onChange={(next) => (shared = next)}
          />
        </label>
      {/if}
      <label class="docs-chart-toggle">
        悬浮高亮
        <Switch
          size="small"
          checked={highlight}
          aria-label="悬浮高亮"
          onChange={(next) => (highlight = next)}
        />
      </label>
      <label class="docs-chart-toggle">
        点击锁定
        <Switch
          size="small"
          checked={selectable}
          aria-label="点击锁定"
          onChange={(next) => (selectable = next)}
        />
      </label>
      {#if (axisType && selected !== 'radar') || selected === 'scatter' || selected === 'bubble'}
        <label class="docs-chart-toggle">
          坐标辅助线
          <Switch
            size="small"
            checked={crosshair}
            aria-label="坐标辅助线"
            onChange={(next) => (crosshair = next)}
          />
        </label>
      {/if}
    </div>
    <Chart
      {...exampleProps(selected)}
      {highlight}
      {selectable}
      tooltip={{ trigger: shared ? 'axis' : 'item', crosshair }}
      title="交互细节体验"
      height={320}
      description="悬浮图例突出数据；点击图例筛选。聚焦图形后可用方向键逐项浏览。"
      onDatumClick={(point) =>
        (interactionMessage = `${point.seriesName} / ${point.name}：${point.value}`)}
    />
    <p class="docs-chart-note" role="status">
      最近点击：{interactionMessage}。Enter / 空格锁定，Esc 解除。
    </p>
    <CodeBlock
      code={`<Chart {...chartProps}\n    highlight={${highlight}}\n    selectable={${selectable}}\n    tooltip=${JSON.stringify({ trigger: shared ? 'axis' : 'item', crosshair })}\n/>`}
    />
  </section>
{/if}
