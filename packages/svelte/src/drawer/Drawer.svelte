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

  /**
   * 换方向时跳过一帧的过渡。
   *
   * 关闭态的位置由 placement 的 translate 决定（left 是 -100%，right 是 +100%）。
   * placement 一变，两者之差会被 transform 的 transition 动画化，而新定位
   * （right: 0）配合旧的 -100% 会把面板摆到屏幕中间，看起来就是「从左飞到右」。
   * 跳变本该是瞬时的（面板在屏幕外），所以那一帧禁掉过渡并把面板直接放到新
   * 方向的场外；下一帧撤掉后过渡恢复，就从正确的一侧滑进来。
   */
  let snapPlacement = $state(false);
  // 只需要初始值做比较基准，不参与响应式追踪。
  // svelte-ignore state_referenced_locally
  let lastPlacement = placement;

  // $effect.pre 在 DOM 更新前运行：同一次更新里 panelStyle 就带上 transition: none，
  // 浏览器不会把新 placement 的位移当成一次过渡的起点。
  $effect.pre(() => {
    const next = placement;
    if (next === lastPlacement) return;
    lastPlacement = next;
    snapPlacement = true;
    requestAnimationFrame(() => {
      snapPlacement = false;
    });
  });

  const offscreenTransform = $derived(
    placement === 'right'
      ? 'translateX(100%)'
      : placement === 'left'
        ? 'translateX(-100%)'
        : placement === 'top'
          ? 'translateY(-100%)'
          : 'translateY(100%)',
  );

  const panelStyle = $derived(
    [
      placement === 'left' || placement === 'right'
        ? `width: ${typeof width === 'number' ? `${width}px` : width}`
        : `height: ${typeof height === 'number' ? `${height}px` : height}`,
      rest.style as string | undefined,
      // 放在最后：换方向那一帧必须无过渡且落在新方向场外，不允许被覆盖。
      snapPlacement ? `transition: none; transform: ${offscreenTransform}` : undefined,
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
