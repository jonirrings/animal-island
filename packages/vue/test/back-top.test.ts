import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { nextTick } from 'vue';

import { BackTop } from '../src/back-top/index.js';

enableAutoUnmount(afterEach);

/** 造一个可控的滚动容器，避免依赖 jsdom 里不可用的 layout。 */
function makeScroller(initialTop = 0) {
  const element = document.createElement('div');
  let top = initialTop;
  Object.defineProperty(element, 'scrollTop', {
    configurable: true,
    get: () => top,
    set: (value: number) => {
      top = value;
    },
  });
  return element;
}

const scroll = (element: HTMLElement) => {
  element.dispatchEvent(new Event('scroll'));
};

describe('BackTop', () => {
  it('root 是原生 button，类名与契约一致', () => {
    const wrapper = mount(BackTop);

    expect(wrapper.element.tagName).toBe('BUTTON');
    expect(wrapper.attributes('type')).toBe('button');
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.classes()).toEqual(['animal-back-top']);
  });

  it('默认隐藏：不带 data-visible，aria-label 来自内置文案', () => {
    const wrapper = mount(BackTop, { props: { target: () => makeScroller(0) } });

    expect(wrapper.attributes('data-visible')).toBeUndefined();
    expect(wrapper.attributes('aria-label')).toBe('返回顶部');
  });

  it('图标 part 的类名与 aria-hidden', () => {
    const wrapper = mount(BackTop);
    const icon = wrapper.find('[data-part="icon"]');

    expect(icon.exists()).toBe(true);
    expect(icon.classes()).toEqual(['animal-back-top__icon']);
    expect(icon.attributes('aria-hidden')).toBe('true');
  });

  it('滚动超过 visibilityHeight 后带上 data-visible，回落则移除', async () => {
    const element = makeScroller(0);
    const wrapper = mount(BackTop, {
      props: { target: () => element, visibilityHeight: 200 },
    });

    expect(wrapper.attributes('data-visible')).toBeUndefined();

    element.scrollTop = 201;
    scroll(element);
    await nextTick();
    expect(wrapper.attributes('data-visible')).toBe('');

    element.scrollTop = 100;
    scroll(element);
    await nextTick();
    expect(wrapper.attributes('data-visible')).toBeUndefined();
  });

  it('挂载时已经在阈值以上则立刻可见', async () => {
    const element = makeScroller(500);
    const wrapper = mount(BackTop, {
      props: { target: () => element, visibilityHeight: 400 },
    });

    await nextTick();
    expect(wrapper.attributes('data-visible')).toBe('');
  });

  it('点击后滚动归零并派发 click', async () => {
    const element = makeScroller(600);
    const wrapper = mount(BackTop, { props: { target: () => element, duration: 0 } });

    await wrapper.trigger('click');

    expect(element.scrollTop).toBe(0);
    expect(wrapper.emitted('click')).toHaveLength(1);
    expect(wrapper.emitted('click')?.[0]?.[0]).toBeInstanceOf(MouseEvent);
  });

  it('使用方 class 追加在内置类名之后', () => {
    const wrapper = mount(BackTop, { attrs: { class: 'mine' } });

    expect(wrapper.attributes('class')).toBe('animal-back-top mine');
  });

  it('messages 可覆盖无障碍文案', () => {
    const wrapper = mount(BackTop, {
      props: { messages: { ariaLabel: 'Back to top' } },
    });

    expect(wrapper.attributes('aria-label')).toBe('Back to top');
  });

  it('卸载时解绑 scroll 监听', () => {
    const element = makeScroller(0);
    const add = vi.spyOn(element, 'addEventListener');
    const remove = vi.spyOn(element, 'removeEventListener');

    const wrapper = mount(BackTop, {
      props: { target: () => element, visibilityHeight: 100 },
    });
    const listener = add.mock.calls.find(([type]) => type === 'scroll')?.[1];

    expect(listener).toBeTypeOf('function');

    wrapper.unmount();
    expect(remove).toHaveBeenCalledWith('scroll', listener);

    add.mockRestore();
    remove.mockRestore();
  });

  it('卸载时取消进行中的滚动动画', () => {
    const element = makeScroller(600);
    // duration > 0 才会走 rAF 分支；用 stub 拦住真实动画，只关心是否被取消。
    const raf = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    const caf = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const wrapper = mount(BackTop, { props: { target: () => element, duration: 300 } });
    wrapper.trigger('click');
    wrapper.unmount();

    expect(raf).toHaveBeenCalled();
    expect(caf).toHaveBeenCalled();

    raf.mockRestore();
    caf.mockRestore();
  });
});
