// 本文件由 @animal-island/contracts 生成，请勿手改。
// 源：tools/contracts/contracts/*.ts
// 重新生成：pnpm --filter @animal-island/contracts generate

/**
 * 全部组件的内置文案键。键名带组件命名空间，P0 后冻结：（§6.6）
 * 只能追加，不能重命名或改变含义。
 */
export interface Messages {
  badge: Record<string, never>;
  button: Record<string, never>;
  collapse: Record<string, never>;
  cursor: Record<string, never>;
  modal: {
    cancel: string;
    confirm: string;
  };
  typewriter: Record<string, never>;
}

/** 逐层可选的覆盖类型，供 LocaleProvider 与组件 messages prop 使用。 */
export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
