'use client';

import { NoDataIcon, SearchIcon } from '@animal-island/react-icons';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';

import { cx } from '../internal/attrs.js';

/** 空态尺寸，适用于表格单元、卡片与整块内容区。 */
export type NoDataSize = 'small' | 'medium' | 'large';
/** 默认空数据、搜索无结果与简洁空态。 */
export type NoDataVariant = 'default' | 'search' | 'simple';

export interface NoDataProps extends Omit<ComponentPropsWithoutRef<'div'>, 'title' | 'children'> {
  /** 展示风格，默认 default */
  variant?: NoDataVariant;
  /** 尺寸，默认 medium */
  size?: NoDataSize;
  /** 标题，默认「暂无数据」，search 默认「没有找到相关结果」；null / false 隐藏 */
  title?: ReactNode;
  /** 说明内容，默认不显示 */
  description?: ReactNode;
  /** 自定义装饰图标；null / false 隐藏图标 */
  icon?: ReactNode;
  /** 操作区，推荐放置 Button；优先于 children */
  extra?: ReactNode;
  /** 操作区的简写 */
  children?: ReactNode;
  /** 显示奶油色背景与沙色虚线边框，默认 false */
  bordered?: boolean;
}

/**
 * NoData —— L0（tools/contracts/contracts/no-data.ts）。
 *
 * 三级可见性：`undefined` 用默认内容，`null` / `false` 才是主动隐藏。
 * 内置插画来自图标包，不打包进组件（D5）。
 */
export function NoData({
  variant = 'default',
  size = 'medium',
  title,
  description,
  icon,
  extra,
  children,
  bordered = false,
  className,
  ...rest
}: NoDataProps) {
  const heading =
    title === undefined ? (variant === 'search' ? '没有找到相关结果' : '暂无数据') : title;
  const customIcon = icon !== undefined;
  const graphic = customIcon ? (
    icon
  ) : (
    <span data-part="sceneIcon" className="animal-no-data__scene-icon">
      {variant === 'search' ? <SearchIcon /> : <NoDataIcon />}
    </span>
  );
  const actions = extra === undefined ? children : extra;

  const graphicVisible = graphic !== null && graphic !== false;
  const headingVisible = heading !== null && heading !== false;
  const descriptionVisible = description !== null && description !== undefined && description !== false;
  const actionsVisible = actions !== null && actions !== undefined && actions !== false;

  return (
    <div
      {...rest}
      data-part="root"
      data-bordered={bordered ? '' : undefined}
      className={cx(
        'animal-no-data',
        `animal-no-data--${size}`,
        `animal-no-data--${variant}`,
        className,
      )}
    >
      {graphicVisible && (
        <div
          data-part="artwork"
          data-custom-icon={customIcon ? '' : undefined}
          className="animal-no-data__artwork"
          aria-hidden="true"
        >
          {customIcon ? (
            <span data-part="symbol" className="animal-no-data__symbol">
              {graphic}
            </span>
          ) : (
            graphic
          )}
        </div>
      )}
      {headingVisible && (
        <div data-part="title" className="animal-no-data__title">
          {heading}
        </div>
      )}
      {descriptionVisible && (
        <div data-part="description" className="animal-no-data__description">
          {description}
        </div>
      )}
      {actionsVisible && (
        <div data-part="actions" className="animal-no-data__actions">
          {actions}
        </div>
      )}
    </div>
  );
}

NoData.displayName = 'NoData';
