<script lang="ts">
  import type { DeepPartial, Messages } from '@animal-island/messages';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { InputProps } from './types.js';

  let {
    value = $bindable(),
    defaultValue = '',
    size = 'middle',
    prefix,
    suffix,
    allowClear = false,
    status,
    shadow = false,
    disabled = false,
    messages,
    onChange,
    onClear,
    className,
    class: klass,
    ...rest
  }: InputProps = $props();

  const text = $derived(useScopedMessages('input', messages as DeepPartial<Messages['input']>));

  // svelte-ignore state_referenced_locally
  let innerValue = $state(defaultValue);
  let element = $state<HTMLInputElement | null>(null);

  // 与 React 的 value/defaultValue 语义一致：value 为 undefined 即非受控。
  const controlled = $derived(value !== undefined);
  const currentValue = $derived(controlled ? value : innerValue);
  const showClear = $derived(allowClear && currentValue !== '' && !disabled);

  const rootClass = $derived(cx('animal-input', `animal-input--${size}`, className, klass));

  /**
   * 受控 / 非受控统一入口。
   *
   * bind:value 需要写回 prop，但「只传 value、不 bind」的受控用法不能被本地赋值改变，
   * 运行时无法区分两者。折中与 Collapse 一致：有 onChange 时只回调，等父级回写；
   * 没有 onChange 时写回，让 bind 生效。
   */
  function setValue(next: string) {
    if (controlled) {
      if (!onChange) value = next;
    } else {
      innerValue = next;
      if (!onChange) value = next;
    }
  }

  function handleInput(event: Event) {
    const next = (event.target as HTMLInputElement).value;
    setValue(next);
    onChange?.(next, event);
  }

  function handleClear() {
    setValue('');
    onClear?.();

    // 派发真实 input 事件，让 change 走与用户输入同一条通道（契约 input.ts）
    if (!element) return;
    const setter = Object.getOwnPropertyDescriptor(
      window.HTMLInputElement.prototype,
      'value',
    )?.set;
    setter?.call(element, '');
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }
</script>

<span
  class={rootClass}
  data-part="root"
  data-disabled={disabled ? '' : undefined}
  data-shadow={shadow ? '' : undefined}
  data-status={status}
>
  {#if prefix}
    <span class="animal-input__prefix" data-part="prefix">{@render prefix()}</span>
  {/if}

  <input
    {...rest}
    bind:this={element}
    class="animal-input__inner"
    data-part="input"
    {disabled}
    value={currentValue}
    oninput={handleInput}
    aria-invalid={status === 'error' ? 'true' : undefined}
  />

  {#if showClear}
    <button
      type="button"
      class="animal-input__clear"
      data-part="clear"
      aria-label={text.clearAria}
      onclick={handleClear}
    >
      ×
    </button>
  {/if}

  {#if suffix}
    <span class="animal-input__suffix" data-part="suffix">{@render suffix()}</span>
  {/if}
</span>
