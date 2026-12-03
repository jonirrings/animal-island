/**
 * Modal 组件的文档示例。
 *
 * 由 Examples.ts 拆分而来，只负责 modal 一个组件的形态展示。
 */

import { defineComponent, ref, h, type VNode } from 'vue';
import {
  Button,
  Modal,
} from '@animal-island/vue';
import { lbl, r } from './shared';

const modalOpen = ref<null | 'base' | 'game' | 'footer' | 'notype' | 'mask'>(null);
const closeModal = () => {
  modalOpen.value = null;
};

export default defineComponent({
  name: 'ModalExample',
  setup() {
    const modalOpen = ref<null | 'base' | 'game' | 'footer' | 'notype' | 'mask'>(null);
    const closeModal = () => {
      modalOpen.value = null;
    };

    return () => [
        lbl('基础弹窗（variant=default，默认 footer）'),
        r(
          h(Button, { type: 'primary', onClick: () => { modalOpen.value = 'base'; } }, () => '基础弹窗'),
          h(Button, { onClick: () => { modalOpen.value = 'game'; } }, () => '异形弹窗'),
        ),
        lbl('自定义 footer / 关闭打字机 / 自定义遮罩'),
        r(
          h(Button, { onClick: () => { modalOpen.value = 'footer'; } }, () => '自定义 footer'),
          h(Button, { onClick: () => { modalOpen.value = 'notype'; } }, () => '关闭打字机'),
          h(Button, { onClick: () => { modalOpen.value = 'mask'; } }, () => '浅色遮罩'),
        ),
        h(
          Modal,
          { open: modalOpen.value === 'base', variant: 'default', title: '博物馆捐赠', onClose: closeModal, onOk: closeModal },
          { default: () => '是否愿意将这条鱼捐赠给博物馆呢？海獭馆长会好好照顾它的。' },
        ),
        h(
          Modal,
          { open: modalOpen.value === 'game', variant: 'game', onClose: closeModal, onOk: closeModal },
          { default: () => '钓到石头了！竟然连这种都能钓起来……' },
        ),
        h(
          Modal,
          {
            open: modalOpen.value === 'footer',
            variant: 'default',
            title: '确认操作',
            onClose: closeModal,
            footer: h('div', { style: { display: 'flex', gap: '8px' } }, [
              h(Button, { onClick: closeModal }, () => '再想想'),
              h(Button, { type: 'primary', danger: true, onClick: closeModal }, () => '确认搬家'),
            ]),
          },
          { default: () => '确定要让这位居民搬走吗？这个操作不可撤销。' },
        ),
        h(
          Modal,
          { open: modalOpen.value === 'notype', variant: 'default', title: '天气预报', typewriter: false, onClose: closeModal, onOk: closeModal },
          { default: () => '明天天气晴朗，气温 20-28°C，适合外出活动！' },
        ),
        h(
          Modal,
          {
            open: modalOpen.value === 'mask',
            variant: 'default',
            title: '浅色遮罩',
            maskStyle: { background: 'rgba(0, 0, 0, 0.08)' },
            onClose: closeModal,
            onOk: closeModal,
          },
          { default: () => '这是一个浅色遮罩的弹窗，遮罩几乎透明。' },
        ),
      ];
  },
});
