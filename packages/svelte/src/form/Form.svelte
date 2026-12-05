<script lang="ts">
  import { cx } from '../internal/attrs.js';
  import { scopedMessages, useLocale } from '../internal/environment.js';
  import { provideFormContext, type FormContextValue } from './context.js';
  import type { FormProps } from './types.js';
  import { useForm } from './useForm.js';

  let {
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
    class: klass,
    style,
    children,
    ...rest
  }: FormProps = $props();

  const defaultForm = useForm();
  const form = $derived(formProp ?? defaultForm);

  const locale = useLocale();
  const text = $derived(scopedMessages('form', messages, locale));

  // 每次 props 变化后同步回调与文案：实例不重建，用户已输入的值不会被清空。
  $effect(() => {
    form.bindCallbacks({ onFinish, onFinishFailed, onValuesChange, messages: text });
  });

  // initialValues 只在「内容」真正变化时写入。父组件因其它状态重渲染时
  // 常会传一个同内容的新对象；直接同步会把用户已经输入的值清空。
  let lastInitialKey: string | undefined;
  $effect(() => {
    if (!initialValues) return;
    const key = JSON.stringify(initialValues);
    if (key === lastInitialKey) return;
    lastInitialKey = key;
    form.setFieldsValue(initialValues);
  });

  const resolvedAlign = $derived(labelAlign ?? (layout === 'horizontal' ? 'right' : 'left'));

  // 上下文用 getter 暴露：FormItem 的派生值能跟着 Form 的 props 一起更新。
  const context: FormContextValue = {
    get form() {
      return form;
    },
    get layout() {
      return layout;
    },
    get labelAlign() {
      return resolvedAlign;
    },
    get labelCol() {
      return labelCol;
    },
    get wrapperCol() {
      return wrapperCol;
    },
    get size() {
      return size;
    },
    get disabled() {
      return disabled;
    },
    get colon() {
      return colon;
    },
    get requiredMark() {
      return requiredMark;
    },
  };
  provideFormContext(context);

  const rootClass = $derived(
    cx('animal-form', `animal-form--${layout}`, `animal-form--${size}`, className, klass),
  );

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    form.submit();
  }

  function handleReset(event: Event) {
    // 阻止原生 reset 直接清空 DOM：字段值由 store 驱动，
    // 原生清空会与 store 里 restore 出来的初始值打架。
    event.preventDefault();
    form.resetFields();
    onReset?.(event);
  }
</script>

<form
  {...rest}
  class={rootClass}
  {style}
  data-disabled={disabled ? '' : undefined}
  onsubmit={handleSubmit}
  onreset={handleReset}
>
  {#if children}
    {@render children()}
  {/if}
</form>
