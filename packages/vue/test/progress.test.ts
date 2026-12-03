import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vite-plus/test';

import { Progress } from '../src/progress/index.js';

describe('Progress', () => {
  it('role=progressbar 与 aria 值', () => {
    const wrapper = mount(Progress, { props: { percent: 42 } });

    expect(wrapper.attributes('role')).toBe('progressbar');
    expect(wrapper.attributes('aria-valuenow')).toBe('42');
    expect(wrapper.attributes('aria-valuetext')).toBe('42%');
  });

  it('variant 只输出 data-scene', () => {
    const wrapper = mount(Progress, { props: { percent: 40, variant: 'starry-camp' } });
    const fill = wrapper.find('[data-part="fill"]');

    expect(fill.attributes('data-scene')).toBe('starry-camp');
    expect(fill.html()).not.toContain('url(');
  });

  it('duration=0 用 data-no-transition', () => {
    const wrapper = mount(Progress, { props: { percent: 40, duration: 0 } });

    expect(wrapper.find('[data-part="fill"]').attributes('data-no-transition')).toBe('');
  });

  it('tone 默认 mint，并输出到 data-tone', () => {
    const mint = mount(Progress, { props: { percent: 40 } });
    expect(mint.find('[data-part="fill"]').attributes('data-tone')).toBe('mint');

    const yellow = mount(Progress, { props: { percent: 40, tone: 'yellow' } });
    expect(yellow.find('[data-part="fill"]').attributes('data-tone')).toBe('yellow');
  });

  it('优先级 variant > color > tone', () => {
    // color 覆盖 tone：内联 backgroundColor 胜过样式表里的 data-tone 规则
    const colored = mount(Progress, { props: { percent: 40, tone: 'pink', color: '#889df0' } });
    const coloredFill = colored.find('[data-part="fill"]');
    expect(coloredFill.attributes('data-tone')).toBe('pink');
    expect(coloredFill.attributes('style')).toContain('background-color: rgb(136, 157, 240)');

    // variant 覆盖 color：场景图生效时不再内联 color
    const scened = mount(Progress, {
      props: { percent: 40, tone: 'pink', color: '#889df0', variant: 'starry-camp' },
    });
    const scenedFill = scened.find('[data-part="fill"]');
    expect(scenedFill.attributes('data-scene')).toBe('starry-camp');
    expect(scenedFill.attributes('style') ?? '').not.toContain('background-color');
  });
});

