<script setup lang="ts">
import {
  chartDataRows,
  computeChartLayout,
  createChartEntry,
  fillTemplate,
  normalizeChartData,
  hourMinute,
  tooltipExtras,
  relatedMarks,
  type ChartEntryController,
  type ChartEntryPhase,
  type ChartLayout,
  type ChartMarkLayout,
  type ChartOptions,
  type ChartShape,
} from '@animal-island/core';
import { Button } from '../button/index.js';
import { Switch } from '../switch/index.js';
import {
  CANDLE_FEATURES,
  candleProjection,
  type ChartCandleAnchor,
  type ChartCandleFeature,
} from '@animal-island/core';
import {
  computed,
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  useAttrs,
  useId,
  watch,
  type ClassValue,
  type PropType,
  type StyleValue,
  type VNodeChild,
} from 'vue';

import { useScopedMessages } from '../internal/environment.js';
import { nodeRenderer } from '../internal/render.js';
import {
  SUPPORTED_CHART_TYPES,
  type ChartDatumEvent,
  type ChartProps,
} from './types.js';

defineOptions({ name: 'Chart', inheritAttrs: false });

const props = withDefaults(defineProps<ChartProps>(), {
  type: 'column',
  categories: undefined,
  title: undefined,
  description: undefined,
  height: 300,
  width: undefined,
  colors: undefined,
  legend: true,
  tooltip: true,
  highlight: true,
  selectable: true,
  stacked: false,
  smooth: false,
  showAxes: true,
  showLabels: false,
  min: undefined,
  max: undefined,
  regions: undefined,
  valueFormatter: undefined,
  xFormatter: undefined,
  candleFeatures: undefined,
  defaultCandleFeatures: undefined,
  onCandleFeaturesChange: undefined,
  loading: false,
  emptyText: undefined,
  messages: undefined,
  ariaLabel: undefined,
  className: undefined,
  style: undefined,
  onDatumClick: undefined,
  animated: true,
  entryDuration: undefined,
  arcbarAnimation: undefined,
  gaugeNeedleAnimation: undefined,
});

const MIN_HEIGHT = 180;
const DEFAULT_ENTRY_DURATION = 800;
/** 读数更新时长：参考站 gaugeNeedleAnimation / arcbarAnimation 的默认值。 */
const DEFAULT_UPDATE_DURATION = 350;

/** 非负有限数才算有效时长；NaN / 负数 / 非数字当作没写。 */
function validDuration(value: number | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : undefined;
}

const attrs = useAttrs();
const text = useScopedMessages('chart', () => props.messages);

const plotRef = ref<HTMLElement | null>(null);
const measured = ref(0);
const hidden = ref<string[]>([]);
const activeKey = ref<string | null>(null);
const selectedKey = ref<string | null>(null);
const entryPhase = ref<ChartEntryPhase>('idle');

// ---- K 线工具 ----
// 传了 `candleFeatures` 就是受控：用户操作只发回调，状态由调用方维护。
const localCandleFeatures = ref<'advanced' | readonly ChartCandleFeature[]>(
  props.defaultCandleFeatures ?? [],
);
const requestedFeatures = computed(() => props.candleFeatures ?? localCandleFeatures.value);
const visibleCandleFeatures = computed<readonly ChartCandleFeature[]>(() => {
  if (props.type !== 'candle') return [];
  const requested = requestedFeatures.value;
  return requested === 'advanced' ? CANDLE_FEATURES : requested;
});

function changeCandleFeatures(next: ChartCandleFeature[]): void {
  if (props.candleFeatures === undefined) localCandleFeatures.value = next;
  props.onCandleFeaturesChange?.(next);
}

// 划线状态：点两次画一条，Escape 取消。
const drawing = ref(false);
const pendingAnchor = ref<ChartCandleAnchor | null>(null);
const trendLines = ref<ReadonlyArray<readonly [ChartCandleAnchor, ChartCandleAnchor]>>([]);

watch(visibleCandleFeatures, (features) => {
  // 关掉划线工具就退出编辑态，避免留下一个看不见却吃掉指针的透明面。
  if (!features.includes('drawing')) {
    drawing.value = false;
    pendingAnchor.value = null;
  }
});

