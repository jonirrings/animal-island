<script lang="ts">
  import {
    SUPPORTED_CHART_TYPES,
    computeChartLayout,
    fillTemplate,
    percentOf,
    relatedMarks,
    type ChartLayout,
    type ChartMarkLayout,
    type ChartShape,
  } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import { type ChartContent, type ChartProps, type ChartTooltipOptions } from './types.js';

  const MIN_HEIGHT = 180;
  const DEFAULT_HEIGHT = 300;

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
    loading = false,
    emptyText,
    messages,
    ariaLabel,
    className,
    class: klass,
    style,
    onDatumClick,
    ...rest
  }: ChartProps = $props();

  const locale = useLocale();
  const text = $derived(scopedMessages('chart', messages, locale));

  let plotEl = $state<HTMLDivElement | null>(null);
  let measured = $state(0);
  let hiddenKeys = $state<string[]>([]);
  let activeKey = $state<string | null>(null);
  let selectedKey = $state<string | null>(null);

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
  const format = $derived(valueFormatter ?? defaultFormat);
  const supported = $derived(SUPPORTED_CHART_TYPES.includes(type));

  /**
   * 饼图的图例项是数据项，而 core 的 `hidden` 只处理系列下标。
   * 这里把被隐藏的项换成 null 占位：它从扇区与合计里消失，其余项的下标不变。
   */
  const layout = $derived.by((): ChartLayout | null => {
    if (!supported || width <= 0) return null;
    return computeChartLayout({
      options: {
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
      },
      width,
      height: chartHeight,
      format,
      hidden: hiddenKeys,
    });
  });

  const marks = $derived(layout?.marks ?? []);
  const empty = $derived(marks.length === 0);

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

  const pieTotal = $derived(marks.reduce((sum, mark) => sum + Math.max(0, mark.point.value), 0));
  const tipTitle = $derived(activeMark?.point.name ?? '');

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

  /** 形状的语义角色：只有部分形状带 role，颜色交给样式层。 */
  function roleOf(shape: ChartShape): string | undefined {
    return 'role' in shape && shape.role ? shape.role : undefined;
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
      dominant-baseline="central"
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
      stroke-linecap={shape.stroke ? 'round' : undefined}
      stroke-linejoin={shape.stroke ? 'round' : undefined}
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
          width={width}
          height={chartHeight}
          viewBox={`0 0 ${width} ${chartHeight}`}
          role="group"
          aria-label={ariaLabel ?? text.ariaLabel}
          onkeydown={handleKeyDown}
          onpointerleave={() => {
            activeKey = null;
          }}
        >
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

          <!-- 折线 / 面积的整条路径：不参与命中，随联动淡化 -->
          {#each layout.layers as layer (layer.seriesIndex)}
            <g aria-hidden="true" opacity={layerOpacity(layer)}>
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
                  text-anchor="middle"
                  aria-hidden="true"
                >
                  {mark.label.text}
                </text>
              {/if}
            </g>
          {/each}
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
          {#each tipItems as item (item.key)}
            <div class="animal-chart__tooltip-item" data-part="tooltip-item"><span
                class="animal-chart__swatch"
                data-part="swatch"
                style={`background: ${item.point.color}`}
                aria-hidden="true"
              ></span>{#if type !== 'pie'}<span>{item.point.seriesName}</span>{/if}<span
                class="animal-chart__tooltip-value"
                data-part="tooltip-value"
              >{format(item.point.value)}{type === 'pie'
                  ? ` · ${percentOf(item.point.value, pieTotal)}%`
                  : ''}</span></div>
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
  </div>
{/if}
