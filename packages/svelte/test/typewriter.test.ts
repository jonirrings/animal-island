import { render, screen } from '@testing-library/svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Typewriter } from '../src/typewriter/index.js';

const text = (value: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${value}</span>`,
  }));

afterEach(() => {
  vi.useRealTimers();
});

describe('Typewriter', () => {
  it('autoPlay=false 时直接显示全部文本', () => {
    render(Typewriter, { props: { autoPlay: false, children: text('abc') } });

    expect(screen.getByText('abc').textContent).toBe('abc');
  });

  it('autoPlay=false 时不触发 onDone', () => {
    const onDone = vi.fn();
    render(Typewriter, { props: { autoPlay: false, children: text('abc'), onDone } });
    flushSync();

    // 契约 typewriter.ts：autoPlay=false 是「直接全显」，不存在播放完成。
    expect(onDone).not.toHaveBeenCalled();
  });

  it('autoPlay=true 时逐字显示并在结束时触发 onDone', async () => {
    vi.useFakeTimers();
    const onDone = vi.fn();

    render(Typewriter, {
      props: { speed: 10, children: text('abc'), onDone },
    });
    flushSync();

    const host = document.querySelector('span[style*="display: contents"]') as HTMLElement;
    expect(host.textContent).toBe('');

    await vi.advanceTimersByTimeAsync(30);
    flushSync();

    expect(host.textContent).toBe('abc');
    expect(onDone).toHaveBeenCalledTimes(1);
  });
});
