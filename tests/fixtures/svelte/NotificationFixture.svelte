<script lang="ts">
  import { Notification } from '@animal-island/svelte';
  import { createRawSnippet, onMount } from 'svelte';

  interface Props {
    type?: 'success' | 'info' | 'warning' | 'error';
    message?: string;
    description?: string;
    duration?: number;
    position?: string;
    key?: string;
    clickable?: boolean;
    withBtn?: boolean;
  }

  let {
    type = 'success',
    message = '通知标题',
    description,
    duration = 0,
    position = 'top',
    key,
    clickable = false,
    withBtn = false,
  }: Props = $props();

  onMount(() => {
    const config: Record<string, unknown> = { message, duration, position };
    if (description !== undefined) config.description = description;
    if (key !== undefined) config.key = key;
    if (clickable) {
      config.onClick = () => {
        (window as unknown as { __notificationClicked?: number }).__notificationClicked = 1;
      };
    }
    if (withBtn) {
      config.btn = createRawSnippet(() => ({
        render: () => '<button type="button">撤销</button>',
      }));
    }

    Notification[type](config as never);

    (window as unknown as { __notification: unknown }).__notification = {
      destroyAll: () => Notification.destroy(),
      openSameKey: () => Notification.info({ message: '更新后的标题', key: 'fixed', duration: 0 }),
    };
  });
</script>

<p>命令式通知：内容渲染在 body 上的宿主里。</p>
