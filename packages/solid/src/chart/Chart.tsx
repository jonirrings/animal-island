import {
  CANDLE_FEATURES,
  candleProjection,
  chartDataRows,
  computeChartLayout,
  createChartEntry,
  fillTemplate,
  hourMinute,
  normalizeChartData,
  tooltipExtras,
  relatedMarks,
  type ChartCandleAnchor,
  type ChartCandleFeature,
  type ChartEntry,
  type ChartEntryController,
  type ChartEntryPhase,
  type ChartLayout,
  type ChartMarkLayout,
  type ChartOptions,
  type ChartShape,
} from '@animal-island/core';
import {
  For,
  Match,
  Repeat,
  Show,
  Switch,
  createEffect,
  createMemo,
  createSignal,
  createUniqueId,
  onCleanup,
  onSettled,
} from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';
import { Button } from '../button/index.js';
// 与 solid-js 的条件渲染组件同名，改名避免冲突。
import { Switch as SwitchControl } from '../switch/index.js';
import {
  SUPPORTED_CHART_TYPES,
  type ChartProps,
  type ChartTooltipOptions,
  type ChartType,
} from './types.js';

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

/**
 * 把一个形状描述渲染成 SVG 节点。装饰形状带 `data-role`，颜色交给样式层。
 *
 * `normalizePath` 只给入场的路径层用：写 `pathLength="1"` 后，
 * `stroke-dasharray: 1` 就能当「描出的比例」。不能全局加 —— 网格线的
 * `3 6` 虚线也靠 dash 实现，归一后会被破坏。
 */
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
        fill-opacity={shape.fillOpacity}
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
        dominant-baseline={shape.baseline}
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
      stroke-dashoffset={shape.dashOffset}
      visibility={shape.hidden ? 'hidden' : undefined}
      stroke-linecap={shape.stroke ? 'round' : undefined}
      stroke-linejoin={shape.stroke ? 'round' : undefined}
      // 进度弧把长度归一，入场时 `stroke-dasharray: 1` 才能当「描出的比例」。
      pathLength={role === 'progress' ? 1 : undefined}
      data-role={role}
    />
  );
}

/**
 * 形状的响应式渲染。
 *
 * `renderShape(shape)` 每次调用都会创建新节点，Solid 的 `insert` 会**替换**
 * 旧 DOM —— 换读数时整条 `<path>` 重建，`stroke-dashoffset` 的过渡也就没了
 * （弧瞬间跳到新值）。这里让节点结构稳定、只有属性跟着 accessor 更新。
 *
 * `Switch` 按 kind 分支：kind 在一次读数更新里不变，分支不重建。
 */
