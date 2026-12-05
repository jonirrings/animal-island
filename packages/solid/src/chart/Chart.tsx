import {
  computeChartLayout,
  fillTemplate,
  percentOf,
  relatedMarks,
  type ChartLayout,
  type ChartMarkLayout,
  type ChartShape,
} from '@animal-island/core';
import { For, Show, createMemo, createSignal, onSettled } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';
import {
  SUPPORTED_CHART_TYPES,
  type ChartProps,
  type ChartTooltipOptions,
  type ChartType,
} from './types.js';

const MIN_HEIGHT = 180;
const DEFAULT_HEIGHT = 300;

const defaultFormat = (value: number): string => String(value);

/** 把一个形状描述渲染成 SVG 节点。装饰形状带 `data-role`，颜色交给样式层。 */
function renderShape(shape: ChartShape): JSX.Element {
  const role = 'role' in shape && shape.role ? shape.role : undefined;

  if (shape.kind === 'rect') {
    return (
      <rect
        x={shape.x}
        y={shape.y}
        width={shape.width}
        height={shape.height}
        rx={shape.rx}
        fill={shape.fill}
      />
    );
  }

  if (shape.kind === 'circle') {
    return (
      <circle
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        fill={shape.fill}
        fill-opacity={shape.fillOpacity}
        stroke={shape.stroke}
        stroke-width={shape.strokeWidth}
      />
    );
  }

  if (shape.kind === 'polygon') {
    return (
      <polygon
        points={shape.points}
        fill={shape.fill}
        fill-opacity={shape.fillOpacity}
        stroke={shape.stroke}
        stroke-width={shape.strokeWidth}
        data-role={role}
      />
    );
  }

  if (shape.kind === 'text') {
    return (
      <text
        x={shape.x}
        y={shape.y}
        text-anchor={shape.anchor ?? 'middle'}
        dominant-baseline="central"
        fill={shape.fill}
        font-size={shape.fontSize === undefined ? undefined : String(shape.fontSize)}
        font-weight={shape.fontWeight}
        data-role={role}
      >
        {shape.text}
      </text>
    );
  }

  return (
    <path
      d={shape.d}
      fill={shape.fill}
      fill-opacity={shape.fillOpacity}
      stroke={shape.stroke}
      stroke-width={shape.strokeWidth}
      stroke-dasharray={shape.dash}
      stroke-linecap={shape.stroke ? 'round' : undefined}
      stroke-linejoin={shape.stroke ? 'round' : undefined}
      data-role={role}
    />
  );
}

/** 数值的无障碍描述：系列名、分类名、数值。 */
function markLabel(mark: ChartMarkLayout, format: (value: number) => string): string {
  return `${mark.point.seriesName} ${mark.point.name} ${format(mark.point.value)}`;
}

/**
 * Chart —— L2（tools/contracts/contracts/chart.ts）。
 *
 * 几何全部来自 `@animal-island/core` 的 `computeChartLayout`：这里只做三件事 ——
 * 量宽度、管交互状态、把形状描述映射成 SVG。
 *
 * 宽度为什么必须实测：SVG 里的坐标是像素，而卡片宽度是 CSS 决定的百分比。
 * `width` prop 是给 SSR 首帧与测试的逃生口，常规用法不传。
 */
