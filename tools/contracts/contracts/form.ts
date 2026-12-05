import { defineContract } from '../src/define.mjs';

/**
 * Form —— L2，表单容器 + 字段项。
 *
 * 存量：React `animal-island-ui/src/components/Form`（Form 193 + FormItem 266 +
 * useForm 375 + validators 145 行）、Vue 同名目录（规模相当，另带 FormProvider）。
 *
 * 复杂度全在「字段上下文」这一层：值、错误、touched、校验中这四项状态要在
 * 四个框架里以同一语义流动，而框架的注入方式互不相同（cloneElement / cloneVNode /
 * 函数式 children / snippet）。因此 store 与校验器全部放 `@animal-island/core`，
 * 四框架只负责订阅与渲染；子节点统一走「字段对象」注入。
 *
 * 本轮范围：布局（horizontal / vertical / inline）、labelCol / wrapperCol、
 * 校验规则（required / type / min / max / len / pattern / whitespace / validator）、
 * 命令式实例的全部方法、提交与重置、hidden / noStyle / hasFeedback / help。
 * **不实现** `requiredMark: 'optional'` 的「可选」文案（与上游一致，见 decision）。
 */
export const form = defineContract({
  name: 'form',
  level: 'L2',

  parts: {
    root: 'animal-form',
    item: 'animal-form__item',
    label: 'animal-form__label',
    control: 'animal-form__control',
    controlInput: 'animal-form__control-input',
    help: 'animal-form__help',
    feedback: 'animal-form__feedback',
  },

  state: {
    error: ['data-status=error'],
    warning: ['data-status=warning'],
    success: ['data-status=success'],
    validating: ['data-status=validating'],
    required: ['data-required'],
    colon: ['data-colon'],
    disabled: ['data-disabled'],
  },

  props: {
    form: 'FormInstance?',
    initialValues: 'Record<string, unknown>?',
    layout: "'horizontal' | 'vertical' | 'inline' = 'horizontal'",
    labelAlign: "'left' | 'right'",
    labelCol: 'ColProps?',
    wrapperCol: 'ColProps?',
    size: "'small' | 'middle' | 'large' = 'middle'",
    disabled: 'boolean = false',
    colon: 'boolean = true',
    requiredMark: "boolean | 'optional' = false",
    onFinish: 'callback?',
    onFinishFailed: 'callback?',
    onValuesChange: 'callback?',
    onReset: 'callback?',
    messages: 'DeepPartial<Messages.form>?',
    className: 'string?',
    style: 'style?',
  },
  propDocs: {
    form: '受控的 form 实例（useForm() 产出）；不传时组件自己创建一个',
    initialValues: '初始值，支持点号嵌套对象；内容真正变化时才会同步给字段',
    layout: '布局方向：horizontal 走 24 列栅格，vertical 标签在上，inline 横向排列',
    labelAlign: '标签对齐；horizontal 缺省 right，其余缺省 left',
    labelCol: '标签占用的栅格（span / offset）',
    wrapperCol: '控件占用的栅格（span / offset）',
    size: '控件尺寸，透传给子控件',
    disabled: '禁用整张表单，透传给子控件',
    colon: '标签后是否显示冒号',
    requiredMark: 'false 隐藏必填星号；true 显示；optional 与 true 等价（见 decision）',
    onFinish: '校验通过时触发，参数是全部字段值',
    onFinishFailed: '校验失败时触发，参数含 values 与 errorFields',
    onValuesChange: '任一字段值变化时触发，参数是变化值与全部值',
    onReset: '重置后触发',
    messages: '文案覆盖（§6.6 三层合并的第一层）',
    className: '使用方类名，追加在 root 类名之后',
    style: '内联样式，作用在 root',
  },

  messages: {
    required: '此项为必填',
    typeMismatch: '类型应为 {type}',
    min: '不能少于 {min}',
    max: '不能多于 {max}',
    len: '长度必须为 {len}',
    pattern: '格式不正确',
  },

  keyboard: [
    '标签通过 for/id 关联控件：点击标签聚焦对应控件',
    '错误文案通过 aria-errormessage 关联控件，校验失败不主动移动焦点',
    '原生 submit 按钮触发提交：单行输入框内 Enter 提交，textarea 内 Enter 换行',
    '必填星号与冒号是 CSS 伪元素，不进入无障碍树',
  ],

  structure: {
    root: ['item'],
    item: ['label', 'control'],
    control: ['controlInput', 'help'],
    order:
      'root（form）> item* > label? + control（control-input（子控件）+ help?）；' +
      'noStyle 时只渲染子控件与 help，不渲染 item 外壳；hidden 时什么都不渲染',
    wrapper:
      'item 带 `data-field-name`（命令式 scrollToField 的唯一选择器）与 `data-status`；' +
      'label 带 `data-required` / `data-colon`；item 还带 `--<layout>` 与 `--<size>` 静态修饰符' +
      '（可覆盖父级）。horizontal 下 label 与 control 的 `grid-column` 由 labelCol / wrapperCol ' +
      '内联决定，四框架写入同一个值。',
  },

  decision: [
    {
      topic: '复合组件写法',
      verdict: 'Four 导出 `Form` 与 `FormItem` 两个平级组件，不提供 `Form.Item`（**breaking**）',
      reason:
        'Vue 与 Svelte 没有点号子组件的语法，复合写法只能靠运行时挂属性，' +
        '类型与文档都会在非 React 框架里失真。本仓 Skeleton 家族（SkeletonAvatar 等）' +
        '已是平级导出，Form 沿用同一约定。',
      breaking: true,
    },
    {
      topic: 'useForm 的返回形状',
      verdict: 'React / Solid 返回 `[form]` 元组；Vue / Svelte 直接返回实例',
      reason:
        'D1 规定命名以 React 为准，所以方法名与元组写法保留；但 Vue 的组合式 API 与 ' +
        'Svelte 的 rune 都不存在「解构 hook 返回值」这一惯例，强行返回元组只会让两处调用方' +
        '多写一次下标。语义（同一批方法、同一套校验时机）四框架完全一致，' +
        '差异只在语法糖层面。',
      breaking: false,
    },
    {
      topic: '子控件的字段上下文注入',
      verdict:
        '统一提供「字段对象」子节点；React / Vue 额外支持直接传元素并自动注入 value 与 onChange',
      reason:
        'Solid 的 children 是已求值的元素、Svelte 的 snippet 不透明，两者在技术上无法' +
        '回填 props。若只在 React / Vue 提供自动注入，同一段示例就无法在四框架间复用；' +
        '因此字段对象是主路径，自动注入是两个能做的框架上的便利。' +
        '字段对象包含 id / value / onChange / status / disabled / size / aria-errormessage，' +
        '四个框架逐字一致。',
      breaking: false,
    },
    {
      topic: 'size / status 的自动注入范围',
      verdict: '只注入给自定义组件，不注入原生标签',
      reason:
        '`size` 与 `status` 是本库组件的 props。注入到原生 `<input>` 上会渲染成' +
        '`size="middle"` / `status="error"` 这样的无效 attribute（HTML 的 size 只接受数字），' +
        '浏览器会对前者报警告。`id` / `disabled` / `aria-errormessage` 仍是合法 HTML 属性，' +
        '照常注入。React / Vue 的自动注入都按这一条判断（`typeof type === \'string\'`），' +
        'Solid / Svelte 没有自动注入，不受影响。',
      breaking: false,
    },
    {
      topic: '字段对象接到各框架控件上的写法',
      verdict:
        'React / Solid / Svelte 的 Input 用 value + onChange；Vue 的 Input 用 modelValue + update:modelValue',
      reason:
        'Vue 的 Input 受控值走 `defineModel()`（`v-model`），传 `value` 只会成为根元素上的' +
        ' attr，不驱动显示值。字段对象本身仍是跨框架一致的（`field.value` / `field.onChange`），' +
        '差异只在「把它摊到控件上」这一行：Vue 写 `:model-value="field.value"` 配' +
        ' `@update:model-value="field.onChange"`。文档示例与 usage 按各自框架给出这一行，' +
        '不为了字面一致去改 Input 的受控 props（那会与 Vue 的 v-model 惯例冲突）。',
      breaking: false,
    },
    {
      topic: '状态表达',
      verdict:
        'item 的 `data-status=error|warning|success|validating`；label 的 `data-required` / `data-colon`；`data-disabled`（**breaking**）',
      reason:
        '§5.3：状态一律 data-*。存量的 `has-error` / `is-validating` / `label-required` 是' +
        '第二套类名，且顺序敏感。布局与尺寸仍是静态修饰符（`--horizontal` / `--small`）。',
      breaking: true,
    },
    {
      topic: '类名',
      verdict:
        'CSS Modules 的 `island-form` / `island-form-item` 改为 `animal-form` / `animal-form__item`（**breaking**）',
      reason:
        '§5.2：块名 + BEM。存量把 item 当独立块（`island-form-item`），' +
        '但它在语义上是 form 的组成部件，改成 `__item` 后与 Upload 的 item 同一写法。',
      breaking: true,
    },
    {
      topic: '校验文案的来源',
      verdict: '六条默认文案进 messages（**breaking**）',
      reason:
        '§6.6：组件内不出现硬编码 UI 文案。存量的「此项为必填」「类型应为 x」等六条' +
        '直接写在 validators 里，使用方既改不了也翻不了。带参数的文案用 `{type}` 这类占位符，' +
        '由 core 的 fillTemplate 填充（与 Pagination 同一实现）。',
      breaking: true,
    },
    {
      topic: 'initialValue 是否生效',
      verdict: '生效：注册字段时写入 store 与 initialStore（**修复上游 bug**）',
      reason:
        '存量 FormItem 把 `initialValue` 声明进 props，但注册时固定传 `undefined`，' +
        '这一项实际从未生效。既然它出现在公共类型里，按声明实现比留一个静默失效的' +
        ' prop 更合适；resetFields 也随之能回到 initialValue。',
      breaking: false,
    },
    {
      topic: 'requiredMark 的 optional',
      verdict: "`'optional'` 与 `true` 等价，不额外渲染「可选」字样",
      reason:
        '存量只判断 `!== false`，`optional` 从未有自己的渲染分支。本轮不发明新文案，' +
        '避免为一个没有设计稿的状态提前冻结 messages 键（§6.6 的键一经发布不可改）。',
      breaking: false,
    },
    {
      topic: '校验范围',
      verdict: '只校验已注册字段；`hidden` 的 FormItem 仍注册并参与校验',
      reason:
        '与存量一致：`hidden` 只影响渲染，字段的值照常提交、rules 照常执行（典型用途是' +
        '「隐藏但必须带上的提单号」）。真正「按需显示」的字段应当条件渲染，' +
        '不渲染就不会注册，也就不参与校验。',
      breaking: false,
    },
    {
      topic: 'scrollToField 的落点',
      verdict: '查 `[data-field-name="<key>"]` 并 scrollIntoView；找不到就静默返回',
      reason:
        '存量如此。`data-field-name` 因此是公共契约的一部分（写进 structure.wrapper），' +
        '四个框架都必须输出同一个值。core 里做 `typeof document` 保护，SSR 不报错。',
      breaking: false,
    },
    {
      topic: '无 name 的 FormItem',
      verdict: '子节点照常渲染，字段上下文是一份空值（id 为空串、value 为 undefined）',
      reason:
        '「不带 name 的 FormItem」是契约允许的用法 —— 放提交按钮、放一行说明都靠它。' +
        'Svelte 的 snippet 不透明：只要声明了 children，它就是一份带参数的 snippet，' +
        '没法像 React 那样「有 field 就注入、没有就把普通元素原样渲染」。早先的实现直接' +
        '在无 field 时跳过渲染，表现为表单底部只剩一个空的 control-input、按钮消失。' +
        '现在给一份空字段兜底：子节点正常渲染，误用 field.value 也不崩。' +
        'React / Vue / Solid 无此问题，它们本来就渲染普通子节点。',
      breaking: false,
    },
    {
      topic: 'dependencies 的语义',
      verdict: '列出的字段值变化时，清空本字段的错误与 touched',
      reason:
        '存量把 `dependencies` 写进了类型里却没有实现。常见用法是「确认密码」随密码变化重置，' +
        '如果保留旧错误，用户改完密码会看到一条已经不成立的报错。只清错误、不主动重新校验：' +
        '依赖项的 rules 可能依赖异步 IO，隐式重校验会让提交时机变得不可预测。',
      breaking: false,
    },
    {
      topic: '校验失败的拒绝值',
      verdict: 'reject 一个带 `errorFields` 与 `values` 的 Error',
      reason:
        '存量如此，且 Form 的 submit 依赖这两个字段区分「校验失败」与「校验器抛异常」。' +
        '改成返回结果对象会让 `await form.validateFields()` 的两种失败无法区分。',
      breaking: false,
    },
  ],
});
