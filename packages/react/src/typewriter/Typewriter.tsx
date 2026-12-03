'use client';

import { Fragment, cloneElement, isValidElement, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

export interface TypewriterProps {
  /** 逐字显示的内容，保留原有元素结构 / 换行 / 样式 */
  children?: ReactNode;
  /** 每字间隔 (ms)，默认 90 */
  speed?: number;
  /** 外部触发重新播放，值变化即重启 */
  trigger?: unknown;
  /** 是否自动播放，默认 true；false 时直接显示全部 */
  autoPlay?: boolean;
  onDone?: () => void;
}

function countText(node: ReactNode): number {
  if (node === null || node === undefined || typeof node === 'boolean') return 0;
  if (typeof node === 'string' || typeof node === 'number') return String(node).length;
  if (Array.isArray(node)) return node.reduce<number>((total, child) => total + countText(child), 0);
  if (typeof node === 'object' && 'props' in node) {
    return countText((node.props as { children?: ReactNode }).children);
  }
  return 0;
}

interface RenderState {
  remaining: number;
  stopped: boolean;
}

function renderTruncated(node: ReactNode, state: RenderState, keyPrefix = 'tw'): ReactNode {
  if (state.stopped) return null;
  if (node === null || node === undefined || typeof node === 'boolean') return null;

  if (typeof node === 'string' || typeof node === 'number') {
    const text = String(node);
    if (state.remaining >= text.length) {
      state.remaining -= text.length;
      return text;
    }
    const shown = text.slice(0, state.remaining);
    state.remaining = 0;
    state.stopped = true;
    return shown;
  }

  if (Array.isArray(node)) {
    return node.map((child, index) => (
      <Fragment key={`${keyPrefix}-${index}`}>
        {renderTruncated(child, state, `${keyPrefix}-${index}`)}
      </Fragment>
    ));
  }

  if (isValidElement(node)) {
    const childContent = renderTruncated(
      (node.props as { children?: ReactNode }).children,
      state,
      keyPrefix,
    );
    return cloneElement(node, undefined, childContent);
  }

  return null;
}

/**
 * Typewriter —— L1，无 DOM 包裹（除了裁剪时必需的 key 容器），对布局零影响。
 *
 * Modal 的默认正文效果依赖它，因此 P0 内一并实现（Modal 契约的 hidden dependency）。
 */
export function Typewriter({
  children,
  speed = 90,
  trigger,
  autoPlay = true,
  onDone,
}: TypewriterProps) {
  const total = useMemo(() => countText(children), [children]);
  const [count, setCount] = useState(autoPlay ? 0 : total);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    if (!autoPlay) {
      setCount(total);
      return;
    }
    setCount(0);
    if (total === 0) return;
    timerRef.current = window.setInterval(() => {
      setCount((current) => {
        if (current >= total) {
          if (timerRef.current !== null) window.clearInterval(timerRef.current);
          return current;
        }
        return current + 1;
      });
    }, speed);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [total, speed, trigger, autoPlay]);

  useEffect(() => {
    // autoPlay=false 是「直接全显」，没有播放完成这回事（契约 typewriter.ts）。
    if (autoPlay && total > 0 && count >= total) onDone?.();
  }, [autoPlay, count, total, onDone]);

  const state: RenderState = { remaining: count, stopped: false };
  return <>{renderTruncated(children, state)}</>;
}

Typewriter.displayName = 'Typewriter';
