import { children as resolveChildren, createEffect, createMemo, createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';

export interface TypewriterProps {
  /** 逐字显示的内容 */
  children?: JSX.Element;
  /** 每字间隔 (ms)，默认 90 */
  speed?: number;
  /** 外部触发重新播放，值变化即重启 */
  trigger?: unknown;
  /** 是否自动播放，默认 true；false 时直接显示全部 */
  autoPlay?: boolean;
  onDone?: () => void;
}

interface RenderState {
  remaining: number;
  stopped: boolean;
}

function isDomNode(value: unknown): value is Node {
  return typeof Node !== 'undefined' && value instanceof Node;
}

function textLength(node: unknown): number {
  if (node === null || node === undefined || typeof node === 'boolean') return 0;
  if (typeof node === 'string' || typeof node === 'number') return String(node).length;
  if (Array.isArray(node)) {
    return node.reduce<number>((total, child) => total + textLength(child), 0);
  }
  if (isDomNode(node)) return (node.textContent ?? '').length;
  return 0;
}

/**
 * 按剩余字符数裁剪 children。
 *
 * Solid 的 children 在进入组件时已经是 DOM 节点（而不是 React 元素描述），
 * 因此文本可以精确裁剪；元素节点无法安全地按字符切分，在它的第一个字符
 * 到期时整体显示，并消耗掉它的文本长度。这保留了元素结构与事件绑定。
 */
function renderTruncated(node: unknown, state: RenderState): unknown {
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
    const output: unknown[] = [];
    for (const child of node) {
      if (state.stopped) break;
      const piece = renderTruncated(child, state);
      if (piece !== null && piece !== undefined) output.push(piece);
    }
    return output;
  }

  if (isDomNode(node)) {
    const length = (node.textContent ?? '').length;
    if (state.remaining >= length) {
      state.remaining -= length;
      return node;
    }
    if (state.remaining <= 0) {
      state.stopped = true;
      return null;
    }
    state.remaining = 0;
    state.stopped = true;
    return node;
  }

  return null;
}

/**
 * Typewriter —— L1，无 DOM 包裹，对布局零影响。
 *
 * Modal 的默认正文效果依赖它，因此 P0 内一并实现（Modal 契约的 hidden dependency）。
 * Solid 2 的副作用分成 compute / apply 两段：依赖在 compute 里读，
 * 计时器与 signal 写回放在 apply 里，符合 2.0 的「写不进 owned scope」约束。
 */
export function Typewriter(props: TypewriterProps): JSX.Element {
  const [count, setCount] = createSignal(0);

  // children 只解析一次：Solid 的 children getter 每次读取都会重新创建元素，
  // 打字机每秒重读会不断替换节点，也丢掉元素上的事件与状态。
  const content = resolveChildren(() => props.children);
  const total = createMemo(() => textLength(content()));

  createEffect(
    () => [props.autoPlay, props.speed, props.trigger, total()] as const,
    ([autoPlay, speed, , length]) => {
      const playing = autoPlay !== false;

      if (!playing || length === 0) {
        setCount(playing ? 0 : length);
        return;
      }

      setCount(0);
      const timer = window.setInterval(() => {
        setCount((current) => {
          if (current >= length) {
            window.clearInterval(timer);
            return current;
          }
          return current + 1;
        });
      }, speed ?? 90);

      return () => window.clearInterval(timer);
    },
  );

  createEffect(
    // autoPlay=false 是「直接全显」，没有播放完成这回事（契约 typewriter.ts）。
    () => props.autoPlay !== false && total() > 0 && count() >= total(),
    (done) => {
      if (done) props.onDone?.();
    },
  );

  const output = createMemo(() => {
    if (props.autoPlay === false) return content();
    const state: RenderState = { remaining: count(), stopped: false };
    return renderTruncated(content(), state) as JSX.Element;
  });

  return <>{output()}</>;
}
