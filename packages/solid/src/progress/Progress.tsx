import { Show, createEffect, createMemo, createSignal, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type ProgressSize = 'small' | 'middle' | 'large';
export type ProgressInfoPosition = 'inside' | 'right' | 'top';
export type ProgressVariant = 'sweet-corner' | 'forest-grove' | 'starry-camp' | 'coffee-break';
export type ProgressTone = 'mint' | 'yellow' | 'green' | 'brown' | 'pink';

export interface ProgressProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'color'> {
  /** 当前百分比，0–100 */
  percent: number;
  /** 尺寸 */
  size?: ProgressSize;
  /** fill 背景场景图；只输出 data-scene，图片走 --animal-scene-* 变量 */
  variant?: ProgressVariant;
  /** 预设配色；mint 为默认渐变。variant / color 优先于它 */
  tone?: ProgressTone;
  /** 自定义 fill 颜色 */
  color?: string;
  /** 是否在 fill 上叠加波浪装饰 */
  wave?: boolean;
  /** 波浪是否播放 */
  animated?: boolean;
  /** 是否显示百分比文字 */
  showInfo?: boolean;
  /** 自定义文字格式化 */
  infoFormat?: (percent: number) => string;
  /** 百分比文字位置 */
  infoPosition?: ProgressInfoPosition;
  /** fill 宽度动画时长（秒），0 = 不动画 */
  duration?: number;
  /** progressbar 的无障碍标签 */
  ariaLabel?: string;
  /** 关联外部可见标题的 id */
  ariaLabelledby?: string;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

const INSIDE_MIN_FILL = 18;

/**
 * Progress —— L0（tools/contracts/contracts/progress.ts）。
 *
 * 场景图不打包进组件（§5.6）：fill 只输出 data-scene，样式读 --animal-scene-*。
 */
export function Progress(props: ProgressProps): JSX.Element {
  const rest = omit(
    props,
    'percent',
    'size',
    'variant',
    'tone',
    'color',
    'wave',
    'animated',
    'showInfo',
    'infoFormat',
    'infoPosition',
    'duration',
    'ariaLabel',
    'ariaLabelledby',
    'class',
  );

  const [track, setTrack] = createSignal<HTMLDivElement>();
  const [trackWidth, setTrackWidth] = createSignal(0);

  const safePercent = createMemo(() => {
    const value = props.percent;
    if (typeof value !== 'number' || Number.isNaN(value)) return 0;
    return Math.max(0, Math.min(100, value));
  });

  const renderedInfo = createMemo(() =>
    props.infoFormat
      ? props.infoFormat(safePercent())
      : `${Math.round(safePercent())}%`,
  );

  const size = createMemo(() => props.size ?? 'middle');
  const position = createMemo(() => props.infoPosition ?? 'right');
  const duration = createMemo(() => props.duration ?? 0.6);

  createEffect(
    () => track(),
    (element) => {
      if (!element) return;
      setTrackWidth(element.clientWidth);
      if (typeof ResizeObserver === 'undefined') return;

      const observer = new ResizeObserver(() => setTrackWidth(element.clientWidth));
      observer.observe(element);
      return () => observer.disconnect();
    },
  );

  const fillStyle = createMemo(() => {
    const base: JSX.CSSProperties = {
      width: `${safePercent()}%`,
      'transition-duration': `${duration()}s`,
    };
    if (props.variant) {
      base['background-repeat'] = 'no-repeat';
      base['background-position'] = 'left top';
      base['background-size'] = trackWidth() > 0 ? `${trackWidth()}px auto` : '100% auto';
    } else if (props.color) {
      base['background-color'] = props.color;
      base['background-image'] =
        'linear-gradient(180deg, rgb(255 255 255 / 24%), transparent 60%, rgb(61 52 40 / 8%))';
    }
    return base;
  });

  const insideVisible = createMemo(
    () => Boolean(props.showInfo ?? true) && position() === 'inside' && safePercent() >= INSIDE_MIN_FILL,
  );
  const insideFallback = createMemo(
    () => Boolean(props.showInfo ?? true) && position() === 'inside' && safePercent() < INSIDE_MIN_FILL,
  );
  const wavePlaying = createMemo(
    () => Boolean(props.wave) && props.animated !== false && safePercent() > 0 && safePercent() < 100,
  );

  const rootClass = createMemo(() =>
    ['animal-progress', props.class ?? ''].filter(Boolean).join(' '),
  );

  return (
    <div
      {...rest}
      class={rootClass()}
      data-part="root"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(safePercent())}
      aria-valuetext={renderedInfo()}
      aria-label={props.ariaLabel}
      aria-labelledby={props.ariaLabelledby}
    >
      <div class={['animal-progress__row', `animal-progress__row--${position()}`].join(' ')} data-part="row">
        <Show when={(props.showInfo ?? true) && position() === 'top'}>
          <div class="animal-progress__info animal-progress__info--top" data-part="info">
            {renderedInfo()}
          </div>
        </Show>

        <div
          ref={setTrack}
          class={['animal-progress__track', `animal-progress__track--${size()}`].join(' ')}
          data-part="track"
        >
          <div
            class="animal-progress__fill"
            data-part="fill"
            data-scene={props.variant}
            data-tone={props.tone ?? 'mint'}
            data-no-transition={duration() === 0 ? '' : undefined}
            style={fillStyle()}
          >
            <Show when={props.wave}>
              <span
                class="animal-progress__wave"
                data-part="wave"
                aria-hidden="true"
                style={{ '--animal-wave-play-state': wavePlaying() ? 'running' : 'paused' }}
              />
            </Show>
            <Show when={insideVisible()}>
              <span class="animal-progress__info-inside" data-part="infoInside">
                {renderedInfo()}
              </span>
            </Show>
          </div>
          <Show when={insideFallback()}>
            <span
              class="animal-progress__info-inside animal-progress__info-inside--fallback"
              data-part="infoInside"
            >
              {renderedInfo()}
            </span>
          </Show>
        </div>

        <Show when={(props.showInfo ?? true) && position() === 'right'}>
          <div class="animal-progress__info animal-progress__info--right" data-part="info">
            {renderedInfo()}
          </div>
        </Show>
      </div>
    </div>
  );
}
