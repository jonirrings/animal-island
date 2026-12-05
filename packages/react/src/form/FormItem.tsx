'use client';

import { resolveFieldValue, stringifyNamePath } from '@animal-island/core';
import { CloseIcon } from '@animal-island/react-icons';
import {
  cloneElement,
  isValidElement,
  useContext,
  useEffect,
  useSyncExternalStore,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';

import { cx } from '../internal/attrs.js';
import { FormContext } from './context.js';
import type { ColProps, FormField, FormItemProps, ValidateStatus } from './types.js';

const EMPTY_STYLE: CSSProperties = {};

/** 24 列栅格：从 startCol 起，先偏移 offset 再占 span 列。 */
function gridStyle(col: ColProps | undefined, startCol = 1): CSSProperties {
  if (!col) return EMPTY_STYLE;
  const span = col.span ?? 24;
  const offset = col.offset ?? 0;
  return { gridColumn: `${startCol + offset} / span ${span}` };
}

/**
 * FormItem —— L2（tools/contracts/contracts/form.ts）。
 *
 * 订阅 store 的版本号重渲染；字段的注册与 rules 更新分两个 effect，
 * 否则父组件每次渲染新建的 rules 数组会让字段反复注销重注册。
 */
export function FormItem(props: FormItemProps): ReactElement | null {
  const {
    name,
    label,
    rules = [],
    required = false,
    dependencies,
    valuePropName = 'value',
    trigger = 'onChange',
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
    style,
    children,
  } = props;

  const context = useContext(FormContext);
  if (!context) {
    throw new Error('FormItem 必须放在 <Form> 内使用');
  }

  const { form } = context;
  const fieldKey = name === undefined ? null : stringifyNamePath(name);

  // 版本号变化即重渲染；store 的方法引用在实例生命周期内稳定。
  useSyncExternalStore(form.subscribe, form.getVersion, form.getVersion);

  useEffect(() => {
    if (!fieldKey) return;
    form.registerField(name as NonNullable<FormItemProps['name']>, {
      rules,
      dependencies,
      initialValue,
    });
    return () => form.unregisterField(fieldKey);
    // rules / dependencies 由下面的 effect 更新，这里只在字段身份变化时重注册
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form, fieldKey]);

  useEffect(() => {
    if (!fieldKey) return;
    form.registerField(name as NonNullable<FormItemProps['name']>, { rules, dependencies });
  }, [form, fieldKey, name, rules, dependencies]);

  if (hidden) return null;

  const value = fieldKey ? form.getFieldValue(name as NonNullable<FormItemProps['name']>) : undefined;
  const errors = fieldKey ? form.getFieldError(name as NonNullable<FormItemProps['name']>) : undefined;
  const validating = fieldKey
    ? form.isFieldValidating(name as NonNullable<FormItemProps['name']>)
    : false;
  const touched = fieldKey ? form.isFieldTouched(name as NonNullable<FormItemProps['name']>) : false;

  const status: ValidateStatus =
    validateStatus ?? (validating ? 'validating' : errors?.[0] ? 'error' : '');

  const helpId = fieldKey ? `${fieldKey}_help` : undefined;
  const displayError = touched && errors?.[0] ? errors[0] : undefined;
  const shownHelp = displayError ?? help;

  const mergedRequiredMark = requiredMark ?? context.requiredMark;
  const isRequired = required || rules.some((rule) => typeof rule === 'object' && rule.required);
  const showRequiredMark = isRequired && mergedRequiredMark !== false;

  const layout =
    (itemLayout ?? context.layout) === 'inline' ? 'vertical' : (itemLayout ?? context.layout);

  const mergedLabelCol = labelCol ?? context.labelCol;
  const mergedWrapperCol = wrapperCol ?? context.wrapperCol;
  const showColon = colon ?? context.colon;

  const labelEnd = (mergedLabelCol?.span ?? 0) + (mergedLabelCol?.offset ?? 0);
  const labelStyle: CSSProperties = { ...gridStyle(mergedLabelCol, 1), textAlign: context.labelAlign };
  const controlStyle = gridStyle(mergedWrapperCol, labelEnd + 1);

  const handleChange = (event: unknown): void => {
    if (!name) return;
    const raw = getValueFromEvent(event);
    const previous = form.getFieldValue(name);
    const next = normalize ? normalize(raw, previous, form.getFieldsValue(true)) : raw;
    form.setFieldValue(name, next);
  };

  const field: FormField | null = fieldKey
    ? {
        id: fieldKey,
        name: name as NonNullable<FormItemProps['name']>,
        value,
        onChange: handleChange,
        status,
        disabled: context.disabled,
        size: context.size,
        'aria-errormessage': status === 'error' ? helpId : undefined,
      }
    : null;

  const renderChild = (): ReactNode => {
    if (typeof children === 'function') {
      return field ? children(field) : null;
    }
    if (!isValidElement(children) || !field) return children;

    const childProps = { ...(children.props as Record<string, unknown>) };
    childProps[valuePropName] = value;

    // 保留子控件原有的 trigger 回调，再链上写值
    const userTrigger = childProps[trigger];
    childProps[trigger] = (event: unknown) => {
      if (typeof userTrigger === 'function') (userTrigger as (e: unknown) => void)(event);
      handleChange(event);
    };

    // 用户显式传的 id / disabled / size / status 一律不覆盖
    if (childProps['id'] === undefined) childProps['id'] = fieldKey;
    if (childProps['aria-errormessage'] === undefined) {
      childProps['aria-errormessage'] = field['aria-errormessage'];
    }
    if (context.disabled && childProps['disabled'] === undefined) childProps['disabled'] = true;

    // size / status 是本库组件的 props，不是 HTML 属性。注入到原生标签上会渲染出
    // `size="middle"` / `status="error"` 这样的无效 attribute（size 还要求数字），
    // 浏览器控制台会报警告。因此只对自定义组件注入。
    const isNativeTag = typeof children.type === 'string';
    if (!isNativeTag) {
      if (childProps['size'] === undefined) childProps['size'] = context.size;
      if (childProps['status'] === undefined && status === 'error') childProps['status'] = 'error';
    }

    return cloneElement(children as ReactElement<Record<string, unknown>>, childProps);
  };

  const helpNode =
    shownHelp !== undefined ? (
      <div id={helpId} className="animal-form__help">
        {hasFeedback && status === 'error' ? (
          <span className="animal-form__feedback">
            <CloseIcon size={12} />
          </span>
        ) : null}
        {shownHelp}
      </div>
    ) : null;

  const rendered = renderChild();

  if (noStyle) {
    return (
      <>
        {rendered}
        {helpNode}
      </>
    );
  }

  return (
    <div
      className={cx(
        'animal-form__item',
        `animal-form__item--${layout}`,
        `animal-form__item--${context.size}`,
        className,
      )}
      style={style}
      data-field-name={fieldKey ?? undefined}
      data-status={status || undefined}
    >
      {label !== undefined ? (
        <label
          className="animal-form__label"
          htmlFor={fieldKey ?? undefined}
          style={labelStyle}
          data-required={showRequiredMark ? '' : undefined}
          data-colon={showColon && label !== '' ? '' : undefined}
        >
          {label}
        </label>
      ) : null}
      <div className="animal-form__control" style={controlStyle}>
        <div className="animal-form__control-input">{rendered}</div>
        {helpNode}
      </div>
    </div>
  );
}
