import { NoDataIcon, SearchIcon } from '@animal-island/solid-icons';
import { Show, createMemo } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type NoDataSize = 'small' | 'medium' | 'large';

export type NoDataVariant = 'default' | 'search' | 'simple';

export interface NoDataProps {
  /** 展示风格，默认 default */
  variant?: NoDataVariant;
  /** 尺寸，默认 medium */
  size?: NoDataSize;
  /** 标题，null / false 隐藏；缺省按 variant 取默认文案 */
  title?: JSX.Element | null | false;
  /** 说明内容，null / false 隐藏 */
  description?: JSX.Element | null | false;
  /** 自定义装饰图标；null / false 隐藏 */
  icon?: JSX.Element | null | false;
  /** 操作区，推荐放置 Button；优先于 children */
  extra?: JSX.Element | null | false;
  children?: JSX.Element;
  /** 显示奶油色背景与沙色虚线边框，默认 false */
  bordered?: boolean;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
  style?: JSX.CSSProperties;
}

/**
 * NoData —— L0（tools/contracts/contracts/no-data.ts）。
 *
 * 三级可见性：`undefined` 用默认内容，`null` / `false` 才是主动隐藏。
 */
export function NoData(props: NoDataProps): JSX.Element {
  const size = createMemo(() => props.size ?? 'medium');
  const variant = createMemo(() => props.variant ?? 'default');

  const heading = createMemo(() => {
    if (props.title !== undefined) return props.title;
    return variant() === 'search' ? '没有找到相关结果' : '暂无数据';
  });
  const customIcon = createMemo(() => props.icon !== undefined);
  // Solid 2 未传 children 时给的是冻结的空数组；直接插入会抛
  // 「Cannot add property Symbol(index), object is not extensible」，因此归一成 undefined。
  const actions = createMemo(() => {
    if (props.extra !== undefined) return props.extra;
    const children = props.children;
    return Array.isArray(children) && children.length === 0 ? undefined : children;
  });

  const rootClass = createMemo(() =>
    [
      'animal-no-data',
      `animal-no-data--${size()}`,
      `animal-no-data--${variant()}`,
      props.class ?? '',
    ]
      .filter(Boolean)
      .join(' '),
  );

  return (
    <div
      class={rootClass()}
      style={props.style}
      data-part="root"
      data-bordered={props.bordered ? '' : undefined}
    >
      <Show when={customIcon() ? props.icon !== null && props.icon !== false : true}>
        <div
          data-part="artwork"
          data-custom-icon={customIcon() ? '' : undefined}
          class="animal-no-data__artwork"
          aria-hidden="true"
        >
          <Show when={customIcon()}>
            <span data-part="symbol" class="animal-no-data__symbol">
              {props.icon}
            </span>
          </Show>
          <Show when={!customIcon() && variant() === 'search'}>
            <span class="animal-no-data__scene-icon" data-part="sceneIcon">
              <SearchIcon />
            </span>
          </Show>
          <Show when={!customIcon() && variant() !== 'search'}>
            <span class="animal-no-data__scene-icon" data-part="sceneIcon">
              <NoDataIcon />
            </span>
          </Show>
        </div>
      </Show>

      <Show when={heading() !== null && heading() !== false}>
        <div data-part="title" class="animal-no-data__title">
          {heading()}
        </div>
      </Show>

      <Show when={props.description !== null && props.description !== undefined && props.description !== false}>
        <div data-part="description" class="animal-no-data__description">
          {props.description}
        </div>
      </Show>

      <Show when={actions() !== null && actions() !== undefined && actions() !== false}>
        <div data-part="actions" class="animal-no-data__actions">
          {actions()}
        </div>
      </Show>
    </div>
  );
}
