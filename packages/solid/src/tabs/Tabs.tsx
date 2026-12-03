import { isControlled, resolveValue } from '@animal-island/core';
import { For, Show, createMemo, createSignal, createUniqueId, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

export interface TabItem {
  /** 唯一 key */
  key: string;
  /** 标签标题 */
  label: JSX.Element;
  /** 面板内容 */
  children?: JSX.Element;
}

export interface TabsProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'onChange'> {
  /** 标签页配置 */
  items: TabItem[];
  /** 受控激活项 */
  activeKey?: string;
  /** 非受控初值 */
  defaultActiveKey?: string;
  /** 激活 tab 的立体阴影，默认 true */
  shadow?: boolean;
  /** tablist 的无障碍标签 */
  ariaLabel?: string;
  /** 激活项变化；语义是「值变了」 */
  onChange?: (key: string) => void;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/**
 * Tabs —— L1（tools/contracts/contracts/tabs.ts）。
 *
 * roving tabindex：整组只有一个 tab 在 Tab 序列里，方向键在组内移动并立即激活。
 * id 来自 createUniqueId，保证 SSR 与客户端一致（§5.8）。
 */
export function Tabs(props: TabsProps): JSX.Element {
  const rest = omit(props, 'items', 'activeKey', 'defaultActiveKey', 'shadow', 'ariaLabel', 'onChange', 'class');

  const [innerKey, setInnerKey] = createSignal(props.defaultActiveKey ?? props.items[0]?.key ?? '');
  const tabRefs = new Map<string, HTMLButtonElement>();

  // createUniqueId 可能含冒号，只保留可安全用于 aria-controls / querySelector 的字符。
  const instanceId = createUniqueId().replace(/[^a-zA-Z0-9_-]/g, '') || 'id';
  const tabId = (key: string) => `animal-tabs-${instanceId}-tab-${key}`;
  const panelId = (key: string) => `animal-tabs-${instanceId}-panel-${key}`;

  const controlled = createMemo(() => isControlled(props.activeKey));
  const currentKey = createMemo(() => resolveValue(props.activeKey, innerKey()));
  const activeItem = createMemo(() => props.items.find((item) => item.key === currentKey()));

  const rootClass = createMemo(() =>
    ['animal-tabs', props.class ?? ''].filter(Boolean).join(' '),
  );

  function select(key: string) {
    if (!controlled()) setInnerKey(key);
    props.onChange?.(key);
  }

  function handleKeyDown(event: KeyboardEvent) {
    const { key } = event;
    if (key !== 'ArrowRight' && key !== 'ArrowLeft' && key !== 'Home' && key !== 'End') return;

    event.preventDefault();
    const index = props.items.findIndex((item) => item.key === currentKey());
    if (index < 0) return;

    let nextIndex = index;
    if (key === 'ArrowRight') nextIndex = (index + 1) % props.items.length;
    else if (key === 'ArrowLeft') nextIndex = (index - 1 + props.items.length) % props.items.length;
    else if (key === 'Home') nextIndex = 0;
    else nextIndex = props.items.length - 1;

    const nextKey = props.items[nextIndex]?.key;
    if (nextKey === undefined) return;

    select(nextKey);
    tabRefs.get(nextKey)?.focus();
  }

  return (
    <div
      {...rest}
      class={rootClass()}
      data-part="root"
      data-shadow={props.shadow !== false ? '' : undefined}
    >
      <div
        class="animal-tabs__list"
        data-part="list"
        role="tablist"
        aria-label={props.ariaLabel}
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        <For each={props.items}>
          {(item) => (
            <button
              ref={(element) => {
                if (element) tabRefs.set(item.key, element);
                else tabRefs.delete(item.key);
              }}
              id={tabId(item.key)}
              type="button"
              class="animal-tabs__tab"
              data-part="tab"
              role="tab"
              aria-selected={item.key === currentKey() ? 'true' : 'false'}
              aria-controls={panelId(item.key)}
              tabindex={item.key === currentKey() ? 0 : -1}
              onClick={() => select(item.key)}
            >
              <span class="animal-tabs__tab-icon" data-part="tabIcon" aria-hidden="true">
                {item.key === currentKey() ? '●' : '○'}
              </span>
              <span class="animal-tabs__tab-label" data-part="tabLabel">
                {item.label}
              </span>
            </button>
          )}
        </For>
      </div>

      <div
        class="animal-tabs__panel"
        data-part="panel"
        role="tabpanel"
        id={activeItem() ? panelId(activeItem()!.key) : undefined}
        aria-labelledby={activeItem() ? tabId(activeItem()!.key) : undefined}
        tabindex={0}
      >
        <div class="animal-tabs__panel-inner" data-part="panelInner">
          {/* 用 keyed：非 keyed 的 Show 只在真值性变化时重渲染，A→B 两个对象都是 truthy 时不会更新 */}
          <Show when={activeItem()} keyed>
            {(item) => item.children}
          </Show>
        </div>
      </div>
    </div>
  );
}
