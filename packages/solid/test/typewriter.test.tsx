import { createSignal, flush } from 'solid-js';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Typewriter } from '../src/typewriter/index.js';
import { mount } from './helpers.js';

describe('Typewriter', () => {
  it('autoPlay=false 时直接显示全部内容', () => {
    const { container } = mount(() => <Typewriter autoPlay={false}>你好世界</Typewriter>);
    expect(container.textContent).toBe('你好世界');
  });

  it('autoPlay=false 时不触发 onDone', () => {
    const onDone = vi.fn();
    mount(() => (
      <Typewriter autoPlay={false} onDone={onDone}>
        你好
      </Typewriter>
    ));
    flush();
    // 契约 typewriter.ts：autoPlay=false 是「直接全显」，不存在播放完成。
    expect(onDone).not.toHaveBeenCalled();
  });

  it('autoPlay=false 时保留元素结构', () => {
    const { container } = mount(() => (
      <Typewriter autoPlay={false}>
        <p>
          <strong>hi</strong>
        </p>
      </Typewriter>
    ));
    expect(container.querySelector('p > strong')!.textContent).toBe('hi');
  });

  it('自动播放时元素内容最终完整显示', () => {
    vi.useFakeTimers();
    try {
      const { container } = mount(() => (
        <Typewriter speed={10}>
          <p>hi</p>
        </Typewriter>
      ));

      vi.advanceTimersByTime(100);
      flush();

      expect(container.querySelector('p')!.textContent).toBe('hi');
    } finally {
      vi.useRealTimers();
    }
  });

  it('默认逐字显示，并在结束时调用 onDone', () => {
    vi.useFakeTimers();
    try {
      const onDone = vi.fn();
      const { container } = mount(() => (
        <Typewriter speed={10} onDone={onDone}>
          abc
        </Typewriter>
      ));

      expect(container.textContent).toBe('');

      vi.advanceTimersByTime(10);
      flush();
      expect(container.textContent).toBe('a');

      vi.advanceTimersByTime(20);
      flush();
      expect(container.textContent).toBe('abc');
      expect(onDone).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('trigger 变化会重新播放', () => {
    vi.useFakeTimers();
    try {
      const [trigger, setTrigger] = createSignal(0);

      const { container } = mount(() => (
        <Typewriter speed={10} trigger={trigger()}>
          abc
        </Typewriter>
      ));
      expect(container.textContent).toBe('');

      vi.advanceTimersByTime(10);
      flush();
      expect(container.textContent).toBe('a');

      setTrigger(1);
      flush();
      expect(container.textContent).toBe('');

      vi.advanceTimersByTime(10);
      flush();
      expect(container.textContent).toBe('a');
    } finally {
      vi.useRealTimers();
    }
  });
});
