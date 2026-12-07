/**
 * 四个框架的挂载层共用的请求形状。
 *
 * 只有这一层知道「框架」这回事：它接收与框架无关的数据，渲染出一个组件实例，
 * 并返回一个拆卸函数。改任何一个值都走「拆掉再挂」而不是增量更新 ——
 * playground 的价值在「看到组件长什么样」，原生状态在改值时重来是符合预期的，
 * 也免得四个框架各写一套 diff。
 */

export interface MountRequest {
  /** PascalCase 组件名，与四个包 index 的导出同名 */
  name: string;
  props: Record<string, unknown>;
  /** 作为 children 的文字；不给就不传 */
  text?: string;
}

export type Mount = (el: HTMLElement, request: MountRequest) => () => void;
