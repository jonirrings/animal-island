import type { DeepPartial, Messages } from '@animal-island/messages';
import { codeSegments, copyToClipboard, type CopyStatus } from '@animal-island/core';
import { For, Show, createMemo, createSignal, onCleanup, omit } from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';

export interface CodeBlockProps
  extends Omit<JSX.HTMLAttributes<HTMLDivElement>, 'class' | 'children' | 'onCopy'> {
  /** 要高亮的 JSX / TypeScript 或 shell 源码 */
  code: string;
  /** 是否显示复制按钮，默认 true */
  copyable?: boolean;
  /** 复制成功回调 */
  onCopy?: (code: string) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['code-block']>;
  /** 使用方类名，排在内置类名之后 */
  class?: string;
}

/** 复制状态停留时长（ms），到时自动回到 idle。 */
const RESET_DELAY = 2_000;

/**
 * CodeBlock —— L1（tools/contracts/contracts/code-block.ts）。
 *
 * 着色在 `@animal-island/core` 里完成（与框架无关），这里只负责把 token 片段
 * 渲染成 span。复制状态走 `data-copy-state`，语言走 `data-language`。
 */
export function CodeBlock(props: CodeBlockProps): JSX.Element {
  const rest = omit(props, 'code', 'copyable', 'onCopy', 'messages', 'class');
  const text = useScopedMessages('code-block', () => props.messages);

  const [status, setStatus] = createSignal<CopyStatus>('idle');
  let timer: number | undefined;

  onCleanup(() => window.clearTimeout(timer));

  const highlighted = createMemo(() => codeSegments(props.code));
  const copyable = createMemo(() => props.copyable !== false);

  const label = createMemo(() =>
    status() === 'copied'
      ? text().copiedAria
      : status() === 'error'
        ? text().copyFailedAria
        : text().copyAria,
  );

  const buttonText = createMemo(() =>
    status() === 'copied' ? text().copied : status() === 'error' ? text().copyFailed : text().copy,
  );

  const handleCopy = async () => {
    window.clearTimeout(timer);
    try {
      await copyToClipboard(props.code);
      setStatus('copied');
      props.onCopy?.(props.code);
    } catch {
      setStatus('error');
    }
    timer = window.setTimeout(() => setStatus('idle'), RESET_DELAY);
  };

  return (
    <div
      {...rest}
      data-part="root"
      data-copy-state={status()}
      data-language={highlighted().language}
      data-copyable={copyable() ? '' : undefined}
      class={['animal-code-block', props.class].filter(Boolean).join(' ')}
    >
      <pre data-part="pre" class="animal-code-block__pre">
        <For each={highlighted().segments}>
          {(segment) =>
            segment.tokenized ? (
              <span
                data-part="token"
                data-token-italic={segment.italic ? '' : undefined}
                class="animal-code-block__token"
                style={{
                  color: segment.color,
                  'font-style': segment.italic ? 'italic' : undefined,
                  'font-weight': segment.italic ? 400 : undefined,
                }}
              >
                {segment.text}
              </span>
            ) : (
              <span style={{ color: segment.color }}>{segment.text}</span>
            )
          }
        </For>
      </pre>
      <Show when={copyable()}>
        <button
          type="button"
          data-part="copy"
          class="animal-code-block__copy"
          aria-label={label()}
          onClick={handleCopy}
        >
          {buttonText()}
        </button>
      </Show>
    </div>
  );
}
