'use client';

import type { DeepPartial, Messages } from '@animal-island/messages';
import { codeSegments, copyToClipboard, type CopyStatus } from '@animal-island/core';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentPropsWithoutRef,
  type CSSProperties,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';

export interface CodeBlockProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onCopy'> {
  /** 要高亮的 JSX / TypeScript 或 shell 源码 */
  code: string;
  /** 是否显示复制按钮，默认 true */
  copyable?: boolean;
  /** 复制成功回调 */
  onCopy?: (code: string) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['code-block']>;
}

/** 复制状态停留时长（ms），到时自动回到 idle。 */
const RESET_DELAY = 2_000;

/**
 * CodeBlock —— L1（tools/contracts/contracts/code-block.ts）。
 *
 * 着色在 `@animal-island/core` 里完成（与框架无关），这里只负责把 token 片段
 * 渲染成 span。复制状态走 `data-copy-state`，语言走 `data-language`。
 */
export function CodeBlock({
  code,
  copyable = true,
  onCopy,
  messages,
  className,
  style,
  ...rest
}: CodeBlockProps) {
  const text = useScopedMessages('code-block', messages);
  const [status, setStatus] = useState<CopyStatus>('idle');
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const { language, segments } = useMemo(() => codeSegments(code), [code]);

  const handleCopy = async () => {
    window.clearTimeout(timer.current);
    try {
      await copyToClipboard(code);
      setStatus('copied');
      onCopy?.(code);
    } catch {
      setStatus('error');
    }
    timer.current = window.setTimeout(() => setStatus('idle'), RESET_DELAY);
  };

  const label =
    status === 'copied' ? text.copiedAria : status === 'error' ? text.copyFailedAria : text.copyAria;
  const buttonText =
    status === 'copied' ? text.copied : status === 'error' ? text.copyFailed : text.copy;

  return (
    <div
      {...rest}
      data-part="root"
      data-copy-state={status}
      data-language={language}
      data-copyable={copyable ? '' : undefined}
      // 内部布局先写，使用方 style 后写，逐个属性覆盖（§6.7 第 2 条）。
      style={style}
      className={cx('animal-code-block', className)}
    >
      <pre data-part="pre" className="animal-code-block__pre">
        {segments.map((segment, index) =>
          segment.tokenized ? (
            <span
              key={index}
              data-part="token"
              data-token-italic={segment.italic ? '' : undefined}
              className="animal-code-block__token"
              style={tokenStyle(segment)}
            >
              {segment.text}
            </span>
          ) : (
            <span key={index} style={{ color: segment.color }}>
              {segment.text}
            </span>
          ),
        )}
      </pre>
      {copyable && (
        <button
          type="button"
          data-part="copy"
          className="animal-code-block__copy"
          aria-label={label}
          onClick={handleCopy}
        >
          {buttonText}
        </button>
      )}
    </div>
  );
}

function tokenStyle(segment: { color: string; italic?: boolean }): CSSProperties {
  return {
    color: segment.color,
    fontStyle: segment.italic ? 'italic' : undefined,
    fontWeight: segment.italic ? 400 : undefined,
  };
}

CodeBlock.displayName = 'CodeBlock';
