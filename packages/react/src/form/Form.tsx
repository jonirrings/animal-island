'use client';

import {
  forwardRef,
  useEffect,
  useMemo,
  useRef,
  type FormEvent,
  type ForwardedRef,
  type ReactElement,
  type RefAttributes,
} from 'react';

import { cx } from '../internal/attrs.js';
import { useScopedMessages } from '../internal/environment.js';
import { FormContext, type FormContextValue } from './context.js';
import type { FormProps } from './types.js';
import { useForm } from './useForm.js';

/**
 * Form —— L2（tools/contracts/contracts/form.ts）。
 *
 * 字段状态机、校验与命令式方法都在 `@animal-island/core`；这里只做三件事：
 * 把 props 绑到实例上、向下提供布局上下文、接管原生 submit / reset。
 *
 * 回调为什么不进 useMemo 的依赖：实例在挂载时创建，若依赖回调就会在每次
 * 父组件渲染时重建实例，用户已经输入的值随之清空。用 effect 每次渲染同步最新引用。
 */
function FormInner(props: FormProps, ref: ForwardedRef<HTMLFormElement>): ReactElement {
  const {
    form: formProp,
    initialValues,
    layout = 'horizontal',
    labelAlign,
    labelCol,
    wrapperCol,
    size = 'middle',
    disabled = false,
    colon = true,
    requiredMark = false,
    onFinish,
    onFinishFailed,
    onValuesChange,
    onReset,
    messages,
    className,
    style,
    children,
    ...rest
  } = props;

  const [defaultForm] = useForm();
  const form = formProp ?? defaultForm;
  const text = useScopedMessages('form', messages);

  // 每次渲染后同步回调与文案：实例不重建，回调始终是最新的那份。
  useEffect(() => {
    form.bindCallbacks({ onFinish, onFinishFailed, onValuesChange, messages: text });
  });

  // initialValues 只在「内容」真正变化时写入。父组件因其它状态重渲染时
  // 常会传一个同内容的新对象；直接同步会把用户已经输入的值清空。
  const lastInitialKey = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialValues) return;
    const key = JSON.stringify(initialValues);
    if (key === lastInitialKey.current) return;
    lastInitialKey.current = key;
    form.setFieldsValue(initialValues);
  }, [initialValues, form]);

  const resolvedAlign = labelAlign ?? (layout === 'horizontal' ? 'right' : 'left');

  const context = useMemo<FormContextValue>(
    () => ({
      form,
      layout,
      labelAlign: resolvedAlign,
      labelCol,
      wrapperCol,
      size,
      disabled,
      colon,
      requiredMark,
    }),
    [form, layout, resolvedAlign, labelCol, wrapperCol, size, disabled, colon, requiredMark],
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    form.submit();
  };

  const handleReset = (event: FormEvent<HTMLFormElement>): void => {
    // 阻止原生 reset 直接清空 DOM：字段值由 store 驱动，
    // 原生清空会与 store 里 restore 出来的初始值打架。
    event.preventDefault();
    form.resetFields();
    onReset?.(event);
  };

  return (
    <FormContext.Provider value={context}>
      <form
        {...rest}
        ref={ref}
        className={cx(
          'animal-form',
          `animal-form--${layout}`,
          `animal-form--${size}`,
          className,
        )}
        style={style}
        data-disabled={disabled ? '' : undefined}
        onSubmit={handleSubmit}
        onReset={handleReset}
      >
        {children}
      </form>
    </FormContext.Provider>
  );
}

/**
 * 对外类型写成普通的函数组件签名。
 *
 * `forwardRef` 返回的是 `ForwardRefExoticComponent`，但直接 `as typeof FormInner`
 * 会把「带 ref 的渲染函数」这个两参数签名暴露出去，JSX 因此在文档站的
 * react-jsx 配置下判定「不能当组件用」。这里显式收窄成单参数的组件类型。
 */
export type FormComponent = (
  props: FormProps & RefAttributes<HTMLFormElement>,
) => ReactElement | null;

export const Form = forwardRef(FormInner) as unknown as FormComponent;
(Form as { displayName?: string }).displayName = 'Form';
