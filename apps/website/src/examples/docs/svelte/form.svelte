<script lang="ts">
  /**
   * Form 组件的文档示例。
   *
   * 对应参考站 animal-island-ui/demo 的 Form 页面：布局、栅格与校验。
   * 字段值由 `@animal-island/core` 的 store 驱动；示例只演示使用方要写的部分。
   *
   * Svelte 的 snippet 不透明，无法回填 props，因此主路径是带参数的 snippet。
   */
  import { Button, Form, FormItem, type FormField } from '@animal-island/svelte';
  import { Input } from '@animal-island/svelte';

  let result = $state('');
  let emailResult = $state('');
</script>

<p class="docs-demo__label">基础用法 — labelCol / wrapperCol 走 24 列栅格，提交时校验</p>
<Form
  requiredMark
  labelCol={{ span: 6 }}
  wrapperCol={{ span: 14 }}
  style="max-width: 480px"
  onFinish={(values) => (result = JSON.stringify(values))}
>
  <FormItem name="username" label="用户名" rules={[{ required: true }]}>
    {#snippet children(field: FormField)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        aria-errormessage={field['aria-errormessage']}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>
  <FormItem
    name="age"
    label="年龄"
    rules={[{ type: 'number', min: 18, message: '需年满 18 岁' }]}
  >
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>
  <FormItem wrapperCol={{ offset: 6, span: 14 }}>
    <Button type="primary" htmlType="submit">提交</Button>
  </FormItem>
</Form>
{#if result}
  <p class="docs-demo__label">onFinish: {result}</p>
{/if}

<p class="docs-demo__label">vertical — 标签在上，适合窄容器</p>
<Form
  layout="vertical"
  requiredMark
  style="max-width: 320px"
  onFinish={(values) => (emailResult = JSON.stringify(values))}
>
  <FormItem name="email" label="邮箱" rules={[{ required: true }, { type: 'email' }]}>
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        status={field.status === 'error' ? 'error' : undefined}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>
  <FormItem>
    <Button type="primary" htmlType="submit">提交</Button>
  </FormItem>
</Form>
{#if emailResult}
  <p class="docs-demo__label">onFinish: {emailResult}</p>
{/if}

<p class="docs-demo__label">初始值 + 重置：initialValues 只在内容变化时同步，reset 回到它</p>
<Form requiredMark initialValues={{ username: 'tom' }} style="max-width: 480px">
  <FormItem name="username" label="用户名" rules={[{ required: true }]}>
    {#snippet children(field)}
      <Input
        id={field.id}
        value={String(field.value ?? '')}
        onChange={(value) => field.onChange(value)}
      />
    {/snippet}
  </FormItem>
  <FormItem>
    <Button htmlType="submit">提交</Button>
    <Button htmlType="reset">重置</Button>
  </FormItem>
</Form>