function ShapeView(props: { shape: () => ChartShape }): JSX.Element {
  const shape = () => props.shape();
  const role = () => {
    const value = shape();
    return 'role' in value && value.role ? value.role : undefined;
  };
  return (
    <Switch>
      <Match when={shape().kind === 'rect'}>
        <rect
          x={(shape() as Extract<ChartShape, { kind: 'rect' }>).x}
          y={(shape() as Extract<ChartShape, { kind: 'rect' }>).y}
          width={(shape() as Extract<ChartShape, { kind: 'rect' }>).width}
          height={(shape() as Extract<ChartShape, { kind: 'rect' }>).height}
          rx={(shape() as Extract<ChartShape, { kind: 'rect' }>).rx}
          fill={(shape() as Extract<ChartShape, { kind: 'rect' }>).fill}
          fill-opacity={(shape() as Extract<ChartShape, { kind: 'rect' }>).fillOpacity}
        />
      </Match>
      <Match when={shape().kind === 'circle'}>
        <circle
          cx={(shape() as Extract<ChartShape, { kind: 'circle' }>).cx}
          cy={(shape() as Extract<ChartShape, { kind: 'circle' }>).cy}
          r={(shape() as Extract<ChartShape, { kind: 'circle' }>).r}
          fill={(shape() as Extract<ChartShape, { kind: 'circle' }>).fill}
          fill-opacity={(shape() as Extract<ChartShape, { kind: 'circle' }>).fillOpacity}
          stroke={(shape() as Extract<ChartShape, { kind: 'circle' }>).stroke}
          stroke-width={(shape() as Extract<ChartShape, { kind: 'circle' }>).strokeWidth}
        />
      </Match>
      <Match when={shape().kind === 'polygon'}>
        <polygon
          points={(shape() as Extract<ChartShape, { kind: 'polygon' }>).points}
          fill={(shape() as Extract<ChartShape, { kind: 'polygon' }>).fill}
          fill-opacity={(shape() as Extract<ChartShape, { kind: 'polygon' }>).fillOpacity}
          stroke={(shape() as Extract<ChartShape, { kind: 'polygon' }>).stroke}
          stroke-width={(shape() as Extract<ChartShape, { kind: 'polygon' }>).strokeWidth}
          data-role={role()}
        />
      </Match>
      <Match when={shape().kind === 'text'}>
        <text
          x={(shape() as Extract<ChartShape, { kind: 'text' }>).x}
          y={(shape() as Extract<ChartShape, { kind: 'text' }>).y}
          text-anchor={(shape() as Extract<ChartShape, { kind: 'text' }>).anchor ?? 'middle'}
          dominant-baseline={(shape() as Extract<ChartShape, { kind: 'text' }>).baseline}
          fill={(shape() as Extract<ChartShape, { kind: 'text' }>).fill}
          font-size={(() => {
            const size = (shape() as Extract<ChartShape, { kind: 'text' }>).fontSize;
            return size === undefined ? undefined : String(size);
          })()}
          font-weight={(shape() as Extract<ChartShape, { kind: 'text' }>).fontWeight}
          data-role={role()}
        >
          {(shape() as Extract<ChartShape, { kind: 'text' }>).text}
        </text>
      </Match>
      <Match when={shape().kind === 'path'}>
        <path
          d={(shape() as Extract<ChartShape, { kind: 'path' }>).d}
          fill={(shape() as Extract<ChartShape, { kind: 'path' }>).fill}
          fill-opacity={(shape() as Extract<ChartShape, { kind: 'path' }>).fillOpacity}
          stroke={(shape() as Extract<ChartShape, { kind: 'path' }>).stroke}
          stroke-width={(shape() as Extract<ChartShape, { kind: 'path' }>).strokeWidth}
          stroke-dasharray={(shape() as Extract<ChartShape, { kind: 'path' }>).dash}
          stroke-dashoffset={(shape() as Extract<ChartShape, { kind: 'path' }>).dashOffset}
          visibility={
            (shape() as Extract<ChartShape, { kind: 'path' }>).hidden ? 'hidden' : undefined
          }
          stroke-linecap={
            (shape() as Extract<ChartShape, { kind: 'path' }>).stroke ? 'round' : undefined
          }
          stroke-linejoin={
            (shape() as Extract<ChartShape, { kind: 'path' }>).stroke ? 'round' : undefined
          }
          pathLength={role() === 'progress' ? 1 : undefined}
          data-role={role()}
          style={(() => {
            const value = shape();
            if (value.kind !== 'path' || value.rotate === undefined) return undefined;
            return {
              '--animal-chart-needle-angle': `${value.rotate}deg`,
              '--animal-chart-needle-origin': `${value.originX ?? 0}px ${value.originY ?? 0}px`,
            } as JSX.CSSProperties;
          })()}
        />
      </Match>
    </Switch>
  );
}

