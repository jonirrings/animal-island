<script lang="ts">
  import { codeSegments, copyToClipboard, type CopyStatus } from '@animal-island/core';
  import { onDestroy } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { useScopedMessages } from '../internal/environment.js';
  import type { CodeBlockProps } from './types.js';

  let {
    code,
    copyable = true,
    onCopy,
    messages,
    className,
    class: klass,
    ...rest
  }: CodeBlockProps = $props();

  const text = $derived(useScopedMessages('code-block', messages));

  /** 复制状态停留时长（ms），到时自动回到 idle。 */
  const RESET_DELAY = 2_000;

  let status = $state<CopyStatus>('idle');
  let timer: ReturnType<typeof setTimeout> | undefined;

  const highlighted = $derived(codeSegments(code));

  const label = $derived(
    status === 'copied'
      ? text.copiedAria
      : status === 'error'
        ? text.copyFailedAria
        : text.copyAria,
  );

  const buttonText = $derived(
    status === 'copied' ? text.copied : status === 'error' ? text.copyFailed : text.copy,
  );

  const rootClass = $derived(cx('animal-code-block', className, klass));

  async function handleCopy() {
    if (timer) clearTimeout(timer);
    try {
      await copyToClipboard(code);
      status = 'copied';
      onCopy?.(code);
    } catch {
      status = 'error';
    }
    timer = setTimeout(() => {
      status = 'idle';
    }, RESET_DELAY);
  }

  onDestroy(() => {
    if (timer) clearTimeout(timer);
  });
</script>

<div
  {...rest}
  data-part="root"
  data-copy-state={status}
  data-language={highlighted.language}
  data-copyable={copyable ? '' : undefined}
  class={rootClass}
>
  <!-- 正文必须紧贴 <pre>，否则 Svelte 会在 <pre> 里留下换行，破坏代码排版。 -->
  <pre data-part="pre" class="animal-code-block__pre">{#each highlighted.segments as segment, index (index)}{#if segment.tokenized}<span data-part="token" data-token-italic={segment.italic ? '' : undefined} class="animal-code-block__token" style:color={segment.color} style:font-style={segment.italic ? 'italic' : undefined} style:font-weight={segment.italic ? 400 : undefined}>{segment.text}</span>{:else}<span style:color={segment.color}>{segment.text}</span>{/if}{/each}</pre>
  {#if copyable}
    <button
      type="button"
      data-part="copy"
      class="animal-code-block__copy"
      aria-label={label}
      onclick={handleCopy}
    >
      {buttonText}
    </button>
  {/if}
</div>
