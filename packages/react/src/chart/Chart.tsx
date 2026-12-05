'use client';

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
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import type { ChartProps } from './types.js';

const MIN_HEIGHT = 180;
const DEFAULT_HEIGHT = 300;

const defaultFormat = (value: number): string => String(value);

/** 把一个形状描述渲染成 SVG 节点。装饰线带 `data-role`，颜色交给样式层。 */
function renderShape(shape: ChartShape, key: string, extra: Record<string, unknown> = {}): ReactNode {
  const roleAttr = 'role' in shape && shape.role ? { 'data-role': shape.role } : {};

  if (shape.kind === 'rect') {
    return (
      <rect
        key={key}
        x={shape.x}
        y={shape.y}
        width={shape.width}
        height={shape.height}
        rx={shape.rx}
        fill={shape.fill}
        {...extra}
      />
    );
  }

  if (shape.kind === 'circle') {
    return (
      <circle
        key={key}
        cx={shape.cx}
        cy={shape.cy}
        r={shape.r}
        fill={shape.fill}
        fillOpacity={shape.fillOpacity}
        stroke={shape.stroke}
        strokeWidth={shape.strokeWidth}
        {...extra}
      />
    );
  }

  if (shape.kind === 'polygon') {
    return (
      <polygon
        key={key}
        points={shape.points}
        fill={shape.fill}
        fillOpacity={shape.fillOpacity}
        stroke={shape.stroke}
        strokeWidth={shape.strokeWidth}
        {...roleAttr}
        {...extra}
      />
    );
  }

  if (shape.kind === 'text') {
    return (
      <text
        key={key}
        x={shape.x}
        y={shape.y}
        textAnchor={shape.anchor ?? 'middle'}
        dominantBaseline="central"
        fill={shape.fill}
        fontSize={shape.fontSize}
        fontWeight={shape.fontWeight}
        {...(shape.role ? { 'data-role': shape.role } : {})}
        {...extra}
      >
        {shape.text}
      </text>
    );
  }

  return (
    <path
      key={key}
      d={shape.d}
      fill={shape.fill}
      fillOpacity={shape.fillOpacity}
      stroke={shape.stroke}
      strokeWidth={shape.strokeWidth}
      strokeDasharray={shape.dash}
      strokeLinecap={shape.stroke ? 'round' : undefined}
      strokeLinejoin={shape.stroke ? 'round' : undefined}
      {...roleAttr}
      {...extra}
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
export function Chart(props: ChartProps): ReactNode {
  const {
    type = 'column',
    series,
    categories,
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
    regions,
    loading = false,
    emptyText,
    messages,
    ariaLabel,
    className,
    style,
    onDatumClick,
  } = props;

  const text = useScopedMessages('chart', messages);
  const plotRef = useRef<HTMLDivElement>(null);

  const [measured, setMeasured] = useState(0);
  const [hidden, setHidden] = useState<string[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  // 实测容器宽度。jsdom 与 SSR 没有 ResizeObserver，回退到 getBoundingClientRect。
  useEffect(() => {
    const element = plotRef.current;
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
  }, []);

  const width = widthProp ?? measured;
  const chartHeight = Math.max(MIN_HEIGHT, height);
  const format = valueFormatter ?? defaultFormat;
  const supported = SUPPORTED_CHART_TYPES.includes(type);

  const layout = useMemo<ChartLayout | null>(() => {
    if (!supported || width <= 0) return null;
    return computeChartLayout({
      options: {
        type,
        series,
        categories,
        colors,
        stacked,
        smooth,
        showAxes,
        showLabels,
        min,
        max,
        regions,
      },
      width,
      height: chartHeight,
      format,
      hidden,
    });
  }, [
    supported,
    type,
    series,
    categories,
    colors,
    stacked,
    smooth,
    showAxes,
    showLabels,
    min,
    max,
    regions,
    width,
    chartHeight,
    format,
    hidden,
  ]);

  const marks = layout?.marks ?? [];
  const empty = marks.length === 0;

  /** 当前要展示的图形：锁定的优先于悬停的。 */
  const activeMark =
    marks.find((mark) => mark.key === selectedKey) ??
    marks.find((mark) => mark.key === activeKey) ??
    undefined;

  const relatedKeys = useMemo(() => {
    if (!activeMark || !layout) return new Set<string>();
    const trigger = typeof tooltip === 'object' ? (tooltip.trigger ?? 'axis') : 'axis';
    if (trigger === 'item' || type === 'pie') return new Set([activeMark.key]);
    return new Set(relatedMarks(layout.marks, activeMark).map((mark) => mark.key));
  }, [activeMark, layout, tooltip, type]);

  const tipEnabled = tooltip !== false;
  const tipOptions = typeof tooltip === 'object' ? tooltip : {};

  const toggleLegend = useCallback((key: string) => {
    setHidden((current) =>
      current.includes(key) ? current.filter((item) => item !== key) : [...current, key],
    );
  }, []);

  const activate = (mark: ChartMarkLayout): void => {
    setActiveKey(mark.key);
  };

  const deactivate = (mark: ChartMarkLayout): void => {
    setActiveKey((current) => (current === mark.key ? null : current));
  };

  const select = (mark: ChartMarkLayout): void => {
    if (!selectable) return;
    setSelectedKey((current) => (current === mark.key ? null : mark.key));
    setActiveKey(mark.key);
    onDatumClick?.({
      type,
      seriesIndex: mark.point.seriesIndex,
      dataIndex: mark.point.dataIndex,
      seriesName: mark.point.seriesName,
      name: mark.point.name,
      value: mark.point.value,
    });
  };

  // 键盘导航：按 DOM 顺序在图形之间移动，两端不循环。
  const handleKeyDown = (event: KeyboardEvent<SVGSVGElement>): void => {
    const nodes = Array.from(
      plotRef.current?.querySelectorAll<SVGElement>('[data-mark]') ?? [],
    );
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
        setSelectedKey(null);
        setActiveKey(null);
        break;
      default:
        break;
    }
  };

  // 提示里的一行：系列色块 + 系列名 + 格式化数值（饼图附占比）。
  const tipItems = activeMark
    ? relatedKeys.size > 0 && type !== 'pie'
      ? marks.filter((mark) => relatedKeys.has(mark.key))
      : [activeMark]
    : [];

  const pieTotal = marks.reduce((sum, mark) => sum + Math.max(0, mark.point.value), 0);

  const tipTitle = activeMark?.point.name ?? '';

  const emptyNode = (): ReactNode => {
    if (loading) return null;
    if (!supported) {
      return fillTemplate(text.unsupported, { type });
    }
    return emptyText ?? text.empty;
  };

  const showEmpty = !loading && (!supported || empty || hidden.length === layout?.legend.length);

  if (!supported) {
    // 未移植的类型不画任何图形，但仍保留标题与说明，避免整块消失。
    return (
      <div
        className={cx('animal-chart', `animal-chart--${type}`, className)}
        style={style}
        data-empty=""
        role="figure"
        aria-label={ariaLabel ?? (typeof title === 'string' ? title : text.ariaLabel)}
      >
        {renderHeader(title, description)}
        <div className="animal-chart__plot" data-part="plot" style={{ minHeight: chartHeight }}>
          <div className="animal-chart__empty" data-part="empty">
            {emptyNode()}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cx('animal-chart', `animal-chart--${type}`, className)}
      style={style}
      data-loading={loading ? '' : undefined}
      data-empty={showEmpty ? '' : undefined}
      role="figure"
      aria-label={ariaLabel ?? (typeof title === 'string' ? title : text.ariaLabel)}
    >
      {renderHeader(title, description)}

      <div
        ref={plotRef}
        className="animal-chart__plot"
        data-part="plot"
        data-horizontal={type === 'bar' ? '' : undefined}
        style={{ minHeight: chartHeight }}
      >
        {layout && width > 0 ? (
          <svg
            className="animal-chart__svg"
            data-part="svg"
            width={width}
            height={chartHeight}
            viewBox={`0 0 ${width} ${chartHeight}`}
            role="group"
            aria-label={ariaLabel ?? text.ariaLabel}
            onKeyDown={handleKeyDown}
            onPointerLeave={() => setActiveKey(null)}
          >
            {/* 装饰层：网格、零线、雷达环、中心合计、地图的无数据区域。
                颜色由样式层按 data-role 决定，core 只给几何。 */}
            {layout.background.length > 0 ? (
              <g className="animal-chart__background" data-part="background" aria-hidden="true">
                {layout.background.map((shape, index) => renderShape(shape, `bg-${index}`))}
              </g>
            ) : null}

            {layout.ticks.length > 0 || layout.categories.length > 0 ? (
            <g data-part="axis-label" aria-hidden="true">
              {layout.ticks.map((tick, index) => (
                <text
                  key={`tick-${index}`}
                  className="animal-chart__axis-label"
                  x={tick.textX}
                  y={tick.textY}
                  textAnchor={tick.anchor}
                >
                  {tick.text}
                </text>
              ))}
              {layout.categories.map((label, index) => (
                <text
                  key={`cat-${index}`}
                  className="animal-chart__axis-label"
                  x={label.x}
                  y={label.y}
                  textAnchor={label.anchor}
                >
                  {label.text}
                </text>
              ))}
            </g>
            ) : null}

            {/* 折线 / 面积的整条路径：不参与命中，随联动淡化 */}
            {layout.layers.map((layer) => (
              <g
                key={`layer-${layer.seriesIndex}`}
                aria-hidden="true"
                opacity={
                  activeMark && highlight && relatedKeys.size > 0 &&
                  !marks.some((mark) => mark.key === activeMark.key && mark.point.seriesIndex === layer.seriesIndex)
                    ? 0.24
                    : 1
                }
              >
                {layer.shapes.map((shape, index) => renderShape(shape, `s-${index}`))}
              </g>
            ))}

            {/* 十字准线：分类图在活动列上画一条竖线，饼图没有「列」 */}
            {tipEnabled && tipOptions.crosshair !== false && activeMark && type !== 'pie' ? (
              <line
                className="animal-chart__crosshair"
                data-part="crosshair"
                aria-hidden="true"
                x1={activeMark.axisPosition}
                y1={layout.plot.top}
                x2={activeMark.axisPosition}
                y2={layout.plot.bottom}
              />
            ) : null}

            {/* 数据图形 */}
            {marks.map((mark) => {
              const muted =
                highlight && activeMark !== undefined && !relatedKeys.has(mark.key);
              const chosen = mark.key === selectedKey;
              const hovered = mark.key === activeKey;
              return (
                <g
                  key={mark.key}
                  data-mark=""
                  data-key={mark.key}
                  data-active={hovered || chosen ? '' : undefined}
                  data-selected={chosen ? '' : undefined}
                  data-muted={muted ? '' : undefined}
                  role="img"
                  tabIndex={0}
                  aria-label={markLabel(mark, format)}
                  onPointerEnter={() => activate(mark)}
                  onPointerLeave={() => deactivate(mark)}
                  onFocus={() => activate(mark)}
                  onBlur={() => deactivate(mark)}
                  onClick={() => select(mark)}
                >
                  {renderShape(mark.shape, 'shape')}
                  {(mark.extra ?? []).map((shape: ChartShape, index: number) => renderShape(shape, `extra-${index}`))}
                  {mark.label ? (
                    <text
                      className="animal-chart__value-label"
                      data-part="value-label"
                      x={mark.label.x}
                      y={mark.label.y}
                      textAnchor="middle"
                      aria-hidden="true"
                    >
                      {mark.label.text}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
        ) : null}

        {/* 提示 */}
        {tipEnabled && activeMark ? (
          <div
            className="animal-chart__tooltip"
            data-part="tooltip"
            role="status"
            style={{ left: activeMark.x, top: activeMark.y - 10 }}
          >
            <div className="animal-chart__tooltip-title" data-part="tooltip-title">
              {tipTitle}
            </div>
            {tipItems.map((item) => (
              <div
                key={item.key}
                className="animal-chart__tooltip-item"
                data-part="tooltip-item"
              >
                <span
                  className="animal-chart__swatch"
                  data-part="swatch"
                  style={{ background: item.point.color }}
                  aria-hidden="true"
                />
                {type === 'pie' ? null : <span>{item.point.seriesName}</span>}
                <span className="animal-chart__tooltip-value" data-part="tooltip-value">
                  {format(item.point.value)}
                  {type === 'pie' ? ` · ${percentOf(item.point.value, pieTotal)}%` : ''}
                </span>
              </div>
            ))}
          </div>
        ) : null}

        {showEmpty ? (
          <div className="animal-chart__empty" data-part="empty">
            {emptyNode()}
          </div>
        ) : null}

        {loading ? (
          <div className="animal-chart__loading" data-part="loading">
            {text.loading}
          </div>
        ) : null}
      </div>

      {legend && layout && layout.legend.length > 0 ? (
        <ul className="animal-chart__legend" data-part="legend" aria-label={text.legend}>
          {layout.legend.map((entry) => {
            const isHidden = hidden.includes(entry.key);
            return (
              <li key={entry.key}>
                <button
                  type="button"
                  className="animal-chart__legend-item"
                  data-part="legend-item"
                  data-hidden={isHidden ? '' : undefined}
                  aria-pressed={!isHidden}
                  onClick={() => toggleLegend(entry.key)}
                >
                  <span
                    className="animal-chart__swatch"
                    data-part="swatch"
                    style={{ background: entry.color }}
                    aria-hidden="true"
                  />
                  {entry.name}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

function renderHeader(title: ReactNode, description: ReactNode): ReactNode {
  if (title === undefined && description === undefined) return null;
  return (
    <div className="animal-chart__header" data-part="header">
      {title !== undefined ? (
        <div className="animal-chart__title" data-part="title">
          {title}
        </div>
      ) : null}
      {description !== undefined ? (
        <div className="animal-chart__description" data-part="description">
          {description}
        </div>
      ) : null}
    </div>
  );
}