const candlesOn = computed(() => props.type === 'candle');
const drawingOn = computed(() => visibleCandleFeatures.value.includes('drawing'));
const candleLabels = computed(() =>
  layout.value ? layout.value.marks.map((mark) => mark.point.name) : [],
);
const projection = computed(() =>
  layout.value && candlesOn.value ? candleProjection(layout.value, candleLabels.value) : null,
);

function toggleFeature(feature: ChartCandleFeature) {
  const current = visibleCandleFeatures.value;
  changeCandleFeatures(
    current.includes(feature)
      ? current.filter((item) => item !== feature)
      // 固定顺序：切换顺序不同不该让按钮换位置
      : CANDLE_FEATURES.filter((item) => item === feature || current.includes(item)),
  );
}

function onSurfaceClick(event: MouseEvent) {
  const surface = event.currentTarget as SVGRectElement;
  const rect = surface.getBoundingClientRect();
  const proj = projection.value;
  if (!proj || !rect.width) return;
  const anchor = proj.anchorAt(event.clientX, event.clientY, rect);
  if (!pendingAnchor.value) {
    pendingAnchor.value = anchor;
    return;
  }
  const from = proj.project(pendingAnchor.value);
  const to = proj.project(anchor);
  if (from && to && (from.x !== to.x || anchor.price !== pendingAnchor.value.price)) {
    trendLines.value = [...trendLines.value, [pendingAnchor.value, anchor] as const];
  }
  pendingAnchor.value = null;
}
let entryController: ChartEntryController | null = null;

/** 指示器动画：只有 gauge / arcbar 认自己的开关，其余类型恒为 true。 */
const indicatorAnimation = computed(() =>
  props.type === 'gauge' ? props.gaugeNeedleAnimation : props.type === 'arcbar' ? props.arcbarAnimation : true,
);
const motionEnabled = computed(() => props.animated && indicatorAnimation.value !== false);
const indicatorDuration = computed(() =>
  typeof indicatorAnimation.value === 'object'
    ? validDuration(indicatorAnimation.value.duration)
    : undefined,
);

/** 进场时长：`animated={false}` 或指示器动画关闭都不播；优先级同参考站。 */
const entryMs = computed(() =>
  motionEnabled.value
    ? (validDuration(props.entryDuration) ?? indicatorDuration.value ?? DEFAULT_ENTRY_DURATION)
    : 0,
);

/** 读数更新时长：显式配置就照用，否则 350；关闭动画时归零 → 读数瞬时切换。 */
const updateMs = computed(() =>
  motionEnabled.value ? (indicatorDuration.value ?? DEFAULT_UPDATE_DURATION) : 0,
);

/** 本轮支持的类型；其余类型渲染「尚未移植」的空态。 */
const supported = computed(() => SUPPORTED_CHART_TYPES.includes(props.type));
const chartHeight = computed(() => Math.max(MIN_HEIGHT, props.height));

// 扫过遮罩的 id 必须每张图唯一：同页多张饼图共用一个 id 会互相抢 mask。
const sweepId = `animal-chart-sweep-${useId()}`;
const width = computed(() => props.width ?? measured.value);
const format = computed<(value: number) => string>(
  () => props.valueFormatter ?? ((value: number) => String(value)),
);

/** 布局与明细共用的输入。抽出来是为了两处不会各拼一份而逐渐漂移。 */
const options = computed<ChartOptions>(() => ({
  type: props.type,
  series: props.series,
  categories: props.categories,
  colors: props.colors,
  stacked: props.stacked,
  smooth: props.smooth,
  showAxes: props.showAxes,
  showLabels: props.showLabels,
  min: props.min,
  max: props.max,
  regions: props.regions,
  xFormat: props.xFormatter,
  candleFeatures: visibleCandleFeatures.value,
}));

const layout = computed<ChartLayout | null>(() => {
  if (!supported.value || width.value <= 0) return null;
  return computeChartLayout({
    options: options.value,
    width: width.value,
    height: chartHeight.value,
    format: format.value,
    hidden: hidden.value,
  });
});

/**
 * 数据明细的行。
 *
 * 基于全量数据而不是 `layout.marks`：被图例隐藏的系列仍然要能在明细里查到，
 * 否则用户关了一个图例就再也看不到那组数字了。
 */
const dataRows = computed(() =>
  supported.value ? chartDataRows(normalizeChartData(options.value), props.type, format.value) : [],
);

