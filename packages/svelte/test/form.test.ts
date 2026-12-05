import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { tick } from 'svelte';
import { describe, expect, it, vi } from 'vite-plus/test';

import FormHarness from './fixtures/FormHarness.svelte';
import { useForm, type FormField } from '../src/form/index.js';

const formEl = () => document.querySelector<HTMLFormElement>('form')!;
const itemEl = (name: string) =>
  document.querySelector<HTMLElement>(`[data-field-name="${name}"]`)!;
const controlEl = () => document.querySelector<HTMLInputElement>('[data-testid="control"]')!;
const helpEl = () => document.querySelector<HTMLElement>('.animal-form__help');
const resetButton = () => document.querySelector<HTMLButtonElement>('button[type="reset"]')!;

async function mount(props: Record<string, unknown> = {}) {
  const result = render(FormHarness, { props });
  await tick();
  return result;
}

describe('Form', () => {
  it('渲染 root / item 的布局与尺寸修饰符', async () => {
    await mount({ layout: 'vertical', size: 'small' });

    expect(formEl().className).toBe('animal-form animal-form--vertical animal-form--small');
    expect(itemEl('username').className).toBe(
      'animal-form__item animal-form__item--vertical animal-form__item--small',
    );
  });

  it('label 关联控件，必填与冒号走 data 属性', async () => {
    await mount({ required: true, requiredMark: true });

    const label = itemEl('username').querySelector('label')!;
    expect(label.className).toBe('animal-form__label');
    expect(label.getAttribute('for')).toBe('username');
    expect(label.hasAttribute('data-required')).toBe(true);
    expect(label.hasAttribute('data-colon')).toBe(true);
    expect(controlEl().id).toBe('username');
  });

  it('requiredMark=false / colon=false 时不打 required / colon 标记', async () => {
    await mount({ required: true, requiredMark: false, colon: false });

    const label = itemEl('username').querySelector('label')!;
    expect(label.hasAttribute('data-required')).toBe(false);
    expect(label.hasAttribute('data-colon')).toBe(false);
  });

  it('缺省 requiredMark=false 时不显示星号', async () => {
    await mount({ required: true });

    const label = itemEl('username').querySelector('label')!;
    expect(label.hasAttribute('data-required')).toBe(false);
    expect(label.hasAttribute('data-colon')).toBe(true);
  });

  it('label 为空字符串时不显示冒号', async () => {
    await mount({ label: '' });

    const label = itemEl('username').querySelector('label')!;
    expect(label.hasAttribute('data-colon')).toBe(false);
  });

  it('提交时校验失败：data-status=error、显示文案并回调 onFinishFailed', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    await mount({ rules: [{ required: true }], onFinish, onFinishFailed });

    await fireEvent.submit(formEl());

    await waitFor(() => expect(onFinishFailed).toHaveBeenCalledTimes(1));
    expect(itemEl('username').getAttribute('data-status')).toBe('error');
    expect(helpEl()!.textContent).toBe('此项为必填');
    expect(onFinish).not.toHaveBeenCalled();
  });

  it('错误时 aria-errormessage 指向 help 节点', async () => {
    await mount({ rules: [{ required: true }] });

    expect(controlEl().hasAttribute('aria-errormessage')).toBe(false);

    await fireEvent.submit(formEl());
    await waitFor(() => expect(helpEl()).not.toBeNull());

    expect(controlEl().getAttribute('aria-errormessage')).toBe('username_help');
    expect(document.getElementById('username_help')).not.toBeNull();
  });

  it('输入写回 store，提交成功后清掉错误并回调 onFinish', async () => {
    const instance = useForm();
    const onFinish = vi.fn();
    await mount({ form: instance, rules: [{ required: true }], onFinish });

    await fireEvent.submit(formEl());
    await waitFor(() => expect(itemEl('username').getAttribute('data-status')).toBe('error'));

    await fireEvent.input(controlEl(), { target: { value: 'tom' } });
    await tick();

    expect(instance.getFieldValue('username')).toBe('tom');
    expect(controlEl().value).toBe('tom');
    // 与上游一致：输入本身不清除上一次的错误，要等下一次校验通过才消失
    expect(itemEl('username').getAttribute('data-status')).toBe('error');

    await fireEvent.submit(formEl());
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toEqual({ username: 'tom' });
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
    expect(helpEl()).toBeNull();
  });

  it('resetFields 回到初始值并清掉错误', async () => {
    const instance = useForm();
    await mount({
      form: instance,
      initialValues: { username: 'tom' },
      rules: [{ required: true }],
    });

    expect(controlEl().value).toBe('tom');

    await fireEvent.input(controlEl(), { target: { value: '' } });
    await fireEvent.submit(formEl());
    await waitFor(() => expect(itemEl('username').getAttribute('data-status')).toBe('error'));

    await fireEvent.click(resetButton());
    await tick();

    expect(instance.getFieldValue('username')).toBe('tom');
    expect(controlEl().value).toBe('tom');
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
    expect(helpEl()).toBeNull();
  });


  it('无 name 的 FormItem 仍渲染子节点（放按钮这类纯展示内容）', async () => {
    // 契约允许「无 name 的 FormItem 仅作展示」。Svelte 的 snippet 不透明，
    // 之前整块子节点被吞掉 —— 表现为表单底部只剩一个空的 control-input。
    await mount({ name: undefined, label: undefined });

    expect(document.querySelector('.animal-form__item')).not.toBeNull();
    expect(controlEl()).not.toBeNull();
    // 空字段兜底：id 是空串，但节点确实存在
    expect(controlEl().value).toBe('');
  });
  it('hidden 不渲染，但字段仍注册并参与提交', async () => {
    const onFinish = vi.fn();
    await mount({ hiddenName: 'token', initialValues: { token: 'abc' }, onFinish });

    expect(document.querySelector('[data-field-name="token"]')).toBeNull();
    expect(itemEl('username')).not.toBeNull();

    await fireEvent.submit(formEl());
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toEqual({ token: 'abc' });
  });

  it('noStyle 只渲染子控件与帮助文本', async () => {
    await mount({ noStyle: true, rules: [{ required: true }] });

    expect(document.querySelector('.animal-form__item')).toBeNull();
    expect(controlEl().id).toBe('username');

    await fireEvent.submit(formEl());
    await waitFor(() => expect(helpEl()!.textContent).toBe('此项为必填'));
  });

  it('labelCol / wrapperCol 换算成 24 列栅格', async () => {
    await mount({ labelCol: { span: 6 }, wrapperCol: { span: 10, offset: 2 } });

    const label = itemEl('username').querySelector('label')!;
    expect(label.style.gridColumn).toBe('1 / span 6');
    expect(label.style.textAlign).toBe('right');

    const control = itemEl('username').querySelector<HTMLElement>('.animal-form__control')!;
    expect(control.style.gridColumn).toBe('9 / span 10');
  });

  it('vertical 布局下 label 缺省左对齐，offset 计入起始列', async () => {
    await mount({ layout: 'vertical', labelCol: { span: 8, offset: 2 } });

    const label = itemEl('username').querySelector('label')!;
    expect(label.style.gridColumn).toBe('3 / span 8');
    expect(label.style.textAlign).toBe('left');
  });

  it('snippet children 拿到字段对象并成功写值', async () => {
    const instance = useForm();
    let captured: FormField | undefined;
    await mount({
      form: instance,
      size: 'small',
      disabled: true,
      onField: (field: FormField) => {
        captured = field;
      },
    });

    expect(captured).toBeDefined();
    expect(captured!.id).toBe('username');
    expect(captured!.name).toBe('username');
    expect(captured!.value).toBeUndefined();
    expect(captured!.status).toBe('');
    expect(captured!.disabled).toBe(true);
    expect(captured!.size).toBe('small');
    expect(captured!['aria-errormessage']).toBeUndefined();

    expect(formEl().hasAttribute('data-disabled')).toBe(true);
    expect(controlEl().disabled).toBe(true);

    captured!.onChange({ target: { value: 'tom' } });
    await tick();

    expect(instance.getFieldValue('username')).toBe('tom');
    expect(captured!.value).toBe('tom');
    expect(controlEl().value).toBe('tom');
  });

  it('直接传值给 field.onChange 也能写回 store', async () => {
    const instance = useForm();
    let captured: FormField | undefined;
    await mount({
      form: instance,
      onField: (field: FormField) => {
        captured = field;
      },
    });

    captured!.onChange('jerry');
    await tick();

    expect(instance.getFieldValue('username')).toBe('jerry');
  });

  it('hasFeedback 在错误文案前渲染图标', async () => {
    await mount({ rules: [{ required: true }], hasFeedback: true });

    await fireEvent.submit(formEl());
    await waitFor(() => expect(document.querySelector('.animal-form__feedback')).not.toBeNull());

    expect(helpEl()!.textContent).toBe('此项为必填');
    expect(document.querySelector('.animal-form__feedback svg')).not.toBeNull();
  });

  it('onValuesChange 收到变化值与全部值', async () => {
    const changes: Array<[Record<string, unknown>, Record<string, unknown>]> = [];
    await mount({
      onValuesChange: (changed: Record<string, unknown>, all: Record<string, unknown>) => {
        changes.push([changed, all]);
      },
    });

    await fireEvent.input(controlEl(), { target: { value: 'tom' } });
    await tick();

    expect(changes).toEqual([[{ username: 'tom' }, { username: 'tom' }]]);
  });

  it('onReset 在原生 reset 后触发，且值已回到初始值', async () => {
    const onReset = vi.fn();
    await mount({ initialValues: { username: 'tom' }, onReset });

    const input = controlEl();
    await fireEvent.input(input, { target: { value: 'jerry' } });
    await tick();
    expect(input.value).toBe('jerry');

    await fireEvent.reset(formEl());
    await tick();

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(controlEl().value).toBe('tom');
  });

  it('scrollToField 滚到 data-field-name 对应的节点', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    const form = useForm();
    await mount({ form });

    form.scrollToField('username', { behavior: 'auto', block: 'start' });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(itemEl('username'));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'auto', block: 'start' }),
    );
  });

  it('setFields 批量写入值、错误与 touched，渲染随之更新', async () => {
    const form = useForm();
    await mount({ form });

    form.setFields([{ name: 'username', value: 'tom', errors: ['服务端已占用'], touched: true }]);
    await tick();

    expect(controlEl().value).toBe('tom');
    expect(itemEl('username').getAttribute('data-status')).toBe('error');
    expect(helpEl()!.textContent).toBe('服务端已占用');

    form.setFields([{ name: 'username', errors: [] }]);
    await tick();
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
  });

  it('getFieldsValue 传 nameList 时只返回指定字段', async () => {
    const form = useForm();
    // harness 只渲染一个字段，其余字段用命令式注册补齐 —— getFieldsValue 的过滤
    // 只依赖 store 里的 key，与是否渲染无关。
    await mount({ form, name: 'a', initialValues: { a: '1' } });

    form.registerField('b', { initialValue: '2' });
    form.registerField(['user', 'name'], { initialValue: 'tom' });
    await tick();

    expect(form.getFieldsValue(['a', ['user', 'name']])).toEqual({ a: '1', 'user.name': 'tom' });
    expect(form.getFieldsValue(['missing'])).toEqual({});
    expect(Object.keys(form.getFieldsValue(true)).sort()).toEqual(['a', 'b', 'user.name']);
  });
});
