/**
 * Form 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Form 页面：登录表单的校验、三种布局、
 * useForm 的命令式 API、onValuesChange 实时同步，以及多种校验规则。
 * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
 *
 * 主路径是字段对象：`#default="field"` 把 field 交给控件，值的读写都走 `field.onChange`。
 */

import {
  Button,
  Checkbox,
  Form,
  FormItem,
  Input,
  Radio,
  useForm,
  type CheckboxOption,
  type FormField,
  type RadioOption,
} from '@animal-island/vue';
import { defineComponent, h, ref, type VNode } from 'vue';
import { lbl } from './shared';

const HOBBIES: CheckboxOption[] = [
  { label: '钓鱼', value: 'fish' },
  { label: '砍树', value: 'wood' },
  { label: '挖矿', value: 'mine' },
];

const WHO: RadioOption[] = [
  { label: '猫', value: 'cat' },
  { label: '狗', value: 'dog' },
  { label: '兔子', value: 'rabbit' },
];

const LIKE: CheckboxOption[] = [
  { label: 'A', value: 'a' },
  { label: 'B', value: 'b' },
  { label: 'C', value: 'c' },
];

/**
 * 表单示例的容器：`Frame(Form, props, slots)` 等价于在 Form 外面包一层 div。
 *
 * Input 的底色是 #fffbe7、页面底色是 #f8f8f0，两者都浅；没有边框时输入框的
 * 边界看不出来。原版 demo 用 Card 包住表单，这里复用文档站已有的容器类。
 */
const Frame = (
  component: Parameters<typeof h>[0],
  props?: Parameters<typeof h>[1],
  children?: Parameters<typeof h>[2],
) => h('div', { class: 'docs-demo__surface docs-demo__surface--form' }, [h(component, props, children)]);

const formStyle = { maxWidth: '320px' } as const;
const note = (text: string): VNode => h('p', { class: 'docs-preview__note' }, text);

/** 受控输入 + 错误状态：只包住示例里重复的那几行。 */
const textField = (field: FormField, type = 'text'): VNode =>
  h(Input, {
    id: field.id,
    type,
    // Vue 的 Input 受控值走 modelValue（v-model），不是 value
    modelValue: String(field.value ?? ''),
    'onUpdate:modelValue': (value: string | undefined) => field.onChange(value),
    'aria-errormessage': field['aria-errormessage'],
    // 只在错误时传 status：显式传 undefined 会撞上 h() 的重载约束
    ...(field.status === 'error' ? { status: 'error' as const } : {}),
  });

