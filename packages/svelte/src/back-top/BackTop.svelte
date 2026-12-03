<script lang="ts">
  import { getScrollTop, scrollToTop, type ScrollTarget } from '@animal-island/core';
  import { RocketIcon } from '@animal-island/svelte-icons';
  import { onDestroy } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { BackTopProps } from './types.js';

  let {
    target,
    visibilityHeight = 400,
    duration = 300,
    onClick,
    messages,
    className,
    class: klass,
    ...rest
  }: BackTopProps = $props();

  const text = $derived(useScopedMessages('back-top', messages));

  // SSR 首屏按隐藏输出；挂载后由 $effect 读取真实滚动位置。
  let visible = $state(false);

  /** 进行中动画的取消函数，重复点击或卸载时先停掉上一段。 */
  let cancel: (() => void) | undefined;

  const rootClass = $derived(cx('animal-back-top', className, klass));

  function resolveTarget(): ScrollTarget {
    return target?.() ?? window;
  }

  $effect(() => {
    const element = resolveTarget();
    const threshold = visibilityHeight;
    const sync = () => {
      visible = getScrollTop(element) > threshold;
    };

    sync();
    element.addEventListener('scroll', sync, { passive: true });
    return () => element.removeEventListener('scroll', sync);
  });

  function handleClick(event: MouseEvent) {
    cancel?.();
    cancel = scrollToTop(resolveTarget(), { duration });
    onClick?.(event);
  }

  onDestroy(() => {
    cancel?.();
  });
</script>

<button
  {...rest}
  data-part="root"
  data-visible={visible ? '' : undefined}
  type="button"
  aria-label={text.ariaLabel}
  class={rootClass}
  onclick={handleClick}
>
  <!-- icon 是稳定的盒子，图标填满它，不依赖图标包内部渲染细节。 -->
  <span data-part="icon" class="animal-back-top__icon" aria-hidden="true">
    <RocketIcon size={64} />
  </span>
</button>
