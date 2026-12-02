<script lang="ts">
  import { focusInto, trapTabKey } from '@animal-island/core';
  import { untrack } from 'svelte';

  import { Button } from '../button/index.js';
  import { Cursor } from '../cursor/index.js';
  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useEnvironment, useLocale } from '../internal/environment.js';
  import { bodyScrollLock } from '../internal/scroller.js';
  import { Typewriter } from '../typewriter/index.js';
  import type { ModalProps } from './types.js';

  let {
    open,
    variant = 'game',
    title,
    width = 520,
    maskClosable = true,
    footer,
    onClose,
    onOk,
    typeSpeed = 80,
    typewriter = true,
    maskStyle,
    messages,
    className,
    class: klass,
    style,
    onClick,
    children,
  }: ModalProps = $props();

  const canUseDOM = typeof document !== 'undefined';
  const environment = useEnvironment();
  const locale = useLocale();
  const container = environment.container ?? (canUseDOM ? document.body : null);

  const text = $derived(scopedMessages('modal', messages, locale));

  const instanceId = $props.id();
  const titleId = `animal-modal-${instanceId}-title`;
  const bodyId = `animal-modal-${instanceId}-body`;

  const classes = $derived(
    cx(
      'animal-modal',
      variant === 'game' && 'animal-modal--game',
      className,
      klass,
    ),
  );

  const dialogStyle = $derived(
    `width: ${typeof width === 'number' ? `${width}px` : width};${style ?? ''}`,
  );

  let dialogEl = $state<HTMLDivElement | null>(null);
  let previouslyFocused: HTMLElement | null = null;

  /**
   * 把 Cursor 根节点（mask 的父级）搬到 portal 容器。
   *
   * Svelte 没有内置 portal，不能像 React 那样 createPortal；在 mask 上挂 action，
   * 移动它的父级即可保持 Cursor > mask > dialog 的原始结构，且不额外包一层 div。
   * 未挂载 / SSR 时 action 不会执行。
   */
  function portalTo(node: HTMLElement, portalContainer: HTMLElement) {
    const host = node.parentElement ?? node;
    let target = portalContainer;
    target.appendChild(host);

    return {
      update(next: HTMLElement) {
        if (next === target) return;
        target = next;
        target.appendChild(host);
      },
      destroy() {
        host.remove();
      },
    };
  }

  function handleMaskClick(): void {
    if (maskClosable) onClose?.();
  }

  function handleDialogClick(event: MouseEvent): void {
    // 内部行为：阻止冒泡到遮罩，否则点弹窗内容会触发关闭。
    // 使用方 onClick 在内部行为之后执行（React 版同序）。
    event.stopPropagation();
    onClick?.(event);
  }

  // 焦点进入 / 归还 + 滚动锁 + Esc / Tab 焦点陷阱。
  // SSR 时 effect 不执行，不会碰到 document。
  $effect(() => {
    if (!open || !canUseDOM) return;

    const dialog = dialogEl;
    if (!dialog) return;

    previouslyFocused = (document.activeElement as HTMLElement | null) ?? null;
    bodyScrollLock.lock();

    const timer = window.setTimeout(() => focusInto(dialog), 0);

    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault();
        untrack(() => onClose?.());
        return;
      }
      trapTabKey(event, { getRoot: () => dialogEl });
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', handleKeyDown);
      bodyScrollLock.unlock();
      previouslyFocused?.focus?.();
    };
  });
</script>

{#if open && canUseDOM && container}
  <Cursor>
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <div
      use:portalTo={container}
      class="animal-modal__mask"
      data-part="mask"
      style={maskStyle ?? undefined}
      role="presentation"
      onclick={handleMaskClick}
    >
      <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
      <div
        bind:this={dialogEl}
        class={classes}
        style={dialogStyle}
        data-part="root"
        data-state="open"
        role="dialog"
        aria-modal="true"
        aria-labelledby={title != null ? titleId : undefined}
        aria-describedby={bodyId}
        tabindex={-1}
        onclick={handleDialogClick}
      >
        {#if variant === 'game'}
          <svg class="animal-modal__svg-defs" aria-hidden="true">
            <clipPath id="animal-modal-clip" clipPathUnits="objectBoundingBox">
              <path
                d="M0.501,0.005 L0.523,0.005 L0.549,0.006 C0.704,0.01,0.796,0.017,0.825,0.027 L0.827,0.028 C0.872,0.045,0.939,0.044,0.978,0.17 C1,0.254,1,0.365,0.99,0.505 L0.988,0.513 C0.979,0.558,0.971,0.598,0.965,0.633 C0.956,0.689,0.979,0.77,0.964,0.865 C0.953,0.928,0.921,0.966,0.869,0.979 C0.821,0.986,0.773,0.992,0.726,0.995 L0.712,0.996 L0.694,0.997 C0.648,1,0.586,1,0.507,1 L0.501,1 L0.464,1 C0.385,1,0.325,0.998,0.283,0.995 C0.234,0.992,0.184,0.987,0.133,0.979 C0.081,0.966,0.05,0.928,0.039,0.865 C0.023,0.77,0.047,0.689,0.037,0.633 C0.031,0.595,0.023,0.552,0.013,0.505 C-0.006,0.365,-0.002,0.254,0.024,0.17 C0.064,0.045,0.13,0.045,0.174,0.028 L0.175,0.028 C0.204,0.017,0.303,0.009,0.474,0.005 L0.501,0.005"
              />
            </clipPath>
          </svg>
        {/if}

        <div
          class={cx(
            'animal-modal__body',
            variant === 'game' && 'animal-modal__body--game',
          )}
          data-part="body"
        >
          {#if title != null}
            <div class="animal-modal__header" data-part="header">
              <div id={titleId} class="animal-modal__title" data-part="title">
                {#if typeof title === 'string'}
                  {title}
                {:else}
                  {@render title()}
                {/if}
              </div>
            </div>
          {/if}

          <div id={bodyId} class="animal-modal__content" data-part="content">
            {#if typewriter && typeof children !== 'string'}
              <Typewriter speed={typeSpeed}>
                {@render children?.()}
              </Typewriter>
            {:else if typeof children === 'string'}
              {children}
            {:else}
              {@render children?.()}
            {/if}
          </div>

          {#if footer !== null}
            <div class="animal-modal__footer" data-part="footer">
              {#if footer === undefined}
                <Button type="primary" onclick={() => onClose?.()}>{text.cancel}</Button>
                <Button type="primary" onclick={() => onOk?.()}>{text.confirm}</Button>
              {:else if typeof footer === 'string'}
                {footer}
              {:else}
                {@render footer()}
              {/if}
            </div>
          {/if}
        </div>
      </div>
    </div>
  </Cursor>
{/if}