export default defineComponent({
  name: 'FormExample',
  setup() {
    const loginResult = ref('');
    const layoutResult = ref('');
    const instanceResult = ref('');
    const liveValues = ref<Record<string, unknown>>({});
    const ruleResult = ref('');
    const form = useForm();

    return (): (VNode | null)[] => [
      lbl('基础用法 — 登录表单：required / min、max / 自定义 validator'),
      Frame(
        Form,
        {
          layout: 'vertical',
          requiredMark: true,
          style: formStyle,
          initialValues: { username: '', password: '' },
          onFinish: (values: Record<string, unknown>) => {
            loginResult.value = JSON.stringify(values);
          },
        },
        {
          default: () => [
            h(
              FormItem,
              {
                label: '用户名',
                name: 'username',
                required: true,
                rules: [
                  { required: true, message: '请输入用户名' },
                  { min: 3, max: 12, message: '长度需在 3 - 12 字符之间' },
                ],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              {
                label: '密码',
                name: 'password',
                required: true,
                rules: [
                  { required: true, message: '请输入密码' },
                  {
                    validator: (_rule, value) => {
                      if (typeof value === 'string' && value.length > 0 && value.length < 6) {
                        return '密码至少 6 位';
                      }
                      return undefined;
                    },
                  },
                ],
              },
              { default: (field: FormField) => textField(field, 'password') },
            ),
            h(
              FormItem,
              null,
              {
                default: () =>
                  h(Button, { type: 'primary', htmlType: 'submit', block: true }, () => '登录'),
              },
            ),
          ],
        },
      ),
      loginResult.value ? note(`onFinish: ${loginResult.value}`) : null,

      lbl('三种布局 — horizontal / vertical / inline'),
      h('div', { class: 'docs-demo__surface docs-demo__surface--form docs-demo__form-layouts' }, [
        h('div', null, [
          note('layout="horizontal"'),
          h(
            Form,
            {
              layout: 'horizontal',
              requiredMark: true,
              labelCol: { span: 6 },
              wrapperCol: { span: 18 },
              labelAlign: 'left',
              style: formStyle,
              initialValues: { nickname: '' },
              onFinish: (values: Record<string, unknown>) => {
                layoutResult.value = JSON.stringify(values);
              },
            },
            {
              default: () => [
                h(
                  FormItem,
                  { label: '昵称', name: 'nickname', required: true },
                  { default: (field: FormField) => textField(field) },
                ),
                h(
                  FormItem,
                  { label: '签名', name: 'signature' },
                  { default: (field: FormField) => textField(field) },
                ),
              ],
            },
          ),
        ]),
        h('div', null, [
          note('layout="vertical"'),
          h(
            Form,
            {
              layout: 'vertical',
              requiredMark: true,
              style: formStyle,
              initialValues: { title: '' },
            },
            {
              default: () => [
                h(
                  FormItem,
                  { label: '标题', name: 'title', required: true },
                  { default: (field: FormField) => textField(field) },
                ),
              ],
            },
          ),
        ]),
        h('div', null, [
          note('layout="inline"'),
          h(
            Form,
            { layout: 'inline', requiredMark: true, style: formStyle, initialValues: { keyword: '' } },
            {
              default: () => [
                h(
                  FormItem,
                  { name: 'keyword' },
                  {
                    default: (field: FormField) =>
                      h(Input, {
                        id: field.id,
                        modelValue: String(field.value ?? ''),
                        placeholder: '搜索关键词',
                        'onUpdate:modelValue': (value: string | undefined) => field.onChange(value),
                      }),
                  },
                ),
                h(
                  FormItem,
                  null,
                  {
                    default: () =>
                      h(Button, { type: 'primary', htmlType: 'submit', size: 'small' }, () => '搜索'),
                  },
                ),
              ],
            },
          ),
        ]),
      ]),
      layoutResult.value ? note(`onFinish: ${layoutResult.value}`) : null,

      lbl('useForm 实例 + 命令式 API — setFieldsValue / resetFields'),
      Frame(
        Form,
        {
          form,
          layout: 'vertical',
          requiredMark: true,
          style: formStyle,
          initialValues: { name: '', fruit: 'apple', hobby: [] },
          onFinish: (values: Record<string, unknown>) => {
            instanceResult.value = JSON.stringify(values);
          },
        },
        {
          default: () => [
            h(
              FormItem,
              {
                label: '姓名',
                name: 'name',
                required: true,
                rules: [{ required: true, message: '请输入姓名' }],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              { label: '最爱水果', name: 'fruit', initialValue: 'apple' },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              { label: '爱好', name: 'hobby' },
              {
                default: (field: FormField) =>
                  h(Checkbox, {
                    options: HOBBIES,
                    value: (field.value as Array<string | number> | undefined) ?? [],
                    onChange: field.onChange,
                  }),
              },
            ),
            h(
              FormItem,
              null,
              {
                default: () =>
                  h('div', { style: { display: 'flex', gap: '8px' } }, [
                    h(
                      Button,
                      {
                        type: 'dashed',
                        onClick: () =>
                          form.setFieldsValue({
                            name: 'Mochi',
                            fruit: 'orange',
                            hobby: ['fish', 'mine'],
                          }),
                      },
                      () => '一键填充',
                    ),
                    h(Button, { onClick: () => form.resetFields() }, () => '重置'),
                    h(Button, { type: 'primary', htmlType: 'submit' }, () => '提交'),
                  ]),
              },
            ),
          ],
        },
      ),
      instanceResult.value ? note(`onFinish: ${instanceResult.value}`) : null,

      lbl('onValuesChange — 实时同步字段值'),
      Frame(
        Form,
        {
          layout: 'vertical',
          requiredMark: true,
          style: formStyle,
          initialValues: { who: 'cat', like: [] },
          onValuesChange: (_changed: Record<string, unknown>, all: Record<string, unknown>) => {
            liveValues.value = all;
          },
        },
        {
          default: () => [
            h(
              FormItem,
              { label: '你是？', name: 'who' },
              {
                default: (field: FormField) =>
                  h(Radio, {
                    options: WHO,
                    value: (field.value as string | undefined) ?? '',
                    onChange: field.onChange,
                  }),
              },
            ),
            h(
              FormItem,
              { label: '你喜欢？', name: 'like' },
              {
                default: (field: FormField) =>
                  h(Checkbox, {
                    options: LIKE,
                    value: (field.value as Array<string | number> | undefined) ?? [],
                    onChange: field.onChange,
                  }),
              },
            ),
          ],
        },
      ),
      note(`liveValues: ${JSON.stringify(liveValues.value)}`),

      lbl('校验规则 — type / min、max / pattern / 自定义 async'),
      Frame(
        Form,
        {
          layout: 'vertical',
          requiredMark: true,
          style: formStyle,
          initialValues: { email: '', age: '', code: '' },
          onFinish: (values: Record<string, unknown>) => {
            ruleResult.value = JSON.stringify(values);
          },
        },
        {
          default: () => [
            h(
              FormItem,
              {
                label: '邮箱',
                name: 'email',
                required: true,
                rules: [
                  { required: true, message: '请输入邮箱' },
                  { type: 'email', message: '邮箱格式不正确' },
                ],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              {
                label: '年龄',
                name: 'age',
                required: true,
                rules: [
                  { required: true, message: '请输入年龄' },
                  { type: 'integer', message: '请输入整数' },
                  { min: 0, max: 150, message: '年龄应在 0 - 150 之间' },
                ],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              {
                label: '邀请码',
                name: 'code',
                rules: [
                  { pattern: /^[A-Z]{4}$/, message: '4 位大写字母' },
                  {
                    validator: (_rule, value) => {
                      if (typeof value === 'string' && value.length > 0 && !value.startsWith('A')) {
                        return '邀请码需以 A 开头';
                      }
                      return undefined;
                    },
                  },
                ],
              },
              { default: (field: FormField) => textField(field) },
            ),
            h(
              FormItem,
              null,
              {
                default: () =>
                  h(Button, { type: 'primary', htmlType: 'submit', block: true }, () => '提交'),
              },
            ),
          ],
        },
      ),
      ruleResult.value ? note(`onFinish: ${ruleResult.value}`) : null,
    ];
  },
});
