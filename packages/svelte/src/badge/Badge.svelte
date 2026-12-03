<script lang="ts">
  import { fitsSquare, toNumeric } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import type { BadgeProps } from './types.js';

  let {
    count,
    overflowCount = 99,
    showZero = false,
    dot = false,
    size = 'medium',
    color = 'app-red',
    title,
    children,
    class: klass,
    className,
    style,
    ...rest
  }: BadgeProps = $props();

  const numeric = $derived(toNumeric(count));
  // 封顶只对纯数字生效，100 → "99+"
  const displayCount = $derived(numeric !== null && numeric > overflowCount ? `${overflowCount}+` : count);
  const isZero = $derived(displayCount === 0 || displayCount === '0');
  const showAsDot = $derived(dot && !isZero);
  // count 是 snippet 时由调用方控制内容，不参与空值判定
  const hasRichCount = $derived(typeof count === 'function');
  const isEmpty = $derived(
    count === undefined ||
      count === null ||
      (typeof count === 'string' && count.trim() === ''),
  );
  const isHidden = $derived(
    !showAsDot && (hasRichCount ? false : isEmpty || (isZero && !showZero)),
  );
  // 不传 children 即独立使用：角标不再相对某元素定位
  const isStandalone = $derived(!children);

  // 未显式传 title 时用真实数值：显示 99+，提示仍是 100
  const indicatorTitle = $derived(
    title ??
      (!showAsDot && (typeof count === 'number' || typeof count === 'string')
        ? String(count)
        : undefined),
  );
</script>

<span
  {...rest}
  class={cx('animal-badge', className, klass)}
  style={style ?? undefined}
  data-part="root"
  data-standalone={isStandalone ? '' : undefined}
>
  {@render children?.()}
  {#if !isHidden}
    <sup
      class={cx(
        'animal-badge__indicator',
        `animal-badge--${size}`,
        fitsSquare(displayCount) && 'animal-badge--circle',
        `animal-badge--color-${color}`,
      )}
      data-part="indicator"
      data-dot={showAsDot ? '' : undefined}
      title={indicatorTitle}
    >
      {#if !showAsDot}
        {#if typeof count === 'function'}
          {@render count()}
        {:else}
          {displayCount}
        {/if}
      {/if}
    </sup>
  {/if}
</span>
