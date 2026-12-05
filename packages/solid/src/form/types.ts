import type { DeepPartial, Messages } from '@animal-island/messages';
import type { JSX } from '@solidjs/web';

import type {
  FieldData,
  FormInstance,
  NamePath,
  RuleObject,
  Rules,
  RuleType,
  ScrollOptions,
  ValidateError,
  ValidateInfo,
} from '@animal-island/core';

export type {
  FieldData,
  FormInstance,
  NamePath,
  RuleObject,
  Rules,
  RuleType,
  ScrollOptions,
  ValidateError,
  ValidateInfo,
};

/** 栅格占用：span 是列数，offset 是左移列数（24 列制）。 */
export interface ColProps {
  span?: number;
  offset?: number;
}

export type FormLayout = 'horizontal' | 'vertical' | 'inline';
export type FormLabelAlign = 'left' | 'right';
export type FormSize = 'small' | 'middle' | 'large';
/** `optional` 与 `true` 等价，见契约的 decision。 */
export type RequiredMark = boolean | 'optional';
export type ValidateStatus = 'success' | 'warning' | 'error' | 'validating' | '';

/**
 * 注入给子控件的字段上下文。
 *
 * 四个框架逐字一致；Solid 的 children 是已求值的元素，无法像 React 那样把
 * 这些 props 回填进去，因此 Solid 只支持函数式 children 显式展开。
 */
export interface FormField {
  /** 字段的字符串 key，同时作为控件的 id 与 label 的 for */
  id: string;
  name: NamePath;
  value: unknown;
  /** 接收原生事件或直接的值 */
  onChange: (event: unknown) => void;
  status: ValidateStatus;
  disabled: boolean;
  size: FormSize;
  /** 错误时指向 help 节点的 id */
  'aria-errormessage': string | undefined;
}

export interface FormProps
  extends Omit<
    JSX.FormHTMLAttributes<HTMLFormElement>,
    'form' | 'onSubmit' | 'onReset' | 'children' | 'class'
  > {
  /** 受控的 form 实例；不传时组件自己创建一个 */
  form?: FormInstance;
  /** 初始值，支持嵌套对象 */
  initialValues?: Record<string, unknown>;
  /** 布局方向 */
  layout?: FormLayout;
  /** 标签对齐；缺省 horizontal 为 right，其余 left */
  labelAlign?: FormLabelAlign;
  /** 标签占用的栅格 */
  labelCol?: ColProps;
  /** 控件占用的栅格 */
  wrapperCol?: ColProps;
  /** 控件尺寸，透传给子控件 */
  size?: FormSize;
  /** 全局禁用 */
  disabled?: boolean;
  /** 标签后是否显示冒号 */
  colon?: boolean;
  /** 必填星号策略 */
  requiredMark?: RequiredMark;
  /** 校验通过 */
  onFinish?: (values: Record<string, unknown>) => void;
  /** 校验失败 */
  onFinishFailed?: (info: ValidateInfo) => void;
  /** 任一字段值变化 */
  onValuesChange?: (changed: Record<string, unknown>, all: Record<string, unknown>) => void;
  /** 重置后触发 */
  onReset?: (event: Event) => void;
  /** 文案覆盖（§6.6 三层合并的第一层） */
  messages?: DeepPartial<Messages['form']>;
  /** 使用方类名；与 `class` 等价，两者都会追加在 root 类名之后 */
  className?: string;
  /** 使用方类名（Solid 习惯写法） */
  class?: string;
  children?: JSX.Element;
}

export interface FormItemProps {
  /** 字段名；不传时仅作展示，不参与校验与取值 */
  name?: NamePath;
  /** 标签文本 */
  label?: JSX.Element;
  /** 校验规则 */
  rules?: Rules;
  /** 是否必填（只影响星号，校验仍以 rules.required 为准） */
  required?: boolean;
  /** 这些字段变化时清空本字段的错误 */
  dependencies?: NamePath[];
  /**
   * 子控件接收值的 prop 名。
   *
   * 保留字段以对齐 React 的类型；Solid 无法回填已求值元素的 props，
   * 自动注入不生效（见契约的 decision）。
   */
  valuePropName?: string;
  /**
   * 子控件触发变化的 prop 名。
   *
   * 保留字段以对齐 React 的类型；Solid 只支持函数式 children，自动注入不生效。
   */
  trigger?: string;
  /** 从事件对象取值；缺省按 checkbox/radio 取 checked、其余取 value */
  getValueFromEvent?: (event: unknown) => unknown;
  /** 写值前的标准化 */
  normalize?: (
    value: unknown,
    previous: unknown,
    allValues: Record<string, unknown>,
  ) => unknown;
  /** 不渲染也不注册 */
  hidden?: boolean;
  /** 错误时在文案前显示图标 */
  hasFeedback?: boolean;
  /** 手动指定校验状态，覆盖推断 */
  validateStatus?: ValidateStatus;
  /** 帮助文本；有未处理的错误时显示错误 */
  help?: JSX.Element;
  /** 只渲染子控件与帮助文本，不渲染 item 外壳 */
  noStyle?: boolean;
  /** 覆盖父级的栅格 / 冒号 / 星号 / 布局 */
  labelCol?: ColProps;
  wrapperCol?: ColProps;
  colon?: boolean;
  requiredMark?: RequiredMark;
  layout?: 'horizontal' | 'vertical';
  /** 字段初始值，只在首次注册时生效 */
  initialValue?: unknown;
  /** 使用方类名；与 `class` 等价 */
  className?: string;
  /** 使用方类名（Solid 习惯写法） */
  class?: string;
  style?: JSX.CSSProperties;
  /**
   * 子控件，或接收字段上下文的函数。
   *
   * Solid 只支持函数式写法；直接传元素时原样渲染，不注入任何 props。
   */
  children?: JSX.Element | ((field: FormField) => JSX.Element);
}
