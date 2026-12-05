import {
  createFormStore,
  resolveFieldValue,
  stringifyNamePath,
  type FormInstance,
  type FormStore,
} from '@animal-island/core';
import { CloseIcon } from '@animal-island/solid-icons';
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  omit,
  onSettled,
  useContext,
} from 'solid-js';
import type { JSX } from '@solidjs/web';

import { useScopedMessages } from '../internal/environment.js';
import type {
  ColProps,
  FormField,
  FormItemProps,
  FormLabelAlign,
  FormLayout,
  FormProps,
  FormSize,
  RequiredMark,
  ValidateStatus,
} from './types.js';

/** Form 向下注入的上下文。FormItem 只从这里读，不直接感知 props。 */
export interface FormContextValue {
  form: FormStore;
  layout: FormLayout;
  labelAlign: FormLabelAlign;
  labelCol: ColProps | undefined;
  wrapperCol: ColProps | undefined;
  size: FormSize;
  disabled: boolean;
  colon: boolean;
  requiredMark: RequiredMark;
}

/**
 * Solid 2 的 Context 对象本身就是 Provider 组件（没有 `.Provider`），
 * 未提供时值为 `null`。
 */
export const FormContext = createContext<FormContextValue | null>(null);

/**
 * 创建表单实例。
 *
 * 返回元组与 React / 上游一致（`const [form] = useForm()`），实例本身来自
 * core，与框架无关。组件函数只执行一次，因此实例天然在生命周期内保持不变；
 * 回调由 `<Form>` 绑定。
 */
export function useForm(): [FormInstance] {
  return [createFormStore()];
}

/** 24 列栅格：从 startCol 起，先偏移 offset 再占 span 列。 */
function gridStyle(col: ColProps | undefined, startCol = 1): JSX.CSSProperties {
  if (!col) return {};
  return {
    'grid-column': `${startCol + (col.offset ?? 0)} / span ${col.span ?? 24}`,
  };
}

/**
 * Form —— L2（tools/contracts/contracts/form.ts）。
 *
 * 字段状态机、校验与命令式方法都在 `@animal-island/core`；这里只做三件事：
 * 把 props 绑到实例上、向下提供布局上下文、接管原生 submit / reset。
 *
 * 回调不进 effect 的依赖对象以外的状态：实例只创建一次，回调通过 effect
 * 同步最新引用，父组件重渲染不会清掉用户已输入的值。
 */
export function Form(props: FormProps): JSX.Element {
  const rest = omit(
    props,
    'form',
    'initialValues',
    'layout',
    'labelAlign',
    'labelCol',
    'wrapperCol',
    'size',
    'disabled',
    'colon',
    'requiredMark',
    'onFinish',
    'onFinishFailed',
    'onValuesChange',
    'onReset',
    'messages',
    'className',
    'class',
    'children',
    'style',
  );

  const [defaultForm] = useForm();
  const form = () => props.form ?? defaultForm;
  const text = useScopedMessages('form', () => props.messages);

  // 每次 effect 重跑时把最新的回调与文案同步给实例。实例不重建。
  createEffect(
    () => ({
      onFinish: props.onFinish,
      onFinishFailed: props.onFinishFailed,
      onValuesChange: props.onValuesChange,
      messages: text(),
    }),
    (callbacks) => {
      form().bindCallbacks(callbacks);
    },
  );

  // initialValues 只在「内容」真正变化时写入。父组件因其它状态重渲染时
  // 常会传一个同内容的新对象；直接同步会把用户已经输入的值清空。
  let lastInitialKey: string | undefined;
  createEffect(
    () => props.initialValues,
    (initialValues) => {
      if (!initialValues) return;
      const key = JSON.stringify(initialValues);
      if (key === lastInitialKey) return;
      lastInitialKey = key;
      form().setFieldsValue(initialValues);
    },
  );

  const layout = (): FormLayout => props.layout ?? 'horizontal';
  const size = (): FormSize => props.size ?? 'middle';
  const disabled = (): boolean => props.disabled ?? false;
  const colon = (): boolean => props.colon ?? true;
  const requiredMark = (): RequiredMark => props.requiredMark ?? false;
  const labelAlign = (): FormLabelAlign =>
    props.labelAlign ?? (layout() === 'horizontal' ? 'right' : 'left');

  // 用 getter 保持响应性：FormItem 在 memo / JSX 里读这些属性时会跟随 props 变化。
  const context: FormContextValue = {
    get form() {
      return form();
    },
    get layout() {
      return layout();
    },
    get labelAlign() {
      return labelAlign();
    },
    get labelCol() {
      return props.labelCol;
    },
    get wrapperCol() {
      return props.wrapperCol;
    },
    get size() {
      return size();
    },
    get disabled() {
      return disabled();
    },
    get colon() {
      return colon();
    },
    get requiredMark() {
      return requiredMark();
    },
  };

  const handleSubmit = (event: Event): void => {
    event.preventDefault();
    form().submit();
  };

  const handleReset = (event: Event): void => {
    // 阻止原生 reset 直接清空 DOM：字段值由 store 驱动，
    // 原生清空会与 store 里 restore 出来的初始值打架。
    event.preventDefault();
    form().resetFields();
    props.onReset?.(event);
  };

  return (
    <FormContext value={context}>
      <form
        {...rest}
        class={[
          'animal-form',
          `animal-form--${layout()}`,
          `animal-form--${size()}`,
          props.className,
          props.class,
        ]}
        style={props.style}
        data-disabled={disabled() ? '' : undefined}
        onSubmit={handleSubmit}
        onReset={handleReset}
      >
        {props.children}
      </form>
    </FormContext>
  );
}

