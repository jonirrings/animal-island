/**
 * Form 的字段状态机与校验器。
 *
 * 四框架必须逐字一致的是「值、错误、touched、校验中」这四项状态如何流动：
 * 什么时候写值、什么时候标 touched、校验失败的拒绝值长什么样、reset 回到哪个快照。
 * 这些都不碰框架，写四遍只会得到四种「差一个字段」的边界处理。
 *
 * 订阅模型只有一条：`subscribe` + 版本号。React 用 `useSyncExternalStore`
 * 直接吃版本号，Vue / Solid / Svelte 各自把版本号喂给自己的响应式原语。
 * 不按字段分发通知 —— 表单字段数量有限，区分粒度的收益小于四份实现的复杂度。
 */

// ============================================
// 字段名路径
// ============================================

/** 字段名路径 —— 点号分隔的字符串、数字下标，或它们的数组。 */
export type NamePath = string | number | Array<string | number>;

/** 内部统一转成字符串 key，便于用 Map 存储（`['user', 'name']` 与 `'user.name'` 等价）。 */
export function stringifyNamePath(name: NamePath): string {
  if (typeof name === 'string') return name;
  if (typeof name === 'number') return String(name);
  return name.map((part) => String(part)).join('.');
}

/**
 * 把嵌套对象展平成 dot-path，与 `stringifyNamePath` 配套。
 *
 * - 数组当叶子（不递归），`{ tags: ['a'] }` → `'tags'`
 * - `null` 当叶子
 * - 顶层 key 已经带点号的按字面写入，不再二次拆分
 */
export function flattenNameValues(
  values: Record<string, unknown>,
  prefix = '',
  out: Record<string, unknown> = {},
): Record<string, unknown> {
  for (const key of Object.keys(values)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    const value = values[key];
    if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
      flattenNameValues(value as Record<string, unknown>, fullKey, out);
    } else {
      out[fullKey] = value;
    }
  }
  return out;
}

// ============================================
// 校验规则
// ============================================

export type RuleType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'integer'
  | 'float'
  | 'array'
  | 'object'
  | 'email'
  | 'url'
  | 'date';

export interface RuleObject {
  /** 必填 */
  required?: boolean;
  /** 提示文本；缺省按规则类型取 messages 里的对应条目 */
  message?: string;
  /** 数值大小，或字符串 / 数组的长度下限 */
  min?: number;
  /** 数值大小，或字符串 / 数组的长度上限 */
  max?: number;
  /** 字符串 / 数组的精确长度 */
  len?: number;
  /** 正则，仅对字符串生效 */
  pattern?: RegExp;
  /** 全空白也算空（配合 required） */
  whitespace?: boolean;
  /** 值类型 */
  type?: RuleType;
  /** 自定义校验器；返回非空字符串表示失败 */
  validator?: (rule: RuleObject, value: unknown) => Promise<void | string> | void | string;
}

export type RuleRender = RuleObject | ((form: FormStore) => RuleObject);
export type Rules = RuleRender[];

/**
 * 校验失败时的默认文案。
 *
 * 不带默认值：中文文案的单一来源是 `@animal-island/messages`（由契约生成），
 * core 再存一份就等于有了第二个来源。四个框架都会把当前文案表传进来。
 */
