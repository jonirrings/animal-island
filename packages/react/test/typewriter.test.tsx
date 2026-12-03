import { render } from '@testing-library/react';
import { act } from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Typewriter } from '../src/typewriter/index.js';

describe('Typewriter', () => {
  it('autoPlay=false 时直接显示全文，且不触发 onDone', () => {
    const onDone = vi.fn();
    const { container } = render(
      <Typewriter autoPlay={false} onDone={onDone}>
        文字
      </Typewriter>,
    );

    expect(container.textContent).toBe('文字');
    // 契约 typewriter.ts：autoPlay=false 是「直接全显」，不存在播放完成。
    expect(onDone).not.toHaveBeenCalled();
  });

  it('自动播放完成后触发一次 onDone', () => {
    vi.useFakeTimers();
    try {
      const onDone = vi.fn();
      render(
        <Typewriter speed={10} onDone={onDone}>
          abc
        </Typewriter>,
      );

      act(() => {
        vi.advanceTimersByTime(100);
      });

      expect(onDone).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('不渲染任何布局盒（headless）', () => {
    const { container } = render(
      <Typewriter autoPlay={false}>无包裹</Typewriter>,
    );

    expect(container.querySelector('*')).toBeNull();
  });
});
