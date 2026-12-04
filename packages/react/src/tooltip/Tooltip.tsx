'use client';

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef, type ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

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

/** 隐藏比显示慢 100ms：鼠标从触发元素移到气泡的间隙里不至于闪烁。 */
const HIDE_DELAY = 100;

export interface TooltipProps
  extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** 提示内容，支持多行（可用 \n 或 <br/> 换行） */
  title: ReactNode;
  /** 位置 */
  placement?: TooltipPlacement;
  /** 触发方式 */
  trigger?: TooltipTrigger;
  /** 视觉风格 */
  variant?: TooltipVariant;
  /** 是否显示边框 */
  bordered?: boolean;
  /** 触发元素 */
  children: ReactNode;
}

/**
 * Tooltip —— L2（tools/contracts/contracts/tooltip.ts）。
 *
 * 气泡是 root 内的绝对定位元素，不做 portal，也不做碰撞测量：
 * 位置完全由 placement 修饰符类名决定（契约 decision「定位的归属」）。
 */
export function Tooltip({
  title,
  placement = 'top',
  trigger = 'hover',
  variant = 'default',
  bordered = true,
  className,
  children,
  ...rest
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const rawId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const tooltipId = `animal-tooltip-${rawId}`;
  const clipId = `animal-tooltip-clip-${rawId}`;

  const show = () => {
    clearTimeout(timerRef.current);
    setOpen(true);
  };

  const hide = () => {
    timerRef.current = setTimeout(() => setOpen(false), HIDE_DELAY);
  };

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const triggerProps =
    trigger === 'hover'
      ? { onMouseEnter: show, onMouseLeave: hide }
      : trigger === 'focus'
        ? { onFocus: show, onBlur: hide }
        : {
            onClick: () => {
              clearTimeout(timerRef.current);
              setOpen((value) => !value);
            },
          };

  const isIsland = variant === 'island';

  return (
    <div {...rest} data-part="root" className={cx('animal-tooltip', className)}>
      <span
        {...triggerProps}
        data-part="trigger"
        className="animal-tooltip__trigger"
        aria-describedby={open ? tooltipId : undefined}
      >
        {children}
      </span>

      <div
        data-part="bubble"
        className={cx(
          'animal-tooltip__bubble',
          `animal-tooltip__bubble--${placement}`,
          isIsland && 'animal-tooltip__bubble--island',
          bordered ? 'animal-tooltip__bubble--bordered' : 'animal-tooltip__bubble--borderless',
        )}
        data-state={open ? 'open' : 'closed'}
        role="tooltip"
        id={tooltipId}
        aria-hidden={!open}
        onMouseEnter={trigger === 'hover' ? show : undefined}
        onMouseLeave={trigger === 'hover' ? hide : undefined}
      >
        {isIsland ? (
          <IslandBubble borderless={!bordered} clipId={clipId} bordered={bordered}>
            <span data-part="content" className="animal-tooltip__content">
              {title}
            </span>
          </IslandBubble>
        ) : (
          <span data-part="content" className="animal-tooltip__content">
            {title}
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * island 变体的有机轮廓。
 *
 * `clipPathUnits="objectBoundingBox"` 让同一份路径适配任意尺寸；描边单独画一条
 * 同路径的 SVG（`vectorEffect` 保证缩放后仍是一像素），而不是给裁剪区加边框 ——
 * 后者会被自身裁掉一半。
 */
function IslandBubble({
  clipId,
  bordered,
  borderless,
  children,
}: {
  clipId: string;
  bordered: boolean;
  borderless: boolean;
  children: ReactNode;
}) {
  return (
    <div data-part="islandBody" className="animal-tooltip__island-body">
      <svg
        data-part="islandSvg"
        className="animal-tooltip__island-svg"
        viewBox="0 0 1 1"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d={ISLAND_CLIP_PATH} />
          </clipPath>
        </defs>
        {bordered && (
          <path
            d={ISLAND_CLIP_PATH}
            fill={borderless ? 'none' : ISLAND_BG}
            stroke={ISLAND_STROKE}
            strokeWidth={2}
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        )}
      </svg>
      <div
        data-part="islandContent"
        className="animal-tooltip__island-content"
        style={{ clipPath: `url(#${clipId})` }}
      >
        {children}
      </div>
    </div>
  );
}

Tooltip.displayName = 'Tooltip';
