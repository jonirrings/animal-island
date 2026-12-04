import { createSignal, createUniqueId, omit, onCleanup } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type TooltipPlacement =
  | 'top'
  | 'top-start'
  | 'top-end'
  | 'bottom'
  | 'bottom-start'
  | 'bottom-end'
  | 'left'
  | 'left-start'
  | 'left-end'
  | 'right'
  | 'right-start'
  | 'right-end';

export type TooltipTrigger = 'hover' | 'focus' | 'click';

/** default 标准矩形；island 海岛主题有机气泡（与 Modal 同款 clip-path）。 */
export type TooltipVariant = 'default' | 'island';

const ISLAND_CLIP_PATH =
  'M0.501,0.005 L0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005';

const ISLAND_BG = 'rgb(247, 243, 223)';
const ISLAND_STROKE = '#c4b89e';

/** 隐藏比显示慢 100ms：鼠标移到气泡的间隙里不至于闪烁。 */
const HIDE_DELAY = 100;

export interface TooltipProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'title' | 'children' | 'class'> {
  /** 提示内容 */
  title?: JSX.Element;
  /** 位置 */
  placement?: TooltipPlacement;
  /** 触发方式 */
  trigger?: TooltipTrigger;
  /** 视觉风格 */
  variant?: TooltipVariant;
  /** 是否显示边框 */
  bordered?: boolean;
  /** 触发元素 */
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Tooltip —— L2（tools/contracts/contracts/tooltip.ts）。
 *
 * 不解构 props（保持响应性）；气泡是 root 内的绝对定位元素，不做 portal。
 */
export function Tooltip(props: TooltipProps): JSX.Element {
  const rest = omit(
    props,
    'title',
    'placement',
    'trigger',
    'variant',
    'bordered',
    'children',
    'class',
  );

  const [open, setOpen] = createSignal(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  // createUniqueId 在服务端与客户端都会给出同一个值（§5.8）。
  const rawId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tooltipId = `animal-tooltip-${rawId}`;
  const clipId = `animal-tooltip-clip-${rawId}`;

  const show = () => {
    if (timer) clearTimeout(timer);
    setOpen(true);
  };

  const hide = () => {
    timer = setTimeout(() => setOpen(false), HIDE_DELAY);
  };

  const toggle = () => {
    if (timer) clearTimeout(timer);
    setOpen((value) => !value);
  };

  onCleanup(() => {
    if (timer) clearTimeout(timer);
  });

  const placement = () => props.placement ?? 'top';
  const trigger = () => props.trigger ?? 'hover';
  const isIsland = () => (props.variant ?? 'default') === 'island';
  const bordered = () => props.bordered !== false;

  const triggerHandlers = () => {
    if (trigger() === 'hover') return { onMouseEnter: show, onMouseLeave: hide };
    if (trigger() === 'focus') return { onFocusIn: show, onFocusOut: hide };
    return { onClick: toggle };
  };

  return (
    <div
      {...rest}
      data-part="root"
      class={['animal-tooltip', props.class].filter(Boolean).join(' ')}
    >
      <span
        {...triggerHandlers()}
        data-part="trigger"
        class="animal-tooltip__trigger"
        aria-describedby={open() ? tooltipId : undefined}
      >
        {props.children}
      </span>

      <div
        data-part="bubble"
        class={[
          'animal-tooltip__bubble',
          `animal-tooltip__bubble--${placement()}`,
          isIsland() && 'animal-tooltip__bubble--island',
          bordered() ? 'animal-tooltip__bubble--bordered' : 'animal-tooltip__bubble--borderless',
        ]
          .filter(Boolean)
          .join(' ')}
        data-state={open() ? 'open' : 'closed'}
        role="tooltip"
        id={tooltipId}
        aria-hidden={open() ? 'false' : 'true'}
        onMouseEnter={trigger() === 'hover' ? show : undefined}
        onMouseLeave={trigger() === 'hover' ? hide : undefined}
      >
        {isIsland() ? (
          <div data-part="islandBody" class="animal-tooltip__island-body">
            <svg
              data-part="islandSvg"
              class="animal-tooltip__island-svg"
              viewBox="0 0 1 1"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <clipPath id={clipId} clipPathUnits="objectBoundingBox">
                  <path d={ISLAND_CLIP_PATH} />
                </clipPath>
              </defs>
              {bordered() && (
                <path
                  d={ISLAND_CLIP_PATH}
                  fill={ISLAND_BG}
                  stroke={ISLAND_STROKE}
                  stroke-width={2}
                  vector-effect="non-scaling-stroke"
                  stroke-linejoin="round"
                />
              )}
            </svg>
            <div
              data-part="islandContent"
              class="animal-tooltip__island-content"
              style={{ 'clip-path': `url(#${clipId})` }}
            >
              <span data-part="content" class="animal-tooltip__content">
                {props.title}
              </span>
            </div>
          </div>
        ) : (
          <span data-part="content" class="animal-tooltip__content">
            {props.title}
          </span>
        )}
      </div>
    </div>
  );
}
