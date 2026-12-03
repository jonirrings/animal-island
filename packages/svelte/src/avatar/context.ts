import type { AvatarShape, AvatarSize } from './types.js';

/**
 * AvatarGroup → Avatar 的上下文键。
 *
 * 用 Symbol 作键，不会与其他库的 context 冲突；放在独立模块里避免
 * Avatar 与 AvatarGroup 互相 import 形成循环。
 */
export const AVATAR_GROUP_CONTEXT = Symbol('animal-avatar-group');

export interface AvatarGroupContext {
  size?: number | AvatarSize;
  shape?: AvatarShape;
}
