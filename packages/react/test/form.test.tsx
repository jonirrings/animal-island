import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type React from 'react';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Form } from '../src/form/Form.js';
import { FormItem } from '../src/form/FormItem.js';
import { useForm } from '../src/form/useForm.js';

const formEl = () => document.querySelector<HTMLFormElement>('form')!;
const itemEl = (name: string) =>
  document.querySelector<HTMLElement>(`[data-field-name="${name}"]`)!;

/** 用外部实例驱动表单，验证命令式 API 与渲染是同一份状态。 */
function Probe({
  onReady,
  initialValues,
  children,
}: {
  onReady: (form: ReturnType<typeof useForm>[0]) => void;
  initialValues?: Record<string, unknown>;
  children?: React.ReactNode;
}) {
  const [form] = useForm();
  onReady(form);
  return (
    <Form form={form} initialValues={initialValues}>
      {children ?? (
        <FormItem name="name" label="名字" rules={[{ required: true, message: '请填写' }]}>
          {(field) => (
            <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />
          )}
        </FormItem>
      )}
    </Form>
  );
}

describe('Form', () => {
  it('渲染 root 的布局与尺寸修饰符', () => {
    render(
      <Form layout="vertical" size="small">
        <FormItem name="a" label="A">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    expect(formEl().className).toBe('animal-form animal-form--vertical animal-form--small');
    expect(itemEl('a').className).toBe(
      'animal-form__item animal-form__item--vertical animal-form__item--small',
    );
  });

  it('label 关联控件，必填与冒号走 data 属性', () => {
    render(
      <Form requiredMark>
        <FormItem name="username" label="用户名" required>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    const label = itemEl('username').querySelector('label')!;
    expect(label.className).toBe('animal-form__label');
    expect(label.getAttribute('for')).toBe('username');
    expect(label.hasAttribute('data-required')).toBe(true);
    expect(label.hasAttribute('data-colon')).toBe(true);
    expect(itemEl('username').querySelector('input')!.id).toBe('username');
  });

  it('requiredMark=false 时不显示星号，colon=false 时不显示冒号', () => {
    render(
      <Form requiredMark={false} colon={false}>
        <FormItem name="a" label="A" required>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    const label = itemEl('a').querySelector('label')!;
    expect(label.hasAttribute('data-required')).toBe(false);
    expect(label.hasAttribute('data-colon')).toBe(false);
  });

  it('输入写回 store，提交时校验失败并显示错误文案', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();

    render(
      <Form onFinish={onFinish} onFinishFailed={onFinishFailed}>
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
        <button type="submit">提交</button>
      </Form>,
    );

    fireEvent.submit(formEl());
    // 校验是异步的：提交后先进入 validating，再落到 error
    await waitFor(() =>
      expect(itemEl('username').getAttribute('data-status')).toBe('error'),
    );
    expect(itemEl('username').querySelector('.animal-form__help')!.textContent).toBe('此项为必填');
    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'tom' } });
    // 与上游一致：输入本身不清除上一次的错误，要等下一次校验通过才消失
    expect(itemEl('username').getAttribute('data-status')).toBe('error');

    fireEvent.submit(formEl());
    await waitFor(() => expect(onFinish).toHaveBeenCalledTimes(1));
    expect(onFinish.mock.calls[0][0]).toEqual({ username: 'tom' });
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
  });

  it('aria-errormessage 只在错误时指向 help 节点', async () => {
    render(
      <Form>
        <FormItem name="a" label="A" rules={[{ required: true }]}>
          {(field) => (
            <input
              id={field.id}
              value={String(field.value ?? '')}
              onChange={field.onChange}
              aria-errormessage={field['aria-errormessage']}
            />
          )}
        </FormItem>
      </Form>,
    );

    const input = screen.getByRole('textbox');
    expect(input.hasAttribute('aria-errormessage')).toBe(false);

    fireEvent.submit(formEl());
    await waitFor(() => expect(input.getAttribute('aria-errormessage')).toBe('a_help'));
    expect(document.getElementById('a_help')).not.toBeNull();
  });

  it('resetFields 回到初始值并清掉错误', () => {
    render(
      <Form initialValues={{ username: 'tom' }}>
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
        <button type="reset">重置</button>
      </Form>,
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('tom');

    fireEvent.change(input, { target: { value: '' } });
    fireEvent.submit(formEl());
    expect(itemEl('username').hasAttribute('data-status')).toBe(true);

    fireEvent.reset(formEl());
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('tom');
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
  });

  it('hidden 不渲染但字段仍参与提交', async () => {
    const onFinish = vi.fn();
    render(
      <Form initialValues={{ token: 'abc' }} onFinish={onFinish}>
        <FormItem name="token" hidden>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
        <FormItem name="name" label="名字">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
        <button type="submit">提交</button>
      </Form>,
    );

    expect(document.querySelector('[data-field-name="token"]')).toBeNull();
    fireEvent.submit(formEl());
    await waitFor(() => expect(onFinish).toHaveBeenCalledWith({ token: 'abc' }));
  });

  it('noStyle 只渲染控件与帮助文本', async () => {
    render(
      <Form>
        <FormItem name="a" noStyle rules={[{ required: true }]}>
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    expect(document.querySelector('.animal-form__item')).toBeNull();
    expect(screen.getByRole('textbox').id).toBe('a');

    fireEvent.submit(formEl());
    await waitFor(() =>
      expect(document.querySelector('.animal-form__help')!.textContent).toBe('此项为必填'),
    );
  });

  it('labelCol / wrapperCol 换算成 24 列栅格', () => {
    render(
      <Form labelCol={{ span: 6 }} wrapperCol={{ span: 10, offset: 2 }}>
        <FormItem name="a" label="A">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    const label = itemEl('a').querySelector('label')!;
    expect(label.style.gridColumn).toBe('1 / span 6');
    expect(label.style.textAlign).toBe('right');

    const control = itemEl('a').querySelector('.animal-form__control')!;
    expect(control.style.gridColumn).toBe('9 / span 10');
  });

  it('FormItem 覆盖父级的布局与对齐', () => {
    render(
      <Form layout="horizontal" labelAlign="right">
        <FormItem name="a" label="A" layout="vertical">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
      </Form>,
    );

    expect(itemEl('a').className).toContain('animal-form__item--vertical');
    expect(itemEl('a').querySelector('label')!.style.textAlign).toBe('right');
  });

  it('直接传元素时自动注入 value 与 onChange，并保留原有回调', () => {
    const onChange = vi.fn();
    render(
      <Form initialValues={{ name: 'tom' }}>
        <FormItem name="name" label="名字">
          <input onChange={onChange} />
        </FormItem>
      </Form>,
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('tom');
    expect(input.id).toBe('name');

    fireEvent.change(input, { target: { value: 'jerry' } });
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(input.value).toBe('jerry');
  });

  it('disabled 透传给子控件，并给 root 打标记', () => {
    render(
      <Form disabled>
        <FormItem name="a" label="A">
          {(field) => (
            <input
              id={field.id}
              value={String(field.value ?? '')}
              onChange={field.onChange}
              disabled={field.disabled}
            />
          )}
        </FormItem>
      </Form>,
    );

    expect(formEl().hasAttribute('data-disabled')).toBe(true);
    expect((screen.getByRole('textbox') as HTMLInputElement).disabled).toBe(true);
  });

  it('命令式实例可用于外部写值与校验', async () => {
    let form: ReturnType<typeof useForm>[0] | undefined;
    render(<Probe onReady={(instance) => (form = instance)} />);

    act(() => form!.setFieldValue('name', 'tom'));
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('tom');
    await expect(form!.validateFields()).resolves.toEqual({ name: 'tom' });
  });

  it('onReset 在原生 reset 后触发，且值已回到初始值', () => {
    const onReset = vi.fn();
    render(
      <Form initialValues={{ name: 'tom' }} onReset={onReset}>
        <FormItem name="name" label="名字">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />}
        </FormItem>
        <button type="reset">重置</button>
      </Form>,
    );

    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'jerry' } });
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('jerry');

    fireEvent.reset(formEl());
    expect(onReset).toHaveBeenCalledTimes(1);
    // 回调触发时 store 已经重置完毕
    expect((screen.getByRole('textbox') as HTMLInputElement).value).toBe('tom');
  });

  it('scrollToField 滚到 data-field-name 对应的节点', () => {
    let form: ReturnType<typeof useForm>[0] | undefined;
    const scrollIntoView = vi.fn();
    // jsdom 没有实现 scrollIntoView，替身同时用来断言调用目标
    Element.prototype.scrollIntoView = scrollIntoView;

    render(<Probe onReady={(instance) => (form = instance)} />);
    form!.scrollToField('name', { behavior: 'auto', block: 'start' });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(itemEl('name'));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'auto', block: 'start' }),
    );
  });

  it('setFields 批量写入值、错误与 validating，渲染随之更新', () => {
    let form: ReturnType<typeof useForm>[0] | undefined;
    render(<Probe onReady={(instance) => (form = instance)} />);

    act(() =>
      form!.setFields([
        { name: 'name', value: 'tom', errors: ['服务端已占用'], touched: true },
      ]),
    );

    const input = screen.getByRole('textbox') as HTMLInputElement;
    expect(input.value).toBe('tom');
    expect(itemEl('name').getAttribute('data-status')).toBe('error');
    expect(itemEl('name').querySelector('.animal-form__help')!.textContent).toBe('服务端已占用');

    act(() => form!.setFields([{ name: 'name', errors: [] }]));
    expect(itemEl('name').hasAttribute('data-status')).toBe(false);
  });

  it('getFieldsValue 传 nameList 时只返回指定字段', () => {
    let form: ReturnType<typeof useForm>[0] | undefined;
    const fieldOf = (name: string) => (field: { id: string; value: unknown; onChange: (e: unknown) => void }) => (
      <input id={field.id} value={String(field.value ?? '')} onChange={field.onChange} />
    );

    render(
      <Probe
        onReady={(instance) => (form = instance)}
        initialValues={{ a: '1', b: '2', user: { name: 'tom' } }}
      >
        <FormItem name="a">{fieldOf('a')}</FormItem>
        <FormItem name="b">{fieldOf('b')}</FormItem>
        <FormItem name={['user', 'name']}>{fieldOf('user.name')}</FormItem>
      </Probe>,
    );

    expect(form!.getFieldsValue(['a', ['user', 'name']])).toEqual({ a: '1', 'user.name': 'tom' });
    expect(form!.getFieldsValue(['missing'])).toEqual({});
    expect(Object.keys(form!.getFieldsValue(true)).sort()).toEqual(['a', 'b', 'user.name']);
  });
});
