<script lang="ts">
  import type { FormInstance, Rules, ValidateInfo } from '@animal-island/core';

  import Form from '../../src/form/Form.svelte';
  import FormItem from '../../src/form/FormItem.svelte';
  import type {
    ColProps,
    FormField,
    FormLabelAlign,
    FormLayout,
    FormSize,
    RequiredMark,
    ValidateStatus,
  } from '../../src/form/types.js';

  /**
   * 测试用复合组件：Form 的 children 是 snippet，Svelte 的 raw snippet 只能渲染
   * 静态 HTML、无法实例化 FormItem，因此组合场景需要一个真实的 .svelte 宿主。
   * 只被 test/form.test.ts 引用，不进入任何构建入口。
   */
  interface Props {
    form?: FormInstance;
    layout?: FormLayout;
    labelAlign?: FormLabelAlign;
    labelCol?: ColProps;
    wrapperCol?: ColProps;
    size?: FormSize;
    disabled?: boolean;
    colon?: boolean;
    requiredMark?: RequiredMark;
    initialValues?: Record<string, unknown>;
    name?: string;
    label?: string;
    rules?: Rules;
    required?: boolean;
    itemLayout?: 'horizontal' | 'vertical';
    hidden?: boolean;
    noStyle?: boolean;
    hasFeedback?: boolean;
    validateStatus?: ValidateStatus;
    help?: string;
    hiddenName?: string;
    onField?: (field: FormField) => void;
    onFinish?: (values: Record<string, unknown>) => void;
    onFinishFailed?: (info: ValidateInfo) => void;
    onValuesChange?: (changed: Record<string, unknown>, all: Record<string, unknown>) => void;
    onReset?: (event: Event) => void;
  }

  let {
    form,
    layout,
    labelAlign,
    labelCol,
    wrapperCol,
    size,
    disabled,
    colon,
    requiredMark,
    initialValues,
    name = 'username',
    label = '用户名',
    rules,
    required,
    itemLayout,
    hidden = false,
    noStyle = false,
    hasFeedback = false,
    validateStatus,
    help,
    hiddenName,
    onField,
    onFinish,
    onFinishFailed,
    onValuesChange,
    onReset,
  }: Props = $props();
</script>

<Form
  {form}
  {layout}
  {labelAlign}
  {labelCol}
  {wrapperCol}
  {size}
  {disabled}
  {colon}
  {requiredMark}
  {initialValues}
  {onFinish}
  {onFinishFailed}
  {onValuesChange}
  {onReset}
>
  {#if hiddenName}
    <FormItem name={hiddenName} hidden />
  {/if}

  <FormItem
    {name}
    {label}
    {rules}
    {required}
    layout={itemLayout}
    {hidden}
    {noStyle}
    {hasFeedback}
    {validateStatus}
    {help}
  >
    {#snippet children(field: FormField)}
      {onField?.(field)}
      <input
        data-testid="control"
        id={field.id}
        value={String(field.value ?? '')}
        aria-errormessage={field['aria-errormessage']}
        disabled={field.disabled}
        oninput={field.onChange}
      />
    {/snippet}
  </FormItem>

  <button type="submit">提交</button>
  <button type="reset">重置</button>
</Form>
