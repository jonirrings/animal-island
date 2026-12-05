/**
 * Form 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Form 页面：登录表单的校验、三种布局、
 * useForm 的命令式 API、onValuesChange 实时同步，以及多种校验规则。
 * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
 *
 * Solid 的 children 是已求值的元素，无法回填 props，因此主路径是函数式 children。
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
} from '@animal-island/solid';
import { createSignal } from 'solid-js';
import type { JSX } from '@solidjs/web';
import { label } from './shared';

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
 * 表单示例的容器。
 *
 * Input 的底色是 #fffbe7、页面底色是 #f8f8f0，两者都浅；没有边框时输入框的
 * 边界看不出来。原版 demo 用 Card 包住表单，这里复用文档站已有的容器类。
 */
const Frame = (props: { children: JSX.Element }) => (
  <div class="docs-demo__surface docs-demo__surface--form">{props.children}</div>
);

const formStyle = { 'max-width': '320px' } as const;
const noteStyle = { 'font-size': '12px', color: '#a08060' } as const;

export default function FormExample() {
  const [loginResult, setLoginResult] = createSignal('');
  const [layoutResult, setLayoutResult] = createSignal('');
  const [instanceResult, setInstanceResult] = createSignal('');
  const [liveValues, setLiveValues] = createSignal<Record<string, unknown>>({});
  const [ruleResult, setRuleResult] = createSignal('');
  const [form] = useForm();

  /** 受控输入 + 错误状态：只包住示例里重复的那几行。 */
  const textField = (field: FormField, type = 'text') => (
    <Input
      id={field.id}
      type={type}
      value={String(field.value ?? '')}
      status={field.status === 'error' ? 'error' : undefined}
      aria-errormessage={field['aria-errormessage']}
      onChange={(value: string) => field.onChange(value)}
    />
  );

  return (
    <>
      {label('基础用法 — 登录表单：required / min、max / 自定义 validator')}
      <Frame>
      <Form
        layout="vertical"
        requiredMark
        style={formStyle}
        initialValues={{ username: '', password: '' }}
        onFinish={(values) => setLoginResult(JSON.stringify(values))}
      >
        <FormItem
          label="用户名"
          name="username"
          required
          rules={[
            { required: true, message: '请输入用户名' },
            { min: 3, max: 12, message: '长度需在 3 - 12 字符之间' },
          ]}
        >
          {(field) => textField(field)}
        </FormItem>
        <FormItem
          label="密码"
          name="password"
          required
          rules={[
            { required: true, message: '请输入密码' },
            {
              validator: async (_rule, value) => {
                if (typeof value === 'string' && value.length > 0 && value.length < 6) {
                  return '密码至少 6 位';
                }
                return undefined;
              },
            },
          ]}
        >
          {(field) => textField(field, 'password')}
        </FormItem>
        <FormItem>
          <Button type="primary" htmlType="submit" block>
            登录
          </Button>
        </FormItem>
      </Form>
      </Frame>
      {loginResult() ? <p class="docs-preview__note">onFinish: {loginResult()}</p> : null}

      {label('三种布局 — horizontal / vertical / inline')}
      <Frame>
      <div class="docs-demo__form-layouts">
        <div>
          <p class="docs-preview__note">layout="horizontal"</p>
          <Form
            layout="horizontal"
            requiredMark
            labelCol={{ span: 6 }}
            wrapperCol={{ span: 18 }}
            labelAlign="left"
            style={formStyle}
            initialValues={{ nickname: '' }}
            onFinish={(values) => setLayoutResult(JSON.stringify(values))}
          >
            <FormItem label="昵称" name="nickname" required>
              {(field) => textField(field)}
            </FormItem>
            <FormItem label="签名" name="signature">
              {(field) => textField(field)}
            </FormItem>
          </Form>
        </div>
        <div>
          <p class="docs-preview__note">layout="vertical"</p>
          <Form layout="vertical" requiredMark style={formStyle} initialValues={{ title: '' }}>
            <FormItem label="标题" name="title" required>
              {(field) => textField(field)}
            </FormItem>
          </Form>
        </div>
        <div>
          <p class="docs-preview__note">layout="inline"</p>
          <Form layout="inline" requiredMark style={formStyle} initialValues={{ keyword: '' }}>
            <FormItem name="keyword">
              {(field) => (
                <Input
                  id={field.id}
                  value={String(field.value ?? '')}
                  placeholder="搜索关键词"
                  onChange={(value: string) => field.onChange(value)}
                />
              )}
            </FormItem>
            <FormItem>
              <Button type="primary" htmlType="submit" size="small">
                搜索
              </Button>
            </FormItem>
          </Form>
        </div>
      </div>
      </Frame>
      {layoutResult() ? <p class="docs-preview__note">onFinish: {layoutResult()}</p> : null}

      {label('useForm 实例 + 命令式 API — setFieldsValue / resetFields')}
      <Frame>
      <Form
        form={form}
        layout="vertical"
        requiredMark
        style={formStyle}
        initialValues={{ name: '', fruit: 'apple', hobby: [] }}
        onFinish={(values) => setInstanceResult(JSON.stringify(values))}
      >
        <FormItem label="姓名" name="name" required rules={[{ required: true, message: '请输入姓名' }]}>
          {(field) => textField(field)}
        </FormItem>
        <FormItem label="最爱水果" name="fruit" initialValue="apple">
          {(field) => textField(field)}
        </FormItem>
        <FormItem label="爱好" name="hobby">
          {(field) => (
            <Checkbox
              options={HOBBIES}
              value={(field.value as Array<string | number> | undefined) ?? []}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem>
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              type="dashed"
              onClick={() =>
                form.setFieldsValue({ name: 'Mochi', fruit: 'orange', hobby: ['fish', 'mine'] })
              }
            >
              一键填充
            </Button>
            <Button onClick={() => form.resetFields()}>重置</Button>
            <Button type="primary" htmlType="submit">
              提交
            </Button>
          </div>
        </FormItem>
      </Form>
      </Frame>
      {instanceResult() ? <p class="docs-preview__note">onFinish: {instanceResult()}</p> : null}

      {label('onValuesChange — 实时同步字段值')}
      <Frame>
      <Form
        layout="vertical"
        requiredMark
        style={formStyle}
        initialValues={{ who: 'cat', like: [] }}
        onValuesChange={(_changed, all) => setLiveValues(all)}
      >
        <FormItem label="你是？" name="who">
          {(field) => (
            <Radio
              options={WHO}
              value={(field.value as string | undefined) ?? ''}
              onChange={field.onChange}
            />
          )}
        </FormItem>
        <FormItem label="你喜欢？" name="like">
          {(field) => (
            <Checkbox
              options={LIKE}
              value={(field.value as Array<string | number> | undefined) ?? []}
              onChange={field.onChange}
            />
          )}
        </FormItem>
      </Form>
      </Frame>
      <p class="docs-preview__note" style={noteStyle}>
        liveValues: {JSON.stringify(liveValues())}
      </p>

      {label('校验规则 — type / min、max / pattern / 自定义 async')}
      <Frame>
      <Form
        layout="vertical"
        requiredMark
        style={formStyle}
        initialValues={{ email: '', age: '', code: '' }}
        onFinish={(values) => setRuleResult(JSON.stringify(values))}
      >
        <FormItem
          label="邮箱"
          name="email"
          required
          rules={[
            { required: true, message: '请输入邮箱' },
            { type: 'email', message: '邮箱格式不正确' },
          ]}
        >
          {(field) => textField(field)}
        </FormItem>
        <FormItem
          label="年龄"
          name="age"
          required
          rules={[
            { required: true, message: '请输入年龄' },
            { type: 'integer', message: '请输入整数' },
            { min: 0, max: 150, message: '年龄应在 0 - 150 之间' },
          ]}
        >
          {(field) => textField(field)}
        </FormItem>
        <FormItem
          label="邀请码"
          name="code"
          rules={[
            { pattern: /^[A-Z]{4}$/, message: '4 位大写字母' },
            {
              validator: async (_rule, value) => {
                if (typeof value === 'string' && value.length > 0 && !value.startsWith('A')) {
                  return '邀请码需以 A 开头';
                }
                return undefined;
              },
            },
          ]}
        >
          {(field) => textField(field)}
        </FormItem>
        <FormItem>
          <Button type="primary" htmlType="submit" block>
            提交
          </Button>
        </FormItem>
      </Form>
      </Frame>
      {ruleResult() ? <p class="docs-preview__note">onFinish: {ruleResult()}</p> : null}
    </>
  );
}