/** 把 core 给的入场描述写成自定义属性（延迟比例、缩放原点）。 */
function entryStyle(
  // 数据图形与图层共用：两者都只需要 entry，不关心自己是 mark 还是 layer。
  mark: { entry?: ChartEntry },
  sweepId: string,
  sweep: boolean,
): JSX.CSSProperties | undefined {
  if (!mark.entry) return undefined;
  const style: Record<string, string> = {
    '--chart-entry-delay-ratio': String(mark.entry.delayRatio),
  };
  if (sweep) style['mask'] = `url(#${sweepId})`;
  if (mark.entry.originX !== undefined && mark.entry.originY !== undefined) {
    style['--chart-entry-origin'] = `${mark.entry.originX}px ${mark.entry.originY}px`;
  }
  if (mark.entry.startAngle !== undefined) {
    style['--chart-entry-start-angle'] = `${mark.entry.startAngle}deg`;
  }
  // 仪表盘从零刻度入场：起始已显出的一段弧，比例按该弧段归一。
  if (mark.entry.arcStart !== undefined && mark.entry.arcStart > 0) {
    style['--chart-entry-arc-start'] = String(mark.entry.arcStart);
    style['--chart-entry-arc-visibility'] = 'visible';
  }
  return style as JSX.CSSProperties;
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

  const [entryPhase, setEntryPhase] = createSignal<ChartEntryPhase>('idle');

  // ---- K 线工具 ----
  // 传了 `candleFeatures` 就是受控：用户操作只发回调，状态由调用方维护。
  const [localCandleFeatures, setLocalCandleFeatures] = createSignal<
    'advanced' | readonly ChartCandleFeature[]
  >(props.defaultCandleFeatures ?? []);
  const visibleCandleFeatures = (): readonly ChartCandleFeature[] => {
    if (type() !== 'candle') return [];
    const requested = props.candleFeatures ?? localCandleFeatures();
    return requested === 'advanced' ? CANDLE_FEATURES : requested;
  };

  const changeCandleFeatures = (next: ChartCandleFeature[]): void => {
    if (props.candleFeatures === undefined) setLocalCandleFeatures(next);
    props.onCandleFeaturesChange?.(next);
  };

  const toggleFeature = (feature: ChartCandleFeature): void => {
    const current = visibleCandleFeatures();
    changeCandleFeatures(
      current.includes(feature)
        ? current.filter((item) => item !== feature)
        : // 固定顺序：切换顺序不同不该让按钮换位置
          CANDLE_FEATURES.filter((item) => item === feature || current.includes(item)),
    );
  };

  // 划线状态：点两次画一条，Escape 取消。
  const [drawing, setDrawing] = createSignal(false);
  const [pendingAnchor, setPendingAnchor] = createSignal<ChartCandleAnchor | null>(null);
  const [trendLines, setTrendLines] = createSignal<
    ReadonlyArray<readonly [ChartCandleAnchor, ChartCandleAnchor]>
  >([]);
  const drawingOn = (): boolean => visibleCandleFeatures().includes('drawing');
  const candlesOn = (): boolean => type() === 'candle';

  const onSurfaceClick = (event: MouseEvent): void => {
    const surface = event.currentTarget as SVGRectElement;
    const rect = surface.getBoundingClientRect();
    const proj = projection();
    if (!proj || !rect.width) return;
    const anchor = proj.anchorAt(event.clientX, event.clientY, rect);
    const pending = pendingAnchor();
    if (!pending) {
      setPendingAnchor(anchor);
      return;
    }
    const from = proj.project(pending);
    const to = proj.project(anchor);
    if (from && to && (from.x !== to.x || anchor.price !== pending.price)) {
      setTrendLines((current) => [...current, [pending, anchor] as const]);
    }
    setPendingAnchor(null);
  };
  let entryController: ChartEntryController | null = null;

  const type = (): ChartType => props.type ?? 'column';

  /** 指示器动画：只有 gauge / arcbar 认自己的开关，其余类型恒为 true。 */
  const indicatorAnimation = (): boolean | { duration?: number } | undefined =>
    type() === 'gauge'
      ? props.gaugeNeedleAnimation
      : type() === 'arcbar'
        ? props.arcbarAnimation
        : true;
  const motionEnabled = (): boolean => props.animated !== false && indicatorAnimation() !== false;
  const indicatorDuration = (): number | undefined => {
    const animation = indicatorAnimation();
    return animation !== undefined && typeof animation === 'object'
      ? validDuration(animation.duration)
      : undefined;
  };

  /** 进场时长：`animated={false}` 或指示器动画关闭都不播；优先级同参考站。 */
  const entryMs = (): number => {
    if (!motionEnabled()) return 0;
    return validDuration(props.entryDuration) ?? indicatorDuration() ?? DEFAULT_ENTRY_DURATION;
  };

  /** 读数更新时长：显式配置就照用，否则 350；关闭动画时归零 → 读数瞬时切换。 */
  const updateMs = (): number =>
    motionEnabled() ? (indicatorDuration() ?? DEFAULT_UPDATE_DURATION) : 0;

  const chartHeight = (): number => Math.max(MIN_HEIGHT, props.height ?? DEFAULT_HEIGHT);

  // 扫过遮罩的 id 必须每张图唯一：同页多张饼图共用一个 id 会互相抢 mask。
  const sweepId = `animal-chart-sweep-${createUniqueId()}`;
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

  /** 布局与明细共用的输入。抽出来是为了两处不会各拼一份而逐渐漂移。 */
  const options = createMemo<ChartOptions>(() => ({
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
    xFormat: props.xFormatter,
    candleFeatures: visibleCandleFeatures(),
  }));

  const layout = createMemo<ChartLayout | null>(() => {
    if (!supported() || width() <= 0) return null;
    return computeChartLayout({
      options: options(),
      width: width(),
      height: chartHeight(),
      format: format(),
      hidden: hidden(),
    });
  });

  /**
   * 数据明细的行。
   *
   * 基于全量数据而不是 `layout().marks`：被图例隐藏的系列仍然要能在明细里查到，
   * 否则用户关了一个图例就再也看不到那组数字了。
   */
  const dataRows = createMemo(() =>
    supported() ? chartDataRows(normalizeChartData(options()), type(), format()) : [],
  );

  /** 明细表的 caption：优先用无障碍名，其次标题，最后回退到默认文案。 */
  const captionText = (): string =>
    fillTemplate(text().dataCaption, {
      label:
        props.ariaLabel ?? (typeof props.title === 'string' ? props.title : text().ariaLabel),
    });

  const marks = (): ChartMarkLayout[] => layout()?.marks ?? [];

  // 划线的投影与 core 一致（价格区用 priceBottom）。
  const projection = (): ReturnType<typeof candleProjection> | null => {
    const current = layout();
    if (!current || !candlesOn()) return null;
    return candleProjection(current, current.marks.map((mark) => mark.point.name));
  };

  /**
   * 数据图形按 key 复用「槽位」对象。
   *
   * Solid 的 `<For>` 以数组元素的引用为键：换读数会重算 layout、产生全新的
   * mark 对象，于是每个 `<g data-mark>` 连同里面的 `<path>` 一起被重建 ——
   * 新节点没有过渡起点，进度弧会从 0 跳变到新值（原版是平滑过渡）。
   * 槽位对象只在 key 首次出现时创建，内容通过 `read()` 读最新布局。
   */
  const markSlots = createMemo<{ key: string; read: () => ChartMarkLayout }[]>((previous) => {
    const list = layout()?.marks ?? [];
    const byKey = new Map((previous ?? []).map((slot) => [slot.key, slot]));
    return list.map((mark) => {
      const existing = byKey.get(mark.key);
      if (existing) return existing;
      return {
        key: mark.key,
        read: () => (layout()?.marks ?? []).find((item) => item.key === mark.key) ?? mark,
      };
    });
  });
  const empty = (): boolean => marks().length === 0;

  // 相位机：入场时长变化时重建（换了时长就该重新走一轮）。
  // Solid 2 的副作用分 compute / apply 两段：依赖在 compute 里读，创建放 apply。
  //
  // 必须自己比一次值：compute 读 `props.*`，而父组件每次渲染都会把新的 props
  // 对象摊进来，compute 因此会重跑 —— 即使算出来的时长一模一样，apply 也会被
  // 调用。那会新建相位机、把入场重播一遍（切读数时整张图又入場一次）。
  let lastEntryDuration: number | undefined;
  createEffect(
    () => entryMs(),
    (duration) => {
      if (duration === lastEntryDuration) return;
      lastEntryDuration = duration;
      entryController?.dispose();
      entryController = createChartEntry({ duration, onChange: setEntryPhase });
    },
  );
  onCleanup(() => {
    entryController?.dispose();
    entryController = null;
  });

  // 首次画出 SVG 之后才开始观测。
  //
  // 依赖必须是 **memo 后的布尔**，不能直接写 `layout()`：Solid 的 effect 在
  // 信号每次变化时都会重跑（不比值），而数据更新会重算 layout。若在这里直接
  // 读 layout，每次切读数都会重新 `observe`，相位机被重置回 pending，
  // 入场动画跟着重播一遍（弧先缩回 0 再长）。
  const hasSvg = createMemo(() => layout() !== null);
  let lastObserved: [boolean, number] | undefined;
  createEffect(
    () => [hasSvg(), entryMs()] as const,
    ([ready, duration]) => {
      const same = lastObserved?.[0] === ready && lastObserved?.[1] === duration;
      lastObserved = [ready, duration];
      if (same || !ready) return;
      entryController?.observe(plotEl ?? null);
    },
  );

  // 入场途中读数变化：立刻结束入场，让 done 态的读数过渡接管。
  // 参考站在 `ChartCanvas` 里做同一件事；不这样的话指针会先走完入场再跳一次。
  let previousReading: string | undefined;
  createEffect(
    () =>
      [
        layout() ? layout()!.marks.map((mark) => mark.point.value).join(',') : '',
        entryPhase(),
      ] as const,
    ([reading, phase]) => {
      if (previousReading !== undefined && reading !== previousReading && phase === 'running') {
        entryController?.finish();
      }
      previousReading = reading;
    },
  );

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

  // 时序图的标题是时间点，与横轴刻度用同一个格式化。
  const tipTitle = (): string => {
    const active = activeMark();
    if (!active) return '';
    if (type() === 'time') return (props.xFormatter ?? hourMinute)(active.point.x);
    return active.point.name;
  };

  // 占比与漏斗转化率由 core 统一计算。
  const tipExtras = (): { percentage?: number; conversion?: number }[] =>
    tooltipExtras(type(), marks(), tipItems());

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

  const rootStyle = (): JSX.CSSProperties | undefined => {
    // 只有指示器族需要这个变量：它决定 done 态「切换读数」的过渡快慢。
    if (type() !== 'gauge' && type() !== 'arcbar') return props.style;
    return {
      ...props.style,
      '--animal-chart-indicator-duration': `${updateMs()}ms`,
    } as JSX.CSSProperties;
  };

  return (
    <div
      class={rootClass()}
      style={rootStyle()}
      data-loading={supported() && props.loading ? '' : undefined}
      data-empty={!supported() || showEmpty() ? '' : undefined}
      role="figure"
      aria-label={rootLabel()}
    >
      {header()}

      {/* K 线工具条 */}
      <Show when={candlesOn()}>
        <div
          class="animal-chart__candle-toolbar"
          data-part="candle-toolbar"
          role="group"
          aria-label="K 线工具"
        >
          <label class="animal-chart__candle-advanced">
            高级模式
            <SwitchControl
              size="small"
              ariaLabel="高级模式"
              checked={visibleCandleFeatures().length === CANDLE_FEATURES.length}
              onChange={(checked) => changeCandleFeatures(checked ? [...CANDLE_FEATURES] : [])}
            />
          </label>
          <div class="animal-chart__candle-features">
            <For each={CANDLE_FEATURES}>
              {(feature) => (
                // `class` / `data-*` 不在 Button 的 props 类型里（它 Omit 掉了
                // class），所以选择器挂在外面这层；按下态仍在按钮自己身上。
                <span class="animal-chart__candle-feature" data-feature={feature}>
                  <Button
                    size="small"
                    aria-pressed={visibleCandleFeatures().includes(feature) ? 'true' : 'false'}
                    onClick={() => toggleFeature(feature)}
                  >
                    {feature === 'volume' ? '成交量' : feature === 'movingAverage' ? 'MA5 均线' : '划线'}
                  </Button>
                </span>
              )}
            </For>
          </div>
          <Show when={drawingOn()}>
            <span data-part="drawing-toggle">
              <Button
                size="small"
                aria-pressed={drawing() ? 'true' : 'false'}
                onClick={() => {
                  setDrawing((current) => !current);
                  setPendingAnchor(null);
                }}
              >
                {drawing() ? '结束划线' : '开始划线'}
              </Button>
            </span>
            <Show when={trendLines().length > 0}>
              <span data-part="drawing-undo">
                <Button size="small" onClick={() => setTrendLines((current) => current.slice(0, -1))}>
                  撤销划线
                </Button>
              </span>
            </Show>
          </Show>
        </div>
      </Show>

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
            data-entry-phase={entryPhase() === 'idle' ? undefined : entryPhase()}
            data-entry-sweep={layout()!.entry?.sweep ? '' : undefined}
            data-entry-indicator={layout()!.entry?.indicator}
            style={entryMs() > 0 ? { '--chart-entry-duration': `${entryMs()}ms` } : undefined}
            width={width()}
            height={chartHeight()}
            viewBox={`0 0 ${width()} ${chartHeight()}`}
            role="group"
            aria-label={props.ariaLabel ?? text().ariaLabel}
            onKeyDown={handleKeyDown}
            onPointerDown={() => entryController?.finish()}
            onFocusIn={() => entryController?.finish()}
            onPointerLeave={() => setActiveKey(null)}
          >
            {/* 扇区扫过遮罩：粗到填满画布的圆，靠 stroke-dashoffset 沿圆周增长。
                用 SVG mask 而不是 CSS 遮罩，中心合计与坐标层就不会被一起扫掉。 */}
            <Show when={layout()!.entry?.sweepCenter}>
              {(center) => (
                <defs>
                  <mask
                    id={sweepId}
                    maskUnits="userSpaceOnUse"
                    x="0"
                    y="0"
                    width={width()}
                    height={chartHeight()}
                  >
                    <circle
                      class="animal-chart__sweep"
                      cx={center().cx}
                      cy={center().cy}
                      r={center().radius}
                      transform={`rotate(-90 ${center().cx} ${center().cy})`}
                      fill="none"
                      stroke="#fff"
                      stroke-width={2 * center().radius}
                      pathLength="1"
                      stroke-dasharray="1 2"
                    />
                  </mask>
                </defs>
              )}
            </Show>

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

            {/* 折线族整组从左往右擦出：包住路径、十字准线与图形，
                不含背景与轴标签（那两层是静态参照物）。 */}
            <g data-entry-wipe={layout()!.entry?.wipe ? '' : undefined}>
            {/* 折线 / 面积的整条路径：不参与命中，随联动淡化 */}
            <For each={layout()!.layers}>
              {(layer) => (
                <g
                  aria-hidden="true"
                  data-entry={layer.entry?.kind}
                  data-entry-box={layer.entry?.box === 'view' ? 'view' : undefined}
                  style={entryStyle(layer, sweepId, false)}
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
            <For each={markSlots()}>
              {(slot) => {
                const mark = () => slot.read();
                const muted = (): boolean =>
                  highlight() && activeMark() !== undefined && !relatedKeys().has(slot.key);
                const chosen = (): boolean => slot.key === selectedKey();
                const hovered = (): boolean => slot.key === activeKey();
                return (
                  <g
                    data-mark=""
                    data-key={slot.key}
                    data-entry={mark().entry?.kind}
                    data-entry-box={mark().entry?.box === 'view' ? 'view' : undefined}
                    style={entryStyle(mark(), sweepId, Boolean(layout()!.entry?.sweepCenter))}
                    data-active={hovered() || chosen() ? '' : undefined}
                    data-selected={chosen() ? '' : undefined}
                    data-muted={muted() ? '' : undefined}
                    role="img"
                    tabindex={0}
                    aria-label={markLabel(mark(), format())}
                    onPointerEnter={() => activate(mark())}
                    onPointerLeave={() => deactivate(mark())}
                    onFocus={() => activate(mark())}
                    onBlur={() => deactivate(mark())}
                    onClick={() => select(mark())}
                  >
                    <ShapeView shape={() => mark().shape} />
                    {/* extra 顺序固定（进度弧 / 指针 / 轴心 / 读数），用 Repeat 按
                        位置复用节点：For 以引用为键，换读数会重建整条进度弧。 */}
                    <Repeat count={(mark().extra ?? []).length}>
                      {(index) => (
                        <ShapeView shape={() => (mark().extra ?? [])[index]} />
                      )}
                    </Repeat>
                    <Show when={mark().label}>
                      <text
                        class="animal-chart__value-label"
                        data-part="value-label"
                        x={mark().label!.x}
                        y={mark().label!.y}
                        text-anchor={mark().label!.anchor ?? 'middle'}
                        aria-hidden="true"
                      >
                        {mark().label!.text}
                      </text>
                    </Show>
                  </g>
                );
              }}
            </For>
            </g>

            {/* 手绘趋势线：最上层 */}
            <Show when={projection()}>
              {(proj) => (
                <For each={trendLines()}>
                  {(line, index) => {
                    const from = () => proj().project(line[0]);
                    const to = () => proj().project(line[1]);
                    return (
                      <Show when={from() && to()}>
                        <line
                          class="animal-chart__trend-line"
                          data-part="trend-line"
                          x1={from()!.x}
                          y1={from()!.y}
                          x2={to()!.x}
                          y2={to()!.y}
                          data-line={index()}
                        />
                      </Show>
                    );
                  }}
                </For>
              )}
            </Show>

            {/* 划线面：透明矩形，坐标直接用用户坐标系 */}
            <Show when={drawingOn() && drawing() && layout()}>
              <rect
                class="animal-chart__drawing-surface"
                data-part="drawing-surface"
                x={layout()!.plot.left}
                y={layout()!.plot.top}
                width={Math.max(0, layout()!.plot.right - layout()!.plot.left)}
                height={Math.max(0, layout()!.plot.bottom - layout()!.plot.top)}
                fill="transparent"
                tabindex={0}
                role="application"
                aria-label="划线区域：点击两次画一条趋势线，按 Escape 取消"
                onClick={onSurfaceClick}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation();
                    setPendingAnchor(null);
                  }
                }}
              />
            </Show>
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
              {(item, index) => (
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
                    <Show
                      when={
                        tipOptions().showPercentage !== false &&
                        tipExtras()[index()]?.percentage !== undefined
                      }
                    >
                      <small data-part="tooltip-percentage">
                        {type() === 'funnel' ? '较首阶段' : '占比'}{' '}
                        {format()(tipExtras()[index()]!.percentage!)}%
                      </small>
                    </Show>
                    <Show
                      when={
                        tipOptions().showPercentage !== false &&
                        tipExtras()[index()]?.conversion !== undefined
                      }
                    >
                      <small data-part="tooltip-conversion">
                        较上阶段 {format()(tipExtras()[index()]!.conversion!)}%
                      </small>
                    </Show>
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

      {/* 数据明细。只放在 root 的最末尾：它是补充材料，不该挡在图与图例之间。 */}
      <Show when={!props.loading && dataRows().length > 0}>
        <details class="animal-chart__data" data-part="data">
          <summary>
            {text().data}（{dataRows().length}）
          </summary>
          <div class="animal-chart__data-scroll">
            <table class="animal-chart__data-table" data-part="data-table">
              <caption>{captionText()}</caption>
              <thead>
                <tr>
                  <th scope="col">{text().dataSeries}</th>
                  <th scope="col">{text().dataItem}</th>
                  <th scope="col">{text().dataValue}</th>
                </tr>
              </thead>
              <tbody>
                <For each={dataRows()}>
                  {(row) => (
                    <tr>
                      <td>{row.series}</td>
                      <td>{row.name}</td>
                      <td>{row.value}</td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
        </details>
      </Show>
    </div>
  );
}
