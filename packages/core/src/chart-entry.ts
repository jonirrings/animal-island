/**
 * 进场动画的「怎么动」与「什么时候动」。
 *
 * 分成两件事：
 *   1. `applyChartEntry` 给布局标上入场编排（每个图形的类别与延迟、整组是擦出
 *      还是扫过、指示器是弧还是指针）。这是纯几何，放 core，四框架只负责把值
 *      写到 DOM 上。
 *   2. `createChartEntry` 是一个框架无关的相位机：idle → pending → running →
 *      done，负责「图表首次可见时才开始」「减少动效时直接结束」「入场中途交互
 *      就提前结束」。四框架各自在挂载时创建它。
 *
 * 为什么相位机不放各框架：它有三处容易写错的时序（双 rAF、IO 触发、计时器
 * 清理），四份实现必然漂移，而漂移的表现是「某个框架的图不出现」——很难发现。
 *
 * 各族的方式与参考站一致：
 *   柱 / 山峰        从底部长高              grow-y
 *   条               从左边长宽              grow-x
 *   漏斗             从顶边展开              grow-top
 *   折线 / 面积 / 混合 / 时序 / K 线  整组从左往右擦出（wipe）+ 各自的图形动画
 *   饼 / 环 / 玫瑰    从 12 点顺时针扫过       sweep
 *   雷达             从中心放大              scale
 *   散点 / 气泡       从中心放大              scale
 *   词云             由小放大（不全隐藏）      shrink
 *   地图             填充色渐变              fill
 *   圆弧进度 / 仪表盘 整组擦出 + 进度弧增长 + 指针从起点转到位（indicator）
 */

import type { ChartLayer, ChartLayout, ChartMarkLayout, ChartType } from './chart.js';

/** 一个数据图形的入场方式。 */
export type ChartEntryKind =
  /** 从底部长到目标高度：柱状图、山峰 */
  | 'grow-y'
  /** 从左侧长到目标宽度：条状图 */
  | 'grow-x'
  /** 从顶边向下展开：漏斗图 */
  | 'grow-top'
  /** 从自身中心放大：散点、气泡、雷达 */
  | 'scale'
  /** 由小放大但不完全消失：词云（原版 0.55 倍） */
  | 'shrink'
  /** 填充色从底色过渡到实际色：地图区域 */
  | 'fill'
  /** 淡入：没有明显「生长方向」的图形 */
  | 'fade'
  /**
   * 图形本身不动，交给整组机制（wipe / sweep / 进度弧）控制。
   *
   * 折线族、扇区族、圆弧仪表都属于这一类。参考站里它们的图形元素**没有**
   * 入场类，只有 `.label` 淡入 —— 如果这里也给图形加 opacity，就会和擦出
   * 叠成「先淡入再擦出」两层，看起来比原版多一顿。
   */
  | 'none';

/** 一个数据图形的入场描述。 */
export interface ChartEntry {
  kind: ChartEntryKind;
  /**
   * 起点延迟占入场总时长的比例（0–1），用于逐项错开。
   *
   * 用比例而不是毫秒：参考站的 specialize 三族把延迟写成
   * `calc(var(--chart-entry-duration) * var(--entry-stagger))`，选 2 秒入场时
   * 错开跨度也跟着拉长。写死毫秒会在长时长下显得「几乎同时」。
   */
  delayRatio: number;
  /**
   * 缩放原点参照的盒子。
   *
   * 参考站在柱 / 条 / 雷达上用 `transform-box: view-box` —— 绕**画布**中心缩放，
   * 而不是绕图形自己的包围盒。这不是可以抹平的细节：前者柱子从画布中线向上下
   * 撑开，后者从柱子底部往上长，目视完全不同。
   */
  box?: 'fill' | 'view';
  /**
   * 缩放 / 旋转的中心，**用户坐标系**里的像素点。
   *
   * 只有指针这类「必须绕某个具体点转」的图形才需要：`transform-box: view-box`
   * 下 px 值按 viewBox 解析，才能对上轴心。
   *
   * 其余图形一律不传 —— `fill-box` 下 px 是相对元素自身包围盒解析的，把画布
   * 坐标写进去会让原点跑到元素外面，缩放看起来像「从远处飞进来」。
   */
  originX?: number;
  originY?: number;
  /**
   * 指针的起始角度（度，视觉坐标：0 指向右侧、顺时针为正）。
   * 仅仪表盘的指针用：从起点角转到位，而不是缩放。
   */
  startAngle?: number;
  /**
   * 进度弧的起始位置占**该弧段**的比例（0–1）。仪表盘从零刻度入场；
   * min 为 0 时恒为 0（不写变量，与原来一致）。
   */
  arcStart?: number;
}

