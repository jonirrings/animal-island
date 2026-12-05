<script lang="ts">
  import { Form, FormItem, type FormField } from '@animal-island/svelte';

  interface Props {
    layout?: 'horizontal' | 'vertical' | 'inline';
    initialValues?: Record<string, unknown>;
    grid?: boolean;
    flags?: boolean;
    submit?: boolean;
  }

  let {
    layout = 'horizontal',
    initialValues,
    grid = false,
    flags = false,
    submit = false,
  }: Props = $props();

  let finished = $state<string | null>(null);
  let failed = $state<string | null>(null);
  let submitRef: HTMLButtonElement | undefined = $state();

  // submit=1：挂载后自动提交一次，让视觉基线能覆盖错误态。
  $effect(() => {
    if (submit) submitRef?.click();
  });

  const requiredRules = [{ required: true }];
  const ageRules = [{ type: 'number' as const, min: 18 }];
</script>

<div>
  <Form
    data-part="root"
    {layout}
    requiredMark
    labelCol={grid ? { span: 6 } : undefined}
    wrapperCol={grid ? { span: 10, offset: 2 } : undefined}
    {initialValues}
    onFinish={(values) => {
      finished = JSON.stringify(values);
      failed = null;
    }}
    onFinishFailed={(info) => {
      failed = JSON.stringify(info.errorFields.map((field) => String(field.name)));
    }}
  >
    {#if flags}
      <FormItem name="token" hidden>
        {#snippet children(field)}
          <input
            id={field.id}
            value={String(field.value ?? '')}
            oninput={(event) => field.onChange(event)}
          />
        {/snippet}
      </FormItem>
      <FormItem name="nickname" noStyle rules={requiredRules}>
        {#snippet children(field)}
          <input
            id={field.id}
            value={String(field.value ?? '')}
            oninput={(event) => field.onChange(event)}
          />
        {/snippet}
      </FormItem>
    {:else}
      <FormItem name="username" label="用户名" rules={requiredRules}>
        {#snippet children(field: FormField)}
          <input
            id={field.id}
            value={String(field.value ?? '')}
            aria-errormessage={field['aria-errormessage']}
            oninput={(event) => field.onChange(event)}
          />
        {/snippet}
      </FormItem>
      <FormItem name="age" label="年龄" rules={ageRules}>
        {#snippet children(field)}
          <input
            id={field.id}
            value={String(field.value ?? '')}
            oninput={(event) => field.onChange(event)}
          />
        {/snippet}
      </FormItem>
    {/if}
    <button bind:this={submitRef} type="submit" data-part="submit">提交</button>
    <button type="reset" data-part="reset">重置</button>
  </Form>

  {#if finished}
    <output data-part="result">{finished}</output>
  {/if}
  {#if failed}
    <output data-part="failed">{failed}</output>
  {/if}
</div>
