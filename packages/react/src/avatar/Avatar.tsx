'use client';

import { avatarTextScale } from '@animal-island/core';
import { UserIcon } from '@animal-island/react-icons';
import {
  Children,
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';

export type AvatarShape = 'circle' | 'square';
export type AvatarSize = 'small' | 'middle' | 'large';

const PRESET_SIZE: Record<AvatarSize, number> = { small: 32, middle: 40, large: 48 };
const PRESET_FONT: Record<AvatarSize, number> = { small: 14, middle: 16, large: 20 };

export interface AvatarProps
  extends Omit<ComponentPropsWithoutRef<'span'>, 'children' | 'onError' | 'size'> {
  /** 形状 */
  shape?: AvatarShape;
  /** 预设尺寸或任意像素值 */
  size?: number | AvatarSize;
  /** 图片地址；为空或加载失败时回退到图标 / 文字 */
  src?: string;
  /** 图片替代文本 */
  alt?: string;
  /** 图标占位；未传时用默认用户图标 */
  icon?: ReactNode;
  /** 文字与边界的间距，超宽时按此缩放 */
  gap?: number;
  /** 图片加载失败回调；返回 false 可阻止回退 */
  onError?: () => boolean;
  /** 文字头像内容 */
  children?: ReactNode;
}

/**
 * Avatar —— L1（tools/contracts/contracts/avatar.ts）。
 *
 * 三种形态按优先级回退：图片 → 图标 → 文字。文字超宽时按 core 的
 * `avatarTextScale` 等比缩小，四框架同一算式。
 */
export function Avatar({
  shape = 'circle',
  size = 'middle',
  src,
  alt,
  icon,
  gap = 4,
  onError,
  children,
  className,
  style,
  ...rest
}: AvatarProps) {
  const [loaded, setLoaded] = useState(Boolean(src));
  const [scale, setScale] = useState(1);
  const textRef = useRef<HTMLSpanElement>(null);

  useEffect(() => setLoaded(Boolean(src)), [src]);

  const handleError = useCallback(() => {
    if (onError?.() !== false) setLoaded(false);
  }, [onError]);

  const px = typeof size === 'number' ? size : PRESET_SIZE[size];
  const fontPx = typeof size === 'number' ? Math.max(12, Math.round(px * 0.4)) : PRESET_FONT[size];

  useLayoutEffect(() => {
    const element = textRef.current;
    if (!element) return;
    setScale(avatarTextScale(element.offsetWidth, px, gap));
  }, [children, icon, gap, px]);

  const hasImage = Boolean(src) && loaded;
  const firstChild = Children.toArray(children)[0];
  const isIconChild = isValidElement(firstChild);
  const hasTextContent = Children.count(children) > 0 && !isIconChild;

  const rootStyle: CSSProperties = {
    width: px,
    height: px,
    lineHeight: `${px}px`,
    fontSize: scale > 1 ? undefined : fontPx,
    ...style,
  };

  // icon 优先于 children；children 是元素时按图标处理，是字符串/数字时按文字处理
  const graphic = icon ?? (isIconChild ? firstChild : null);
  const showText = graphic === null && hasTextContent;

  return (
    <span
      {...rest}
      data-part="root"
      data-placeholder={hasImage ? undefined : ''}
      className={cx(
        'animal-avatar',
        shape === 'square' && 'animal-avatar--shape-square',
        className,
      )}
      style={rootStyle}
      role={!hasImage && !hasTextContent ? 'img' : undefined}
      aria-label={!hasImage && !hasTextContent ? 'avatar' : undefined}
    >
      {hasImage ? (
        <img
          data-part="img"
          className="animal-avatar__img"
          src={src}
          alt={alt ?? ''}
          onError={handleError}
        />
      ) : showText ? (
        <span
          ref={textRef}
          data-part="string"
          className="animal-avatar__string"
          style={scale > 1 ? { fontSize: fontPx * scale } : undefined}
        >
          {children}
        </span>
      ) : (
        <span data-part="string" className="animal-avatar__string">
          {graphic ?? <UserIcon size={Math.round(px * 0.5)} aria-hidden="true" />}
        </span>
      )}
    </span>
  );
}

Avatar.displayName = 'Avatar';

export interface AvatarGroupProps extends HTMLAttributes<HTMLDivElement> {
  /** 最多显示的个数，超出折叠为 +N */
  maxCount?: number;
  /** 折叠项的自定义样式 */
  maxStyle?: CSSProperties;
  /** 组级尺寸，子级未指定时生效 */
  size?: number | AvatarSize;
  /** 组级形状，子级未指定时生效 */
  shape?: AvatarShape;
  /** 叠放间距 */
  gap?: number;
}

/**
 * AvatarGroup —— L1（tools/contracts/contracts/avatar-group.ts）。
 *
 * 组级 size / shape 只注入「子级没有显式指定」的那些，不覆盖子级自己的 props。
 */
export function AvatarGroup({
  maxCount,
  maxStyle,
  size,
  shape,
  gap = 8,
  className,
  style,
  children,
  ...rest
}: AvatarGroupProps) {
  const kids = Children.toArray(children) as ReactElement[];
  const limit = typeof maxCount === 'number' && maxCount > 0 ? maxCount : kids.length;
  const shown = kids.slice(0, limit);
  const restCount = kids.length - shown.length;

  const decorated = shown.map((kid) => {
    if (!isValidElement(kid)) return kid;
    const props = kid.props as Partial<AvatarProps>;
    const patch: Partial<AvatarProps> = {};
    if (size !== undefined && props.size === undefined) patch.size = size;
    if (shape !== undefined && props.shape === undefined) patch.shape = shape;
    return Object.keys(patch).length > 0 ? cloneElement(kid, patch) : kid;
  });

  return (
    <div
      {...rest}
      data-part="root"
      className={cx('animal-avatar-group', className)}
      style={{ '--avatar-group-gap': `${gap}px`, ...style } as CSSProperties}
    >
      {decorated}
      {restCount > 0 && (
        <span
          data-part="more"
          className="animal-avatar-group__more"
          style={maxStyle}
        >
          +{restCount}
        </span>
      )}
    </div>
  );
}

AvatarGroup.displayName = 'AvatarGroup';

/** 兼容存量写法：`<Avatar.Group>` 与独立导出的 `AvatarGroup` 是同一个组件。 */
export const AvatarWithGroup = Object.assign(Avatar, { Group: AvatarGroup });