const marks = computed<ChartMarkLayout[]>(() => layout.value?.marks ?? []);
const empty = computed(() => marks.value.length === 0);

/** 当前要展示的图形：锁定的优先于悬停的。 */
const activeMark = computed<ChartMarkLayout | undefined>(() => {
  const selected = marks.value.find((mark) => mark.key === selectedKey.value);
  if (selected) return selected;
  return marks.value.find((mark) => mark.key === activeKey.value);
});

const tipEnabled = computed(() => props.tooltip !== false);
const tipOptions = computed(() =>
  typeof props.tooltip === 'object' && props.tooltip !== null ? props.tooltip : {},
);

const relatedKeys = computed<Set<string>>(() => {
  const active = activeMark.value;
  const current = layout.value;
  if (!active || !current) return new Set();
  if ((tipOptions.value.trigger ?? 'axis') === 'item' || props.type === 'pie') {
    return new Set([active.key]);
  }
  return new Set(relatedMarks(current.marks, active).map((mark) => mark.key));
});

const tipItems = computed<ChartMarkLayout[]>(() => {
  const active = activeMark.value;
  if (!active) return [];
  if (relatedKeys.value.size > 0 && props.type !== 'pie') {
    return marks.value.filter((mark) => relatedKeys.value.has(mark.key));
  }
  return [active];
});

// 时序图的标题是时间点，不是数据项名称：与横轴刻度用同一个格式化。
const tipTitle = computed(() => {
  const active = activeMark.value;
  if (!active) return '';
  return props.type === 'time'
    ? (props.xFormatter ?? hourMinute)(active.point.x)
    : active.point.name;
});

// 占比与漏斗转化率由 core 统一计算。
const tipExtras = computed(() =>
  tooltipExtras(props.type, marks.value, tipItems.value as ChartMarkLayout[]),
);

/** 十字准线：分类图在活动列上画一条竖线，饼图没有「列」。 */
const crosshairLine = computed<{ x: number; y1: number; y2: number } | null>(() => {
  const active = activeMark.value;
  const current = layout.value;
  if (!tipEnabled.value || tipOptions.value.crosshair === false) return null;
  if (!active || !current || props.type === 'pie') return null;
  return { x: active.axisPosition, y1: current.plot.top, y2: current.plot.bottom };
});

const emptyContent = computed<VNodeChild>(() => {
  if (props.loading) return null;
  if (!supported.value) return fillTemplate(text.value.unsupported, { type: props.type });
  return props.emptyText ?? text.value.empty;
});

const showEmpty = computed(
  () =>
    !props.loading &&
    (!supported.value ||
      empty.value ||
      hidden.value.length === layout.value?.legend.length),
);

const hasHeader = computed(
  () => props.title !== undefined || props.description !== undefined,
);

const rootLabel = computed(
  () =>
    props.ariaLabel ??
    (typeof props.title === 'string' ? props.title : text.value.ariaLabel),
);
const svgLabel = computed(() => props.ariaLabel ?? text.value.ariaLabel);

/** 明细表的 caption：优先用无障碍名，其次标题，最后回退到默认文案。 */
const captionText = computed(() =>
  fillTemplate(text.value.dataCaption, {
    label: props.ariaLabel ?? (typeof props.title === 'string' ? props.title : text.value.ariaLabel),
  }),
);

const rootClass = computed<ClassValue>(() => [
  'animal-chart',
  `animal-chart--${props.type}`,
  props.className,
  attrs['class'] as ClassValue,
]);

const rootStyle = computed<StyleValue>(() => [
  props.style as StyleValue,
  attrs['style'] as StyleValue,
  // 只有指示器族需要这个变量：它决定 done 态「切换读数」的过渡快慢。
  props.type === 'gauge' || props.type === 'arcbar'
    ? { '--animal-chart-indicator-duration': `${updateMs.value}ms` }
    : undefined,
]);

/**
 * `class` / `style` 已单独合并；`style` 若是显式 prop 就不会出现在 attrs 里，
 * 这里再删一次，避免使用方两种写法都传时重复。
 */
const passedAttrs = computed(() => {
  const rest = { ...attrs };
  delete rest['class'];
  delete rest['style'];
  return rest;
});

