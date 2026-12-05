import { describe, expect, it, vi } from 'vite-plus/test';

import {
  type FormStore,
  type RuleMessages,
  createFormStore,
  flattenNameValues,
  resolveFieldValue,
  runRule,
  stringifyNamePath,
} from '../src/form.js';

const messages: RuleMessages = {
  required: '此项为必填',
  typeMismatch: '类型应为 {type}',
  min: '不能少于 {min}',
  max: '不能多于 {max}',
  len: '长度必须为 {len}',
  pattern: '格式不正确',
};

describe('stringifyNamePath', () => {
  it('字符串与数字原样转成字符串', () => {
    expect(stringifyNamePath('user.name')).toBe('user.name');
    expect(stringifyNamePath(3)).toBe('3');
  });

  it('数组用点号拼接', () => {
    expect(stringifyNamePath(['user', 'name'])).toBe('user.name');
    expect(stringifyNamePath(['list', 0, 'title'])).toBe('list.0.title');
  });
});

describe('flattenNameValues', () => {
  it('嵌套对象展平成 dot-path', () => {
    expect(flattenNameValues({ user: { name: 'tom', age: 3 } })).toEqual({
      'user.name': 'tom',
      'user.age': 3,
    });
  });

  it('数组与 null 当叶子', () => {
    expect(flattenNameValues({ tags: ['a'], empty: null })).toEqual({
      tags: ['a'],
      empty: null,
    });
  });

  it('顶层已带点号的 key 按字面保留', () => {
    expect(flattenNameValues({ 'a.b': 1 })).toEqual({ 'a.b': 1 });
  });
});

describe('runRule', () => {
  it('required 拦截空值并给出默认文案', async () => {
    await expect(runRule({ required: true }, '', messages)).rejects.toThrow('此项为必填');
    await expect(runRule({ required: true }, [], messages)).rejects.toThrow('此项为必填');
    await expect(runRule({ required: true }, undefined, messages)).rejects.toThrow('此项为必填');
  });

  it('rule.message 优先于默认文案', async () => {
    await expect(runRule({ required: true, message: '必须填' }, '', messages)).rejects.toThrow(
      '必须填',
    );
  });

  it('whitespace 让全空白也算空', async () => {
    await expect(runRule({ required: true, whitespace: true }, '   ', messages)).rejects.toThrow(
      '此项为必填',
    );
    // 不带 whitespace 时全空白是合法值
    await expect(runRule({ required: true }, '   ', messages)).resolves.toBeUndefined();
  });

  it('非 required 的规则跳过空值', async () => {
    await expect(runRule({ type: 'number', min: 5 }, '', messages)).resolves.toBeUndefined();
    await expect(runRule({ pattern: /^\d+$/ }, undefined, messages)).resolves.toBeUndefined();
  });

  it('type 覆盖数字字符串与邮箱', async () => {
    await expect(runRule({ type: 'number' }, '5', messages)).resolves.toBeUndefined();
    await expect(runRule({ type: 'number' }, 'abc', messages)).rejects.toThrow('类型应为 number');
    await expect(runRule({ type: 'email' }, 'a@b.co', messages)).resolves.toBeUndefined();
    await expect(runRule({ type: 'email' }, 'a@b', messages)).rejects.toThrow('类型应为 email');
    await expect(runRule({ type: 'integer' }, '2.5', messages)).rejects.toThrow(
      '类型应为 integer',
    );
  });

  it('min / max / len 对数字按数值、对字符串按长度', async () => {
    await expect(runRule({ type: 'number', min: 5 }, '5', messages)).resolves.toBeUndefined();
    await expect(runRule({ type: 'number', min: 5 }, '4', messages)).rejects.toThrow('不能少于 5');
    await expect(runRule({ max: 3 }, 'abcd', messages)).rejects.toThrow('不能多于 3');
    await expect(runRule({ len: 2 }, 'ab', messages)).resolves.toBeUndefined();
    await expect(runRule({ len: 2 }, 'abc', messages)).rejects.toThrow('长度必须为 2');
    await expect(runRule({ min: 2 }, ['a', 'b'], messages)).resolves.toBeUndefined();
    await expect(runRule({ min: 2 }, ['a'], messages)).rejects.toThrow('不能少于 2');
  });

  it('pattern 只对字符串生效', async () => {
    await expect(runRule({ pattern: /^\d+$/ }, '123', messages)).resolves.toBeUndefined();
    await expect(runRule({ pattern: /^\d+$/ }, 'abc', messages)).rejects.toThrow('格式不正确');
    await expect(runRule({ pattern: /^\d+$/ }, 123, messages)).rejects.toThrow('格式不正确');
  });

  it('validator 返回字符串即失败，返回空值则通过', async () => {
    await expect(
      runRule({ validator: () => '两次输入不一致' }, 'x', messages),
    ).rejects.toThrow('两次输入不一致');
    await expect(runRule({ validator: () => undefined }, 'x', messages)).resolves.toBeUndefined();
    await expect(
      runRule({ validator: async () => '' }, 'x', messages),
    ).resolves.toBeUndefined();
  });
});

