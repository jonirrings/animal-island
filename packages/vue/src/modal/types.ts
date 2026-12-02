import type { DeepPartial, Messages } from '@animal-island/messages';
import type { CSSProperties, VNodeChild } from 'vue';

export type ModalVariant = 'default' | 'game';

export interface ModalProps {
  /** 是否可见 */
  open: boolean;
  /** 默认 game；游戏化外形用 clip-path 绘制 */
  variant?: ModalVariant;
  /** 标题（字符串 / number / VNode） */
  title?: VNodeChild;
  width?: number | string;
  /** 点击遮罩关闭 */
  maskClosable?: boolean;
  /**
   * 底部区域三态（§4.4）：
   * 不传 = 渲染默认取消/确定；`null` = 不渲染；node = 自定义。
   * 另可用 `#footer` 插槽提供自定义内容（等价于 node）。
   */
  footer?: VNodeChild | null;
  /** 打字机每字间隔 (ms) */
  typeSpeed?: number;
  typewriter?: boolean;
  maskStyle?: CSSProperties;
  /** 覆盖内置文案（优先级高于 LocaleProvider） */
  messages?: DeepPartial<Messages['modal']>;
  /** 点击弹窗根节点（已在内部阻止冒泡到遮罩之后调用） */
  onClick?: (event: MouseEvent) => void;
}

/**
 * close / ok 对应契约的 onClose / onOk；update:open 是 Vue 的 v-model:open 语法糖
 * （contracts/modal.ts：Vue 的 update:open 保留为 v-model 糖）。
 */
export interface ModalEmits {
  (e: 'update:open', value: boolean): void;
  (e: 'close'): void;
  (e: 'ok'): void;
}
