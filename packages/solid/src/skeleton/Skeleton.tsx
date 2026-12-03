import { For, Show, createMemo, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export type SkeletonVariant = 'text' | 'circle' | 'rect' | 'paragraph';
export type SkeletonPresetSize = 'small' | 'middle' | 'large';

export interface SkeletonProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  /** 是否显示骨架屏（false 时直接渲染 children） */
  loading?: boolean;
  /** 骨架屏变体 */
  variant?: SkeletonVariant;
  /** 是否启用流光动画 */
  active?: boolean;
  /** 行数（paragraph 模式有效） */
  rows?: number;
  /** 宽度（text 模式有效） */
  width?: number | string;
  /** 每行宽度（paragraph 模式有效） */
  rowWidths?: (number | string)[];
  /** 宽高（circle / rect 模式有效） */
  widthValue?: number | string;
  heightValue?: number | string;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

const DEFAULT_PARAGRAPH_WIDTHS = ['100%', '92%', '84%', '76%', '68%'];

const toCss = (value: number | string | undefined, fallback: number | string) => {
  const actual = value ?? fallback;
  return typeof actual === 'number' ? `${actual}px` : actual;
};

export function Skeleton(props: SkeletonProps): JSX.Element {
  const rest = omit(
    props,
    'loading',
    'variant',
    'active',
    'rows',
    'width',
    'rowWidths',
    'widthValue',
    'heightValue',
    'class',
    'children',
  );

  const variant = createMemo(() => props.variant ?? 'text');
  const active = createMemo(() => props.active !== false);

  const rootClass = createMemo(() =>
    ['animal-skeleton', `animal-skeleton--${variant()}`, props.class ?? ''].filter(Boolean).join(' '),
  );

  const sizeStyle = createMemo(() => {
    if (variant() === 'circle') {
      const size = toCss(props.widthValue ?? props.heightValue, 44);
      return { width: size, height: size };
    }
    if (variant() === 'rect') {
      return { width: toCss(props.widthValue, '100%'), height: toCss(props.heightValue, 120) };
    }
    return { width: toCss(props.width, '100%'), height: toCss(props.heightValue, 16) };
  });

  const paragraphWidths = createMemo(() => {
    const configured =
      Array.isArray(props.rowWidths) && props.rowWidths.length > 0
        ? props.rowWidths
        : DEFAULT_PARAGRAPH_WIDTHS;
    const count = Math.max(1, props.rows ?? 3);
    return Array.from({ length: count }, (_, index) =>
      toCss(configured[index] ?? configured[configured.length - 1], '100%'),
    );
  });

  const childrenOrNull = createMemo(() => {
    const children = props.children;
    return Array.isArray(children) && children.length === 0 ? undefined : children;
  });

  return (
    <Show when={props.loading === false && childrenOrNull() !== undefined} fallback={
      <div
        {...rest}
        class={rootClass()}
        data-part="root"
        data-active={active() ? '' : undefined}
        style={variant() === 'paragraph' ? undefined : sizeStyle()}
        aria-hidden="true"
      >
        <Show when={variant() === 'paragraph'}>
          <For each={paragraphWidths()}>
            {(lineWidth) => (
              <div data-part="line" class="animal-skeleton__line" style={{ width: lineWidth }} />
            )}
          </For>
        </Show>
      </div>
    }>
      {childrenOrNull()}
    </Show>
  );
}

function presetClass(name: string, extra?: string): string {
  return ['animal-skeleton', `animal-skeleton--${name}`, extra ?? ''].filter(Boolean).join(' ');
}

const BTN_SIZE: Record<SkeletonPresetSize, { width: number; height: number }> = {
  small: { width: 80, height: 32 },
  middle: { width: 100, height: 45 },
  large: { width: 130, height: 48 },
};

const INPUT_SIZE: Record<SkeletonPresetSize, { width: number; height: number }> = {
  small: { width: 160, height: 32 },
  middle: { width: 200, height: 40 },
  large: { width: 240, height: 48 },
};

const AVATAR_SIZE: Record<SkeletonPresetSize, number> = { small: 32, middle: 44, large: 56 };

export interface SkeletonButtonProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
  class?: string;
}

export function SkeletonButton(props: SkeletonButtonProps): JSX.Element {
  const rest = omit(props, 'size', 'active', 'class');
  const dim = BTN_SIZE[props.size ?? 'middle'];
  const active = props.active !== false;

  return (
    <div
      {...rest}
      class={presetClass('btn', props.class)}
      data-part="root"
      data-active={active ? '' : undefined}
      style={{ width: `${dim.width}px`, height: `${dim.height}px`, 'border-radius': '50px' }}
      aria-hidden="true"
    />
  );
}

export interface SkeletonInputProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  size?: SkeletonPresetSize;
  active?: boolean;
  class?: string;
}

export function SkeletonInput(props: SkeletonInputProps): JSX.Element {
  const rest = omit(props, 'size', 'active', 'class');
  const dim = INPUT_SIZE[props.size ?? 'middle'];
  const active = props.active !== false;

  return (
    <div
      {...rest}
      class={presetClass('input', props.class)}
      data-part="root"
      data-active={active ? '' : undefined}
      style={{ width: `${dim.width}px`, height: `${dim.height}px`, 'border-radius': '50px' }}
      aria-hidden="true"
    />
  );
}

export interface SkeletonAvatarProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  size?: SkeletonPresetSize;
  shape?: 'circle' | 'square';
  active?: boolean;
  class?: string;
}

export function SkeletonAvatar(props: SkeletonAvatarProps): JSX.Element {
  const rest = omit(props, 'size', 'shape', 'active', 'class');
  const px = AVATAR_SIZE[props.size ?? 'middle'];
  const active = props.active !== false;
  const square = props.shape === 'square';

  return (
    <div
      {...rest}
      class={presetClass('avatar', props.class)}
      data-part="root"
      data-active={active ? '' : undefined}
      data-shape={square ? '' : undefined}
      style={{
        width: `${px}px`,
        height: `${px}px`,
        'border-radius': square ? '12px' : '50%',
      }}
      aria-hidden="true"
    />
  );
}