/**
 * 整个绘图区的入场方式。
 *
 * 与单个图形的动画是两件事，可以同时存在：折线图既「整组擦出」又「点淡入」。
 */
export interface ChartLayoutEntry {
  /** 内容从左往右擦出：折线、面积、混合、时序、K 线 */
  wipe?: boolean;
  /** 扇区从 12 点顺时针扫过：饼、环、玫瑰 */
  sweep?: boolean;
  /**
   * 扫过遮罩的圆形参数（用户坐标）。
   *
   * 参考站用一条「描边粗到填满画布」的圆做遮罩，靠 `stroke-dashoffset` 从 1 到 0
   * 让可见弧段沿圆周增长。半径取 `hypot(cx, cy) / 2`，配合 `strokeWidth: 2R`
   * 正好覆盖整张画布 —— 不是数据半径 `radius`。
   */
  sweepCenter?: { cx: number; cy: number; radius: number };
  /**
   * 指示器族（圆弧进度 / 仪表盘）：进度弧按描边长度增长，
   * 仪表盘另有指针从起点角转到位。
   */
  indicator?: 'arc' | 'needle';
}

/** 每种类型的入场编排。 */
interface EntryPlan extends ChartLayoutEntry {
  mark: ChartEntryKind;
  /** 缩放原点参照画布还是图形自身；缺省 fill */
  box?: 'fill' | 'view';
  /**
   * 逐项延迟的跨度占入场总时长的比例。
   *
   * 只有 reference 站里带 `--entry-stagger` 的特种三族（漏斗 / 词云 / 地图）
   * 有这一档：原版是 `0.3 * index / (count - 1)`。柱、条、折线、扇区、散点、
   * 雷达、指示器在原版里都没有 `transition-delay`，必须保持 0。
   */
  staggerRatio: number;
  /**
   * 整组图层是否也随入场缩放。
   *
   * 只有雷达需要：参考站把 `.radar` 同时挂在面积 polygon 与数据点 circle 上，
   * 两者一起从画布中心放大。折线 / 面积的路径层不缩 —— 它们靠整组擦出。
   */
  layer?: boolean;
}

const PLANS: Record<ChartType, EntryPlan> = {
  // 柱 / 条 / 山峰在参考站都是 `.vertical` / `.horizontal`：绕画布中心缩放。
  // 参考站的 cartesian-entry 里没有 `transition-delay`，所以全部同时入场。
  column: { mark: 'grow-y', box: 'view', staggerRatio: 0 },
  bar: { mark: 'grow-x', box: 'view', staggerRatio: 0 },
  mount: { mark: 'grow-y', box: 'view', staggerRatio: 0 },
  // 折线族：整组擦出，图形本身**不动**。参考站的 `shapes[line]` 就是
  // `g[clip-path] [role="button"]` —— 图形元素上没有入场类，只有 `.label` 淡入。
  line: { mark: 'none', wipe: true, staggerRatio: 0 },
  area: { mark: 'none', wipe: true, staggerRatio: 0 },
  // mix 的柱子随整组擦出，本身**不缩放**：参考站的 `growsFromBaseline` 只含
  // column / bar / mount，mix 的柱元素没有入场类。给它再叠一层 grow-y 会比
  // 原版多一次「长高」。
  mix: { mark: 'none', wipe: true, staggerRatio: 0 },
  time: { mark: 'none', wipe: true, staggerRatio: 0 },
  candle: { mark: 'none', wipe: true, staggerRatio: 0 },
  scatter: { mark: 'scale', staggerRatio: 0 },
  bubble: { mark: 'scale', staggerRatio: 0 },
  // 扇区族由 sweep 统一控制显现，图形本身不再缩放（否则会双重动画）。
  pie: { mark: 'none', sweep: true, staggerRatio: 0 },
  ring: { mark: 'none', sweep: true, staggerRatio: 0 },
  rose: { mark: 'none', sweep: true, staggerRatio: 0 },
  // 雷达也是 view-box：原版 `.radar` 没设 transform-box，默认就是 view-box。
  // 面积轮廓与数据点共用这个类，所以整组图层也要一起缩放。
  radar: { mark: 'scale', box: 'view', staggerRatio: 0, layer: true },
  // 特种图三族在参考站用 `calc(duration * 0.7)`，且带 `--entry-stagger`，
  // 延迟跨度是入场时长的 0.3 倍。样式里按 kind 认这三族。
  funnel: { mark: 'grow-top', staggerRatio: 0.3 },
  word: { mark: 'shrink', staggerRatio: 0.3 },
  map: { mark: 'fill', staggerRatio: 0.3 },
  // 圆弧与仪表只靠进度弧 / 指针，图形本身不动。
  arcbar: { mark: 'none', indicator: 'arc', staggerRatio: 0 },
  gauge: { mark: 'none', indicator: 'needle', staggerRatio: 0 },
};

