<script lang="ts">
  import { Drawer } from '@animal-island/svelte';

  interface Props {
    open?: boolean;
    title?: string;
    placement?: 'left' | 'right' | 'top' | 'bottom';
    width?: number;
    height?: number;
    maskClosable?: boolean;
    pushBackground?: boolean;
    footer?: string | null;
  }

  let {
    open = false,
    title = '抽屉标题',
    placement = 'right',
    width = 378,
    height = 300,
    maskClosable = true,
    pushBackground = true,
    footer = '底部操作',
  }: Props = $props();

  let visible = $state(open);
</script>

<button type="button" id="reopen" onclick={() => (visible = true)}>打开抽屉</button>

<Drawer
  open={visible}
  {title}
  {placement}
  {width}
  {height}
  {maskClosable}
  {pushBackground}
  {footer}
  onClose={() => (visible = false)}
>
  <p>抽屉内容</p>
</Drawer>
