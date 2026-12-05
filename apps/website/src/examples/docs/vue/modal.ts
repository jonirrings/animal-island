/**
 * Modal 组件的文档示例。
 *
 * 对应参考站 animal-island-ui/demo 的 Modal 页面：异形弹窗、基础弹窗（含标题与
 * 自定义 footer）、关闭打字机、自定义遮罩样式。
 */

import { defineComponent, h, ref, type VNode } from 'vue';
import { Button, Modal } from '@animal-island/vue';
import { lbl, r } from './shared';

type ModalKey = 'base' | 'game' | 'title' | 'footer' | 'notype' | 'light' | 'dark';

const centered = {
  textAlign: 'center',
  width: '100%',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  gap: '8px',
} as const;

/** 钓到「石头」了 —— 上游示例里的高亮词。 */
const caughtStone = (): VNode =>
  h('div', { style: centered }, [
    h('span', null, ['钓到', h('span', { style: { color: '#FD9303' } }, '石头'), '了！']),
    h('span', null, '竟然连这种都能钓起来…'),
  ]);

export default defineComponent({
  name: 'ModalExample',
  setup() {
    const open = ref<ModalKey | null>(null);
    const close = () => {
      open.value = null;
    };

    return (): VNode[] => [
      lbl('异形弹窗（game）'),
      r(h(Button, { type: 'primary', onClick: () => (open.value = 'game') }, () => '异形 Modal')),

      lbl('基础弹窗'),
      r(
        h(Button, { type: 'primary', onClick: () => (open.value = 'base') }, () => '基础 Modal'),
        h(Button, { onClick: () => (open.value = 'title') }, () => '带标题 Modal'),
        h(Button, { type: 'dashed', onClick: () => (open.value = 'footer') }, () => '自定义 Footer'),
      ),

      lbl('关闭打字机效果'),
      r(
        h(
          Button,
          { type: 'primary', onClick: () => (open.value = 'notype') },
          () => '关闭打字机效果',
        ),
      ),

      lbl('自定义遮罩样式'),
      r(
        h(Button, { type: 'primary', onClick: () => (open.value = 'light') }, () => '浅色遮罩'),
        h(Button, { type: 'primary', onClick: () => (open.value = 'dark') }, () => '深色遮罩'),
      ),

      h(
        Modal,
        {
          open: open.value === 'game',
          variant: 'game',
          onClose: close,
          onOk: close,
        },
        { default: caughtStone },
      ),

      h(
        Modal,
        {
          open: open.value === 'base',
          variant: 'default',
          onClose: close,
          onOk: close,
        },
        { default: caughtStone },
      ),

      h(
        Modal,
        {
          open: open.value === 'title',
          variant: 'default',
          title: '博物馆捐赠',
          onClose: close,
          onOk: close,
        },
        { default: () => '是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的！这可是博物馆的新展品哦~' },
      ),

      h(
        Modal,
        {
          open: open.value === 'footer',
          variant: 'default',
          title: '确认操作',
          onClose: close,
          footer: h('div', { style: { display: 'flex', gap: '8px' } }, [
            h(Button, { onClick: close }, () => '再想想'),
            h(Button, { type: 'primary', danger: true, onClick: close }, () => '确认搬家'),
          ]),
        },
        { default: () => '确定要让这位居民搬走吗？这个操作不可撤销。' },
      ),

      h(
        Modal,
        {
          open: open.value === 'notype',
          variant: 'default',
          title: '天气预报',
          typewriter: false,
          onClose: close,
          onOk: close,
        },
        { default: () => '明天天气晴朗，气温 20-28°C，适合外出活动！' },
      ),

      h(
        Modal,
        {
          open: open.value === 'light',
          variant: 'default',
          title: '浅色遮罩',
          maskStyle: { background: 'rgba(0, 0, 0, 0.08)' },
          onClose: close,
          onOk: close,
        },
        { default: () => '这是一个浅色遮罩的弹窗，遮罩几乎透明。' },
      ),

      h(
        Modal,
        {
          open: open.value === 'dark',
          variant: 'default',
          title: '深色遮罩',
          maskStyle: { background: 'rgba(0, 0, 0, 0.75)' },
          onClose: close,
          onOk: close,
        },
        { default: () => '这是一个深色遮罩的弹窗，背景更暗、聚焦感更强。' },
      ),
    ];
  },
});