/** 取某种类型的入场编排。 */
export function chartEntryPlan(type: ChartType): EntryPlan {
  return PLANS[type] ?? { mark: 'fade', staggerRatio: 0 };
}

/**
 * 给布局标上入场信息。
 *
 * 延迟只有特种三族有（见 `staggerRatio`），其余类型在原版里同时入场。
 * 特种族的延迟按「索引 × 0.3 / (项数 - 1)」算成比例，由组件乘以入场时长。
 */
export function applyChartEntry(layout: ChartLayout, type: ChartType): ChartLayout {
  const plan = chartEntryPlan(type);
  const marks: ChartMarkLayout[] = layout.marks.map((mark, index) => {
    return {
      ...mark,
      entry: {
        kind: plan.mark,
        delayRatio: staggerRatio(index, layout.marks.length, plan.staggerRatio),
        box: plan.box ?? 'fill',
        // 缩放 / 旋转中心。参考站把两类原点都内联在元素上：
        //   柱 / 山峰 → `0 ${baseline}px`（从基线长）
        //   条        → `${zeroX}px 0`（从零刻度线长）
        //   仪表指针  → `${cx}px ${cy}px`（cy = height / 2 + 20，不是垂心中线）
        // 都由布局给出。不传时用 CSS 默认 —— `fill-box` 下是元素自身中心
        // （散点 / 气泡 / 词云），`view-box` 下是画布中心（雷达）。
        originX: mark.entryHint?.originX,
        originY: mark.entryHint?.originY,
        // 指针从「零刻度」而不是量程起点转到位；布局按 min 算好起始角。
        startAngle: plan.indicator === 'needle' ? (mark.entryHint?.startAngle ?? 0) : undefined,
        arcStart: plan.indicator === 'needle' ? mark.entryHint?.arcStart : undefined,
      },
    };
  });

  // 图层：只有雷达这类「整组一起缩放」的族需要。原点取画布中心（view-box 的
  // 50% 50%），与参考站内联的 `transformOrigin: ${cx}px ${cy}px` 等价 ——
  // 雷达的 cx / cy 就是画布中心。
  const layers: ChartLayer[] = plan.layer
    ? layout.layers.map((layer) => ({
        ...layer,
        entry: {
          kind: plan.mark,
          delayRatio: 0,
          box: plan.box ?? 'fill',
        },
      }))
    : layout.layers;

  return {
    ...layout,
    marks,
    layers,
    entry: {
      wipe: plan.wipe,
      sweep: plan.sweep,
      // 遮罩要罩满整张画布，所以半径是「中心到角落」的一半，而不是数据半径。
      sweepCenter:
        plan.sweep && layout.polarPlot
          ? {
              cx: layout.polarPlot.cx,
              cy: layout.polarPlot.cy,
              radius: Math.hypot(layout.polarPlot.cx, layout.polarPlot.cy) / 2,
            }
          : undefined,
      indicator: plan.indicator,
    },
  };
}

/**
 * 逐项延迟比例。
 *
 * `ratio` 是「从第一项到最后一项的总跨度」占入场时长的比例。只有一项时不延迟。
 * 保留 4 位小数，避免把 `0.30000000000000004` 之类的浮点噪声写进 style。
 */
export function staggerRatio(index: number, total: number, ratio: number): number {
  if (total <= 1 || ratio <= 0) return 0;
  return Math.round(((index / (total - 1)) * ratio) * 10000) / 10000;
}

/** 相位。`idle` 表示还没开始观测，`done` 表示不再动。 */
export type ChartEntryPhase = 'idle' | 'pending' | 'running' | 'done';

