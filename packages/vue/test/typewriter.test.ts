import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';

import { Typewriter } from '../src/typewriter/index.js';

describe('Typewriter', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('逐字显示并在结束时派发 done', async () => {
    vi.useFakeTimers();
    const onDone = vi.fn();
    const wrapper = mount(Typewriter, {
      props: { speed: 10, onDone },
      slots: { default: () => 'abc' },
    });

    expect(wrapper.text()).toBe('');

    await vi.advanceTimersByTimeAsync(10);
    await nextTick();
    expect(wrapper.text()).toBe('a');

    await vi.advanceTimersByTimeAsync(20);
    await nextTick();
    expect(wrapper.text()).toBe('abc');
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('autoPlay=false 时直接显示全部文本', async () => {
    const onDone = vi.fn();
    const wrapper = mount(Typewriter, {
      props: { autoPlay: false, onDone },
      slots: { default: () => '文字' },
    });

    await nextTick();
    expect(wrapper.text()).toBe('文字');
    // 契约 typewriter.ts：autoPlay=false 是「直接全显」，不存在播放完成。
    expect(onDone).not.toHaveBeenCalled();
  });

  it('保留原有元素结构，只裁剪文本', async () => {
    vi.useFakeTimers();
    const wrapper = mount(Typewriter, {
      props: { speed: 10 },
      slots: { default: () => h('b', { class: 'word' }, 'abc') },
    });

    await vi.advanceTimersByTimeAsync(10);
    await nextTick();
    expect(wrapper.find('b.word').exists()).toBe(true);
    expect(wrapper.text()).toBe('a');
  });
});
