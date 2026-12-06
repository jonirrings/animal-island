'use client';

import {
  SUPPORTED_CHART_TYPES,
  chartDataRows,
  computeChartLayout,
  createChartEntry,
  fillTemplate,
  normalizeChartData,
  percentOf,
  relatedMarks,
  type ChartEntryController,
  type ChartEntryPhase,
  type ChartLayout,
  type ChartMarkLayout,
  type ChartOptions,
  type ChartShape,
} from '@animal-island/core';
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import type { ChartProps } from './types.js';

/**
 * SSR 下没有 DOM，`useLayoutEffect` 会告警；此时退化成 `useEffect`。
 * 模块顶层判断是标准做法：服务端与客户端的 bundle 分别求值，各自的取值都正确。
 * hook 调用点不在条件分支里，规则不受影响。
 */
const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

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
        // 只有环形中心与词云写 central；其余用 SVG 默认 baseline，与参考站一致。
        dominantBaseline={shape.baseline}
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
      strokeDashoffset={shape.dashOffset}
      visibility={shape.hidden ? 'hidden' : undefined}
      // 指针的角度只走 CSS transform：几何固定，读数更新才有过渡。
      style={
        shape.rotate !== undefined
          ? ({
              '--animal-chart-needle-angle': `${shape.rotate}deg`,
              '--animal-chart-needle-origin': `${shape.originX ?? 0}px ${shape.originY ?? 0}px`,
            } as React.CSSProperties)
          : undefined
      }
      strokeLinecap={shape.stroke ? 'round' : undefined}
      strokeLinejoin={shape.stroke ? 'round' : undefined}
      pathLength={shape.role === 'progress' ? 1 : undefined}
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
    animated = true,
    entryDuration,
    arcbarAnimation,
    gaugeNeedleAnimation,
  } = props;

  const text = useScopedMessages('chart', messages);
  const plotRef = useRef<HTMLDivElement>(null);

  const [measured, setMeasured] = useState(0);
  const [hidden, setHidden] = useState<string[]>([]);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [entryPhase, setEntryPhase] = useState<ChartEntryPhase>('idle');

  // 指示器动画：只有 gauge / arcbar 认自己的开关，其余类型恒为 true。
  const indicatorAnimation =
    type === 'gauge' ? gaugeNeedleAnimation : type === 'arcbar' ? arcbarAnimation : true;
  const motionEnabled = animated && indicatorAnimation !== false;
  const indicatorDuration =
    typeof indicatorAnimation === 'object' ? validDuration(indicatorAnimation.duration) : undefined;
  // 参考站的优先级：entryDuration > 指示器 duration > 默认 800。
  const entryMs = motionEnabled
    ? (validDuration(entryDuration) ?? indicatorDuration ?? DEFAULT_ENTRY_DURATION)
    : 0;
  // 读数更新时长：显式配置就照用，否则 350；关闭动画时归零 → 读数瞬时切换。
  const updateMs = motionEnabled ? (indicatorDuration ?? DEFAULT_UPDATE_DURATION) : 0;
  // 只有指示器族需要这个变量：它决定 done 态「切换读数」的过渡快慢。
  const chartStyle =
    type === 'gauge' || type === 'arcbar'
      ? ({ ...style, '--animal-chart-indicator-duration': `${updateMs}ms` } as React.CSSProperties)
      : style;
  const entryRef = useRef<ChartEntryController | null>(null);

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

  // 扫过遮罩的 id 必须每张图唯一：同页多张饼图共用一个 id 会互相抢 mask。
  const sweepId = `animal-chart-sweep-${useId().replace(/:/g, '')}`;
  const format = valueFormatter ?? defaultFormat;
  const supported = SUPPORTED_CHART_TYPES.includes(type);

  // 相位机：时长变化时重建（换了时长就该重新走一轮）。
  useEffect(() => {
    const controller = createChartEntry({ duration: entryMs, onChange: setEntryPhase });
    entryRef.current = controller;
    return () => {
      controller.dispose();
      entryRef.current = null;
    };
  }, [entryMs]);

  // 首次画出 SVG 之后才开始观测。观测的是绘图区：`pending` 样式作用在
  // 图形上，但可见性看整块绘图区更稳定（图形本身可能 `scale(0)`）。
  const hasSvg = supported && width > 0;
  useEffect(() => {
    if (!hasSvg) return;
    entryRef.current?.observe(plotRef.current);
  }, [hasSvg, entryMs]);

  /** 布局与明细共用的输入。抽出来是为了两处不会各拼一份而逐渐漂移。 */
  const options = useMemo<ChartOptions>(
    () => ({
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
    }),
    [type, series, categories, colors, stacked, smooth, showAxes, showLabels, min, max, regions],
  );

  const layout = useMemo<ChartLayout | null>(() => {
    if (!supported || width <= 0) return null;
    return computeChartLayout({
      options,
      width,
      height: chartHeight,
      format,
      hidden,
    });
  }, [supported, options, width, chartHeight, format, hidden]);

  /**
   * 数据明细的行。
   *
   * 基于全量数据而不是 `layout.marks`：被图例隐藏的系列仍然要能在明细里查到，
   * 否则用户关了一个图例就再也看不到那组数字了。
   */
  const dataRows = useMemo(
    () => (supported ? chartDataRows(normalizeChartData(options), type, format) : []),
    [supported, options, type, format],
  );

  const marks = layout?.marks ?? [];

  // 入场途中读数变化：立刻结束入场，让 done 态的读数过渡接管。
  // 参考站在 `ChartCanvas` 里做同一件事；不这样的话指针会先走完入场再跳一次。
  //
  // 必须用 layout effect，不能用 useEffect：后者在浏览器 paint 之后才跑，
  // 那时 `transform` 已经按 running 态的 `--chart-entry-duration`（例如 2s）
  // 启动了过渡，再改相位也不会改这个已开始的过渡 —— 指针要慢悠悠走两秒。
  // 在 paint 前把相位推到 done，过渡才会按 done 态的 350ms 起跑。
  const reading = layout ? layout.marks.map((mark) => mark.point.value).join(',') : '';
  const previousReading = useRef(reading);
  useIsomorphicLayoutEffect(() => {
    if (previousReading.current !== reading && entryPhase === 'running') {
      entryRef.current?.finish();
    }
    previousReading.current = reading;
  }, [reading, entryPhase]);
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
      style={chartStyle}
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
            data-entry-phase={entryPhase === 'idle' ? undefined : entryPhase}
            data-entry-sweep={layout.entry?.sweep ? '' : undefined}
            data-entry-indicator={layout.entry?.indicator}
            style={entryMs > 0 ? ({ '--chart-entry-duration': `${entryMs}ms` } as React.CSSProperties) : undefined}
            width={width}
            height={chartHeight}
            viewBox={`0 0 ${width} ${chartHeight}`}
            role="group"
            aria-label={ariaLabel ?? text.ariaLabel}
            onKeyDown={handleKeyDown}
            onPointerDown={() => entryRef.current?.finish()}
            onFocus={() => entryRef.current?.finish()}
            onPointerLeave={() => setActiveKey(null)}
          >
            {/* 扇区扫过遮罩：一条粗到填满画布的圆，靠 stroke-dashoffset 沿圆周
                增长。用 SVG mask 而不是 CSS 遮罩，中心合计与坐标层就不会被一起扫掉。 */}
            {layout.entry?.sweepCenter ? (
              <defs>
                <mask
                  id={sweepId}
                  maskUnits="userSpaceOnUse"
                  x={0}
                  y={0}
                  width={width}
                  height={chartHeight}
                >
                  <circle
                    className="animal-chart__sweep"
                    cx={layout.entry.sweepCenter.cx}
                    cy={layout.entry.sweepCenter.cy}
                    r={layout.entry.sweepCenter.radius}
                    transform={`rotate(-90 ${layout.entry.sweepCenter.cx} ${layout.entry.sweepCenter.cy})`}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={2 * layout.entry.sweepCenter.radius}
                    pathLength={1}
                    strokeDasharray="1 2"
                  />
                </mask>
              </defs>
            ) : null}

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

            {/* 折线族整组从左往右擦出：包住路径、十字准线与图形，
                不含背景与轴标签（那两层是静态参照物）。 */}
            <g data-entry-wipe={layout.entry?.wipe ? '' : undefined}>
            {/* 折线 / 面积的整条路径：不参与命中，随联动淡化 */}
            {layout.layers.map((layer) => (
              <g
                key={`layer-${layer.seriesIndex}`}
                aria-hidden="true"
                // 雷达的面积轮廓随整组放大；其它图层没有 entry，不参与入场。
                data-entry={layer.entry?.kind}
                data-entry-box={layer.entry?.box === 'view' ? 'view' : undefined}
                style={
                  layer.entry
                    ? ({ '--chart-entry-delay-ratio': String(layer.entry.delayRatio) } as React.CSSProperties)
                    : undefined
                }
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
                  data-entry={mark.entry?.kind}
                  data-entry-box={mark.entry?.box === 'view' ? 'view' : undefined}
                  style={
                    mark.entry
                      ? ({
                          ...(layout.entry?.sweepCenter
                            ? { mask: `url(#${sweepId})` }
                            : {}),
                          '--chart-entry-delay-ratio': String(mark.entry.delayRatio),
                          ...(mark.entry.originX !== undefined && mark.entry.originY !== undefined
                            ? { '--chart-entry-origin': `${mark.entry.originX}px ${mark.entry.originY}px` }
                            : {}),
                          ...(mark.entry.startAngle !== undefined
                            ? { '--chart-entry-start-angle': `${mark.entry.startAngle}deg` }
                            : {}),
                          // 仪表盘从零刻度入场：起始已显出的一段弧，比例按该弧段归一。
                          ...(mark.entry.arcStart !== undefined && mark.entry.arcStart > 0
                            ? {
                                '--chart-entry-arc-start': String(mark.entry.arcStart),
                                '--chart-entry-arc-visibility': 'visible',
                              }
                            : {}),
                        } as React.CSSProperties)
                      : undefined
                  }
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
                      // 饼图 / 玫瑰图的外圈标签按左右分侧；其它图缺省居中。
                      textAnchor={mark.label.anchor ?? 'middle'}
                      aria-hidden="true"
                    >
                      {mark.label.text}
                    </text>
                  ) : null}
                </g>
              );
            })}
            </g>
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

      {/* 数据明细。只放在 root 的最末尾：它是补充材料，不该挡在图与图例之间。 */}
      {!loading && dataRows.length > 0 ? (
        <details className="animal-chart__data" data-part="data">
          <summary>
            {text.data}（{dataRows.length}）
          </summary>
          <div className="animal-chart__data-scroll">
            <table className="animal-chart__data-table" data-part="data-table">
              <caption>
                {fillTemplate(text.dataCaption, {
                  label: ariaLabel ?? (typeof title === 'string' ? title : text.ariaLabel),
                })}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{text.dataSeries}</th>
                  <th scope="col">{text.dataItem}</th>
                  <th scope="col">{text.dataValue}</th>
                </tr>
              </thead>
              <tbody>
                {dataRows.map((row) => (
                  <tr key={row.key}>
                    <td>{row.series}</td>
                    <td>{row.name}</td>
                    <td>{row.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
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

