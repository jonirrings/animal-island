<script lang="ts">
  import { tick } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import { bodyScrollLock } from '../internal/scroller.js';
  import type { ImageProps } from './types.js';

  let {
    src,
    alt = '',
    width,
    height,
    color = 'white',
    variant = 'default',
    stampYear,
    lazy = false,
    preview = true,
    onLoad,
    onError,
    messages,
    className,
    class: klass,
    ...rest
  }: ImageProps = $props();

  const text = $derived(useScopedMessages('image', messages));

  let failed = $state(false);
  let loaded = $state(false);
  let open = $state(false);
  let closeEl = $state<HTMLButtonElement>();
  let lastFocused: HTMLElement | null = null;

  // src 变化时重置加载状态。
  $effect(() => {
    src;
    failed = false;
    loaded = false;
  });

  // 预览打开：锁滚动、把焦点放到关闭按钮；关闭时解锁并归还焦点。
  $effect(() => {
    if (!open) {
      lastFocused?.focus();
      lastFocused = null;
      return;
    }

    void tick().then(() => closeEl?.focus());
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        open = false;
      } else if (event.key === 'Tab') {
        event.preventDefault();
        closeEl?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    bodyScrollLock.lock();
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      bodyScrollLock.unlock();
    };
  });

  /** Svelte 没有内置 portal：把遮罩自身搬到 body。 */
  function portalTo(node: HTMLElement) {
    document.body.appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  function openPreview() {
    lastFocused = document.activeElement as HTMLElement | null;
    open = true;
  }

  const frameStyle = $derived(
    [
      width === undefined ? undefined : `width: ${String(width)}`,
      height === undefined ? undefined : `height: ${String(height)}`,
    ]
      .filter(Boolean)
      .join('; '),
  );

  const frameClass = $derived(
    cx(
      'animal-image',
      `animal-image--${variant}`,
      variant === 'bordered' && color !== 'white' ? `animal-image--${color}` : undefined,
      className,
      klass,
    ),
  );

  const errorClass = $derived(
    cx(
      'animal-image',
      variant === 'bordered' && color !== 'white' ? `animal-image--${color}` : undefined,
      className,
      klass,
    ),
  );

  function handleLoad(event: Event) {
    loaded = true;
    onLoad?.(event);
  }

  function handleError(event: Event) {
    failed = true;
    loaded = true;
    onError?.(event);
  }
</script>

{#if failed}
  <span
    data-part="root"
    data-error=""
    role="img"
    aria-label={alt || text.errorText}
    class={errorClass}
    style={frameStyle}
  >
    <svg
      data-part="errorIcon"
      class="animal-image__error-icon"
      viewBox="0 0 24 24"
      width="32"
      height="32"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M21 19V5c0-1.1-.9-2-2-2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2zM8.5 13.5l2.5 3.01L14.5 12l4.5 6H5l3.5-4.5z"
      />
    </svg>
    <span data-part="errorText" class="animal-image__error-text">{text.errorText}</span>
  </span>
{:else if preview}
  <button
    type="button"
    data-part="root"
    data-previewable=""
    data-loaded={loaded ? '' : undefined}
    class={frameClass}
    style={frameStyle}
    onclick={openPreview}
  >
    <img
      {...rest}
      data-part="img"
      class="animal-image__img"
      {src}
      {alt}
      loading={lazy ? 'lazy' : undefined}
      onload={handleLoad}
      onerror={handleError}
    />
    {#if variant === 'stamp' && stampYear}
      <span data-part="stampYear" class="animal-image__stamp-year">{stampYear}</span>
    {/if}
  </button>
{:else}
  <span
    data-part="root"
    data-loaded={loaded ? '' : undefined}
    class={frameClass}
    style={frameStyle}
  >
    <img
      {...rest}
      data-part="img"
      class="animal-image__img"
      {src}
      {alt}
      loading={lazy ? 'lazy' : undefined}
      onload={handleLoad}
      onerror={handleError}
    />
    {#if variant === 'stamp' && stampYear}
      <span data-part="stampYear" class="animal-image__stamp-year">{stampYear}</span>
    {/if}
  </span>
{/if}

{#if open}
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div use:portalTo data-part="mask" data-open="" class="animal-image__mask" onclick={() => (open = false)}>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      data-part="dialog"
      class="animal-image__dialog"
      role="dialog"
      tabindex="-1"
      aria-modal="true"
      aria-label={alt ? text.previewAriaAlt.replace('{alt}', alt) : text.previewAria}
      onclick={(event) => event.stopPropagation()}
    >
      <button
        bind:this={closeEl}
        type="button"
        data-part="close"
        class="animal-image__close"
        aria-label={text.closeAria}
        onclick={() => (open = false)}
      >
        <span data-part="closeMark" class="animal-image__close-mark"></span>
      </button>
      <img data-part="previewImg" class="animal-image__preview-img" {src} {alt} />
    </div>
  </div>
{/if}