/**
 * FormItem —— L2（tools/contracts/contracts/form.ts）。
 *
 * core 的 store 只在 `subscribe` 上暴露一个版本号。这里订阅版本号并写入本地
 * signal，渲染时读一次 `version()` 建立依赖，再用 store 方法读最新值。
 * 字段注册与 rules 更新拆成两个 effect，避免 props.rules 每次新建数组时
 * 反复注销 / 重注册字段。
 */
export function FormItem(props: FormItemProps): JSX.Element | null {
  const context = useContext(FormContext);
  if (!context) {
    throw new Error('FormItem 必须放在 <Form> 内使用');
  }

  const form = (): FormStore => context.form;

  const [version, setVersion] = createSignal(0, { ownedWrite: true });
  const readVersion = (): number => version();

  // Store 的通知可能发生在 effect 的 apply 阶段，因此允许在 owned scope 写 version。
  onSettled(() => {
    const stop = form().subscribe(() => setVersion((value) => value + 1));
    // 订阅建立前 store 可能已经变化（例如 Form 的 initialValues 在 effect 里写入），
    // 主动读一次版本，保证首帧之后所有字段都拿到最新值。
    setVersion((value) => value + 1);
    return stop;
  });

  const fieldKey = createMemo(() =>
    props.name === undefined ? null : stringifyNamePath(props.name),
  );

  // 字段身份变化时注册 / 注销；rules 与 dependencies 的更新交给下一个 effect。
  createEffect(
    () => fieldKey(),
    (key) => {
      if (key === null) return;
      const name = props.name;
      if (name === undefined) return;
      form().registerField(name, {
        rules: props.rules ?? [],
        dependencies: props.dependencies,
        initialValue: props.initialValue,
      });
      return () => form().unregisterField(key);
    },
  );

  createEffect(
    () => [props.name, props.rules, props.dependencies] as const,
    ([name, rules, dependencies]) => {
      if (name === undefined) return;
      form().registerField(name, { rules: rules ?? [], dependencies });
    },
  );

  const value = createMemo(() => {
    readVersion();
    const name = props.name;
    return name === undefined ? undefined : form().getFieldValue(name);
  });

  const errors = createMemo(() => {
    readVersion();
    const name = props.name;
    return name === undefined ? undefined : form().getFieldError(name);
  });

  const validating = createMemo(() => {
    readVersion();
    const name = props.name;
    return name === undefined ? false : form().isFieldValidating(name);
  });

  const touched = createMemo(() => {
    readVersion();
    const name = props.name;
    return name === undefined ? false : form().isFieldTouched(name);
  });

  const status = createMemo<ValidateStatus>(() => {
    const explicit = props.validateStatus;
    if (explicit !== undefined) return explicit;
    if (validating()) return 'validating';
    return errors()?.[0] ? 'error' : '';
  });

  const itemLayout = createMemo<'horizontal' | 'vertical'>(() => {
    const layout = props.layout ?? context.layout;
    return layout === 'inline' ? 'vertical' : layout;
  });

  const mergedRequiredMark = (): RequiredMark =>
    props.requiredMark ?? context.requiredMark;
  const isRequired = createMemo(
    () =>
      props.required === true ||
      (props.rules ?? []).some((rule) => typeof rule === 'object' && rule.required === true),
  );
  const showRequiredMark = (): boolean =>
    isRequired() && mergedRequiredMark() !== false;

  const mergedLabelCol = (): ColProps | undefined =>
    props.labelCol ?? context.labelCol;
  const mergedWrapperCol = (): ColProps | undefined =>
    props.wrapperCol ?? context.wrapperCol;
  const labelEnd = (): number =>
    (mergedLabelCol()?.span ?? 0) + (mergedLabelCol()?.offset ?? 0);

  const labelStyle = (): JSX.CSSProperties => ({
    ...gridStyle(mergedLabelCol(), 1),
    'text-align': context.labelAlign,
  });
  const controlStyle = (): JSX.CSSProperties =>
    gridStyle(mergedWrapperCol(), labelEnd() + 1);
  const showColon = (): boolean => props.colon ?? context.colon;

  const helpId = (): string | undefined => {
    const key = fieldKey();
    return key === null ? undefined : `${key}_help`;
  };

  const shownHelp = (): JSX.Element | undefined => {
    const displayError = touched() && errors()?.[0] ? errors()![0] : undefined;
    return displayError ?? props.help;
  };

  const handleChange = (event: unknown): void => {
    const name = props.name;
    if (name === undefined) return;
    const getValue = props.getValueFromEvent ?? resolveFieldValue;
    const raw = getValue(event);
    const previous = form().getFieldValue(name);
    const normalize = props.normalize;
    const next = normalize
      ? normalize(raw, previous, form().getFieldsValue(true))
      : raw;
    form().setFieldValue(name, next);
  };

  const buildField = (): FormField | null => {
    const key = fieldKey();
    const name = props.name;
    if (key === null || name === undefined) return null;
    return {
      id: key,
      name,
      value: value(),
      onChange: handleChange,
      status: status(),
      disabled: context.disabled,
      size: context.size,
      'aria-errormessage': status() === 'error' ? helpId() : undefined,
    };
  };

  const renderChild = (): JSX.Element => {
    const children = props.children;
    if (typeof children === 'function') {
      const field = buildField();
      return field ? children(field) : null;
    }
    return children;
  };

  const helpNode = (): JSX.Element => {
    const content = shownHelp();
    if (content === undefined) return null;
    return (
      <div id={helpId()} class="animal-form__help">
        {props.hasFeedback === true && status() === 'error' ? (
          <span class="animal-form__feedback">
            <CloseIcon size={12} />
          </span>
        ) : null}
        {content}
      </div>
    );
  };

  if (props.hidden) return null;

  if (props.noStyle) {
    return (
      <>
        {renderChild()}
        {helpNode()}
      </>
    );
  }

  return (
    <div
      class={[
        'animal-form__item',
        `animal-form__item--${itemLayout()}`,
        `animal-form__item--${context.size}`,
        props.className,
        props.class,
      ]}
      style={props.style}
      data-field-name={fieldKey() ?? undefined}
      data-status={status() || undefined}
    >
      {props.label !== undefined ? (
        <label
          class="animal-form__label"
          for={fieldKey() ?? undefined}
          style={labelStyle()}
          data-required={showRequiredMark() ? '' : undefined}
          data-colon={showColon() && props.label !== '' ? '' : undefined}
        >
          {props.label}
        </label>
      ) : null}
      <div class="animal-form__control" style={controlStyle()}>
        <div class="animal-form__control-input">{renderChild()}</div>
        {helpNode()}
      </div>
    </div>
  );
}
