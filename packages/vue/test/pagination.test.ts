import { enableAutoUnmount, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { nextTick } from 'vue';

import { Pagination } from '../src/pagination/index.js';

enableAutoUnmount(afterEach);

const pageButton = (wrapper: ReturnType<typeof mount>, name: string) => {
  const found = wrapper.findAll('button').find((button) => button.text() === name);
  if (!found) throw new Error(`找不到页码按钮 ${name}`);
  return found;
};

describe('Pagination', () => {
  it('root 是 nav，类名与无障碍名符合契约', () => {
    const wrapper = mount(Pagination, { props: { total: 50, pageSize: 10 } });

    expect(wrapper.element.tagName).toBe('NAV');
    expect(wrapper.attributes('data-part')).toBe('root');
    expect(wrapper.attributes('aria-label')).toBe('分页');
    expect(wrapper.classes()).toEqual(['animal-pagination', 'animal-pagination--orange']);
  });

  it('variant 换成修饰符类名', () => {
    const wrapper = mount(Pagination, {
      props: { total: 50, pageSize: 10, variant: 'teal' },
    });
    expect(wrapper.classes()).toEqual(['animal-pagination', 'animal-pagination--teal']);
  });

  it('渲染页码序列与导航按钮', () => {
    const wrapper = mount(Pagination, { props: { total: 50, pageSize: 10 } });

    for (const page of [1, 2, 3, 4, 5]) {
      expect(pageButton(wrapper, String(page)).exists()).toBe(true);
    }
    expect(wrapper.find('[data-part="prev"]').attributes('aria-label')).toBe('上一页');
    expect(wrapper.find('[data-part="next"]').attributes('aria-label')).toBe('下一页');
  });

  it('当前页带 data-active 与 aria-current', () => {
    const wrapper = mount(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 2 },
    });
    const active = pageButton(wrapper, '2');

    expect(active.attributes('data-active')).toBe('');
    expect(active.attributes('aria-current')).toBe('page');
    expect(pageButton(wrapper, '1').attributes('data-active')).toBeUndefined();
  });

  it('页数超过 7 页时两端显示省略号，且对读屏隐藏', () => {
    const wrapper = mount(Pagination, {
      props: { total: 100, pageSize: 10, defaultCurrent: 5 },
    });
    const ellipsis = wrapper.findAll('[data-part="ellipsis"]');

    expect(ellipsis).toHaveLength(2);
    for (const item of ellipsis) {
      expect(item.text()).toBe('···');
      expect(item.attributes('aria-hidden')).toBe('true');
      expect(item.classes()).toEqual(['animal-pagination__ellipsis']);
    }
    expect(pageButton(wrapper, '1').exists()).toBe(true);
    expect(pageButton(wrapper, '10').exists()).toBe(true);
  });

  it('点击页码触发 change 并更新高亮', async () => {
    const wrapper = mount(Pagination, { props: { total: 50, pageSize: 10 } });

    await pageButton(wrapper, '3').trigger('click');
    expect(wrapper.emitted('change')).toEqual([[3, 10]]);
    expect(wrapper.emitted('update:current')).toEqual([[3]]);
    expect(pageButton(wrapper, '3').attributes('data-active')).toBe('');
  });

  it('受控模式：外部不更新 current 时高亮不动', async () => {
    const wrapper = mount(Pagination, {
      props: { total: 50, pageSize: 10, current: 1 },
    });

    await pageButton(wrapper, '2').trigger('click');
    expect(wrapper.emitted('change')).toEqual([[2, 10]]);
    expect(pageButton(wrapper, '1').attributes('aria-current')).toBe('page');

    await wrapper.setProps({ current: 2 });
    expect(pageButton(wrapper, '2').attributes('aria-current')).toBe('page');
  });

  it('首页禁用上一页，末页禁用下一页', () => {
    const wrapper = mount(Pagination, { props: { total: 50, pageSize: 10 } });
    expect(wrapper.find('[data-part="prev"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-part="next"]').attributes('disabled')).toBeUndefined();

    const last = mount(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 5 },
    });
    expect(last.find('[data-part="prev"]').attributes('disabled')).toBeUndefined();
    expect(last.find('[data-part="next"]').attributes('disabled')).toBeDefined();
  });

  it('showTotal 显示按模板展开的总条数', () => {
    const wrapper = mount(Pagination, { props: { total: 123, pageSize: 10, showTotal: true } });
    const total = wrapper.find('[data-part="total"]');

    expect(total.text()).toBe('共 123 条');
    expect(total.classes()).toEqual(['animal-pagination__total']);
  });

  it('messages 可整句替换文案', () => {
    const wrapper = mount(Pagination, {
      props: { total: 12, showTotal: true, messages: { total: '{total} items' } },
    });
    expect(wrapper.find('[data-part="total"]').text()).toBe('12 items');
  });

  it('showSizeChanger 打开列表并切换每页条数', async () => {
    const wrapper = mount(Pagination, {
      props: {
        total: 100,
        pageSize: 10,
        current: 10,
        showSizeChanger: true,
        pageSizeOptions: [10, 20, 50],
      },
    });

    const trigger = wrapper.find('[data-part="sizeTrigger"]');
    expect(trigger.attributes('aria-label')).toBe('每页 10 条，10 条/页');
    expect(trigger.attributes('aria-expanded')).toBe('false');

    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('true');
    expect(wrapper.find('[data-part="sizeChanger"]').attributes('data-open')).toBe('');
    expect(wrapper.find('[role="listbox"]').attributes('aria-label')).toBe('选择每页条数');

    const option = wrapper
      .findAll('[role="option"]')
      .find((item) => item.text() === '20 条/页');
    await option!.trigger('click');

    expect(wrapper.emitted('showSizeChange')).toEqual([[5, 20]]);
    expect(wrapper.emitted('change')).toEqual([[5, 20]]);
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  });

  it('Escape 关闭每页条数列表', async () => {
    const wrapper = mount(Pagination, {
      props: { total: 100, showSizeChanger: true },
    });

    await wrapper.find('[data-part="sizeTrigger"]').trigger('click');
    expect(wrapper.find('[role="listbox"]').exists()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false);
  });

  it('showQuickJumper 过滤非数字，回车跳页并清空', async () => {
    const wrapper = mount(Pagination, {
      props: { total: 100, pageSize: 10, showQuickJumper: true },
    });

    const input = wrapper.find('[data-part="jumperInput"]');
    expect(input.attributes('aria-label')).toBe('跳转到指定页');

    await input.setValue('9a9');
    expect((input.element as HTMLInputElement).value).toBe('99');

    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('change')).toEqual([[10, 10]]);
    expect((input.element as HTMLInputElement).value).toBe('');
  });

  it('disabled 禁用全部交互并在 root 上标记', () => {
    const wrapper = mount(Pagination, {
      props: { total: 50, pageSize: 10, defaultCurrent: 2, disabled: true },
    });

    expect(wrapper.attributes('data-disabled')).toBe('');
    expect(wrapper.find('[data-part="prev"]').attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-part="next"]').attributes('disabled')).toBeDefined();
    expect(pageButton(wrapper, '3').attributes('disabled')).toBeDefined();
  });
});