export interface RuleMessages {
  required: string;
  typeMismatch: string;
  min: string;
  max: string;
  len: string;
  pattern: string;
}

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const URL_RE = /^(https?:\/\/)[^\s/$.?#].[^\s]*$/i;

/** 填 `{name}` 占位符；缺键时保留原样（与 Pagination 的 fillTemplate 同一语义）。 */
function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{([a-zA-Z][a-zA-Z0-9]*)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

function checkType(value: unknown, type: RuleType): boolean {
  switch (type) {
    case 'string':
      return typeof value === 'string';
    case 'number': {
      // 输入框拿到的字符串也按数字校验，`'5'` 是合法数字
      if (typeof value === 'number') return !Number.isNaN(value);
      if (typeof value === 'string') {
        return value.trim() !== '' && !Number.isNaN(Number(value));
      }
      return false;
    }
    case 'boolean':
      return typeof value === 'boolean';
    case 'integer': {
      if (typeof value === 'number') return Number.isInteger(value);
      if (typeof value === 'string') {
        if (value.trim() === '') return false;
        const n = Number(value);
        return !Number.isNaN(n) && Number.isInteger(n);
      }
      return false;
    }
    case 'float': {
      if (typeof value === 'number') return !Number.isInteger(value);
      if (typeof value === 'string') {
        const n = Number(value);
        return !Number.isNaN(n) && !Number.isInteger(n);
      }
      return false;
    }
    case 'array':
      return Array.isArray(value);
    case 'object':
      return (
        value !== null &&
        typeof value === 'object' &&
        !Array.isArray(value) &&
        !(value instanceof Date) &&
        !(value instanceof RegExp)
      );
    case 'email':
      return typeof value === 'string' && EMAIL_RE.test(value);
    case 'url':
      return typeof value === 'string' && URL_RE.test(value);
    case 'date':
      return value instanceof Date && !Number.isNaN(value.getTime());
    default:
      return true;
  }
}

/** 字符串数字按数值比较，避免 `'5'` 被当成「长度 1」而误判 min/max。 */
function toComparable(value: unknown, type?: RuleType): number | { length: number } {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && (type === 'number' || type === 'integer' || type === 'float')) {
    const n = Number(value);
    if (!Number.isNaN(n)) return n;
  }
  return value as { length: number };
}

function sizeOf(value: unknown, type?: RuleType): number | undefined {
  const comparable = toComparable(value, type);
  if (typeof comparable === 'number') return comparable;
  const length = (comparable as { length?: unknown })?.length;
  return typeof length === 'number' ? length : undefined;
}

function isEmpty(value: unknown, whitespace = false): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') {
    if (value === '') return true;
    if (whitespace && /^\s+$/.test(value)) return true;
    return false;
  }
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

/**
 * 执行单条规则：通过时 resolve，失败时 reject 一个带文案的 Error。
 *
 * 规则按固定顺序短路：required → type → min / max / len → pattern → validator。
 * 空值在 required 之后直接放行（除 required 外，其余规则不校验空值）。
 */
export async function runRule(
  rule: RuleObject,
  value: unknown,
  messages: RuleMessages,
): Promise<void> {
  const empty = isEmpty(value, rule.whitespace);

  if (rule.required) {
    if (empty) throw new Error(rule.message ?? messages.required);
  }

  if (empty) return;

  if (rule.type && !checkType(value, rule.type)) {
    throw new Error(rule.message ?? fill(messages.typeMismatch, { type: rule.type }));
  }

  if (typeof rule.min === 'number') {
    const size = sizeOf(value, rule.type);
    if (size !== undefined && size < rule.min) {
      throw new Error(rule.message ?? fill(messages.min, { min: rule.min }));
    }
  }

  if (typeof rule.max === 'number') {
    const size = sizeOf(value, rule.type);
    if (size !== undefined && size > rule.max) {
      throw new Error(rule.message ?? fill(messages.max, { max: rule.max }));
    }
  }

  if (typeof rule.len === 'number') {
    const size = sizeOf(value, rule.type);
    if (size !== undefined && size !== rule.len) {
      throw new Error(rule.message ?? fill(messages.len, { len: rule.len }));
    }
  }

  if (rule.pattern instanceof RegExp) {
    if (typeof value !== 'string' || !rule.pattern.test(value)) {
      throw new Error(rule.message ?? messages.pattern);
    }
  }

  if (typeof rule.validator === 'function') {
    const result = await rule.validator(rule, value);
    if (typeof result === 'string' && result.length > 0) throw new Error(result);
  }
}

/**
 * 从原生事件里取字段值。
 *
 * checkbox / radio 取 `checked`，其余取 `value`；自定义组件直接传值也认。
 * 四个框架共用这一份，避免某个框架的 Switch 传出一个事件对象、另一个传出布尔值。
 */
