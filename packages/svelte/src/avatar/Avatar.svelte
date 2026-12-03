<script lang="ts">
  import { avatarTextScale } from '@animal-island/core';
  import { UserIcon } from '@animal-island/svelte-icons';
  import { getContext } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { AVATAR_GROUP_CONTEXT, type AvatarGroupContext } from './context.js';
  import type { AvatarProps, AvatarShape, AvatarSize } from './types.js';

  let {
    shape,
    size,
    src,
    alt,
    icon,
    gap = 4,
    onError,
    children,
    className,
    class: klass,
    style,
    ...rest
  }: AvatarProps = $props();

  const PRESET_SIZE: Record<AvatarSize, number> = { small: 32, middle: 40, large: 48 };
  const PRESET_FONT: Record<AvatarSize, number> = { small: 14, middle: 16, large: 20 };

  const group = getContext<AvatarGroupContext | undefined>(AVATAR_GROUP_CONTEXT);

  // 组级 size / shape 只在子级未显式指定时生效
  const effectiveSize = $derived<number | AvatarSize>(size ?? group?.size ?? 'middle');
  const effectiveShape = $derived<AvatarShape>(shape ?? group?.shape ?? 'circle');

  const px = $derived(
    typeof effectiveSize === 'number' ? effectiveSize : PRESET_SIZE[effectiveSize],
  );
  const fontPx = $derived(
    typeof effectiveSize === 'number'
      ? Math.max(12, Math.round(px * 0.4))
      : PRESET_FONT[effectiveSize],
  );

  // svelte-ignore state_referenced_locally
  let loaded = $state(Boolean(src));
  // svelte-ignore state_referenced_locally
  let scale = $state(1);
  let textElement = $state<HTMLSpanElement | null>(null);

  $effect(() => {
    loaded = Boolean(src);
  });

  $effect(() => {
    const element = textElement;
    // 读 children / px / gap 让内容或尺寸变化时重新测量
    void children;
    if (!element) return;
    scale = avatarTextScale(element.offsetWidth, px, gap);
  });

  const hasImage = $derived(Boolean(src) && loaded);
  // snippet 不透明：有 children 即按文字处理，否则用图标（契约 avatar.ts）
  const hasTextContent = $derived(Boolean(children));

  const rootClass = $derived(
    cx('animal-avatar', effectiveShape === 'square' && 'animal-avatar--shape-square', className, klass),
  );

  const rootStyle = $derived(
    [
      `width:${px}px`,
      `height:${px}px`,
      `line-height:${px}px`,
      scale > 1 ? '' : `font-size:${fontPx}px`,
      style ?? '',
    ]
      .filter(Boolean)
      .join(';'),
  );
</script>

<span
  {...rest}
  class={rootClass}
  style={rootStyle}
  data-part="root"
  data-placeholder={hasImage ? undefined : ''}
  role={!hasImage && !hasTextContent ? 'img' : undefined}
  aria-label={!hasImage && !hasTextContent ? 'avatar' : undefined}
>
  {#if hasImage}
    <img
      class="animal-avatar__img"
      data-part="img"
      {src}
      alt={alt ?? ''}
      onerror={() => {
        if (onError?.() !== false) loaded = false;
      }}
    />
  {:else}
    <span
      bind:this={textElement}
      class="animal-avatar__string"
      data-part="string"
      style={scale > 1 ? `font-size:${fontPx * scale}px` : undefined}
    >
      {#if icon}
        {@render icon()}
      {:else if children}
        {@render children()}
      {:else}
        <UserIcon size={Math.round(px * 0.5)} aria-hidden="true" />
      {/if}
    </span>
  {/if}
</span>
