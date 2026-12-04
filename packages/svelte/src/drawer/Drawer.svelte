<script lang="ts">
  import { focusInto, pushBackground, trapTabKey } from '@animal-island/core';
  import { untrack } from 'svelte';

  import { Cursor } from '../cursor/index.js';
  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useEnvironment, useLocale } from '../internal/environment.js';
  import { bodyScrollLock } from '../internal/scroller.js';
  import type { DrawerProps } from './types.js';

  let {
    open,
    title,
    placement = 'right',
    width = 378,
    height = 300,
    maskClosable = true,
    pushBackground: shouldPush = true,
    footer = undefined,
    onClose,
    maskStyle,
    messages,
    className,
    class: klass,
    children,
    ...rest
  }: DrawerProps = $props();

  const canUseDOM = typeof document !== 'undefined';
  const environment = useEnvironment();
  const locale = useLocale();
  const container = environment.container ?? (canUseDOM ? document.body : null);

  const text = $derived(scopedMessages('drawer', messages, locale));

  const instanceId = $props.id();
  const titleId = `animal-drawer-${instanceId}-title`;

  /** 服务端不渲染 portal；挂载后才出现（始终存在的关闭态面板）。 */
  let mounted = $state(false);
  $effect(() => {
    mounted = true;
  });

  let dialogEl = $state<HTMLDivElement | null>(null);
  let previouslyFocused: HTMLElement | null = null;

  const panelState = $derived(open ? 'open' : 'closed');
  const panelClass = $derived(
    cx('animal-drawer', `animal-drawer--${placement}`, className, klass),
  );

  const panelStyle = $derived(
    [
      placement === 'left' || placement === 'right'
        ? `width: ${typeof width === 'number' ? `${width}px` : width}`
        : `height: ${typeof height === 'number' ? `${height}px` : height}`,
      rest.style as string | undefined,
    ]
      .filter(Boolean)
      .join('; '),
  );

  /** Svelte 没有内置 portal：把 portal 根节点搬到容器。 */
  function portalTo(node: HTMLElement) {
    (container ?? document.body).appendChild(node);
    return {
      destroy() {
        node.remove();
      },
    };
  }

  function requestClose() {
    untrack(() => onClose?.());
  }

  function handleMaskClick() {
    if (maskClosable) requestClose();
  }

  // 焦点进入 / 归还 + 滚动锁 + Esc / Tab 焦点陷阱 + 背景下沉。
  // 只在 open 时注册，依赖变化或卸载时由返回的清理函数还原。
  $effect(() => {
    if (!open || !canUseDOM) return;
    const dialog = dialogEl;
    if (!dialog) return;

    previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;
    bodyScrollLock.lock();
    const timer = window.setTimeout(() => focusInto(dialog), 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        untrack(() => onClose?.());
        return;
      }
      trapTabKey(event, { getRoot: () => dialogEl });
    };
    document.addEventListener('keydown', handleKeyDown);

    const releasePush = shouldPush
      ? pushBackground({
          isIgnored: (element) => element.hasAttribute('data-animal-drawer-portal'),
        })
      : null;

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      releasePush?.();
      bodyScrollLock.unlock();
      previouslyFocused?.focus?.();
      previouslyFocused = null;
    };
  });
</script>

{#snippet titleContent()}
  {#if typeof title === 'function'}
    {@render title()}
  {:else}
    {title}
  {/if}
{/snippet}

{#snippet footerContent()}
  {#if typeof footer === 'function'}
    {@render footer()}
  {:else}
    {footer}
  {/if}
{/snippet}

{#if mounted && container}
  <div data-animal-drawer-portal use:portalTo>
    <Cursor>
      <!-- svelte-ignore a11y_click_events_have_key_events -->
        <div
          data-part="mask"
          class="animal-drawer__mask"
          data-state={panelState}
          style={maskStyle ?? undefined}
          aria-hidden={!open}
          {...(!open ? { inert: true } : {})}
          role="presentation"
          onclick={handleMaskClick}
        >
          <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
          <div
            bind:this={dialogEl}
            data-part="root"
            class={panelClass}
            data-state={panelState}
            style={panelStyle}
            role="dialog"
            aria-modal="true"
            aria-labelledby={title != null ? titleId : undefined}
            aria-hidden={!open}
            {...(!open ? { inert: true } : {})}
            tabindex="-1"
            onclick={(event) => event.stopPropagation()}
          >
            {#if title != null}
              <div data-part="header" class="animal-drawer__header">
                <div data-part="title" class="animal-drawer__title" id={titleId}>
                  {@render titleContent()}
                </div>
                <button
                  type="button"
                  data-part="close"
                  class="animal-drawer__close"
                  aria-label={text.closeAria}
                  onclick={requestClose}
                >
                  ×
                </button>
              </div>
            {/if}
            <div data-part="body" class="animal-drawer__body">
              {@render children?.()}
            </div>
            {#if footer != null}
              <div data-part="footer" class="animal-drawer__footer">
                {@render footerContent()}
              </div>
            {/if}
          </div>
      </div>
    </Cursor>
  </div>
{/if}
