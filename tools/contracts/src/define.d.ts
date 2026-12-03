/** 组件分级，见 PORTING-PLAN §6.1。 */
export type ContractLevel = 'L0' | 'L1' | 'L2';

/**
 * API 裁决记录。每条对应一个「两版不一致」的差异项，落点只写这里，
 * 不散落在 PR 描述或聊天记录里（§4.4）。
 */
export interface Decision {
  /** 差异主题，如 `size 修饰符命名`。 */
  topic: string;
  /** 结论，一句话说清最终采用什么。 */
  verdict: string;
  /** 依据：引存量事实、方案章节或设计稿。 */
  reason: string;
  /** 是否构成对已发布 API 的 breaking change。 */
  breaking?: boolean;
}

export interface ContractSpec {
  /** 组件名，kebab-case，与目录名一致；同时作为 messages 的命名空间。 */
  name: string;
  /**
   * BEM 块名（不含 `animal-` 前缀）。缺省等于 `name`。
   *
   * 存在的理由：Button 的块名是 `btn`（计划 §5.2 的示例即 `.animal-btn`），
   * 与组件名 `button` 不同。类名是公共 API，不能被组件名反向改写。
   */
  block?: string;
  level: ContractLevel;
  /**
   * part 名到根类名的映射。`root` 必须是 `animal-<block>`，
   * 其余为 `animal-<block>__<part>`（§5.2）。
   */
  parts: Record<string, string>;
  /**
   * 状态到 DOM 属性表达式的映射。表达式写成 `data-state=open` 或 `data-disabled`
   * （存在即真），见 §5.3。
   */
  state?: Record<string, string[]>;
  /** prop 名到类型描述的映射，描述仅供生成文档表。 */
  props: Record<string, string>;
  /**
   * prop 名到一句话说明的映射，用于文档站 props 表的「说明」列。
   *
   * 说明放在契约而不是从实现源码的 JSDoc 提取：契约是四框架的唯一接口，
   * 从某个框架的注释取文案会让文档依赖那个框架的实现细节，
   * 也会让四份注释不一致时无从判断。键必须在 `props` 里存在（生成时校验）。
   */
  propDocs?: Record<string, string>;
  /** 扁平文案键（生成时按组件名加命名空间前缀），默认中文值。 */
  messages?: Record<string, string>;
  /** 键盘行为断言，每条会被写进契约测试白名单。 */
  keyboard: string[];
  /** DOM 结构要点：根节点包含哪些 part，以及顺序约束。 */
  structure: { root: string[]; order?: string; [key: string]: unknown };
  /** API 裁决记录。 */
  decision?: Decision[];
}

export declare function defineContract(spec: ContractSpec): ContractSpec;

export declare function validateContract(spec: unknown): ContractSpec;
