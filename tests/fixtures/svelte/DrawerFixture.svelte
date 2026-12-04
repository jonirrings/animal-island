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
  // placement 可在运行时切换：复现「换方向后位置错乱」这类问题。
  // 只取初始值作为起点，之后由 __openDrawer 改写。
  // svelte-ignore state_referenced_locally
  let direction = $state(placement);

  $effect(() => {
    const w = window as unknown as {
      __openDrawer?: (next: string) => void;
      __closeDrawer?: () => void;
    };
    w.__openDrawer = (next: string) => {
      direction = next as 'right';
      visible = true;
    };
    w.__closeDrawer = () => (visible = false);
  });
</script>

<button type="button" id="reopen" onclick={() => (visible = true)}>打开抽屉</button>

<Drawer
  open={visible}
  {title}
  placement={direction}
  {width}
  {height}
  {maskClosable}
  {pushBackground}
  {footer}
  onClose={() => (visible = false)}
>
  <p>抽屉内容</p>
</Drawer>