export interface ChartEntryOptions {
  /** 入场时长（毫秒）；<= 0 视为「不播动画」，直接进 done */
  duration: number;
  /** 相位变化回调。`pending` 是起始态，`running` 才带过渡。 */
  onChange: (phase: ChartEntryPhase) => void;
}

export interface ChartEntryController {
  /** 开始观测。图表首次进入视口时触发；元素不可见会一直停在 idle。 */
  observe(element: Element | null): void;
  /** 重新播一次（示例里的「重播入场动画」）。 */
  restart(): void;
  /** 交互打断：立刻结束到 done，避免动画盖住用户操作 */
  finish(): void;
  /** 清理定时器、IO 与事件监听 */
  dispose(): void;
}

/**
 * 建一个相位机。
 *
 * 状态推进与参考站一致：先 `pending`（起始样式），跨两帧后 `running`
 * （带过渡的目标样式）。只跨一帧在某些浏览器里仍会被合并成「没有过渡」。
 */
export function createChartEntry(options: ChartEntryOptions): ChartEntryController {
  let phase: ChartEntryPhase = 'idle';
  let element: Element | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let frame: number | undefined;
  let observer: IntersectionObserver | undefined;
  let media: MediaQueryList | undefined;
  let onPreference: ((event: MediaQueryListEvent) => void) | undefined;
  let disposed = false;

  const setPhase = (next: ChartEntryPhase): void => {
    if (disposed || phase === next) return;
    phase = next;
    options.onChange(next);
  };

  /** 读相位。用函数而不是直接读变量：赋值分析会把变窄的类型带进分支。 */
  const currentPhase = (): ChartEntryPhase => phase;

  const clearTimers = (): void => {
    if (timer !== undefined) clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    timer = undefined;
    frame = undefined;
    observer?.disconnect();
    observer = undefined;
    // 减少动效监听也要解绑：图表重建（换时长、重播）会创建新的相位机，
    // 旧的不摘监听就会在媒体查询变化时回调已卸载的组件。
    if (media && onPreference) media.removeEventListener?.('change', onPreference);
    media = undefined;
    onPreference = undefined;
  };

  const reducedMotion = (): boolean =>
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  const run = (): void => {
    if (disposed || phase === 'running' || phase === 'done') return;
    observer?.disconnect();
    observer = undefined;
    // 双 rAF：第一帧可能仍早于起始样式的首帧绘制，合并两帧后浏览器才会产生过渡。
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        if (disposed) return;
        setPhase('running');
        timer = setTimeout(() => setPhase('done'), options.duration);
      });
    });
  };

  const start = (): void => {
    if (disposed) return;
    if (options.duration <= 0 || reducedMotion()) {
      setPhase('done');
      return;
    }
    setPhase('pending');
  };

  return {
    observe(next) {
      if (disposed) return;
      // 同一元素重复 observe 不该重播：某些框架（Solid / Svelte）在数据更新时
      // 会重新求值依赖并再次调用 observe，把相位机从 done 拉回 pending ——
      // 表现是「切读数时整张图又入場一次」，弧先缩回 0 再长。
      // 相位机已经播完就不动；只有元素换了（重挂载）才重新开始。
      const sameElement = next !== null && next === element;
      element = next;
      clearTimers();
      if (!element) {
        setPhase('idle');
        return;
      }
      if (sameElement && currentPhase() === 'done') return;
      start();
      if (currentPhase() === 'done') return;
      media =
        typeof window !== 'undefined'
          ? window.matchMedia?.('(prefers-reduced-motion: reduce)')
          : undefined;
      onPreference = (event) => {
        if (event.matches) setPhase('done');
      };
      media?.addEventListener?.('change', onPreference);
      if (typeof IntersectionObserver === 'undefined') {
        run();
        return;
      }
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) run();
      });
      observer.observe(element);
    },
    restart() {
      if (disposed) return;
      clearTimers();
      phase = 'idle';
      if (!element) {
        setPhase('idle');
        return;
      }
      start();
      // `start` 可能已经把相位推到 `done`（时长为 0 或减少动效）；
      // 用函数读回，否则 TS 会按前面的赋值把 phase 窄化成 `idle`。
      if (currentPhase() !== 'done') run();
    },
    finish() {
      if (phase === 'pending' || phase === 'running') {
        clearTimers();
        setPhase('done');
      }
    },
    dispose() {
      disposed = true;
      clearTimers();
    },
  };
}