const TitleContent = nodeRenderer(() => props.title);
const DescriptionContent = nodeRenderer(() => props.description);
const EmptyContent = nodeRenderer(emptyContent);

// 实测容器宽度。jsdom 与 SSR 没有 ResizeObserver，回退到 getBoundingClientRect。
let observer: ResizeObserver | null = null;

onMounted(() => {
  const element = plotRef.value;
  if (!element) return;

  const read = (): void => {
    measured.value = Math.max(0, Math.round(element.getBoundingClientRect().width));
  };

  read();

  if (typeof ResizeObserver === 'undefined') return;
  observer = new ResizeObserver(read);
  observer.observe(element);
});

// 相位机：入场时长变化时重建（换了时长就该重新走一轮）。
watch(
  entryMs,
  (duration) => {
    entryController?.dispose();
    entryController = createChartEntry({
      duration,
      onChange: (phase) => {
        entryPhase.value = phase;
      },
    });
  },
  { immediate: true },
);

// 首次画出 SVG 之后才开始观测。
// 把 `plotRef` 本身也当依赖：模板 ref 在挂载那一帧才赋值，早于它的回调
// 会看到 null，而 `observe(null)` 是「还没挂载」。
watch(
  [plotRef, () => layout.value !== null, entryMs],
  ([, hasSvg]) => {
    if (!hasSvg || !plotRef.value) return;
    entryController?.observe(plotRef.value);
  },
  { flush: 'post' },
);

// 入场途中读数变化：立刻结束入场，让 done 态的读数过渡接管。
// 参考站在 `ChartCanvas` 里做同一件事；不这样的话指针会先走完入场再跳一次。
watch(
  () => layout.value?.marks.map((mark) => mark.point.value).join(',') ?? '',
  () => {
    if (entryPhase.value === 'running') entryController?.finish();
  },
);

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  entryController?.dispose();
  entryController = null;
});

function activate(mark: ChartMarkLayout) {
  activeKey.value = mark.key;
}

function deactivate(mark: ChartMarkLayout) {
  if (activeKey.value === mark.key) activeKey.value = null;
}

function clearActive() {
  activeKey.value = null;
}

/** 把 core 给的入场描述写成自定义属性（延迟比例、缩放原点）。 */
function entryStyle(mark: ChartMarkLayout): Record<string, string> | undefined {
  if (!mark.entry) return undefined;
  const style: Record<string, string> = {
    '--chart-entry-delay-ratio': String(mark.entry.delayRatio),
  };
  if (layout.value?.entry?.sweepCenter) style['mask'] = `url(#${sweepId})`;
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
  return style;
}

function select(mark: ChartMarkLayout) {
  if (!props.selectable) return;
  selectedKey.value = selectedKey.value === mark.key ? null : mark.key;
  activeKey.value = mark.key;
  const datum: ChartDatumEvent = {
    type: props.type,
    seriesIndex: mark.point.seriesIndex,
    dataIndex: mark.point.dataIndex,
    seriesName: mark.point.seriesName,
    name: mark.point.name,
    value: mark.point.value,
  };
  props.onDatumClick?.(datum);
}

function toggleLegend(key: string) {
  hidden.value = hidden.value.includes(key)
    ? hidden.value.filter((item) => item !== key)
    : [...hidden.value, key];
}

function isHidden(key: string) {
  return hidden.value.includes(key);
}

function isSelected(mark: ChartMarkLayout) {
  return mark.key === selectedKey.value;
}

function isActive(mark: ChartMarkLayout) {
  return mark.key === activeKey.value || mark.key === selectedKey.value;
}

function isMuted(mark: ChartMarkLayout) {
  return Boolean(
    props.highlight && activeMark.value !== undefined && !relatedKeys.value.has(mark.key),
  );
}

/** 整条折线 / 面积路径随联动淡化：活动图形所属系列保持不透明。 */
function isLayerMuted(seriesIndex: number) {
  const active = activeMark.value;
  return Boolean(
    active &&
      props.highlight &&
      relatedKeys.value.size > 0 &&
      active.point.seriesIndex !== seriesIndex,
  );
}

function markLabel(mark: ChartMarkLayout) {
  return `${mark.point.seriesName} ${mark.point.name} ${format.value(mark.point.value)}`;
}

