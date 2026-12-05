import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import { defineComponent, h, nextTick } from 'vue';

import { Form, FormItem, useForm } from '../src/form/index.js';
import type { FormField } from '../src/form/index.js';

enableAutoUnmount(afterEach);

const itemEl = (name: string): HTMLElement | null =>
  document.querySelector<HTMLElement>(`[data-field-name="${name}"]`);

/** 字段对象主路径：插槽拿到 field 后自行绑定。 */
const fieldInput = (field: FormField) =>
  h('input', {
    id: field.id,
    value: String(field.value ?? ''),
    onChange: field.onChange,
  });

const mountForm = (props: Record<string, unknown> = {}, items: unknown[] = []) =>
  mount(Form, {
    attachTo: document.body,
    props,
    slots: {
      default: () => items,
    },
  });

const mountField = (
  props: Record<string, unknown> = {},
  itemProps: Record<string, unknown> = {},
) =>
  mountForm(props, [
    h(FormItem, { name: 'username', label: '用户名', ...itemProps }, { default: fieldInput }),
  ]);

const submit = async (wrapper: ReturnType<typeof mount>) => {
  await wrapper.find('form').trigger('submit');
  await flushPromises();
  await nextTick();
};

describe('Form', () => {
  it('root 渲染布局与尺寸修饰符', () => {
    const wrapper = mountField({ layout: 'vertical', size: 'small' });

    expect(wrapper.find('form').classes()).toEqual([
      'animal-form',
      'animal-form--vertical',
      'animal-form--small',
    ]);

    const item = itemEl('username')!;
    expect(item.className).toBe(
      'animal-form__item animal-form__item--vertical animal-form__item--small',
    );
  });

  it('item 带 data-field-name，status 为空时不带 data-status', () => {
    mountField();

    const item = itemEl('username')!;
    expect(item.getAttribute('data-field-name')).toBe('username');
    expect(item.hasAttribute('data-status')).toBe(false);
    expect(item.querySelector('.animal-form__control')).not.toBeNull();
    expect(item.querySelector('.animal-form__control-input')).not.toBeNull();
  });

  it('label 关联控件，必填与冒号走 data 属性', () => {
    mountField({ requiredMark: true }, { required: true });

    const label = itemEl('username')!.querySelector('label')!;
    expect(label.className).toBe('animal-form__label');
    expect(label.textContent).toBe('用户名');
    expect(label.getAttribute('for')).toBe('username');
    expect(label.hasAttribute('data-required')).toBe(true);
    expect(label.hasAttribute('data-colon')).toBe(true);
    expect(itemEl('username')!.querySelector('input')!.id).toBe('username');
  });

  it('requiredMark=false 时不显示星号，colon=false 时不显示冒号', () => {
    mountField({ requiredMark: false, colon: false }, { required: true });

    const label = itemEl('username')!.querySelector('label')!;
    expect(label.hasAttribute('data-required')).toBe(false);
    expect(label.hasAttribute('data-colon')).toBe(false);
  });

  it('输入写回 store，提交校验失败显示错误文案并触发 onFinishFailed', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();

    const wrapper = mountField(
      { onFinish, onFinishFailed, messages: { required: '请填写用户名' } },
      { rules: [{ required: true }] },
    );

    await submit(wrapper);

    expect(itemEl('username')!.getAttribute('data-status')).toBe('error');
    expect(itemEl('username')!.querySelector('.animal-form__help')!.textContent).toBe(
      '请填写用户名',
    );
    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    const input = itemEl('username')!.querySelector('input')! as HTMLInputElement;
    input.value = 'tom';
    await input.dispatchEvent(new Event('change'));
    await flushPromises();
    // 与上游一致：输入本身不清除上一次错误，要等下一次校验通过才消失。
    expect(itemEl('username')!.getAttribute('data-status')).toBe('error');

    await submit(wrapper);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toEqual({ username: 'tom' });
    expect(itemEl('username')!.hasAttribute('data-status')).toBe(false);
    expect(itemEl('username')!.querySelector('.animal-form__help')).toBeNull();
  });

  it('aria-errormessage 只在错误时指向 help 节点', async () => {
    const wrapper = mountForm({}, [
      h(
        FormItem,
        { name: 'a', label: 'A', rules: [{ required: true }] },
        {
          default: (field: FormField) =>
            h('input', {
              id: field.id,
              value: String(field.value ?? ''),
              onChange: field.onChange,
              'aria-errormessage': field['aria-errormessage'],
            }),
        },
      ),
    ]);

    const input = () => itemEl('a')!.querySelector('input')!;
    expect(input().hasAttribute('aria-errormessage')).toBe(false);

    await submit(wrapper);
    expect(input().getAttribute('aria-errormessage')).toBe('a_help');
    expect(document.getElementById('a_help')).not.toBeNull();
  });

  it('resetFields 回到初始值并清掉错误', async () => {
    const wrapper = mountForm({ initialValues: { username: 'tom' } }, [
      h(
        FormItem,
        { name: 'username', label: '用户名', rules: [{ required: true }] },
        { default: fieldInput },
      ),
      h('button', { type: 'reset' }, '重置'),
    ]);

    const input = () => itemEl('username')!.querySelector('input')! as HTMLInputElement;
    expect(input().value).toBe('tom');

    input().value = '';
    await input().dispatchEvent(new Event('change'));
    await submit(wrapper);
    expect(itemEl('username')!.hasAttribute('data-status')).toBe(true);

    await wrapper.find('form').trigger('reset');
    await nextTick();

    expect(input().value).toBe('tom');
    expect(itemEl('username')!.hasAttribute('data-status')).toBe(false);
    expect(itemEl('username')!.querySelector('.animal-form__help')).toBeNull();
  });

  it('hidden 不渲染但字段仍参与提交', async () => {
    const onFinish = vi.fn();
    const wrapper = mountForm({ initialValues: { token: 'abc' }, onFinish }, [
      h(FormItem, { name: 'token', hidden: true }, { default: fieldInput }),
      h(FormItem, { name: 'name', label: '名字' }, { default: fieldInput }),
    ]);

    expect(itemEl('token')).toBeNull();
    expect(itemEl('name')).not.toBeNull();

    await submit(wrapper);
    expect(onFinish).toHaveBeenCalledWith({ token: 'abc' });
  });

  it('noStyle 只渲染控件与帮助文本', async () => {
    const wrapper = mountForm({}, [
      h(
        FormItem,
        { name: 'a', noStyle: true, rules: [{ required: true }] },
        { default: fieldInput },
      ),
    ]);

    expect(document.querySelector('.animal-form__item')).toBeNull();
    const input = document.querySelector<HTMLInputElement>('input')!;
    expect(input.id).toBe('a');

    await submit(wrapper);
    expect(document.querySelector('.animal-form__help')!.textContent).toBe('此项为必填');
  });

  it('labelCol / wrapperCol 换算成 24 列栅格', () => {
    mountField(
      { labelCol: { span: 6 }, wrapperCol: { span: 10, offset: 2 } },
      { name: 'a', label: 'A' },
    );

    const label = itemEl('a')!.querySelector('label')!;
    expect(label.style.gridColumn).toBe('1 / span 6');
    expect(label.style.textAlign).toBe('right');

    const control = itemEl('a')!.querySelector<HTMLElement>('.animal-form__control')!;
    expect(control.style.gridColumn).toBe('9 / span 10');
  });

  it('FormItem 覆盖父级布局与对齐', () => {
    mountField({ layout: 'horizontal', labelAlign: 'right' }, { layout: 'vertical' });

    expect(itemEl('username')!.className).toContain('animal-form__item--vertical');
    expect(itemEl('username')!.querySelector('label')!.style.textAlign).toBe('right');
  });

  it('插槽拿到 field，onChange 写入 store 并触发 onValuesChange', async () => {
    const form = useForm();
    const onValuesChange = vi.fn();

    const wrapper = mount(Form, {
      attachTo: document.body,
      props: { form, onValuesChange },
      slots: {
        default: () => [
          h(FormItem, { name: 'nick', label: '昵称' }, { default: fieldInput }),
        ],
      },
    });

    const input = itemEl('nick')!.querySelector('input')! as HTMLInputElement;
    input.value = 'jerry';
    await input.dispatchEvent(new Event('change'));
    await flushPromises();

    expect(form.getFieldValue('nick')).toBe('jerry');
    expect(onValuesChange).toHaveBeenCalledWith({ nick: 'jerry' }, { nick: 'jerry' });
    expect((itemEl('nick')!.querySelector('input') as HTMLInputElement).value).toBe('jerry');

    await expect(form.validateFields()).resolves.toEqual({ nick: 'jerry' });
    wrapper.unmount();
  });

  it('直接传单个元素时自动注入 value / id / onChange，并保留原有回调', async () => {
    const onChange = vi.fn();
    const form = useForm();

    mount(Form, {
      attachTo: document.body,
      props: { form, initialValues: { name: 'tom' } },
      slots: {
        default: () => [
          h(FormItem, { name: 'name', label: '名字' }, { default: () => h('input', { onChange }) }),
        ],
      },
    });

    const input = itemEl('name')!.querySelector('input')! as HTMLInputElement;
    expect(input.value).toBe('tom');
    expect(input.id).toBe('name');

    input.value = 'jerry';
    await input.dispatchEvent(new Event('change'));
    await flushPromises();

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(form.getFieldValue('name')).toBe('jerry');
    expect(input.value).toBe('jerry');
  });

  it('disabled 透传给子控件，并给 root 打标记', () => {
    const wrapper = mountForm({ disabled: true }, [
      h(
        FormItem,
        { name: 'a', label: 'A' },
        {
          default: (field: FormField) =>
            h('input', {
              id: field.id,
              value: String(field.value ?? ''),
              onChange: field.onChange,
              disabled: field.disabled,
            }),
        },
      ),
    ]);

    const form = wrapper.find('form');
    expect(form.attributes('data-disabled')).toBe('');
    expect((itemEl('a')!.querySelector('input') as HTMLInputElement).disabled).toBe(true);
  });

  it('hasFeedback 在错误时渲染反馈图标', async () => {
    const wrapper = mountField({}, { rules: [{ required: true }], hasFeedback: true });

    await submit(wrapper);
    expect(itemEl('username')!.querySelector('.animal-form__feedback')).not.toBeNull();
  });

  it('normalize 在写值前生效，可以拿到 previous 与全部值', async () => {
    const form = useForm();
    const seen: unknown[] = [];

    mount(Form, {
      attachTo: document.body,
      props: { form },
      slots: {
        default: () => [
          h(
            FormItem,
            {
              name: 'amount',
              normalize: (value, previous, all) => {
                seen.push([value, previous, all]);
                return Number(value) * 2;
              },
            },
            { default: fieldInput },
          ),
        ],
      },
    });

    const input = itemEl('amount')!.querySelector('input')! as HTMLInputElement;
    input.value = '3';
    await input.dispatchEvent(new Event('change'));
    await flushPromises();

    expect(form.getFieldValue('amount')).toBe(6);
    expect(seen[0]).toEqual(['3', undefined, {}]);
    expect((itemEl('amount')!.querySelector('input') as HTMLInputElement).value).toBe('6');
  });

  it('dependencies 变化时清空本字段的错误', async () => {
    const form = useForm();

    const wrapper = mount(Form, {
      attachTo: document.body,
      props: { form },
      slots: {
        default: () => [
          h(FormItem, { name: 'password' }, { default: fieldInput }),
          h(
            FormItem,
            { name: 'confirm', rules: [{ required: true }], dependencies: ['password'] },
            { default: fieldInput },
          ),
        ],
      },
    });

    await submit(wrapper);
    expect(form.getFieldError('confirm')).toEqual(['此项为必填']);
    expect(itemEl('confirm')!.getAttribute('data-status')).toBe('error');

    form.setFieldValue('password', 'secret');
    await nextTick();

    expect(form.getFieldError('confirm')).toBeUndefined();
    expect(itemEl('confirm')!.hasAttribute('data-status')).toBe(false);
  });

  it('单元素自定义组件注入 value / onChange / size / status', async () => {
    const Probe = defineComponent({
      name: 'Probe',
      props: {
        value: { type: String, default: '' },
        size: { type: String, default: undefined },
        status: { type: String, default: undefined },
        id: { type: String, default: undefined },
      },
      emits: ['change'],
      setup(props, { emit }) {
        return () =>
          h('input', {
            id: props.id,
            value: props.value,
            'data-size': props.size,
            'data-status': props.status,
            onChange: (event: Event) =>
              emit('change', (event.target as HTMLInputElement).value),
          });
      },
    });

    const form = useForm();
    mount(Form, {
      attachTo: document.body,
      props: { form, size: 'large', initialValues: { city: '厦门' } },
      slots: {
        default: () => [h(FormItem, { name: 'city' }, { default: () => h(Probe) })],
      },
    });

    const input = itemEl('city')!.querySelector('input')! as HTMLInputElement;
    expect(input.id).toBe('city');
    expect(input.value).toBe('厦门');
    expect(input.getAttribute('data-size')).toBe('large');
    expect(input.hasAttribute('data-status')).toBe(false);

    input.value = '泉州';
    await input.dispatchEvent(new Event('change'));
    await flushPromises();
    expect(form.getFieldValue('city')).toBe('泉州');
  });

  it('校验期间 status=validating，结束后清除', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const wrapper = mountField(
      { initialValues: { username: 'tom' } },
      { rules: [{ validator: () => gate.then(() => '') }] },
    );

    await wrapper.find('form').trigger('submit');
    await nextTick();
    expect(itemEl('username')!.getAttribute('data-status')).toBe('validating');

    release();
    await flushPromises();
    await nextTick();
    expect(itemEl('username')!.hasAttribute('data-status')).toBe(false);
  });

  it('onReset 在原生 reset 后触发，且值已回到初始值', async () => {
    const onReset = vi.fn();
    const wrapper = mountField({ initialValues: { username: 'tom' }, onReset });

    await wrapper.find('input').setValue('jerry');
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('jerry');

    await wrapper.find('form').trigger('reset');
    expect(onReset).toHaveBeenCalledTimes(1);
    await nextTick();
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('tom');
  });

  it('scrollToField 滚到 data-field-name 对应的节点', () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    const form = useForm();
    // 必须先渲染出字段节点：scrollToField 按 [data-field-name] 查找
    mountField({ form });

    form.scrollToField('username', { behavior: 'auto', block: 'start' });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(itemEl('username'));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'auto', block: 'start' }),
    );
  });

  it('setFields 批量写入值、错误与 touched，渲染随之更新', async () => {
    const form = useForm();
    mountField({ form });

    form.setFields([{ name: 'username', value: 'tom', errors: ['服务端已占用'], touched: true }]);
    await nextTick();

    const input = document.querySelector<HTMLInputElement>('#username')!;
    expect(input.value).toBe('tom');
    expect(itemEl('username')!.getAttribute('data-status')).toBe('error');
    expect(itemEl('username')!.querySelector('.animal-form__help')!.textContent).toBe(
      '服务端已占用',
    );

    form.setFields([{ name: 'username', errors: [] }]);
    await nextTick();
    expect(itemEl('username')!.hasAttribute('data-status')).toBe(false);
  });

  it('getFieldsValue 传 nameList 时只返回指定字段', () => {
    const form = useForm();
    mountForm({ form, initialValues: { a: '1', b: '2', user: { name: 'tom' } } }, [
      h(FormItem, { name: 'a' }, { default: fieldInput }),
      h(FormItem, { name: 'b' }, { default: fieldInput }),
      h(FormItem, { name: ['user', 'name'] }, { default: fieldInput }),
    ]);

    expect(form.getFieldsValue(['a', ['user', 'name']])).toEqual({ a: '1', 'user.name': 'tom' });
    expect(form.getFieldsValue(['missing'])).toEqual({});
    expect(Object.keys(form.getFieldsValue(true)).sort()).toEqual(['a', 'b', 'user.name']);
  });
});
