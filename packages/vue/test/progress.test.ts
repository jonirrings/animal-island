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
});