/** 提示里的数值；饼图额外附占比。 */
function tipValue(mark: ChartMarkLayout) {
  // 占比由 `tooltipExtras` 统一给出（含漏斗转化率），这里只返回数值本身。
  return format.value(mark.point.value);
}

// 键盘导航：按 DOM 顺序在图形之间移动，两端不循环。
function handleKeyDown(event: KeyboardEvent) {
  const nodes = Array.from(
    plotRef.value?.querySelectorAll<SVGElement>('[data-mark]') ?? [],
  );
  if (nodes.length === 0) return;

  const index = nodes.findIndex((node) => node === document.activeElement);

  const focusAt = (next: number): void => {
    const target = nodes[Math.max(0, Math.min(nodes.length - 1, next))];
    (target as SVGElement & { focus: () => void } | undefined)?.focus();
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
        const node = nodes[index];
        const mark = marks.value.find((item) => item.key === node.dataset['key']);
        if (mark) select(mark);
      }
      break;
    case 'Escape':
      event.preventDefault();
      selectedKey.value = null;
      activeKey.value = null;
      break;
    default:
      break;
  }
}

/** 把一个形状描述渲染成 SVG 节点（rect / circle / path / polygon / text 五选一）。 */
const ChartShapeNode = defineComponent({
  name: 'ChartShapeNode',
  props: {
    shape: { type: Object as PropType<ChartShape>, required: true },
  },
  setup(shapeProps) {
    return () => {
      const shape = shapeProps.shape;
      // rect / circle 没有 role 字段，必须先判断再读。
      const role = 'role' in shape && shape.role ? { 'data-role': shape.role } : {};

      if (shape.kind === 'rect') {
        return h('rect', {
          x: shape.x,
          y: shape.y,
          width: shape.width,
          height: shape.height,
          rx: shape.rx,
          fill: shape.fill,
          'fill-opacity': shape.fillOpacity,
        });
      }
      if (shape.kind === 'circle') {
        return h('circle', {
          cx: shape.cx,
          cy: shape.cy,
          r: shape.r,
          fill: shape.fill,
          'fill-opacity': shape.fillOpacity,
          stroke: shape.stroke,
          'stroke-width': shape.strokeWidth,
        });
      }
      if (shape.kind === 'polygon') {
        return h('polygon', {
          points: shape.points,
          fill: shape.fill,
          'fill-opacity': shape.fillOpacity,
          stroke: shape.stroke,
          'stroke-width': shape.strokeWidth,
          ...role,
        });
      }
      if (shape.kind === 'text') {
        return h(
          'text',
          {
            x: shape.x,
            y: shape.y,
            'text-anchor': shape.anchor ?? 'middle',
            // 只有环形中心与词云写 central；其余用 SVG 默认 baseline，与参考站一致。
            'dominant-baseline': shape.baseline,
            fill: shape.fill,
            'font-size': shape.fontSize,
            'font-weight': shape.fontWeight,
            ...(shape.role ? { 'data-role': shape.role } : {}),
          },
          shape.text,
        );
      }
      return h('path', {
        d: shape.d,
        fill: shape.fill,
        'fill-opacity': shape.fillOpacity,
        stroke: shape.stroke,
        'stroke-width': shape.strokeWidth,
        // 虚线属于几何描述（网格线的 `3 6`），颜色仍然交给样式层。
        'stroke-dasharray': shape.dash,
        // 进度弧的比例：`1 - 比例`。入场与读数更新都靠这个属性的过渡。
        'stroke-dashoffset': shape.dashOffset,
        visibility: shape.hidden ? 'hidden' : undefined,
        // 指针的角度只走 CSS transform：几何固定，读数更新才有过渡。
        style:
          shape.rotate !== undefined
            ? {
                '--animal-chart-needle-angle': `${shape.rotate}deg`,
                '--animal-chart-needle-origin': `${shape.originX ?? 0}px ${shape.originY ?? 0}px`,
              }
            : undefined,
        'stroke-linecap': shape.stroke ? 'round' : undefined,
        'stroke-linejoin': shape.stroke ? 'round' : undefined,
        // 进度弧把长度归一，入场时 `stroke-dasharray: 1` 才能当「描出的比例」。
        // 不能全局加 —— 网格线的 `3 6` 虚线也靠 dash 实现，归一后会被破坏。
        ...(shape.role === 'progress' ? { pathLength: 1 } : {}),
        ...role,
      });
    };
  },
});
</script>