export function Chart(props: ChartProps): JSX.Element {
  const text = useScopedMessages('chart', () => props.messages);

  const [measured, setMeasured] = createSignal(0);
  const [hidden, setHidden] = createSignal<string[]>([]);
  const [activeKey, setActiveKey] = createSignal<string | null>(null);
  const [selectedKey, setSelectedKey] = createSignal<string | null>(null);

  let plotEl: HTMLDivElement | undefined;

  const type = (): ChartType => props.type ?? 'column';
  const chartHeight = (): number => Math.max(MIN_HEIGHT, props.height ?? DEFAULT_HEIGHT);
  const format = (): ((value: number) => string) => props.valueFormatter ?? defaultFormat;
  const supported = (): boolean => SUPPORTED_CHART_TYPES.includes(type());
  const width = (): number => props.width ?? measured();

  // 实测容器宽度。jsdom 与 SSR 没有 ResizeObserver，回退到 getBoundingClientRect。
  onSettled(() => {
    const element = plotEl;
    if (!element) return;

    const read = (): void => {
      const next = element.getBoundingClientRect().width;
      setMeasured(Math.max(0, Math.round(next)));
    };

    read();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(read);
    observer.observe(element);
    return () => observer.disconnect();
  });

  const layout = createMemo<ChartLayout | null>(() => {
    if (!supported() || width() <= 0) return null;
    return computeChartLayout({
      options: {
        type: type(),
        series: props.series,
        categories: props.categories,
        colors: props.colors,
        stacked: props.stacked === true,
        smooth: props.smooth === true,
        showAxes: props.showAxes !== false,
        showLabels: props.showLabels === true,
        min: props.min,
        max: props.max,
        regions: props.regions,
      },
      width: width(),
      height: chartHeight(),
      format: format(),
      hidden: hidden(),
    });
  });

  const marks = (): ChartMarkLayout[] => layout()?.marks ?? [];
  const empty = (): boolean => marks().length === 0;

  /**
   * 图例项按 key 复用上一轮的条目对象：`<For>` 以引用为键，布局重算后如果
   * 每次都生成新对象，整个图例会被重建，点过图例的键盘焦点随之丢失。
   * 内容不变时复用，For 才能像 React 的 key 一样保住 DOM 节点。
   */
  const legendEntries = createMemo<ChartLayout['legend']>((previous) => {
    const next = layout()?.legend ?? [];
    if (!previous || previous.length === 0) return next;
    const byKey = new Map(previous.map((entry) => [entry.key, entry]));
    return next.map((entry) => {
      const prior = byKey.get(entry.key);
      return prior && prior.name === entry.name && prior.color === entry.color ? prior : entry;
    });
  });

  /** 当前要展示的图形：锁定的优先于悬停的。 */
  const activeMark = (): ChartMarkLayout | undefined =>
    marks().find((mark) => mark.key === selectedKey()) ??
    marks().find((mark) => mark.key === activeKey());

  const tipEnabled = (): boolean => props.tooltip !== false;
  const tipOptions = (): ChartTooltipOptions =>
    typeof props.tooltip === 'object' && props.tooltip !== null ? props.tooltip : {};

  const relatedKeys = createMemo<Set<string>>(() => {
    const mark = activeMark();
    const current = layout();
    if (!mark || !current) return new Set<string>();
    if (tipOptions().trigger === 'item' || type() === 'pie') return new Set([mark.key]);
    return new Set(relatedMarks(current.marks, mark).map((item) => item.key));
  });

  const highlight = (): boolean => props.highlight !== false;
  const selectable = (): boolean => props.selectable !== false;

  const toggleLegend = (key: string): void => {
    setHidden((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  };

  const activate = (mark: ChartMarkLayout): void => {
    setActiveKey(mark.key);
  };

  const deactivate = (mark: ChartMarkLayout): void => {
    setActiveKey((current) => (current === mark.key ? null : current));
  };

  const select = (mark: ChartMarkLayout): void => {
    if (!selectable()) return;
    setSelectedKey((current) => (current === mark.key ? null : mark.key));
    setActiveKey(mark.key);
    props.onDatumClick?.({
      type: type(),
      seriesIndex: mark.point.seriesIndex,
      dataIndex: mark.point.dataIndex,
      seriesName: mark.point.seriesName,
      name: mark.point.name,
      value: mark.point.value,
    });
  };

  // 键盘导航：按 DOM 顺序在图形之间移动，两端不循环。
  const handleKeyDown = (event: KeyboardEvent): void => {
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
          const mark = marks().find((item) => item.key === nodes[index].dataset['key']);
          if (mark) select(mark);
        }
        break;
      case 'Escape':
        event.preventDefault();
        setSelectedKey(null);
        setActiveKey(null);
        break;
      default:
        break;
    }
  };

  // 提示里的一行：系列色块 + 系列名 + 格式化数值（饼图附占比）。
  const tipItems = (): ChartMarkLayout[] => {
    const mark = activeMark();
    if (!mark) return [];
    if (relatedKeys().size > 0 && type() !== 'pie') {
      return marks().filter((item) => relatedKeys().has(item.key));
    }
    return [mark];
  };

  const pieTotal = (): number =>
    marks().reduce((sum, mark) => sum + Math.max(0, mark.point.value), 0);

  const tipTitle = (): string => activeMark()?.point.name ?? '';

  const emptyNode = (): JSX.Element => {
    if (props.loading) return null;
    if (!supported()) return fillTemplate(text().unsupported, { type: type() });
    return props.emptyText ?? text().empty;
  };

  const showEmpty = (): boolean =>
    !props.loading &&
    (!supported() || empty() || hidden().length === layout()?.legend.length);

  const rootClass = createMemo(() =>
    ['animal-chart', `animal-chart--${type()}`, props.class ?? ''].filter(Boolean).join(' '),
  );

  const rootLabel = (): string =>
    props.ariaLabel ?? (typeof props.title === 'string' ? props.title : text().ariaLabel);

  const header = () => (
    <Show when={props.title !== undefined || props.description !== undefined}>
      <div class="animal-chart__header" data-part="header">
        <Show when={props.title !== undefined}>
          <div class="animal-chart__title" data-part="title">
            {props.title}
          </div>
        </Show>
        <Show when={props.description !== undefined}>
          <div class="animal-chart__description" data-part="description">
            {props.description}
          </div>
        </Show>
      </div>
    </Show>
  );

  return (
    <div
      class={rootClass()}
      style={props.style}
      data-loading={supported() && props.loading ? '' : undefined}
      data-empty={!supported() || showEmpty() ? '' : undefined}
      role="figure"
      aria-label={rootLabel()}
    >
      {header()}

      <div
        ref={(element) => {
          plotEl = element;
        }}
        class="animal-chart__plot"
        data-part="plot"
        data-horizontal={type() === 'bar' ? '' : undefined}
        style={{ 'min-height': `${chartHeight()}px` }}
      >
        <Show when={layout() !== null && width() > 0}>
          <svg
            class="animal-chart__svg"
            data-part="svg"
            width={width()}
            height={chartHeight()}
            viewBox={`0 0 ${width()} ${chartHeight()}`}
            role="group"
            aria-label={props.ariaLabel ?? text().ariaLabel}
            onKeyDown={handleKeyDown}
            onPointerLeave={() => setActiveKey(null)}
          >
            {/* 装饰层：网格、零线、雷达环、中心合计、地图的无数据区域。
                颜色由样式层按 data-role 决定，core 只给几何。 */}
            <Show when={layout()!.background.length > 0}>
              <g data-part="background" aria-hidden="true">
                <For each={layout()!.background}>{(shape) => renderShape(shape)}</For>
              </g>
            </Show>

            <Show when={layout()!.ticks.length > 0 || layout()!.categories.length > 0}>
              <g data-part="axis-label" aria-hidden="true">
                <For each={layout()!.ticks}>
                  {(tick) => (
                    <text
                      class="animal-chart__axis-label"
                      x={tick.textX}
                      y={tick.textY}
                      text-anchor={tick.anchor}
                    >
                      {tick.text}
                    </text>
                  )}
                </For>
                <For each={layout()!.categories}>
                  {(label) => (
                    <text
                      class="animal-chart__axis-label"
                      x={label.x}
                      y={label.y}
                      text-anchor={label.anchor}
                    >
                      {label.text}
                    </text>
                  )}
                </For>
              </g>
            </Show>

            {/* 折线 / 面积的整条路径：不参与命中，随联动淡化 */}
            <For each={layout()!.layers}>
              {(layer) => (
                <g
                  aria-hidden="true"
                  opacity={
                    activeMark() !== undefined &&
                    highlight() &&
                    relatedKeys().size > 0 &&
                    !marks().some(
                      (mark) =>
                        mark.key === activeMark()!.key &&
                        mark.point.seriesIndex === layer.seriesIndex,
                    )
                      ? 0.24
                      : 1
                  }
                >
                  <For each={layer.shapes}>{(shape) => renderShape(shape)}</For>
                </g>
              )}
            </For>

            {/* 十字准线：分类图在活动列上画一条竖线，饼图没有「列」 */}
            <Show
              when={
                tipEnabled() &&
                tipOptions().crosshair !== false &&
                activeMark() !== undefined &&
                type() !== 'pie'
              }
            >
              <line
                class="animal-chart__crosshair"
                data-part="crosshair"
                aria-hidden="true"
                x1={activeMark()!.axisPosition}
                y1={layout()!.plot.top}
                x2={activeMark()!.axisPosition}
                y2={layout()!.plot.bottom}
              />
            </Show>

            {/* 数据图形 */}
            <For each={marks()}>
              {(mark) => {
                const muted = (): boolean =>
                  highlight() && activeMark() !== undefined && !relatedKeys().has(mark.key);
                const chosen = (): boolean => mark.key === selectedKey();
                const hovered = (): boolean => mark.key === activeKey();
                return (
                  <g
                    data-mark=""
                    data-key={mark.key}
                    data-active={hovered() || chosen() ? '' : undefined}
                    data-selected={chosen() ? '' : undefined}
                    data-muted={muted() ? '' : undefined}
                    role="img"
                    tabindex={0}
                    aria-label={markLabel(mark, format())}
                    onPointerEnter={() => activate(mark)}
                    onPointerLeave={() => deactivate(mark)}
                    onFocus={() => activate(mark)}
                    onBlur={() => deactivate(mark)}
                    onClick={() => select(mark)}
                  >
                    {renderShape(mark.shape)}
                    <For each={mark.extra ?? []}>{(shape) => renderShape(shape)}</For>
                    <Show when={mark.label}>
                      <text
                        class="animal-chart__value-label"
                        data-part="value-label"
                        x={mark.label!.x}
                        y={mark.label!.y}
                        text-anchor="middle"
                        aria-hidden="true"
                      >
                        {mark.label!.text}
                      </text>
                    </Show>
                  </g>
                );
              }}
            </For>
          </svg>
        </Show>

        {/* 提示 */}
        <Show when={tipEnabled() && activeMark() !== undefined}>
          <div
            class="animal-chart__tooltip"
            data-part="tooltip"
            role="status"
            style={{
              left: `${activeMark()!.x}px`,
              top: `${activeMark()!.y - 10}px`,
            }}
          >
            <div class="animal-chart__tooltip-title" data-part="tooltip-title">
              {tipTitle()}
            </div>
            <For each={tipItems()}>
              {(item) => (
                <div class="animal-chart__tooltip-item" data-part="tooltip-item">
                  <span
                    class="animal-chart__swatch"
                    data-part="swatch"
                    style={{ background: item.point.color }}
                    aria-hidden="true"
                  />
                  <Show when={type() !== 'pie'}>
                    <span>{item.point.seriesName}</span>
                  </Show>
                  <span class="animal-chart__tooltip-value" data-part="tooltip-value">
                    {format()(item.point.value)}
                    {type() === 'pie' ? ` · ${percentOf(item.point.value, pieTotal())}%` : ''}
                  </span>
                </div>
              )}
            </For>
          </div>
        </Show>

        <Show when={!supported() || showEmpty()}>
          <div class="animal-chart__empty" data-part="empty">
            {emptyNode()}
          </div>
        </Show>

        <Show when={supported() && props.loading}>
          <div class="animal-chart__loading" data-part="loading">
            {text().loading}
          </div>
        </Show>
      </div>

      <Show when={props.legend !== false && legendEntries().length > 0}>
        <ul class="animal-chart__legend" data-part="legend" aria-label={text().legend}>
          <For each={legendEntries()}>
            {(entry) => {
              const isHidden = (): boolean => hidden().includes(entry.key);
              return (
                <li>
                  <button
                    type="button"
                    class="animal-chart__legend-item"
                    data-part="legend-item"
                    data-hidden={isHidden() ? '' : undefined}
                    aria-pressed={isHidden() ? 'false' : 'true'}
                    onClick={() => toggleLegend(entry.key)}
                  >
                    <span
                      class="animal-chart__swatch"
                      data-part="swatch"
                      style={{ background: entry.color }}
                      aria-hidden="true"
                    />
                    {entry.name}
                  </button>
                </li>
              );
            }}
          </For>
        </ul>
      </Show>
    </div>
  );
}
