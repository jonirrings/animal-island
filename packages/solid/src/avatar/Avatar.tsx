import { avatarTextScale } from '@animal-island/core';
import { UserIcon } from '@animal-island/solid-icons';
import {
  Show,
  createContext,
  createEffect,
  createMemo,
  createSignal,
  omit,
  useContext,
} from 'solid-js';
import type { JSX } from '@solidjs/web';


export type AvatarShape = 'circle' | 'square';
export type AvatarSize = 'small' | 'middle' | 'large';

const PRESET_SIZE: Record<AvatarSize, number> = { small: 32, middle: 40, large: 48 };
const PRESET_FONT: Record<AvatarSize, number> = { small: 14, middle: 16, large: 20 };

interface GroupContext {
  size?: number | AvatarSize;
  shape?: AvatarShape;
}

const AvatarGroupContext = createContext<GroupContext | null>(null);

export interface AvatarProps
  extends Omit<JSX.HTMLAttributes<HTMLSpanElement>, 'class' | 'children' | 'onError'> {
  shape?: AvatarShape;
  size?: number | AvatarSize;
  src?: string;
  alt?: string;
  icon?: JSX.Element;
  gap?: number;
  onError?: () => boolean;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Avatar —— L1（tools/contracts/contracts/avatar.ts）。
 *
 * 三种形态按优先级回退：图片 → 图标 → 文字。文字超宽时按 core 的
 * `avatarTextScale` 等比缩小。
 */
export function Avatar(props: AvatarProps): JSX.Element {
  const rest = omit(props, 'shape', 'size', 'src', 'alt', 'icon', 'gap', 'onError', 'class');
  const group = useContext(AvatarGroupContext);

  const [loaded, setLoaded] = createSignal(Boolean(props.src));
  const [scale, setScale] = createSignal(1);
  const [textElement, setTextElement] = createSignal<HTMLSpanElement>();

  const effectiveSize = createMemo<number | AvatarSize>(
    () => props.size ?? group?.size ?? 'middle',
  );
  const effectiveShape = createMemo<AvatarShape>(() => props.shape ?? group?.shape ?? 'circle');

  const px = createMemo(() => {
    const size = effectiveSize();
    return typeof size === 'number' ? size : PRESET_SIZE[size];
  });
  const fontPx = createMemo(() => {
    const size = effectiveSize();
    return typeof size === 'number' ? Math.max(12, Math.round(px() * 0.4)) : PRESET_FONT[size];
  });

  // Solid 2 的副作用分成 compute / apply 两段：依赖在 compute 里读，测量与写回放 apply。
  createEffect(
    () => [textElement(), px(), props.gap ?? 4, props.children] as const,
    ([element, size, gap]) => {
      if (!element) return;
      setScale(avatarTextScale(element.offsetWidth, size, gap));
    },
  );

  const hasImage = createMemo(() => Boolean(props.src) && loaded());
  const childKind = createMemo<'none' | 'text' | 'node'>(() => {
    const children = props.children;
    if (children === undefined || children === null) return 'none';
    if (typeof children === 'string' || typeof children === 'number') return 'text';
    if (Array.isArray(children) && children.length === 0) return 'none';
    return 'node';
  });
  // 只有字符串/数字算「文字头像」；元素归为图标头像（与 React / Vue 一致）
  const hasTextContent = createMemo(() => childKind() === 'text');

  const rootClass = createMemo(() =>
    ['animal-avatar', effectiveShape() === 'square' && 'animal-avatar--shape-square', props.class ?? '']
      .filter(Boolean)
      .join(' '),
  );

  return (
    <span
      {...rest}
      class={rootClass()}
      data-part="root"
      data-placeholder={hasImage() ? undefined : ''}
      style={{
        width: `${px()}px`,
        height: `${px()}px`,
        'line-height': `${px()}px`,
        ...(scale() > 1 ? {} : { 'font-size': `${fontPx()}px` }),
      }}
      role={!hasImage() && !hasTextContent() ? 'img' : undefined}
      aria-label={!hasImage() && !hasTextContent() ? 'avatar' : undefined}
    >
      <Show
        when={hasImage()}
        fallback={
          <span
            ref={setTextElement}
            class="animal-avatar__string"
            data-part="string"
            style={scale() > 1 ? { 'font-size': `${fontPx() * scale()}px` } : undefined}
          >
            <Show
              when={props.icon === undefined && (childKind() === 'none' || childKind() === 'text')}
              fallback={props.icon ?? props.children}
            >
              {childKind() === 'text' ? (
                props.children
              ) : (
                <UserIcon size={Math.round(px() * 0.5)} aria-hidden="true" />
              )}
            </Show>
          </span>
        }
      >
        <img
          class="animal-avatar__img"
          data-part="img"
          src={props.src}
          alt={props.alt ?? ''}
          onError={() => {
            if (props.onError?.() !== false) setLoaded(false);
          }}
        />
      </Show>
    </span>
  );
}

export interface AvatarGroupProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children'> {
  maxCount?: number;
  maxStyle?: JSX.CSSProperties;
  size?: number | AvatarSize;
  shape?: AvatarShape;
  gap?: number;
  children?: JSX.Element;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * AvatarGroup —— L1（tools/contracts/contracts/avatar-group.ts）。
 *
 * Solid 的 children 在组件里已经是解析后的节点，无法切片再注入 props，
 * 因此组级 size / shape 通过 context 下发，子级显式 props 永远优先。
 */
export function AvatarGroup(props: AvatarGroupProps): JSX.Element {
  const rest = omit(props, 'maxCount', 'maxStyle', 'size', 'shape', 'gap', 'class');

  const [overflow, setOverflow] = createSignal(0);

  // children 在 Solid 里是已解析的节点：数出顶层元素个数，超过 maxCount 的部分隐藏。
  const countChildren = (): number => {
    const children = props.children;
    if (children === undefined || children === null) return 0;
    return Array.isArray(children) ? children.length : 1;
  };

  const limit = createMemo(() => {
    const max = props.maxCount;
    const total = countChildren();
    return typeof max === 'number' && max > 0 ? Math.min(max, total) : total;
  });

  createEffect(
    () => [limit(), countChildren()] as const,
    ([shown, total]) => {
      setOverflow(Math.max(0, total - shown));
    },
  );

  const rootClass = createMemo(() =>
    ['animal-avatar-group', props.class ?? ''].filter(Boolean).join(' '),
  );

  return (
    <div
      {...rest}
      class={rootClass()}
      data-part="root"
      style={{
        '--avatar-group-gap': `${props.gap ?? 8}px`,
        // Solid 2 的 style 允许字符串，只有对象形式才能合并
        ...(typeof props.style === 'object' && props.style !== null ? props.style : {}),
      }}
    >
      <AvatarGroupContext value={{ size: props.size, shape: props.shape }}>
        {props.children}
      </AvatarGroupContext>
      <Show when={overflow() > 0}>
        <span class="animal-avatar-group__more" data-part="more" style={props.maxStyle}>
          +{overflow()}
        </span>
      </Show>
    </div>
  );
}