describe('resolveFieldValue', () => {
  it('checkbox / radio 取 checked', () => {
    expect(resolveFieldValue({ target: { type: 'checkbox', checked: true, value: 'on' } })).toBe(
      true,
    );
    expect(resolveFieldValue({ target: { type: 'radio', checked: false } })).toBe(false);
  });

  it('普通输入取 value', () => {
    expect(resolveFieldValue({ target: { type: 'text', value: 'hi' } })).toBe('hi');
  });

  it('自定义组件直接传值', () => {
    expect(resolveFieldValue({ value: 'game' })).toBe('game');
    expect(resolveFieldValue(5)).toBe(5);
  });
});

describe('createFormStore', () => {
  const mask = (store: FormStore) => store;

  it('initialValues 写进 store 与初始快照', () => {
    const form = mask(
      createFormStore({ initialValues: { user: { name: 'tom' }, tags: ['a'] } }),
    );
    expect(form.getFieldValue('user.name')).toBe('tom');
    expect(form.getFieldValue('tags')).toEqual(['a']);
    expect(form.getFieldsValue(true)).toEqual({ 'user.name': 'tom', tags: ['a'] });
  });

  it('setFieldValue 标 touched 并触发 onValuesChange', () => {
    const onValuesChange = vi.fn();
    const form = mask(createFormStore({ initialValues: { name: 'tom' }, onValuesChange }));

    form.setFieldValue('name', 'jerry');
    expect(form.getFieldValue('name')).toBe('jerry');
    expect(form.isFieldTouched('name')).toBe(true);
    expect(onValuesChange).toHaveBeenCalledTimes(1);
    expect(onValuesChange).toHaveBeenCalledWith({ name: 'jerry' }, { name: 'jerry' });

    // 写入同值不触发
    form.setFieldValue('name', 'jerry');
    expect(onValuesChange).toHaveBeenCalledTimes(1);
  });

  it('resetFields 回到 initialValues 并清空错误与 touched', async () => {
    const form = mask(
      createFormStore({
        initialValues: { name: '' },
        messages,
      }),
    );
    form.registerField('name', { rules: [{ required: true }] });
    form.setFieldValue('name', 'tom');
    await expect(form.validateFields()).resolves.toEqual({ name: 'tom' });

    form.setFieldValue('name', '');
    await expect(form.validateFields()).rejects.toBeTruthy();
    expect(form.getFieldError('name')).toEqual(['此项为必填']);

    form.resetFields();
    expect(form.getFieldValue('name')).toBe('');
    expect(form.getFieldError('name')).toBeUndefined();
    expect(form.isFieldTouched('name')).toBe(false);
  });

  it('registerField 的 initialValue 只在字段首次注册且 store 为空时写入', () => {
    const form = mask(createFormStore());

    form.registerField('name', { initialValue: 'tom' });
    expect(form.getFieldValue('name')).toBe('tom');

    // 已注册过的字段再次注册不会覆盖当前值
    form.setFieldValue('name', 'jerry');
    form.registerField('name', { initialValue: 'tom' });
    expect(form.getFieldValue('name')).toBe('jerry');
  });

  it('validateFields 只跑已注册字段，并收集全部错误', async () => {
    const form = mask(
      createFormStore({ initialValues: { a: '', b: '' }, messages }),
    );
    form.registerField('a', { rules: [{ required: true }] });
    form.registerField('b', { rules: [{ required: true }] });

    let failure: { errorFields?: unknown[] } | undefined;
    try {
      await form.validateFields();
    } catch (cause) {
      failure = cause as { errorFields?: unknown[] };
    }
    expect(failure?.errorFields).toEqual([
      { name: 'a', errors: ['此项为必填'] },
      { name: 'b', errors: ['此项为必填'] },
    ]);

    // 未注册的字段不参与校验
    const other = mask(createFormStore({ initialValues: { c: '' }, messages }));
    await expect(other.validateFields()).resolves.toEqual({ c: '' });
  });

  it('validateFields 期间 isFieldValidating 为真，结束后复位', async () => {
    const form = mask(createFormStore({ initialValues: { name: 'x' }, messages }));
    form.registerField('name', {
      rules: [{ validator: () => new Promise<void>((resolve) => setTimeout(resolve, 10)) }],
    });

    const pending = form.validateFields();
    expect(form.isFieldValidating('name')).toBe(true);
    await pending;
    expect(form.isFieldValidating('name')).toBe(false);
  });

  it('dependencies 字段变化时清空本字段错误', async () => {
    const form = mask(
      createFormStore({ initialValues: { password: 'a', confirm: 'b' }, messages }),
    );
    form.registerField('password');
    form.registerField('confirm', {
      rules: [{ required: true }],
      dependencies: ['password'],
    });

    form.setFieldValue('confirm', '');
    await expect(form.validateFields(['confirm'])).rejects.toBeTruthy();
    expect(form.getFieldError('confirm')).toEqual(['此项为必填']);

    form.setFieldValue('password', 'c');
    expect(form.getFieldError('confirm')).toBeUndefined();
  });

  it('setFields 批量写值 / 错误 / touched / validating', () => {
    const form = mask(createFormStore());

    form.setFields([
      { name: 'name', value: 'tom', touched: true, errors: ['错了'] },
      { name: 'age', value: 3, validating: true },
    ]);

    expect(form.getFieldValue('name')).toBe('tom');
    expect(form.getFieldError('name')).toEqual(['错了']);
    expect(form.isFieldTouched('name')).toBe(true);
    expect(form.isFieldValidating('age')).toBe(true);

    form.setFields([{ name: 'age', validating: false }, { name: 'name', errors: [] }]);
    expect(form.isFieldValidating('age')).toBe(false);
    expect(form.getFieldError('name')).toBeUndefined();
  });

  it('submit 校验通过走 onFinish，失败走 onFinishFailed', async () => {
    const onFinish = vi.fn();
    const onFinishFailed = vi.fn();
    const form = mask(createFormStore({ messages, onFinish, onFinishFailed }));
    form.registerField('name', { rules: [{ required: true }] });

    form.setFieldValue('name', '');
    form.submit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onFinishFailed).toHaveBeenCalledTimes(1);
    expect(onFinish).not.toHaveBeenCalled();

    form.setFieldValue('name', 'tom');
    form.submit();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(onFinish).toHaveBeenCalledWith({ name: 'tom' });
  });

  it('subscribe 在每次状态变化后触发，版本号单调递增', () => {
    const form = mask(createFormStore());
    const listener = vi.fn();
    const stop = form.subscribe(listener);

    const before = form.getVersion();
    form.setFieldValue('name', 'tom');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(form.getVersion()).toBeGreaterThan(before);

    stop();
    form.setFieldValue('name', 'jerry');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('bindCallbacks 覆盖回调并保留未提供的项', () => {
    const onFinish = vi.fn();
    const onValuesChange = vi.fn();
    const form = mask(createFormStore({ onFinish, messages }));
    form.bindCallbacks({ onValuesChange });

    form.setFieldValue('name', 'tom');
    expect(onValuesChange).toHaveBeenCalledTimes(1);

    form.bindCallbacks({});
    form.setFieldValue('name', 'jerry');
    // 未提供的项保持不变，回调仍在
    expect(onValuesChange).toHaveBeenCalledTimes(2);
  });
});
