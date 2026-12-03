<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import type { TabsProps } from './types.js';

  let {
    items,
    activeKey = $bindable(),
    defaultActiveKey,
    shadow = true,
    ariaLabel,
    onChange,
    className,
    class: klass,
    ...rest
  }: TabsProps = $props();

  const instanceId = $props.id();
  const tabId = (key: string) => `animal-tabs-${instanceId}-tab-${key}`;
  const panelId = (key: string) => `animal-tabs-${instanceId}-panel-${key}`;

  // svelte-ignore state_referenced_locally
  let innerKey = $state(defaultActiveKey ?? items[0]?.key ?? '');
  const controlled = $derived(activeKey !== undefined);
  const currentKey = $derived(controlled ? activeKey : innerKey);
  const activeItem = $derived(items.find((item) => item.key === currentKey));

  const tabRefs = new Map<string, HTMLButtonElement>();
  const rootClass = $derived(cx('animal-tabs', className, klass));

  /**
   * 受控 / 非受控统一走同一入口。
   *
   * bind:activeKey 需要写回 prop，但「只传 activeKey、不 bind」的受控用法不能被本地赋值改变，
   * 运行时无法区分两者。折中与 Collapse 一致：有 onChange 时只回调，等父级回写；
   * 没有 onChange 时写回，让 bind 生效。
   */
  function select(key: string) {
    if (controlled) {
      if (!onChange) activeKey = key;
    } else {
      innerKey = key;
      if (!onChange) activeKey = key;
    }
    onChange?.(key);
  }

  /** 登记 tab 元素，供方向键后聚焦。 */
  function track(node: HTMLButtonElement, key: string) {
    tabRefs.set(key, node);
    return {
      destroy() {
        tabRefs.delete(key);
      },
    };
  }

  function handleKeydown(event: KeyboardEvent) {
    const { key } = event;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;

    event.preventDefault();
    const index = items.findIndex((item) => item.key === currentKey);
    if (index < 0) return;

    let nextIndex = index;
    if (key === 'ArrowRight') nextIndex = (index + 1) % items.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
    else if (key === 'Home') nextIndex = 0;
    else nextIndex = items.length - 1;

    const nextKey = items[nextIndex]?.key;
    if (nextKey === undefined) return;

    select(nextKey);
    tabRefs.get(nextKey)?.focus();
  }
</script>

<div {...rest} class={rootClass} data-part="root" data-shadow={shadow ? '' : undefined}>
  <!-- svelte-ignore a11y_interactive_supports_focus -- WAI-ARIA tabs 模式：焦点落在 tab 上，tablist 本身不进入 Tab 序列 -->
  <div
    class="animal-tabs__list"
    data-part="list"
    role="tablist"
    aria-label={ariaLabel}
    aria-orientation="horizontal"
    onkeydown={handleKeydown}
  >
    {#each items as item (item.key)}
      <button
        use:track={item.key}
        id={tabId(item.key)}
        type="button"
        class="animal-tabs__tab"
        data-part="tab"
        role="tab"
        aria-selected={item.key === currentKey}
        aria-controls={panelId(item.key)}
        tabindex={item.key === currentKey ? 0 : -1}
        onclick={() => select(item.key)}
      >
        <span class="animal-tabs__tab-icon" data-part="tabIcon" aria-hidden="true">
          {item.key === currentKey ? '●' : '○'}
        </span>
        <span class="animal-tabs__tab-label" data-part="tabLabel">
          {#if typeof item.label === 'string'}
            {item.label}
          {:else}
            {@render item.label()}
          {/if}
        </span>
      </button>
    {/each}
  </div>

  <div
    class="animal-tabs__panel"
    data-part="panel"
    role="tabpanel"
    id={activeItem ? panelId(activeItem.key) : undefined}
    aria-labelledby={activeItem ? tabId(activeItem.key) : undefined}
    tabindex="0"
  >
    <div class="animal-tabs__panel-inner" data-part="panelInner">
      {#if activeItem}
        {#if typeof activeItem.children === 'string'}
          {activeItem.children}
        {:else if activeItem.children}
          {@render activeItem.children()}
        {/if}
      {/if}
    </div>
  </div>
</div>
