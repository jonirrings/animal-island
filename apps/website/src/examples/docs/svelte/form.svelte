<script lang="ts">
  /**
   * Form 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Form 页面：登录表单的校验、三种布局、
   * useForm 的命令式 API、onValuesChange 实时同步，以及多种校验规则。
   * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
   *
   * Svelte 的 snippet 不透明，无法回填 props，因此主路径是带参数的 snippet。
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
  } from '@animal-island/svelte';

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

  const formStyle = 'max-width: 320px';

  /** 受控输入 + 错误状态：只包住示例里重复的那几行。 */
  const inputProps = (field: FormField, type = 'text') => ({
    id: field.id,
    type,
    value: String(field.value ?? ''),
    status: field.status === 'error' ? ('error' as const) : undefined,
    'aria-errormessage': field['aria-errormessage'],
  });

  let loginResult = $state('');
  let layoutResult = $state('');
  let instanceResult = $state('');
  let liveValues = $state<Record<string, unknown>>({});
  let ruleResult = $state('');
  const form = useForm();
</script>

<p class="docs-demo__label">基础用法 — 登录表单：required / min、max / 自定义 validator</p>
<div class="docs-demo__surface docs-demo__surface--form">

<Form
  layout="vertical"
  requiredMark
  style={formStyle}
  initialValues={{ username: '', password: '' }}
  onFinish={(values) => (loginResult = JSON.stringify(values))}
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
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem
    label="密码"
    name="password"
    required
    rules={[
      { required: true, message: '请输入密码' },
      {
        validator: (_rule, value) => {
          if (typeof value === 'string' && value.length > 0 && value.length < 6) {
            return '密码至少 6 位';
          }
          return undefined;
        },
      },
    ]}
  >
    {#snippet children(field: FormField)}
      <Input {...inputProps(field, 'password')} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem>
    <Button type="primary" htmlType="submit" block>登录</Button>
  </FormItem>
</Form>
</div>
{#if loginResult}
  <p class="docs-preview__note">onFinish: {loginResult}</p>
{/if}

<p class="docs-demo__label">三种布局 — horizontal / vertical / inline</p>
<div class="docs-demo__surface docs-demo__surface--form docs-demo__form-layouts">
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
      onFinish={(values) => (layoutResult = JSON.stringify(values))}
    >
      <FormItem label="昵称" name="nickname" required>
        {#snippet children(field: FormField)}
          <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
        {/snippet}
      </FormItem>
      <FormItem label="签名" name="signature">
        {#snippet children(field: FormField)}
          <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
        {/snippet}
      </FormItem>
    </Form>
  </div>
  <div>
    <p class="docs-preview__note">layout="vertical"</p>
    <Form layout="vertical" requiredMark style={formStyle} initialValues={{ title: '' }}>
      <FormItem label="标题" name="title" required>
        {#snippet children(field: FormField)}
          <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
        {/snippet}
      </FormItem>
    </Form>
  </div>
  <div>
    <p class="docs-preview__note">layout="inline"</p>
    <Form layout="inline" requiredMark style={formStyle} initialValues={{ keyword: '' }}>
      <FormItem name="keyword">
        {#snippet children(field: FormField)}
          <Input
            id={field.id}
            value={String(field.value ?? '')}
            placeholder="搜索关键词"
            onChange={(value) => field.onChange(value)}
          />
        {/snippet}
      </FormItem>
      <FormItem>
        <Button type="primary" htmlType="submit" size="small">搜索</Button>
      </FormItem>
    </Form>
  </div>
</div>
{#if layoutResult}
  <p class="docs-preview__note">onFinish: {layoutResult}</p>
{/if}

<p class="docs-demo__label">useForm 实例 + 命令式 API — setFieldsValue / resetFields</p>
<div class="docs-demo__surface docs-demo__surface--form">

<Form
  {form}
  layout="vertical"
  requiredMark
  style={formStyle}
  initialValues={{ name: '', fruit: 'apple', hobby: [] }}
  onFinish={(values) => (instanceResult = JSON.stringify(values))}
>
  <FormItem
    label="姓名"
    name="name"
    required
    rules={[{ required: true, message: '请输入姓名' }]}
  >
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem label="最爱水果" name="fruit" initialValue="apple">
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem label="爱好" name="hobby">
    {#snippet children(field: FormField)}
      <Checkbox
        options={HOBBIES}
        value={(field.value as Array<string | number> | undefined) ?? []}
        onChange={(values) => field.onChange(values)}
      />
    {/snippet}
  </FormItem>
  <FormItem>
    <div style="display:flex;gap:8px">
      <Button
        type="dashed"
        onclick={() =>
          form.setFieldsValue({ name: 'Mochi', fruit: 'orange', hobby: ['fish', 'mine'] })}
      >
        一键填充
      </Button>
      <Button onclick={() => form.resetFields()}>重置</Button>
      <Button type="primary" htmlType="submit">提交</Button>
    </div>
  </FormItem>
</Form>
</div>
{#if instanceResult}
  <p class="docs-preview__note">onFinish: {instanceResult}</p>
{/if}

<p class="docs-demo__label">onValuesChange — 实时同步字段值</p>
<div class="docs-demo__surface docs-demo__surface--form">

<Form
  layout="vertical"
  requiredMark
  style={formStyle}
  initialValues={{ who: 'cat', like: [] }}
  onValuesChange={(_changed, all) => (liveValues = all)}
>
  <FormItem label="你是？" name="who">
    {#snippet children(field: FormField)}
      <Radio
        options={WHO}
        value={(field.value as string | undefined) ?? ''}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>
  <FormItem label="你喜欢？" name="like">
    {#snippet children(field: FormField)}
      <Checkbox
        options={LIKE}
        value={(field.value as Array<string | number> | undefined) ?? []}
        onChange={(values) => field.onChange(values)}
      />
    {/snippet}
  </FormItem>
</Form>
</div>
<p class="docs-preview__note">liveValues: {JSON.stringify(liveValues)}</p>

<p class="docs-demo__label">校验规则 — type / min、max / pattern / 自定义 async</p>
<div class="docs-demo__surface docs-demo__surface--form">

<Form
  layout="vertical"
  requiredMark
  style={formStyle}
  initialValues={{ email: '', age: '', code: '' }}
  onFinish={(values) => (ruleResult = JSON.stringify(values))}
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
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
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
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem
    label="邀请码"
    name="code"
    rules={[
      { pattern: /^[A-Z]{4}$/, message: '4 位大写字母' },
      {
        validator: (_rule, value) => {
          if (typeof value === 'string' && value.length > 0 && !value.startsWith('A')) {
            return '邀请码需以 A 开头';
          }
          return undefined;
        },
      },
    ]}
  >
    {#snippet children(field: FormField)}
      <Input {...inputProps(field)} onChange={(value) => field.onChange(value)} />
    {/snippet}
  </FormItem>
  <FormItem>
    <Button type="primary" htmlType="submit" block>提交</Button>
  </FormItem>
</Form>
</div>
{#if ruleResult}
  <p class="docs-preview__note">onFinish: {ruleResult}</p>
{/if}
