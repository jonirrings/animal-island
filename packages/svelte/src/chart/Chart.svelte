<script lang="ts">
  import {
    SUPPORTED_CHART_TYPES,
    chartDataRows,
    computeChartLayout,
    createChartEntry,
    fillTemplate,
    normalizeChartData,
    hourMinute,
    tooltipExtras,
    relatedMarks,
    CANDLE_FEATURES,
    candleProjection,
    type ChartCandleAnchor,
    type ChartCandleFeature,
    type ChartEntryController,
    type ChartEntryPhase,
    type ChartLayout,
    type ChartMarkLayout,
    type ChartOptions,
    type ChartShape,
  } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import { Button } from '../button/index.js';
  import { Switch } from '../switch/index.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import { type ChartContent, type ChartProps, type ChartTooltipOptions } from './types.js';

  const MIN_HEIGHT = 180;
  const DEFAULT_HEIGHT = 300;
  const DEFAULT_ENTRY_DURATION = 800;
  /** 读数更新时长：参考站 gaugeNeedleAnimation / arcbarAnimation 的默认值。 */
  const DEFAULT_UPDATE_DURATION = 350;

  /** 非负有限数才算有效时长；NaN / 负数 / 非数字当作没写。 */
  function validDuration(value: number | undefined): number | undefined {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
  }

  const defaultFormat = (value: number): string => String(value);

  let {
    type = 'column',
    series,
    categories,
    regions,
    title,
    description,
    height = DEFAULT_HEIGHT,
    width: widthProp,
    colors,
    legend = true,
    tooltip = true,
    highlight = true,
    selectable = true,
    stacked = false,
    smooth = false,
    showAxes = true,
    showLabels = false,
    min,
    max,
    valueFormatter,
    xFormatter,
    loading = false,
    emptyText,
    messages,
    ariaLabel,
    className,
    class: klass,
    style,
    onDatumClick,
    animated = true,
    entryDuration,
    candleFeatures,
    defaultCandleFeatures,
    onCandleFeaturesChange,
    arcbarAnimation,
    gaugeNeedleAnimation,
    ...rest
  }: ChartProps = $props();

  const locale = useLocale();
  const text = $derived(scopedMessages('chart', messages, locale));

  let plotEl = $state<HTMLDivElement | null>(null);
  let measured = $state(0);
  let hiddenKeys = $state<string[]>([]);
  let activeKey = $state<string | null>(null);
  let selectedKey = $state<string | null>(null);
  let entryPhase = $state<ChartEntryPhase>('idle');

  // ---- K 线工具 ----
  // 传了 `candleFeatures` 就是受控：用户操作只发回调，状态由调用方维护。
  // 只取初值：`defaultCandleFeatures` 后续变化不应该覆盖用户已经点过的选择
  // （与原生非受控输入一致）。
  // svelte-ignore state_referenced_locally
  let localCandleFeatures = $state<'advanced' | readonly ChartCandleFeature[]>(
    defaultCandleFeatures ?? [],
  );
  const requestedFeatures = $derived(candleFeatures ?? localCandleFeatures);
  const visibleCandleFeatures = $derived<readonly ChartCandleFeature[]>(
    type !== 'candle'
      ? []
      : requestedFeatures === 'advanced'
        ? CANDLE_FEATURES
        : requestedFeatures,
  );

  function changeCandleFeatures(next: ChartCandleFeature[]): void {
    if (candleFeatures === undefined) localCandleFeatures = next;
    onCandleFeaturesChange?.(next);
  }

  function toggleFeature(feature: ChartCandleFeature): void {
    const current = visibleCandleFeatures;
    changeCandleFeatures(
      current.includes(feature)
        ? current.filter((item) => item !== feature)
        : // 固定顺序：切换顺序不同不该让按钮换位置
          CANDLE_FEATURES.filter((item) => item === feature || current.includes(item)),
    );
  }

  // 划线状态：点两次画一条，Escape 取消。
  let drawing = $state(false);
  let pendingAnchor = $state<ChartCandleAnchor | null>(null);
  let trendLines = $state<ReadonlyArray<readonly [ChartCandleAnchor, ChartCandleAnchor]>>([]);

  const drawingOn = $derived(visibleCandleFeatures.includes('drawing'));
  const candlesOn = $derived(type === 'candle');

  function onSurfaceClick(event: MouseEvent): void {
    const surface = event.currentTarget as SVGRectElement;
    const rect = surface.getBoundingClientRect();
    const proj = projection;
    if (!proj || !rect.width) return;
    const anchor = proj.anchorAt(event.clientX, event.clientY, rect);
    if (!pendingAnchor) {
      pendingAnchor = anchor;
      return;
    }
    const from = proj.project(pendingAnchor);
    const to = proj.project(anchor);
    if (from && to && (from.x !== to.x || anchor.price !== pendingAnchor.price)) {
      trendLines = [...trendLines, [pendingAnchor, anchor] as const];
    }
    pendingAnchor = null;
  }
  let entryController: ChartEntryController | null = null;

  /** 指示器动画：只有 gauge / arcbar 认自己的开关，其余类型恒为 true。 */
  const indicatorAnimation = $derived(
    type === 'gauge' ? gaugeNeedleAnimation : type === 'arcbar' ? arcbarAnimation : true,
  );
  const motionEnabled = $derived(animated && indicatorAnimation !== false);
  const indicatorDuration = $derived(
    typeof indicatorAnimation === 'object'
      ? validDuration(indicatorAnimation.duration)
      : undefined,
  );

  /** 进场时长：`animated={false}` 或指示器动画关闭都不播；优先级同参考站。 */
  const entryMs = $derived(
    motionEnabled
      ? (validDuration(entryDuration) ?? indicatorDuration ?? DEFAULT_ENTRY_DURATION)
      : 0,
  );

  /** 读数更新时长：显式配置就照用，否则 350；关闭动画时归零 → 读数瞬时切换。 */
  const updateMs = $derived(motionEnabled ? (indicatorDuration ?? DEFAULT_UPDATE_DURATION) : 0);

  /** svg 上的入场与读数变量：两者都只在需要时才写。 */
  const svgStyle = $derived(
    [
      entryMs > 0 ? `--chart-entry-duration: ${entryMs}ms` : '',
      type === 'gauge' || type === 'arcbar'
        ? `--animal-chart-indicator-duration: ${updateMs}ms`
        : '',
    ]
      .filter(Boolean)
      .join('; ') || undefined,
  );

  // 相位机：入场时长变化时重建（换了时长就该重新走一轮）。
  $effect(() => {
    const duration = entryMs;
    const controller = createChartEntry({
      duration,
      onChange: (phase) => {
        entryPhase = phase;
      },
    });
    entryController = controller;
    return () => {
      controller.dispose();
      if (entryController === controller) entryController = null;
    };
  });

  // 实测容器宽度。jsdom 与 SSR 没有 ResizeObserver，回退到 getBoundingClientRect。
  $effect(() => {
    const element = plotEl;
    if (!element) return;

    const read = (): void => {
      measured = Math.max(0, Math.round(element.getBoundingClientRect().width));
    };

    read();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  });

  const width = $derived(widthProp ?? measured);
  const chartHeight = $derived(Math.max(MIN_HEIGHT, height));

  // 扫过遮罩的 id 必须每张图唯一：同页多张饼图共用一个 id 会互相抢 mask。
  // `$props.id()` 只能直接作为变量声明初始化器，不能套在模板字符串里。
  const uid = $props.id();
  const sweepId = `animal-chart-sweep-${uid}`;
  const format = $derived(valueFormatter ?? defaultFormat);
  const supported = $derived(SUPPORTED_CHART_TYPES.includes(type));

  /** 布局与明细共用的输入。抽出来是为了两处不会各拼一份而逐渐漂移。 */
  const options = $derived<ChartOptions>({
    type,
    series,
    categories,
    regions,
    colors,
    stacked,
    smooth,
    showAxes,
    showLabels,
    min,
    max,
    xFormat: xFormatter,
    candleFeatures: visibleCandleFeatures,
  });

  /**
   * 饼图的图例项是数据项，而 core 的 `hidden` 只处理系列下标。
   * 这里把被隐藏的项换成 null 占位：它从扇区与合计里消失，其余项的下标不变。
   */
  const layout = $derived.by((): ChartLayout | null => {
    if (!supported || width <= 0) return null;
    return computeChartLayout({
      options,
      width,
      height: chartHeight,
      format,
      hidden: hiddenKeys,
    });
  });

  /**
   * 数据明细的行。
   *
   * 基于全量数据而不是 `layout.marks`：被图例隐藏的系列仍然要能在明细里查到，
   * 否则用户关了一个图例就再也看不到那组数字了。
   */
  const dataRows = $derived(
    supported ? chartDataRows(normalizeChartData(options), type, format) : [],
  );

  /** 明细表的 caption：优先用无障碍名，其次标题，最后回退到默认文案。 */
  const captionText = $derived(
    fillTemplate(text.dataCaption, {
      label: ariaLabel ?? (typeof title === 'string' ? title : text.ariaLabel),
    }),
  );

  const marks = $derived(layout?.marks ?? []);

  // 划线的投影与 core 一致（价格区用 priceBottom）。
  const projection = $derived(
    layout && candlesOn ? candleProjection(layout, marks.map((mark) => mark.point.name)) : null,
  );
  const empty = $derived(marks.length === 0);

  // 首次画出 SVG 之后才开始观测。
  // 放在 `layout` 声明之后：自顶向下读，避免在依赖还处于 TDZ 时就注册。
  //
  // 只依赖「有没有 SVG」这个布尔，不依赖 layout 本身：`$effect` 在 layout
  // 每次重算时都会重跑，而数据更新会重算 layout —— 那会把相位机重置回
  // pending，入场动画跟着重播（弧先缩回 0 再长）。
  const hasSvg = $derived(layout !== null);
  $effect(() => {
    const ready = hasSvg;
    const element = plotEl;
    if (!ready || !element) return;
    entryController?.observe(element);
  });

  // 入场途中读数变化：立刻结束入场，让 done 态的读数过渡接管。
  // 参考站在 `ChartCanvas` 里做同一件事；不这样的话指针会先走完入场再跳一次。
  let previousReading = '';
  $effect(() => {
    const reading = layout ? layout.marks.map((mark) => mark.point.value).join(',') : '';
    if (reading !== previousReading && entryPhase === 'running') entryController?.finish();
    previousReading = reading;
  });

  /** 当前要展示的图形：锁定的优先于悬停的。 */
  const activeMark = $derived(
    marks.find((mark) => mark.key === selectedKey) ??
      marks.find((mark) => mark.key === activeKey) ??
      undefined,
  );

  const relatedKeys = $derived.by((): Set<string> => {
    if (!activeMark || !layout) return new Set<string>();
    const trigger = typeof tooltip === 'object' ? (tooltip.trigger ?? 'axis') : 'axis';
    if (trigger === 'item' || type === 'pie') return new Set([activeMark.key]);
    return new Set(relatedMarks(layout.marks, activeMark).map((mark) => mark.key));
  });

  const tipEnabled = $derived(tooltip !== false);
  const tipOptions = $derived.by((): ChartTooltipOptions =>
    typeof tooltip === 'object' ? tooltip : {},
  );

  const tipItems = $derived.by((): ChartMarkLayout[] => {
    if (!activeMark) return [];
    return relatedKeys.size > 0 && type !== 'pie'
      ? marks.filter((mark) => relatedKeys.has(mark.key))
      : [activeMark];
  });

  // 时序图的标题是时间点，与横轴刻度用同一个格式化。
  const tipTitle = $derived.by(() => {
    const active = activeMark;
    if (!active) return '';
    if (type === 'time') return (xFormatter ?? hourMinute)(active.point.x);
    return active.point.name;
  });

  // 占比与漏斗转化率由 core 统一计算。
  const tipExtras = $derived(tooltipExtras(type, marks, tipItems));

  const showEmpty = $derived(
    !loading && (!supported || empty || hiddenKeys.length === layout?.legend.length),
  );

  const rootClass = $derived(cx('animal-chart', `animal-chart--${type}`, className, klass));
  const headingLabel = $derived(
    ariaLabel ?? (typeof title === 'string' ? title : text.ariaLabel),
  );
  const plotStyle = $derived(`min-height: ${chartHeight}px;`);

  function toggleLegend(key: string): void {
    hiddenKeys = hiddenKeys.includes(key)
      ? hiddenKeys.filter((item) => item !== key)
      : [...hiddenKeys, key];
  }

  function activate(mark: ChartMarkLayout): void {
    activeKey = mark.key;
  }

  function deactivate(mark: ChartMarkLayout): void {
    if (activeKey === mark.key) activeKey = null;
  }

  function select(mark: ChartMarkLayout): void {
    if (!selectable) return;
    selectedKey = selectedKey === mark.key ? null : mark.key;
    activeKey = mark.key;
    onDatumClick?.({
      type,
      seriesIndex: mark.point.seriesIndex,
      dataIndex: mark.point.dataIndex,
      seriesName: mark.point.seriesName,
      name: mark.point.name,
      value: mark.point.value,
    });
  }

  // 键盘导航：按 DOM 顺序在图形之间移动，两端不循环。
  function handleKeyDown(event: KeyboardEvent): void {
    const nodes = Array.from(plotEl?.querySelectorAll<SVGElement>('[data-mark]') ?? []);
    if (nodes.length === 0) return;

    const index = nodes.findIndex((node) => node === document.activeElement);

    const focusAt = (next: number): void => {
      const target = nodes[Math.max(0, Math.min(nodes.length - 1, next))];
      target?.focus();
    };

    switch (event.key) {
      case 'ArrowRight':
      case 'ArrowDown':
        event.preventDefault();
        focusAt(index + 1);
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        event.preventDefault();
        focusAt(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        focusAt(0);
        break;
      case 'End':
        event.preventDefault();
        focusAt(nodes.length - 1);
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (index >= 0) {
          const mark = marks.find((item) => item.key === nodes[index].dataset['key']);
          if (mark) select(mark);
        }
        break;
      case 'Escape':
        event.preventDefault();
        selectedKey = null;
        activeKey = null;
        break;
      default:
        break;
    }
  }

  /**
   * 指针的角度只走 CSS transform：几何固定在 0°，读数更新才有过渡。
   * 写进 `d` 的话 `d` 无法被 CSS 过渡，指针会在新旧读数间瞬跳。
   */
  function needleStyle(shape: ChartShape): string | undefined {
    if (shape.kind !== 'path' || shape.rotate === undefined) return undefined;
    return (
      `--animal-chart-needle-angle: ${shape.rotate}deg; ` +
      `--animal-chart-needle-origin: ${shape.originX ?? 0}px ${shape.originY ?? 0}px`
    );
  }

  /** 形状的语义角色：只有部分形状带 role，颜色交给样式层。 */
  function roleOf(shape: ChartShape): string | undefined {
    return 'role' in shape && shape.role ? shape.role : undefined;
  }

  /** 把 core 给的入场描述写成自定义属性（延迟比例、缩放原点）。 */
  function entryStyle(mark: ChartMarkLayout): string | undefined {
    if (!mark.entry) return undefined;
    const parts = [`--chart-entry-delay-ratio: ${mark.entry.delayRatio}`];
    if (layout?.entry?.sweepCenter) parts.push(`mask: url(#${sweepId})`);
    if (mark.entry.originX !== undefined && mark.entry.originY !== undefined) {
      parts.push(`--chart-entry-origin: ${mark.entry.originX}px ${mark.entry.originY}px`);
    }
    if (mark.entry.startAngle !== undefined) {
      parts.push(`--chart-entry-start-angle: ${mark.entry.startAngle}deg`);
    }
    // 仪表盘从零刻度入场：起始已显出的一段弧，比例按该弧段归一。
    if (mark.entry.arcStart !== undefined && mark.entry.arcStart > 0) {
      parts.push(`--chart-entry-arc-start: ${mark.entry.arcStart}`);
      parts.push('--chart-entry-arc-visibility: visible');
    }
    return parts.join('; ');
  }

  /** 数值的无障碍描述：系列名、分类名、数值。 */
  function markLabel(mark: ChartMarkLayout): string {
    return `${mark.point.seriesName} ${mark.point.name} ${format(mark.point.value)}`;
  }

  /** 层（折线 / 面积整条路径）在联动时的整体透明度。 */
  function layerOpacity(layer: { seriesIndex: number }): number {
    if (!activeMark || !highlight || relatedKeys.size === 0) return 1;
    const keeps = marks.some(
      (mark) => mark.key === activeMark.key && mark.point.seriesIndex === layer.seriesIndex,
    );
    return keeps ? 1 : 0.24;
  }

  function isMuted(mark: ChartMarkLayout): boolean {
    return highlight && activeMark !== undefined && !relatedKeys.has(mark.key);
  }
</script>

{#snippet content(value: ChartContent)}
  {#if typeof value === 'function'}
    {@render value()}
  {:else if value !== null && value !== undefined}
    {value}
  {/if}
{/snippet}

{#snippet shapeNode(shape: ChartShape)}
  {#if shape.kind === 'rect'}
    <rect
      x={shape.x}
      y={shape.y}
      width={shape.width}
      height={shape.height}
      rx={shape.rx}
      fill={shape.fill}
      fill-opacity={shape.fillOpacity}
    />
  {:else if shape.kind === 'circle'}
    <circle
      cx={shape.cx}
      cy={shape.cy}
      r={shape.r}
      fill={shape.fill}
      fill-opacity={shape.fillOpacity}
      stroke={shape.stroke}
      stroke-width={shape.strokeWidth}
    />
  {:else if shape.kind === 'polygon'}
    <polygon
      points={shape.points}
      fill={shape.fill}
      fill-opacity={shape.fillOpacity}
      stroke={shape.stroke}
      stroke-width={shape.strokeWidth}
      data-role={roleOf(shape)}
    />
  {:else if shape.kind === 'text'}
    <text
      x={shape.x}
      y={shape.y}
      text-anchor={shape.anchor ?? 'middle'}
      dominant-baseline={shape.baseline}
      fill={shape.fill}
      font-size={shape.fontSize}
      font-weight={shape.fontWeight}
      data-role={shape.role}
    >{shape.text}</text>
  {:else}
    <path
      d={shape.d}
      fill={shape.fill}
      fill-opacity={shape.fillOpacity}
      stroke={shape.stroke}
      stroke-width={shape.strokeWidth}
      stroke-dasharray={shape.dash}
      stroke-dashoffset={shape.dashOffset}
      visibility={shape.hidden ? 'hidden' : undefined}
      style={needleStyle(shape)}
      stroke-linecap={shape.stroke ? 'round' : undefined}
      stroke-linejoin={shape.stroke ? 'round' : undefined}
      pathLength={roleOf(shape) === 'progress' ? 1 : undefined}
      data-role={roleOf(shape)}
    />
  {/if}
{/snippet}

{#snippet headerBlock()}
  <div class="animal-chart__header" data-part="header">
    {#if title !== undefined}
      <div class="animal-chart__title" data-part="title">{@render content(title)}</div>
    {/if}
    {#if description !== undefined}
      <div class="animal-chart__description" data-part="description">
        {@render content(description)}
      </div>
    {/if}
  </div>
{/snippet}

{#if !supported}
  <!-- 未移植的类型不画任何图形，但仍保留标题与说明，避免整块消失。 -->
  <div
    {...rest}
    class={rootClass}
    style={style}
    data-empty=""
    role="figure"
    aria-label={headingLabel}
  >
    {#if title !== undefined || description !== undefined}
      {@render headerBlock()}
    {/if}
    <div class="animal-chart__plot" data-part="plot" style={plotStyle}>
      <div class="animal-chart__empty" data-part="empty">
        {#if !loading}
          {fillTemplate(text.unsupported, { type })}
        {/if}
      </div>
    </div>
  </div>
{:else}
  <div
    {...rest}
    class={rootClass}
    style={style}
    data-loading={loading ? '' : undefined}
    data-empty={showEmpty ? '' : undefined}
    role="figure"
    aria-label={headingLabel}
  >
    {#if title !== undefined || description !== undefined}
      {@render headerBlock()}
    {/if}

    <!-- K 线工具条 -->
    {#if candlesOn}
      <div
        class="animal-chart__candle-toolbar"
        data-part="candle-toolbar"
        role="group"
        aria-label="K 线工具"
      >
        <label class="animal-chart__candle-advanced">
          高级模式
          <Switch
            size="small"
            ariaLabel="高级模式"
            checked={visibleCandleFeatures.length === CANDLE_FEATURES.length}
            onChange={(checked) => changeCandleFeatures(checked ? [...CANDLE_FEATURES] : [])}
          />
        </label>
        <div class="animal-chart__candle-features">
          {#each CANDLE_FEATURES as feature (feature)}
            <Button
              size="small"
              class="animal-chart__candle-feature"
              aria-pressed={visibleCandleFeatures.includes(feature)}
              data-feature={feature}
              onclick={() => toggleFeature(feature)}
            >
              {feature === 'volume' ? '成交量' : feature === 'movingAverage' ? 'MA5 均线' : '划线'}
            </Button>
          {/each}
        </div>
        {#if drawingOn}
          <!-- Button 不透传 data-*，选择器挂在外层这层 -->
          <span data-part="drawing-toggle">
            <Button
              size="small"
              aria-pressed={drawing}
              onclick={() => {
                drawing = !drawing;
                pendingAnchor = null;
              }}
            >
              {drawing ? '结束划线' : '开始划线'}
            </Button>
          </span>
          {#if trendLines.length > 0}
            <span data-part="drawing-undo">
              <Button size="small" onclick={() => (trendLines = trendLines.slice(0, -1))}>
                撤销划线
              </Button>
            </span>
          {/if}
        {/if}
      </div>
    {/if}

    <div
      bind:this={plotEl}
      class="animal-chart__plot"
      data-part="plot"
      data-horizontal={type === 'bar' ? '' : undefined}
      style={plotStyle}
    >
      {#if layout}
        <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
        <svg
          class="animal-chart__svg"
          data-part="svg"
          data-entry-phase={entryPhase === 'idle' ? undefined : entryPhase}
          data-entry-sweep={layout.entry?.sweep ? '' : undefined}
          data-entry-indicator={layout.entry?.indicator}
          style={svgStyle}
          width={width}
          height={chartHeight}
          viewBox={`0 0 ${width} ${chartHeight}`}
          role="group"
          aria-label={ariaLabel ?? text.ariaLabel}
          onkeydown={handleKeyDown}
          onpointerdown={() => entryController?.finish()}
          onfocusin={() => entryController?.finish()}
          onpointerleave={() => {
            activeKey = null;
          }}
        >
          <!-- 扇区扫过遮罩：粗到填满画布的圆，靠 stroke-dashoffset 沿圆周增长。
               用 SVG mask 而不是 CSS 遮罩，中心合计与坐标层就不会被一起扫掉。 -->
          {#if layout.entry?.sweepCenter}
            <defs>
              <mask
                id={sweepId}
                maskUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={width}
                height={chartHeight}
              >
                <circle
                  class="animal-chart__sweep"
                  cx={layout.entry.sweepCenter.cx}
                  cy={layout.entry.sweepCenter.cy}
                  r={layout.entry.sweepCenter.radius}
                  transform={`rotate(-90 ${layout.entry.sweepCenter.cx} ${layout.entry.sweepCenter.cy})`}
                  fill="none"
                  stroke="#fff"
                  stroke-width={2 * layout.entry.sweepCenter.radius}
                  pathLength="1"
                  stroke-dasharray="1 2"
                />
              </mask>
            </defs>
          {/if}

          <!-- 装饰层：网格、零线、雷达环、中心合计、仪表轨道、地图的无数据区域。
               颜色由样式层按 data-role 决定，core 只给几何。 -->
          {#if layout.background.length > 0}
            <g class="animal-chart__background" data-part="background" aria-hidden="true">
              {#each layout.background as shape, index (index)}
                {@render shapeNode(shape)}
              {/each}
            </g>
          {/if}

          {#if layout.ticks.length > 0 || layout.categories.length > 0}
            <g data-part="axis-label" aria-hidden="true">
              {#each layout.ticks as tick, index (index)}
                <text
                  class="animal-chart__axis-label"
                  x={tick.textX}
                  y={tick.textY}
                  text-anchor={tick.anchor}
                >
                  {tick.text}
                </text>
              {/each}
              {#each layout.categories as label, index (index)}
                <text
                  class="animal-chart__axis-label"
                  x={label.x}
                  y={label.y}
                  text-anchor={label.anchor}
                >
                  {label.text}
                </text>
              {/each}
            </g>
          {/if}

          <!-- 折线族整组从左往右擦出：包住路径、十字准线与图形，
               不含背景与轴标签（那两层是静态参照物）。 -->
          <g data-entry-wipe={layout.entry?.wipe ? '' : undefined}>
          <!-- 折线 / 面积的整条路径：不参与命中，随联动淡化 -->
          {#each layout.layers as layer (layer.seriesIndex)}
            <g
              aria-hidden="true"
              data-entry={layer.entry?.kind}
              data-entry-box={layer.entry?.box === 'view' ? 'view' : undefined}
              style={layer.entry ? `--chart-entry-delay-ratio: ${layer.entry.delayRatio}` : undefined}
              opacity={layerOpacity(layer)}
            >
              {#each layer.shapes as shape, index (index)}
                {@render shapeNode(shape)}
              {/each}
            </g>
          {/each}
          <!-- 十字准线：分类图在活动列上画一条竖线，饼图没有「列」 -->
          {#if tipEnabled && tipOptions.crosshair !== false && activeMark && type !== 'pie'}
            <line
              class="animal-chart__crosshair"
              data-part="crosshair"
              aria-hidden="true"
              x1={activeMark.axisPosition}
              y1={layout.plot.top}
              x2={activeMark.axisPosition}
              y2={layout.plot.bottom}
            />
          {/if}

          <!-- 数据图形 -->
          {#each marks as mark (mark.key)}
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <g
              data-mark=""
              data-key={mark.key}
              data-entry={mark.entry?.kind}
              data-entry-box={mark.entry?.box === 'view' ? 'view' : undefined}
              style={entryStyle(mark)}
              data-active={mark.key === activeKey || mark.key === selectedKey ? '' : undefined}
              data-selected={mark.key === selectedKey ? '' : undefined}
              data-muted={isMuted(mark) ? '' : undefined}
              role="img"
              tabindex="0"
              aria-label={markLabel(mark)}
              onpointerenter={() => activate(mark)}
              onpointerleave={() => deactivate(mark)}
              onfocus={() => activate(mark)}
              onblur={() => deactivate(mark)}
              onclick={() => select(mark)}
            >
              {@render shapeNode(mark.shape)}
              {#each mark.extra ?? [] as shape, index (index)}
                {@render shapeNode(shape)}
              {/each}
              {#if mark.label}
                <text
                  class="animal-chart__value-label"
                  data-part="value-label"
                  x={mark.label.x}
                  y={mark.label.y}
                  text-anchor={mark.label.anchor ?? 'middle'}
                  aria-hidden="true"
                >
                  {mark.label.text}
                </text>
              {/if}
            </g>
          {/each}
          </g>

          <!-- 手绘趋势线：最上层 -->
          {#if projection}
            {#each trendLines as line, index (index)}
              {@const from = projection.project(line[0])}
              {@const to = projection.project(line[1])}
              {#if from && to}
                <line
                  class="animal-chart__trend-line"
                  data-part="trend-line"
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                />
              {/if}
            {/each}
          {/if}

          <!-- 划线面：透明矩形，坐标直接用用户坐标系 -->
          {#if drawingOn && drawing && layout}
            <!-- role=application 让它成为可聚焦的交互面，这是刻意的 -->
            <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <rect
              class="animal-chart__drawing-surface"
              data-part="drawing-surface"
              x={layout.plot.left}
              y={layout.plot.top}
              width={Math.max(0, layout.plot.right - layout.plot.left)}
              height={Math.max(0, layout.plot.bottom - layout.plot.top)}
              fill="transparent"
              tabindex="0"
              role="application"
              aria-label="划线区域：点击两次画一条趋势线，按 Escape 取消"
              onclick={onSurfaceClick}
              onkeydown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation();
                  pendingAnchor = null;
                }
              }}
            />
          {/if}
        </svg>
      {/if}

      <!-- 提示 -->
      {#if tipEnabled && activeMark}
        <div
          class="animal-chart__tooltip"
          data-part="tooltip"
          role="status"
          style={`left: ${activeMark.x}px; top: ${activeMark.y - 10}px;`}
        >
          <div class="animal-chart__tooltip-title" data-part="tooltip-title">{tipTitle}</div>
          {#each tipItems as item, index (item.key)}
            <div class="animal-chart__tooltip-item" data-part="tooltip-item"><span
                class="animal-chart__swatch"
                data-part="swatch"
                style={`background: ${item.point.color}`}
                aria-hidden="true"
              ></span>{#if type !== 'pie'}<span>{item.point.seriesName}</span>{/if}<span
                class="animal-chart__tooltip-value"
                data-part="tooltip-value"
              >{format(item.point.value)}{#if tipOptions.showPercentage !== false && tipExtras[index]?.percentage !== undefined}<small
                    data-part="tooltip-percentage"
                  >{type === 'funnel' ? '较首阶段' : '占比'} {format(tipExtras[index]!.percentage!)}%</small>{/if}{#if tipOptions.showPercentage !== false && tipExtras[index]?.conversion !== undefined}<small
                    data-part="tooltip-conversion"
                  >较上阶段 {format(tipExtras[index]!.conversion!)}%</small>{/if}</span></div>
          {/each}
        </div>
      {/if}

      {#if showEmpty}
        <div class="animal-chart__empty" data-part="empty">
          {#if emptyText !== undefined && emptyText !== null}
            {@render content(emptyText)}
          {:else}
            {text.empty}
          {/if}
        </div>
      {/if}

      {#if loading}
        <div class="animal-chart__loading" data-part="loading">{text.loading}</div>
      {/if}
    </div>

    {#if legend && layout && layout.legend.length > 0}
      <ul class="animal-chart__legend" data-part="legend" aria-label={text.legend}>
        {#each layout.legend as entry (entry.key)}
          {@const isHidden = hiddenKeys.includes(entry.key)}
          <li>
            <button
              type="button"
              class="animal-chart__legend-item"
              data-part="legend-item"
              data-hidden={isHidden ? '' : undefined}
              aria-pressed={!isHidden}
              onclick={() => toggleLegend(entry.key)}
            ><span
                class="animal-chart__swatch"
                data-part="swatch"
                style={`background: ${entry.color}`}
                aria-hidden="true"
              ></span>{entry.name}</button>
          </li>
        {/each}
      </ul>
    {/if}

    <!-- 数据明细。只放在 root 的最末尾：它是补充材料，不该挡在图与图例之间。 -->
    {#if !loading && dataRows.length > 0}
      <details class="animal-chart__data" data-part="data">
        <summary>{text.data}（{dataRows.length}）</summary>
        <div class="animal-chart__data-scroll">
          <table class="animal-chart__data-table" data-part="data-table">
            <caption>{captionText}</caption>
            <thead>
              <tr>
                <th scope="col">{text.dataSeries}</th>
                <th scope="col">{text.dataItem}</th>
                <th scope="col">{text.dataValue}</th>
              </tr>
            </thead>
            <tbody>
              {#each dataRows as row (row.key)}
                <tr>
                  <td>{row.series}</td>
                  <td>{row.name}</td>
                  <td>{row.value}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      </details>
    {/if}
  </div>
{/if}
