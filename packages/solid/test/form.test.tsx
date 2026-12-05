import { describe, expect, it, vi } from 'vite-plus/test';

import { Form, FormItem, useForm, type FormField } from '../src/form/index.js';
import { Input } from '../src/input/index.js';
import { flush, mount } from './helpers.js';

const formEl = () => document.querySelector<HTMLFormElement>('form')!;
const itemEl = (name: string) =>
  document.querySelector<HTMLElement>(`[data-field-name="${name}"]`)!;
const controlInput = () =>
  document.querySelector<HTMLInputElement>('.animal-form__control-input input')!;

const fieldInput = (field: FormField) => (
  <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />
);

const typeInto = (input: HTMLInputElement, value: string) => {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  flush();
};

/** 校验是异步的：等微任务与 setTimeout(0) 都跑完，再冲刷 Solid 的更新队列。 */
const settle = async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  flush();
};

const submit = async () => {
  const event = new Event('submit', { bubbles: true, cancelable: true });
  formEl().dispatchEvent(event);
  await settle();
  return event;
};

describe('Form', () => {
  it('渲染 root 与 item 的布局、尺寸修饰符', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} layout="vertical" size="small">
        <FormItem name="a" label="A">
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    expect(formEl().className).toBe('animal-form animal-form--vertical animal-form--small');
    expect(itemEl('a').className).toBe(
      'animal-form__item animal-form__item--vertical animal-form__item--small',
    );
    // label 始终带 textAlign；vertical 缺省 left。
    expect(itemEl('a').querySelector<HTMLElement>('label')!.style.textAlign).toBe('left');
    expect(formEl().hasAttribute('data-disabled')).toBe(false);
  });

  it('disabled 时 root 带 data-disabled，字段对象带 disabled', () => {
    const [form] = useForm();
    const seen: FormField[] = [];

    mount(() => (
      <Form form={form} disabled>
        <FormItem name="a" label="A">
          {(field) => {
            seen.push(field);
            return fieldInput(field);
          }}
        </FormItem>
      </Form>
    ));

    expect(formEl().hasAttribute('data-disabled')).toBe(true);
    expect(formEl().getAttribute('data-disabled')).toBe('');
    expect(seen[seen.length - 1]?.disabled).toBe(true);
  });

  it('label 关联控件，必填与冒号走 data 属性', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} requiredMark>
        <FormItem name="username" label="用户名" required>
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    const label = itemEl('username').querySelector('label')!;
    expect(label.className).toBe('animal-form__label');
    expect(label.getAttribute('for')).toBe('username');
    expect(label.hasAttribute('data-required')).toBe(true);
    expect(label.hasAttribute('data-colon')).toBe(true);
    expect(controlInput().id).toBe('username');
  });

  it('validateStatus 覆盖推断出来的状态', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form}>
        <FormItem name="a" label="A" validateStatus="success">
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    expect(itemEl('a').getAttribute('data-status')).toBe('success');
  });

  it('requiredMark=false 不显示星号，colon=false 不显示冒号', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} requiredMark={false} colon={false}>
        <FormItem name="a" label="A" required>
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    const label = itemEl('a').querySelector('label')!;
    expect(label.hasAttribute('data-required')).toBe(false);
    expect(label.hasAttribute('data-colon')).toBe(false);
  });

  it('输入写回 store，提交时校验失败并显示错误文案与反馈图标', async () => {
    const [form] = useForm();
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();

    mount(() => (
      <Form form={form} onFinish={onFinish} onFinishFailed={onFinishFailed}>
        <FormItem name="username" label="用户名" rules={[{ required: true }]} hasFeedback>
          {(field) => fieldInput(field)}
        </FormItem>
        <button type="submit">提交</button>
      </Form>
    ));

    typeInto(controlInput(), 'tom');
    expect(form.getFieldValue('username')).toBe('tom');

    typeInto(controlInput(), '');
    const event = await submit();
    expect(event.defaultPrevented).toBe(true);

    expect(itemEl('username').getAttribute('data-status')).toBe('error');
    const help = itemEl('username').querySelector('.animal-form__help')!;
    expect(help.textContent).toBe('此项为必填');
    expect(help.querySelector('.animal-form__feedback')).not.toBeNull();
    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    typeInto(controlInput(), 'tom');
    // 与上游一致：输入本身不清除上一次的错误，要等下一次校验通过才消失。
    expect(itemEl('username').getAttribute('data-status')).toBe('error');

    await submit();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toEqual({ username: 'tom' });
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
  });

  it('resetFields 回到初始值并清掉错误', async () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} initialValues={{ username: 'tom' }}>
        <FormItem name="username" label="用户名" rules={[{ required: true }]}>
          {(field) => fieldInput(field)}
        </FormItem>
        <button type="reset">重置</button>
      </Form>
    ));

    expect(controlInput().value).toBe('tom');

    typeInto(controlInput(), '');
    await submit();
    expect(itemEl('username').hasAttribute('data-status')).toBe(true);

    form.resetFields();
    flush();

    expect(controlInput().value).toBe('tom');
    expect(itemEl('username').hasAttribute('data-status')).toBe(false);
    expect(itemEl('username').querySelector('.animal-form__help')).toBeNull();
  });

  it('hidden 不渲染，但字段仍注册并参与提交', async () => {
    const [form] = useForm();
    const onFinish = vi.fn();

    mount(() => (
      <Form form={form} initialValues={{ token: 'abc' }} onFinish={onFinish}>
        <FormItem name="token" hidden />
        <FormItem name="name" label="名字">
          {(field) => fieldInput(field)}
        </FormItem>
        <button type="submit">提交</button>
      </Form>
    ));

    expect(document.querySelector('[data-field-name="token"]')).toBeNull();
    expect(form.getFieldValue('token')).toBe('abc');

    await submit();
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onFinish.mock.calls[0][0]).toEqual({ token: 'abc' });
  });

  it('noStyle 只渲染子控件与帮助文本，不渲染 item 外壳', async () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form}>
        <FormItem name="a" noStyle rules={[{ required: true }]}>
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    expect(document.querySelector('.animal-form__item')).toBeNull();
    expect(document.querySelector('.animal-form__control')).toBeNull();
    expect(document.querySelector('.animal-form__control-input')).toBeNull();
    expect(document.querySelector<HTMLInputElement>('input')!.id).toBe('a');

    await submit();
    expect(document.querySelector('.animal-form__help')!.textContent).toBe('此项为必填');
  });

  it('labelCol / wrapperCol 换算成 24 列栅格', () => {
    const [form] = useForm();

    mount(() => (
      <Form
        form={form}
        labelCol={{ span: 6, offset: 1 }}
        wrapperCol={{ span: 10, offset: 2 }}
      >
        <FormItem name="a" label="A">
          {(field) => fieldInput(field)}
        </FormItem>
      </Form>
    ));

    const label = itemEl('a').querySelector('label')!;
    expect(label.style.gridColumn).toBe('2 / span 6');
    expect(label.style.textAlign).toBe('right');

    const control = itemEl('a').querySelector<HTMLElement>('.animal-form__control')!;
    expect(control.style.gridColumn).toBe('10 / span 10');
  });

  it('函数式 children 拿到字段上下文并成功写值', () => {
    const [form] = useForm();
    let received: FormField | undefined;

    mount(() => (
      <Form form={form} initialValues={{ username: 'tom' }}>
        <FormItem name="username" label="用户名">
          {(field) => {
            received = field;
            return <Input value={String(field.value ?? '')} onChange={field.onChange} />;
          }}
        </FormItem>
      </Form>
    ));

    expect(received?.id).toBe('username');
    expect(received?.name).toBe('username');
    expect(received?.value).toBe('tom');
    expect(controlInput().value).toBe('tom');

    typeInto(controlInput(), 'jerry');
    expect(form.getFieldValue('username')).toBe('jerry');
    expect(received?.value).toBe('jerry');
    expect(controlInput().value).toBe('jerry');
  });

  it('普通元素原样渲染，不注入 value / id / onChange', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} initialValues={{ name: 'tom' }}>
        <FormItem name="name" label="名字">
          <input class="plain" />
        </FormItem>
      </Form>
    ));

    const input = document.querySelector<HTMLInputElement>('input.plain')!;
    expect(input.value).toBe('');
    expect(input.id).toBe('');
    typeInto(input, 'jerry');
    expect(form.getFieldValue('name')).toBe('tom');
  });

  it('onReset 在原生 reset 后触发，且值已回到初始值', async () => {
    const [form] = useForm();
    const onReset = vi.fn();

    mount(() => (
      <Form form={form} initialValues={{ name: 'tom' }} onReset={onReset}>
        <FormItem name="name" label="名字">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}
        </FormItem>
        <button type="reset">重置</button>
      </Form>
    ));

    const input = document.querySelector<HTMLInputElement>('#name')!;
    typeInto(input, 'jerry');
    expect(input.value).toBe('jerry');

    formEl().dispatchEvent(new Event('reset', { bubbles: true, cancelable: true }));
    flush();

    expect(onReset).toHaveBeenCalledTimes(1);
    expect(document.querySelector<HTMLInputElement>('#name')!.value).toBe('tom');
  });

  it('scrollToField 滚到 data-field-name 对应的节点', () => {
    const [form] = useForm();
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    mount(() => (
      <Form form={form}>
        <FormItem name="name" label="名字">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}
        </FormItem>
      </Form>
    ));

    form.scrollToField('name', { behavior: 'auto', block: 'start' });

    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView.mock.instances[0]).toBe(itemEl('name'));
    expect(scrollIntoView).toHaveBeenCalledWith(
      expect.objectContaining({ behavior: 'auto', block: 'start' }),
    );
  });

  it('setFields 批量写入值、错误与 touched，渲染随之更新', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form}>
        <FormItem name="name" label="名字">
          {(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}
        </FormItem>
      </Form>
    ));

    form.setFields([{ name: 'name', value: 'tom', errors: ['服务端已占用'], touched: true }]);
    flush();

    expect(document.querySelector<HTMLInputElement>('#name')!.value).toBe('tom');
    expect(itemEl('name').getAttribute('data-status')).toBe('error');
    expect(itemEl('name').querySelector('.animal-form__help')!.textContent).toBe('服务端已占用');

    form.setFields([{ name: 'name', errors: [] }]);
    flush();
    expect(itemEl('name').hasAttribute('data-status')).toBe(false);
  });

  it('getFieldsValue 传 nameList 时只返回指定字段', () => {
    const [form] = useForm();

    mount(() => (
      <Form form={form} initialValues={{ a: '1', b: '2', user: { name: 'tom' } }}>
        <FormItem name="a">{(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}</FormItem>
        <FormItem name="b">{(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}</FormItem>
        <FormItem name={['user', 'name']}>{(field) => <input id={field.id} value={String(field.value ?? '')} onInput={field.onChange} />}</FormItem>
      </Form>
    ));

    expect(form.getFieldsValue(['a', ['user', 'name']])).toEqual({ a: '1', 'user.name': 'tom' });
    expect(form.getFieldsValue(['missing'])).toEqual({});
    expect(Object.keys(form.getFieldsValue(true)).sort()).toEqual(['a', 'b', 'user.name']);
  });
});
