<script lang="ts">
  import { resolveFieldValue, stringifyNamePath } from '@animal-island/core';
  import { CloseIcon } from '@animal-island/svelte-icons';
  import { untrack } from 'svelte';

  import { cx } from '../internal/attrs.js';
  import { useFormContext } from './context.js';
  import type { FormField, FormItemProps, ValidateStatus } from './types.js';

  let {
    name,
    label,
    rules = [],
    required = false,
    dependencies,
    getValueFromEvent = resolveFieldValue,
    normalize,
    hidden = false,
    hasFeedback = false,
    validateStatus,
    help,
    noStyle = false,
    labelCol,
    wrapperCol,
    colon,
    requiredMark,
    layout: itemLayout,
    initialValue,
    className,
    class: klass,
    style,
    children,
  }: FormItemProps = $props();

  const ctx = useFormContext();
  if (!ctx) {
    throw new Error('FormItem 必须放在 <Form> 内使用');
  }
  const context = ctx;

  const fieldKey = $derived(name === undefined ? null : stringifyNamePath(name));

  // 版本号变化即重渲染；store 的方法引用在实例生命周期内稳定。
  let version = $state(0);
  $effect(() => {
    const stop = context.form.subscribe(() => {
      version += 1;
    });
    return stop;
  });

  // 一次读齐字段状态，顺带把 version 纳入依赖，任何 store 变化都会重算。
  const snapshot = $derived.by(() => {
    version;
    if (fieldKey === null || name === undefined) {
      return {
        value: undefined as unknown,
        errors: undefined as string[] | undefined,
        validating: false,
        touched: false,
      };
    }
    return {
      value: context.form.getFieldValue(name),
      errors: context.form.getFieldError(name),
      validating: context.form.isFieldValidating(name),
      touched: context.form.isFieldTouched(name),
    };
  });

  const status = $derived<ValidateStatus>(
    validateStatus ?? (snapshot.validating ? 'validating' : snapshot.errors?.[0] ? 'error' : ''),
  );

  const helpId = $derived(fieldKey === null ? undefined : `${fieldKey}_help`);

  const displayError = $derived(
    snapshot.touched && snapshot.errors?.[0] ? snapshot.errors[0] : undefined,
  );
  const shownHelp = $derived(displayError ?? help);

  const isRequired = $derived(
    required || rules.some((rule) => typeof rule === 'object' && rule !== null && rule.required),
  );
  const mergedRequiredMark = $derived(requiredMark ?? context.requiredMark);
  const showRequiredMark = $derived(isRequired && mergedRequiredMark !== false);

  const layout = $derived(
    (itemLayout ?? context.layout) === 'inline' ? 'vertical' : (itemLayout ?? context.layout),
  );

  const mergedLabelCol = $derived(labelCol ?? context.labelCol);
  const mergedWrapperCol = $derived(wrapperCol ?? context.wrapperCol);
  const showColon = $derived(colon ?? context.colon);

  const labelStyle = $derived.by(() => {
    const col = mergedLabelCol;
    const align = context.labelAlign;
    if (!col) return `text-align: ${align}`;
    return `grid-column: ${1 + (col.offset ?? 0)} / span ${col.span ?? 24}; text-align: ${align}`;
  });

  const controlStyle = $derived.by(() => {
    const col = mergedWrapperCol;
    if (!col) return undefined;
    const start =
      1 +
      (mergedLabelCol?.span ?? 0) +
      (mergedLabelCol?.offset ?? 0) +
      (col.offset ?? 0);
    return `grid-column: ${start} / span ${col.span ?? 24}`;
  });

  function handleChange(event: unknown): void {
    if (name === undefined) return;
    const raw = getValueFromEvent(event);
    const previous = context.form.getFieldValue(name);
    const next = normalize ? normalize(raw, previous, context.form.getFieldsValue(true)) : raw;
    context.form.setFieldValue(name, next);
  }

  /**
   * 无 name 时的空字段。
   *
   * Svelte 的 snippet 不透明：只要声明了 `children`，它就是一份带参数的 snippet，
   * 无法像 React 那样「有 field 就注入、没有就把普通元素原样渲染」。而「不带 name
   * 的 FormItem」是契约允许的用法（放提交按钮这类纯展示内容），所以这里给一份
   * 空字段兜底 —— 子节点照常渲染，误用 `field.value` 也不会崩。
   */
  const EMPTY_FIELD: FormField = {
    id: '',
    name: '',
    value: undefined,
    onChange: () => {},
    status: '',
    disabled: false,
    size: 'middle',
    'aria-errormessage': undefined,
  };

  const field = $derived.by((): FormField | undefined => {
    if (fieldKey === null || name === undefined) return undefined;
    return {
      id: fieldKey,
      name,
      value: snapshot.value,
      onChange: handleChange,
      status,
      disabled: context.disabled,
      size: context.size,
      'aria-errormessage': status === 'error' ? `${fieldKey}_help` : undefined,
    };
  });

  // 注册与 rules 更新拆成两个 effect：父组件每次渲染新建的 rules 数组
  // 只更新元数据，不让字段反复注销重注册。
  $effect(() => {
    const key = fieldKey;
    const currentName = name;
    if (key === null || currentName === undefined) return;
    untrack(() => {
      context.form.registerField(currentName, { rules, dependencies, initialValue });
    });
    return () => context.form.unregisterField(key);
  });

  $effect(() => {
    if (fieldKey === null || name === undefined) return;
    context.form.registerField(name, { rules, dependencies });
  });
</script>

{#snippet controlInput()}
  {#if children}
    {@render children(field ?? EMPTY_FIELD)}
  {/if}
{/snippet}

{#snippet helpNode()}
  {#if shownHelp !== undefined}
    <div id={helpId} class="animal-form__help">{#if hasFeedback && status === 'error'}<span class="animal-form__feedback"><CloseIcon size={12} /></span>{/if}{#if typeof shownHelp === 'string'}{shownHelp}{:else}{@render shownHelp()}{/if}</div>
  {/if}
{/snippet}

{#if !hidden}
  {#if noStyle}
    {@render controlInput()}
    {@render helpNode()}
  {:else}
    <div
      class={cx(
        'animal-form__item',
        `animal-form__item--${layout}`,
        `animal-form__item--${context.size}`,
        className,
        klass,
      )}
      style={style}
      data-field-name={fieldKey ?? undefined}
      data-status={status || undefined}
    >
      {#if label !== undefined}
        <label
          class="animal-form__label"
          for={fieldKey ?? undefined}
          style={labelStyle}
          data-required={showRequiredMark ? '' : undefined}
          data-colon={showColon && label !== '' ? '' : undefined}
        >
          {#if typeof label === 'string'}{label}{:else}{@render label()}{/if}
        </label>
      {/if}
      <div class="animal-form__control" style={controlStyle}>
        <div class="animal-form__control-input">
          {@render controlInput()}
        </div>
        {@render helpNode()}
      </div>
    </div>
  {/if}
{/if}
