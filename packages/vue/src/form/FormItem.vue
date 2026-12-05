<script setup lang="ts">
import { resolveFieldValue, stringifyNamePath } from '@animal-island/core';
import { CloseIcon } from '@animal-island/vue-icons';
import {
  cloneVNode,
  computed,
  isVNode,
  ref,
  useSlots,
  watch,
  type CSSProperties,
  type FunctionalComponent,
  type VNodeChild,
} from 'vue';

import { nodeRenderer } from '../internal/render.js';
import { useFormContext } from './context.js';
import type { ColProps, FormField, FormItemProps, ValidateStatus } from './types.js';

defineOptions({ name: 'FormItem', inheritAttrs: false });

const props = withDefaults(defineProps<FormItemProps>(), {
  name: undefined,
  label: undefined,
  rules: () => [],
  required: false,
  dependencies: undefined,
  valuePropName: 'value',
  trigger: 'onChange',
  getValueFromEvent: resolveFieldValue,
  normalize: undefined,
  hidden: false,
  hasFeedback: false,
  validateStatus: undefined,
  help: undefined,
  noStyle: false,
  labelCol: undefined,
  wrapperCol: undefined,
  colon: undefined,
  requiredMark: undefined,
  layout: undefined,
  initialValue: undefined,
  className: undefined,
  style: undefined,
});

defineSlots<{ default?: (field: FormField) => VNodeChild }>();

const slots = useSlots();
const context = useFormContext();
const form = computed(() => context.value.form);

/** 24 列栅格：从 startCol 起，先偏移 offset 再占 span 列。 */
function gridStyle(col: ColProps | undefined, startCol = 1): CSSProperties {
  if (!col) return {};
  return { gridColumn: `${startCol + (col.offset ?? 0)} / span ${col.span ?? 24}` };
}

// ---- store 订阅 ----------------------------------------------------------

/** 版本号变化即重渲染；store 的方法引用在实例生命周期内稳定。 */
const version = ref(0);

watch(
  form,
  (store, _previous, onCleanup) => {
    version.value = store.getVersion();
    const unsubscribe = store.subscribe(() => {
      version.value = store.getVersion();
    });
    onCleanup(unsubscribe);
  },
  { immediate: true },
);

const fieldKey = computed(() =>
  props.name === undefined ? null : stringifyNamePath(props.name),
);

// ---- 字段注册 / 注销 -----------------------------------------------------

/**
 * 注册与 rules 更新分两个 watcher：父组件每次渲染新建的 rules 数组
 * 只触发更新，不触发注销重注册（与 React 实现的两个 effect 同义）。
 */
watch(
  () => [form.value, fieldKey.value] as const,
  ([store, key], _previous, onCleanup) => {
    if (key === null) return;
    store.registerField(props.name as NonNullable<FormItemProps['name']>, {
      rules: props.rules,
      dependencies: props.dependencies,
      initialValue: props.initialValue,
    });
    onCleanup(() => store.unregisterField(key));
  },
  { immediate: true },
);

watch(
  () => [form.value, fieldKey.value, props.rules, props.dependencies] as const,
  ([store, key]) => {
    if (key === null) return;
    store.registerField(props.name as NonNullable<FormItemProps['name']>, {
      rules: props.rules,
      dependencies: props.dependencies,
    });
  },
  { immediate: true },
);

// ---- 字段状态 ------------------------------------------------------------

const snapshot = computed(() => {
  // 先读版本号，让 computed 随 store 的 emit 失效。
  void version.value;
  const key = fieldKey.value;
  const name = props.name;
  if (key === null || name === undefined) {
    return {
      value: undefined as unknown,
      errors: undefined as string[] | undefined,
      validating: false,
      touched: false,
    };
  }
  const store = form.value;
  return {
    value: store.getFieldValue(name),
    errors: store.getFieldError(name),
    validating: store.isFieldValidating(name),
    touched: store.isFieldTouched(name),
  };
});

const status = computed<ValidateStatus>(
  () =>
    props.validateStatus ??
    (snapshot.value.validating ? 'validating' : snapshot.value.errors?.[0] ? 'error' : ''),
);

const helpId = computed(() =>
  fieldKey.value === null ? undefined : `${fieldKey.value}_help`,
);

const displayError = computed(() =>
  snapshot.value.touched && snapshot.value.errors?.[0] ? snapshot.value.errors[0] : undefined,
);

const shownHelp = computed(() => displayError.value ?? props.help);

const mergedRequiredMark = computed(() => props.requiredMark ?? context.value.requiredMark);

const isRequired = computed(
  () =>
    props.required ||
    props.rules.some(
      (rule) => typeof rule === 'object' && rule !== null && rule.required === true,
    ),
);

const showRequiredMark = computed(() => isRequired.value && mergedRequiredMark.value !== false);

const layout = computed<'horizontal' | 'vertical'>(() => {
  const next = props.layout ?? context.value.layout;
  return next === 'inline' ? 'vertical' : next;
});

const mergedLabelCol = computed(() => props.labelCol ?? context.value.labelCol);
const mergedWrapperCol = computed(() => props.wrapperCol ?? context.value.wrapperCol);
const showColon = computed(() => props.colon ?? context.value.colon);

const labelEnd = computed(
  () => (mergedLabelCol.value?.span ?? 0) + (mergedLabelCol.value?.offset ?? 0),
);