export function resolveFieldValue(event: unknown): unknown {
  if (event === null || event === undefined) return event;
  if (typeof event !== 'object') return event;

  const target = (event as { target?: { value?: unknown; checked?: unknown; type?: string } }).target;
  if (target && typeof target === 'object') {
    if (target.type === 'checkbox' || target.type === 'radio') {
      if ('checked' in target) return target.checked;
    }
    if ('value' in target && target.value !== undefined) return target.value;
  }

  if ('value' in (event as Record<string, unknown>)) {
    return (event as { value: unknown }).value;
  }

  return event;
}

// ============================================
// 字段元数据
// ============================================

export interface ValidateError {
  name: NamePath;
  errors: string[];
}

export interface ValidateInfo {
  values: Record<string, unknown>;
  errorFields: ValidateError[];
  outOfDate: boolean;
}

export interface FieldData {
  name: NamePath;
  value?: unknown;
  errors?: string[];
  touched?: boolean;
  validating?: boolean;
}

export interface ScrollOptions {
  behavior?: 'auto' | 'smooth';
  block?: 'start' | 'center' | 'end' | 'nearest';
  inline?: 'start' | 'center' | 'end' | 'nearest';
}

interface FieldMeta {
  key: string;
  rules: Rules;
  dependencies: string[];
}

export interface FormCallbacks {
  onFinish?: (values: Record<string, unknown>) => void;
  onFinishFailed?: (info: ValidateInfo) => void;
  onValuesChange?: (changed: Record<string, unknown>, all: Record<string, unknown>) => void;
  /** 校验文案；每次校验时取用，允许 Form 组件随 locale 更新 */
  messages?: RuleMessages;
}

export interface RegisterFieldOptions {
  rules?: Rules;
  /** 这些字段变化时清空本字段的错误 */
  dependencies?: NamePath[];
  /** 仅在字段首次注册时写入 store 与初始快照 */
  initialValue?: unknown;
}

export interface FormStore {
  // ---- 命令式 API（四框架同名同义） ----
  getFieldValue: (name: NamePath) => unknown;
  getFieldsValue: (nameList?: NamePath[] | true) => Record<string, unknown>;
  setFieldValue: (name: NamePath, value: unknown) => void;
  setFieldsValue: (values: Record<string, unknown>) => void;
  resetFields: (nameList?: NamePath[]) => void;
  validateFields: (nameList?: NamePath[]) => Promise<Record<string, unknown>>;
  submit: () => void;
  setFields: (fields: FieldData[]) => void;
  isFieldTouched: (name: NamePath) => boolean;
  isFieldValidating: (name: NamePath) => boolean;
  getFieldError: (name: NamePath) => string[] | undefined;
  scrollToField: (name: NamePath, options?: ScrollOptions) => void;

  // ---- 内部 API（FormItem 与 Form 用，跨包需要导出） ----
  registerField: (name: NamePath, options?: RegisterFieldOptions) => void;
  unregisterField: (name: NamePath) => void;
  /** 订阅任何状态变化；返回取消函数 */
  subscribe: (listener: () => void) => () => void;
  /** 版本号，每次状态变化自增；`useSyncExternalStore` 的 snapshot */
  getVersion: () => number;
  bindCallbacks: (callbacks: FormCallbacks) => void;
  /** 当前全部文案（未绑定时为 undefined，校验会退回规则自带的 message） */
  getMessages: () => RuleMessages | undefined;
}

export interface FormStoreOptions extends FormCallbacks {
  initialValues?: Record<string, unknown>;
}

/**
 * 创建表单实例。
 *
 * 返回的对象既是命令式 API（与上游 `FormInstance` 同名同义），
 * 也带 FormItem 需要的注册/订阅方法 —— 两者放在一起是为了避免
 * 四框架各自维护一份「实例 + 影子 store」的桥接代码。
 */
