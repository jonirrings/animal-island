<script lang="ts">
  import { carouselClamp, carouselNormalize, fillTemplate } from '@animal-island/core';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { CarouselProps } from './types.js';

  let {
    items,
    activeIndex,
    defaultActiveIndex = 0,
    autoplay = false,
    interval = 3_000,
    loop = true,
    showArrows = true,
    showDots = true,
    pauseOnHover = true,
    onChange,
    messages,
    className,
    class: klass,
    onkeydown: onParentKeydown,
    ...rest
  }: CarouselProps = $props();

  const text = $derived(useScopedMessages('carousel', messages));

  // svelte-ignore state_referenced_locally
  let innerIndex = $state(defaultActiveIndex);
  let hoverPaused = $state(false);
  let focusPaused = $state(false);
  let rotationPaused = $state(false);

  const length = $derived(items.length);
  const lastIndex = $derived(Math.max(length - 1, 0));
  const currentIndex = $derived(carouselClamp(activeIndex ?? innerIndex, length));
  const paused = $derived(hoverPaused || focusPaused || rotationPaused);
  const hasControls = $derived(length > 1);
  const rootClass = $derived(cx('animal-carousel', className, klass));

  function goTo(nextIndex: number) {
    if (length === 0) return;
    const target = carouselNormalize(nextIndex, length, loop);
    if (target === currentIndex) return;
    if (activeIndex === undefined) innerIndex = target;
    onChange?.(target);
  }

  $effect(() => {
    if (!autoplay || paused || length < 2) return;
    const index = currentIndex;
    const timer = setInterval(() => goTo(index + 1), Math.max(interval, 1_000));
    return () => clearInterval(timer);
  });

  function handleKeyDown(event: KeyboardEvent) {
    // 父级先处理，才能用 preventDefault 拦截导航（与 React / Vue 一致）。
    onParentKeydown?.(event as KeyboardEvent & { currentTarget: EventTarget & HTMLElement });
    if (event.defaultPrevented) return;
    const { key } = event;
    if (key === 'ArrowLeft') goTo(currentIndex - 1);
    else if (key === 'ArrowRight') goTo(currentIndex + 1);
    else if (key === 'Home') goTo(0);
    else if (key === 'End') goTo(lastIndex);
    else return;
    event.preventDefault();
  }

  function handleFocusIn(event: FocusEvent) {
    const root = event.currentTarget as Node | null;
    if (root && !root.contains(event.relatedTarget as Node | null)) focusPaused = true;
  }

  function handleFocusOut(event: FocusEvent) {
    const root = event.currentTarget as Node | null;
    if (root && !root.contains(event.relatedTarget as Node | null)) focusPaused = false;
  }

  function toggleRotation() {
    if (paused) {
      hoverPaused = false;
      focusPaused = false;
      rotationPaused = false;
    } else {
      rotationPaused = true;
    }
  }
</script>

<!-- svelte-ignore a11y_no_redundant_roles -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<section
  {...rest}
  data-part="root"
  role="region"
  aria-roledescription="carousel"
  aria-label={text.ariaLabel}
  tabindex="0"
  class={rootClass}
  onkeydown={handleKeyDown}
  onmouseenter={() => {
    if (pauseOnHover) hoverPaused = true;
  }}
  onmouseleave={() => (hoverPaused = false)}
  onfocusin={handleFocusIn}
  onfocusout={handleFocusOut}
>
  {#if hasControls && autoplay}
    <button
      type="button"
      data-part="rotationControl"
      class="animal-carousel__rotation-control"
      aria-label={paused ? text.resumeAutoplay : text.pauseAutoplay}
      onclick={toggleRotation}
    >
      {paused ? text.play : text.pause}
    </button>
  {/if}

  <div data-part="viewport" class="animal-carousel__viewport">
    {#each items as item, index (index)}
      <div
        data-part="slide"
        data-active={index === currentIndex ? '' : undefined}
        class="animal-carousel__slide"
        role="group"
        aria-roledescription="slide"
        aria-label={fillTemplate(text.slideLabel, { index: index + 1, total: length })}
        aria-hidden={index !== currentIndex ? 'true' : 'false'}
      >
        {#if typeof item === 'string'}
          {item}
        {:else}
          {@render item()}
        {/if}
      </div>
    {/each}
  </div>

  {#if hasControls && showArrows}
    <button
      type="button"
      data-part="prev"
      class="animal-carousel__prev animal-carousel__arrow"
      aria-label={text.previous}
      disabled={!loop && currentIndex === 0}
      onclick={() => goTo(currentIndex - 1)}
    ></button>
    <button
      type="button"
      data-part="next"
      class="animal-carousel__next animal-carousel__arrow"
      aria-label={text.next}
      disabled={!loop && currentIndex === lastIndex}
      onclick={() => goTo(currentIndex + 1)}
    ></button>
  {/if}

  {#if hasControls && showDots}
    <div
      data-part="dots"
      class="animal-carousel__dots"
      role="group"
      aria-label={text.dotsLabel}
    >
      {#each items as _, index (index)}
        <button
          type="button"
          data-part="dot"
          data-active={index === currentIndex ? '' : undefined}
          class="animal-carousel__dot"
          aria-label={fillTemplate(text.dotLabel, { index: index + 1 })}
          aria-current={index === currentIndex ? 'true' : undefined}
          onclick={() => goTo(index)}
        ></button>
      {/each}
    </div>
  {/if}
</section>