const labelStyle = computed<CSSProperties>(() => ({
  ...gridStyle(mergedLabelCol.value, 1),
  textAlign: context.value.labelAlign,
}));

const controlStyle = computed<CSSProperties>(() =>
  gridStyle(mergedWrapperCol.value, labelEnd.value + 1),
);

function handleChange(event: unknown): void {
  const name = props.name;
  if (name === undefined) return;
  const store = form.value;
  const raw = props.getValueFromEvent(event);
  const previous = store.getFieldValue(name);
  const next = props.normalize
    ? props.normalize(raw, previous, store.getFieldsValue(true))
    : raw;
  store.setFieldValue(name, next);
}

const field = computed<FormField | null>(() => {
  const key = fieldKey.value;
  const name = props.name;
  if (key === null || name === undefined) return null;
  return {
    id: key,
    name,
    value: snapshot.value.value,
    onChange: handleChange,
    status: status.value,
    disabled: context.value.disabled,
    size: context.value.size,
    'aria-errormessage': status.value === 'error' ? helpId.value : undefined,
  };
});

// ---- 子控件渲染 ----------------------------------------------------------

/**
 * 单元素插槽的自动注入。
 *
 * 主路径是字段对象（`<slot v-bind="field" />`）；若插槽只有一个元素且
 * 没有自行展开字段对象（触发器就是同一个 handleChange），则用
 * `cloneVNode` 把同样的 props 补上去。`cloneVNode` 会合并事件处理器，
 * 因此子控件原有的 trigger 回调先执行，写值再跟上，不需要手动串链。
 *
 * 多个根节点时只渲染、不注入（无法判断该把值给谁）。
 */
function renderChild(): VNodeChild {
  const slot = slots['default'];
  if (!slot) return null;

  const target = field.value;
  if (target === null) return slot();

  const raw = slot(target) as VNodeChild;
  const list: unknown[] = Array.isArray(raw) ? raw : [raw];

  if (list.length !== 1) return raw;

  const node = list[0];
  // 注释 / 文本 / Fragment 等非元素节点只渲染，不注入。
  if (!isVNode(node) || typeof node.type === 'symbol') return raw;

  const existing = (node.props ?? {}) as Record<string, unknown>;
  // 插槽已经把 field.onChange 接到任意事件上，说明使用方自己展开了字段对象，
  // 此时不再自动注入（否则会多挂一个同义监听，或把 value 当作普通 attr 传给组件）。
  if (Object.values(existing).some((value) => value === target.onChange)) return raw;

  return cloneVNode(node, injectedProps(target, existing, typeof node.type === 'string'));
}

function injectedProps(
  target: FormField,
  existing: Record<string, unknown>,
  native: boolean,
): Record<string, unknown> {
  const next: Record<string, unknown> = {
    [props.valuePropName]: target.value,
    [props.trigger]: target.onChange,
  };

  // 用户显式传的 id / disabled / size / status 一律不覆盖。
  if (existing['id'] === undefined) next['id'] = target.id;
  if (
    existing['aria-errormessage'] === undefined &&
    target['aria-errormessage'] !== undefined
  ) {
    next['aria-errormessage'] = target['aria-errormessage'];
  }
  if (context.value.disabled && existing['disabled'] === undefined) next['disabled'] = true;
  // size / status 是组件 prop，不是 HTML 属性：原生 <input> 的 size 只收数字，
  // 传 'middle' 会触发 DOM 警告，所以只注入给自定义组件。
  if (!native) {
    if (existing['size'] === undefined) next['size'] = context.value.size;
    if (existing['status'] === undefined && status.value === 'error') next['status'] = 'error';
  }

  return next;
}

/** 插槽内容作为函数式组件渲染：每次父级渲染重新求值，字段变化能反映出来。 */
const ChildNode = (() => renderChild()) as FunctionalComponent;
ChildNode.displayName = 'FormItemChild';

const LabelNode = nodeRenderer(() => props.label);
const HelpNode = nodeRenderer(() => shownHelp.value);

const itemClass = computed(() => [
  'animal-form__item',
  `animal-form__item--${layout.value}`,
  `animal-form__item--${context.value.size}`,
  props.className,
]);
</script>

<template>
  <template v-if="!hidden">
    <div
      v-if="!noStyle"
      :class="itemClass"
      :style="style"
      :data-field-name="fieldKey ?? undefined"
      :data-status="status || undefined"
    >
      <label
        v-if="label !== undefined"
        class="animal-form__label"
        :for="fieldKey ?? undefined"
        :style="labelStyle"
        :data-required="showRequiredMark ? '' : undefined"
        :data-colon="showColon && label !== '' ? '' : undefined"
      >
        <component :is="LabelNode" />
      </label>
      <div class="animal-form__control" :style="controlStyle">
        <div class="animal-form__control-input">
          <component :is="ChildNode" />
        </div>
        <div v-if="shownHelp !== undefined" :id="helpId" class="animal-form__help">
          <span v-if="hasFeedback && status === 'error'" class="animal-form__feedback">
            <CloseIcon :size="12" />
          </span>
          <component :is="HelpNode" />
        </div>
      </div>
    </div>

    <template v-else>
      <component :is="ChildNode" />
      <div v-if="shownHelp !== undefined" :id="helpId" class="animal-form__help">
        <span v-if="hasFeedback && status === 'error'" class="animal-form__feedback">
          <CloseIcon :size="12" />
        </span>
        <component :is="HelpNode" />
      </div>
    </template>
  </template>
</template>