<template>
  <div
    v-bind="passedAttrs"
    :class="rootClass"
    :style="rootStyle"
    role="figure"
    :aria-label="rootLabel"
    :data-loading="supported && loading ? '' : undefined"
    :data-empty="supported ? (showEmpty ? '' : undefined) : ''"
  >
    <div v-if="hasHeader" class="animal-chart__header" data-part="header">
      <div v-if="title !== undefined" class="animal-chart__title" data-part="title">
        <TitleContent />
      </div>
      <div
        v-if="description !== undefined"
        class="animal-chart__description"
        data-part="description"
      >
        <DescriptionContent />
      </div>
    </div>

    <!-- K 线工具条：只有 candle 才有 -->
    <div
      v-if="candlesOn"
      class="animal-chart__candle-toolbar"
      data-part="candle-toolbar"
      role="group"
      aria-label="K 线工具"
    >
      <label class="animal-chart__candle-advanced">
        高级模式
        <Switch
          size="small"
          aria-label="高级模式"
          :checked="visibleCandleFeatures.length === CANDLE_FEATURES.length"
          :on-change="
            (checked: boolean) => changeCandleFeatures(checked ? [...CANDLE_FEATURES] : [])
          "
        />
      </label>
      <div class="animal-chart__candle-features">
        <Button
          v-for="feature in CANDLE_FEATURES"
          :key="feature"
          size="small"
          class="animal-chart__candle-feature"
          :aria-pressed="visibleCandleFeatures.includes(feature)"
          :data-feature="feature"
          @click="toggleFeature(feature)"
        >
          {{
            feature === 'volume'
              ? '成交量'
              : feature === 'movingAverage'
                ? 'MA5 均线'
                : '划线'
          }}
        </Button>
      </div>
      <template v-if="drawingOn">
        <Button
          size="small"
          data-part="drawing-toggle"
          :aria-pressed="drawing"
          @click="
            drawing = !drawing;
            pendingAnchor = null;
          "
        >
          {{ drawing ? '结束划线' : '开始划线' }}
        </Button>
        <Button
          v-if="trendLines.length"
          size="small"
          data-part="drawing-undo"
          @click="trendLines = trendLines.slice(0, -1)"
        >
          撤销划线
        </Button>
      </template>
    </div>

    <div
      ref="plotRef"
      class="animal-chart__plot"
      data-part="plot"
      :data-horizontal="type === 'bar' ? '' : undefined"
      :style="{ minHeight: `${chartHeight}px` }"
    >
      <template v-if="supported">
        <svg
          v-if="layout && width > 0"
          class="animal-chart__svg"
          data-part="svg"
          :data-entry-phase="entryPhase === 'idle' ? undefined : entryPhase"
          :data-entry-sweep="layout.entry?.sweep ? '' : undefined"
          :data-entry-indicator="layout.entry?.indicator"
          :style="entryMs > 0 ? { '--chart-entry-duration': `${entryMs}ms` } : undefined"
          :width="width"
          :height="chartHeight"
          :viewBox="`0 0 ${width} ${chartHeight}`"
          role="group"
          :aria-label="svgLabel"
          @keydown="handleKeyDown"
          @pointerdown="entryController?.finish()"
          @focusin="entryController?.finish()"
          @pointerleave="clearActive"
        >
          <!-- 扇区扫过遮罩：粗到填满画布的圆，靠 stroke-dashoffset 沿圆周增长。
               用 SVG mask 而不是 CSS 遮罩，中心合计与坐标层就不会被一起扫掉。 -->
          <defs v-if="layout.entry?.sweepCenter">
            <mask
              :id="sweepId"
              maskUnits="userSpaceOnUse"
              x="0"
              y="0"
              :width="width"
              :height="chartHeight"
            >
              <circle
                class="animal-chart__sweep"
                :cx="layout.entry.sweepCenter.cx"
                :cy="layout.entry.sweepCenter.cy"
                :r="layout.entry.sweepCenter.radius"
                :transform="`rotate(-90 ${layout.entry.sweepCenter.cx} ${layout.entry.sweepCenter.cy})`"
                fill="none"
                stroke="#fff"
                :stroke-width="2 * layout.entry.sweepCenter.radius"
                pathLength="1"
                stroke-dasharray="1 2"
              />
            </mask>
          </defs>

          <!-- 装饰层：网格、零线、雷达环、中心合计、地图的无数据区域。
               颜色由样式层按 data-role 决定，core 只给几何。 -->
          <g v-if="layout.background.length" data-part="background" aria-hidden="true">
            <ChartShapeNode
              v-for="(shape, index) in layout.background"
              :key="`bg-${index}`"
              :shape="shape"
            />
          </g>

          <g
            v-if="layout.ticks.length > 0 || layout.categories.length > 0"
            data-part="axis-label"
            aria-hidden="true"
          >
            <text
              v-for="(tick, index) in layout.ticks"
              :key="`tick-${index}`"
              class="animal-chart__axis-label"
              :x="tick.textX"
              :y="tick.textY"
              :text-anchor="tick.anchor"
            >
              {{ tick.text }}
            </text>
            <text
              v-for="(label, index) in layout.categories"
              :key="`cat-${index}`"
              class="animal-chart__axis-label"
              :x="label.x"
              :y="label.y"
              :text-anchor="label.anchor"
            >
              {{ label.text }}
            </text>
          </g>

          <!-- 折线族整组从左往右擦出：包住路径、十字准线与图形，
               不含背景与轴标签（那两层是静态参照物）。 -->
          <g :data-entry-wipe="layout.entry?.wipe ? '' : undefined">
          <!-- 折线 / 面积的整条路径：不参与命中，随联动淡化 -->
          <g
            v-for="layer in layout.layers"
            :key="`layer-${layer.seriesIndex}`"
            aria-hidden="true"
            :data-entry="layer.entry?.kind"
            :data-entry-box="layer.entry?.box === 'view' ? 'view' : undefined"
            :style="
              layer.entry ? { '--chart-entry-delay-ratio': String(layer.entry.delayRatio) } : undefined
            "
            :opacity="isLayerMuted(layer.seriesIndex) ? 0.24 : 1"
          >
            <ChartShapeNode
              v-for="(shape, index) in layer.shapes"
              :key="`s-${index}`"
              :shape="shape"
            />
          </g>

          <!-- 十字准线：分类图在活动列上画一条竖线，饼图没有「列」 -->
          <line
            v-if="crosshairLine"
            class="animal-chart__crosshair"
            data-part="crosshair"
            aria-hidden="true"
            :x1="crosshairLine.x"
            :y1="crosshairLine.y1"
            :x2="crosshairLine.x"
            :y2="crosshairLine.y2"
          />

          <!-- 数据图形 -->
          <g
            v-for="mark in marks"
            :key="mark.key"
            data-mark=""
            :data-key="mark.key"
            :data-entry="mark.entry?.kind"
            :data-entry-box="mark.entry?.box === 'view' ? 'view' : undefined"
            :style="entryStyle(mark)"
            :data-active="isActive(mark) ? '' : undefined"
            :data-selected="isSelected(mark) ? '' : undefined"
            :data-muted="isMuted(mark) ? '' : undefined"
            role="img"
            tabindex="0"
            :aria-label="markLabel(mark)"
            @pointerenter="activate(mark)"
            @pointerleave="deactivate(mark)"
            @focus="activate(mark)"
            @blur="deactivate(mark)"
            @click="select(mark)"
          >
            <ChartShapeNode :shape="mark.shape" />
            <ChartShapeNode
              v-for="(shape, index) in mark.extra || []"
              :key="`extra-${index}`"
              :shape="shape"
            />
            <text
              v-if="mark.label"
              class="animal-chart__value-label"
              data-part="value-label"
              :x="mark.label.x"
              :y="mark.label.y"
              :text-anchor="mark.label.anchor ?? 'middle'"
              aria-hidden="true"
            >
              {{ mark.label.text }}
            </text>
          </g>
          </g>

          <!-- 手绘趋势线：最上层，盖住图形 -->
          <template v-if="projection">
            <line
              v-for="(line, index) in trendLines"
              :key="`trend-${index}`"
              v-show="projection.project(line[0]) && projection.project(line[1])"
              class="animal-chart__trend-line"
              data-part="trend-line"
              :x1="projection.project(line[0])?.x"
              :y1="projection.project(line[0])?.y"
              :x2="projection.project(line[1])?.x"
              :y2="projection.project(line[1])?.y"
            />
          </template>

          <!-- 划线面：透明矩形，只在编辑态出现；坐标直接用用户坐标系 -->
          <rect
            v-if="drawingOn && drawing && layout"
            class="animal-chart__drawing-surface"
            data-part="drawing-surface"
            :x="layout.plot.left"
            :y="layout.plot.top"
            :width="Math.max(0, layout.plot.right - layout.plot.left)"
            :height="Math.max(0, layout.plot.bottom - layout.plot.top)"
            fill="transparent"
            tabindex="0"
            role="application"
            aria-label="划线区域：点击两次画一条趋势线，按 Escape 取消"
            @click="onSurfaceClick"
            @keydown.escape.stop="pendingAnchor = null"
          />
        </svg>

        <!-- 提示 -->
        <div
          v-if="tipEnabled && activeMark"
          class="animal-chart__tooltip"
          data-part="tooltip"
          role="status"
          :style="{ left: `${activeMark.x}px`, top: `${activeMark.y - 10}px` }"
        >
          <div class="animal-chart__tooltip-title" data-part="tooltip-title">
            {{ tipTitle }}
          </div>
          <div
            v-for="(item, index) in tipItems"
            :key="item.key"
            class="animal-chart__tooltip-item"
            data-part="tooltip-item"
          >
            <span
              class="animal-chart__swatch"
              data-part="swatch"
              :style="{ background: item.point.color }"
              aria-hidden="true"
            />
            <span v-if="type !== 'pie'">{{ item.point.seriesName }}</span>
            <span class="animal-chart__tooltip-value" data-part="tooltip-value">
              {{ tipValue(item) }}
              <small
                v-if="
                  tipOptions.showPercentage !== false &&
                  tipExtras[index]?.percentage !== undefined
                "
                data-part="tooltip-percentage"
              >
                {{ type === 'funnel' ? '较首阶段' : '占比' }}
                {{ format(tipExtras[index]!.percentage!) }}%
              </small>
              <small
                v-if="
                  tipOptions.showPercentage !== false &&
                  tipExtras[index]?.conversion !== undefined
                "
                data-part="tooltip-conversion"
              >
                较上阶段 {{ format(tipExtras[index]!.conversion!) }}%
              </small>
            </span>
          </div>
        </div>

        <div v-if="showEmpty" class="animal-chart__empty" data-part="empty">
          <EmptyContent />
        </div>

        <div v-if="loading" class="animal-chart__loading" data-part="loading">
          {{ text.loading }}
        </div>
      </template>

      <!-- 未移植的类型：不画任何图形，但仍保留标题与说明 -->
      <template v-else>
        <div class="animal-chart__empty" data-part="empty">
          <EmptyContent />
        </div>
      </template>
    </div>

    <ul
      v-if="supported && legend && layout && layout.legend.length > 0"
      class="animal-chart__legend"
      data-part="legend"
      :aria-label="text.legend"
    >
      <li v-for="entry in layout.legend" :key="entry.key">
        <button
          type="button"
          class="animal-chart__legend-item"
          data-part="legend-item"
          :data-hidden="isHidden(entry.key) ? '' : undefined"
          :aria-pressed="!isHidden(entry.key)"
          @click="toggleLegend(entry.key)"
        >
          <span
            class="animal-chart__swatch"
            data-part="swatch"
            :style="{ background: entry.color }"
            aria-hidden="true"
          />{{ entry.name }}
        </button>
      </li>
    </ul>

    <!-- 数据明细。只放在 root 的最末尾：它是补充材料，不该挡在图与图例之间。 -->
    <details v-if="!loading && dataRows.length > 0" class="animal-chart__data" data-part="data">
      <summary>{{ text.data }}（{{ dataRows.length }}）</summary>
      <div class="animal-chart__data-scroll">
        <table class="animal-chart__data-table" data-part="data-table">
          <caption>{{ captionText }}</caption>
          <thead>
            <tr>
              <th scope="col">{{ text.dataSeries }}</th>
              <th scope="col">{{ text.dataItem }}</th>
              <th scope="col">{{ text.dataValue }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in dataRows" :key="row.key">
              <td>{{ row.series }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.value }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </details>
  </div>
</template>