export function createFormStore(options: FormStoreOptions = {}): FormStore {
  const values = new Map<string, unknown>();
  const initialValues = new Map<string, unknown>();
  const errors = new Map<string, string[]>();
  const touched = new Set<string>();
  const validating = new Set<string>();
  const fields = new Map<string, FieldMeta>();

  const listeners = new Set<() => void>();
  let version = 0;
  let callbacks: FormCallbacks = {
    onFinish: options.onFinish,
    onFinishFailed: options.onFinishFailed,
    onValuesChange: options.onValuesChange,
    messages: options.messages,
  };

  const emit = (): void => {
    version += 1;
    for (const listener of listeners) {
      try {
        listener();
      } catch {
        // 单个订阅者抛错不影响其他字段
      }
    }
  };

  if (options.initialValues) {
    const flat = flattenNameValues(options.initialValues);
    for (const [key, value] of Object.entries(flat)) {
      values.set(key, value);
      initialValues.set(key, value);
    }
  }

  const getFieldValue = (name: NamePath): unknown => values.get(stringifyNamePath(name));

  const getFieldsValue = (nameList?: NamePath[] | true): Record<string, unknown> => {
    const result: Record<string, unknown> = {};
    if (nameList === true || !nameList) {
      for (const [key, value] of values) result[key] = value;
      return result;
    }
    for (const name of nameList) {
      const key = stringifyNamePath(name);
      if (values.has(key)) result[key] = values.get(key);
    }
    return result;
  };

  /** 值变化后清空依赖它的字段的错误（dependencies 的意义就在这一句）。 */
  const clearDependentErrors = (key: string): void => {
    for (const meta of fields.values()) {
      if (meta.dependencies.includes(key)) errors.delete(meta.key);
    }
  };

  const setFieldValue = (name: NamePath, value: unknown): void => {
    const key = stringifyNamePath(name);
    const previous = values.get(key);
    values.set(key, value);
    touched.add(key);
    clearDependentErrors(key);
    emit();
    if (previous !== value) {
      callbacks.onValuesChange?.({ [key]: value }, getFieldsValue(true));
    }
  };

  const setFieldsValue = (valuesToSet: Record<string, unknown>): void => {
    const flat = flattenNameValues(valuesToSet);
    for (const [key, value] of Object.entries(flat)) {
      values.set(key, value);
      // 首次出现的字段同步进初始快照，resetFields 才有地方回到
      if (!initialValues.has(key)) initialValues.set(key, value);
      clearDependentErrors(key);
    }
    emit();
  };

  const resetFields = (nameList?: NamePath[]): void => {
    const keys = nameList
      ? nameList.map((name) => stringifyNamePath(name))
      : Array.from(values.keys());
    for (const key of keys) {
      values.set(key, initialValues.get(key));
      errors.delete(key);
      touched.delete(key);
      validating.delete(key);
    }
    emit();
  };

  const isFieldTouched = (name: NamePath): boolean => touched.has(stringifyNamePath(name));

  const isFieldValidating = (name: NamePath): boolean =>
    validating.has(stringifyNamePath(name));

  const getFieldError = (name: NamePath): string[] | undefined =>
    errors.get(stringifyNamePath(name));

  const setFields = (data: FieldData[]): void => {
    for (const field of data) {
      const key = stringifyNamePath(field.name);
      if (field.value !== undefined) values.set(key, field.value);
      if (field.errors !== undefined) {
        if (field.errors.length === 0) errors.delete(key);
        else errors.set(key, field.errors);
      }
      if (field.touched) touched.add(key);
      if (field.validating) validating.add(key);
      else validating.delete(key);
    }
    emit();
  };

  const validateFields = async (
    nameList?: NamePath[],
  ): Promise<Record<string, unknown>> => {
    const messages = callbacks.messages;
    const targets: FieldMeta[] = [];
    for (const meta of fields.values()) {
      if (!nameList || nameList.some((name) => stringifyNamePath(name) === meta.key)) {
        targets.push(meta);
      }
    }

    for (const meta of targets) validating.add(meta.key);
    emit();

    const errorFields: ValidateError[] = [];

    await Promise.all(
      targets.map(async (meta) => {
        const value = values.get(meta.key);
        const collected: string[] = [];
        for (const render of meta.rules) {
          const rule: RuleObject = typeof render === 'function' ? render(store) : render;
          try {
            await runRule(rule, value, messages ?? EMPTY_MESSAGES);
          } catch (cause) {
            collected.push(cause instanceof Error ? cause.message : String(cause));
          }
        }
        if (collected.length > 0) {
          errors.set(meta.key, collected);
          touched.add(meta.key);
          errorFields.push({ name: meta.key, errors: collected });
        } else {
          errors.delete(meta.key);
        }
      }),
    );

    for (const meta of targets) validating.delete(meta.key);
    emit();

    if (errorFields.length > 0) {
      const failure = Object.assign(new Error('Validation failed'), {
        errorFields,
        values: getFieldsValue(true),
      });
      throw failure;
    }

    return getFieldsValue(true);
  };

  const submit = (): void => {
    validateFields().then(
      (allValues) => callbacks.onFinish?.(allValues),
      (cause: { errorFields?: ValidateError[]; values?: Record<string, unknown> }) => {
        if (cause?.errorFields) {
          callbacks.onFinishFailed?.({
            values: cause.values ?? {},
            errorFields: cause.errorFields,
            outOfDate: false,
          });
        }
      },
    );
  };

  const scrollToField = (name: NamePath, scrollOptions?: ScrollOptions): void => {
    if (typeof document === 'undefined') return;
    const key = stringifyNamePath(name);
    const element = document.querySelector(`[data-field-name="${key}"]`);
    element?.scrollIntoView({
      behavior: scrollOptions?.behavior ?? 'smooth',
      block: scrollOptions?.block ?? 'center',
      inline: scrollOptions?.inline,
    });
  };

  const registerField = (name: NamePath, fieldOptions: RegisterFieldOptions = {}): void => {
    const key = stringifyNamePath(name);
    const rules = fieldOptions.rules ?? [];
    const dependencies = (fieldOptions.dependencies ?? []).map((item) =>
      stringifyNamePath(item),
    );

    if (fields.has(key)) {
      const meta = fields.get(key);
      if (meta) {
        meta.rules = rules;
        meta.dependencies = dependencies;
      }
      return;
    }

    fields.set(key, { key, rules, dependencies });
    // initialValue 只在字段第一次注册且 store 里还没有这个 key 时写入。
    // 上游把这一步漏掉了，导致 prop 声明了却从不生效。
    if (!values.has(key) && fieldOptions.initialValue !== undefined) {
      values.set(key, fieldOptions.initialValue);
      initialValues.set(key, fieldOptions.initialValue);
    }
    emit();
  };

  const unregisterField = (name: NamePath): void => {
    if (fields.delete(stringifyNamePath(name))) emit();
  };

  const subscribe = (listener: () => void): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const bindCallbacks = (next: FormCallbacks): void => {
    callbacks = {
      onFinish: next.onFinish ?? callbacks.onFinish,
      onFinishFailed: next.onFinishFailed ?? callbacks.onFinishFailed,
      onValuesChange: next.onValuesChange ?? callbacks.onValuesChange,
      messages: next.messages ?? callbacks.messages,
    };
  };

  const store: FormStore = {
    getFieldValue,
    getFieldsValue,
    setFieldValue,
    setFieldsValue,
    resetFields,
    validateFields,
    submit,
    setFields,
    isFieldTouched,
    isFieldValidating,
    getFieldError,
    scrollToField,
    registerField,
    unregisterField,
    subscribe,
    getVersion: () => version,
    bindCallbacks,
    getMessages: () => callbacks.messages,
  };

  return store;
}

/**
 * 未绑定文案时的占位。只有「使用方直接调用 core、不经过组件」才会走到这里；
 * 正常路径上 Form 组件总会绑定 messages。
 */
const EMPTY_MESSAGES: RuleMessages = {
  required: 'Required',
  typeMismatch: 'Expected {type}',
  min: 'Must be at least {min}',
  max: 'Must be at most {max}',
  len: 'Length must be {len}',
  pattern: 'Invalid format',
};

export type FormInstance<T = Record<string, unknown>> = FormStore & {
  getFieldsValue: (nameList?: NamePath[] | true) => T;
};
