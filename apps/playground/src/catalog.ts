/**
 * 组件目录与「可调控件」的推导。
 *
 * 组件清单直接读文档站的数据文件 —— 那份 `components.json` 已经由
 * `build-docs-data.mjs` 从各包的类型定义生成，44 个组件的 props 签名都在里面。
 * playground 不再维护第二份清单，否则两边会漂移。
 *
 * props 签名是**字符串形式**的类型（例如 `'circle' | 'square' = 'circle'`），
 * 这里把它们机械地翻成控件。翻不动的一律跳过并计入 `skipped`，面板上会说明
 * 跳过了哪些 —— 静默丢掉会让人以为组件没有那个 prop。
 */

import raw from '../../website/src/data/components.json';

/**
 * 一个可在面板里调的值。
 *
 * 数字与文本的 `value` 可能为空：那表示签名里**没有默认值**（`number?`）。
 * 面板显示为空并提示「未设置」，而不是显示一个 0 —— 0 与「不传」在很多组件里
 * 是两回事（例如图表 width 为 0 会塌成一条）。
 */
export type Control =
  | { kind: 'boolean'; name: string; value: boolean }
  | { kind: 'number'; name: string; value: number | undefined }
  | { kind: 'string'; name: string; value: string | undefined }
  | { kind: 'enum'; name: string; options: string[]; value: string };

export interface ComponentEntry {
  slug: string;
  /** PascalCase 组件名，与四个包 index 的导出同名 */
  name: string;
  title: string;
  desc: string;
  category: string;
  controls: Control[];
  /** 面板不做的 props：节点、回调、样式，以及解析不了的复杂联合 */
  skipped: string[];
}

interface RawProp {
  props?: Record<string, string>;
  propDocs?: Record<string, string>;
}

interface RawComponent extends RawProp {
  slug: string;
  name: string;
  title: string;
  desc: string;
  category: string;
}

const NOT_CONTROLLABLE = new Set(['children', 'className', 'style', 'key', 'ref']);

/** 把签名拆成「类型部分」与「默认值部分」。例：`number = 4` → [`number`, `4`] */
function splitDecl(decl: string): [string, string | undefined] {
  const at = decl.indexOf(' = ');
  if (at === -1) return [decl.trim(), undefined];
  return [decl.slice(0, at).trim(), decl.slice(at + 3).trim()];
}

function unquote(text: string): string {
  return text.replace(/^['"]|['"]$/g, '');
}

/** 全部成员都是带引号的字面量时，返回候选值。 */
function enumOptions(type: string): string[] | null {
  const parts = type.split('|').map((part) => part.trim());
  if (parts.length < 2) return null;
  if (!parts.every((part) => /^'[^']*'$/.test(part))) return null;
  return parts.map(unquote);
}

function controlOf(name: string, decl: string): Control | null {
  if (NOT_CONTROLLABLE.has(name)) return null;

  const [type, rawDefault] = splitDecl(decl);
  const optional = type.endsWith('?');
  const bare = optional ? type.slice(0, -1) : type;
  const hasDefault = rawDefault !== undefined;

  if (bare === 'boolean') {
    return { kind: 'boolean', name, value: rawDefault === 'true' };
  }

  if (bare === 'number') {
    if (!hasDefault) return { kind: 'number', name, value: undefined };
    const value = Number(rawDefault);
    return { kind: 'number', name, value: Number.isFinite(value) ? value : undefined };
  }

  if (bare === 'string') {
    return { kind: 'string', name, value: hasDefault ? unquote(rawDefault) : undefined };
  }

  const options = enumOptions(bare);
  if (options) {
    const preferred = hasDefault ? unquote(rawDefault) : options[0];
    return {
      kind: 'enum',
      name,
      options,
      value: options.includes(preferred) ? preferred : options[0],
    };
  }

  return null;
}

function build(raw: RawComponent): ComponentEntry {
  const controls: Control[] = [];
  const skipped: string[] = [];

  for (const [name, decl] of Object.entries(raw.props ?? {})) {
    if (NOT_CONTROLLABLE.has(name)) continue;
    const control = controlOf(name, decl);
    if (control) controls.push(control);
    else skipped.push(name);
  }

  return {
    slug: raw.slug,
    name: raw.name,
    title: raw.title,
    desc: raw.desc,
    category: raw.category,
    controls,
    skipped,
  };
}

interface RawData {
  components: RawComponent[];
}

const source = (raw as unknown as RawData).components;

export const COMPONENTS: ComponentEntry[] = source.map(build);

export const BY_SLUG = new Map(COMPONENTS.map((entry) => [entry.slug, entry]));

/** 侧栏分组：按 category 聚合，组内保持清单原顺序（即 L1 → L3 的推进顺序）。 */
export const CATEGORIES: { key: string; label: string; entries: ComponentEntry[] }[] = (() => {
  // 与文档站的 categories 对齐；漏掉的 key 会原样显示，这里不留口子。
  const labels: Record<string, string> = {
    basic: '基础',
    charts: '图表',
    data: '数据展示',
    feedback: '反馈',
    form: '表单',
  };
  const groups = new Map<string, ComponentEntry[]>();
  for (const entry of COMPONENTS) {
    const list = groups.get(entry.category) ?? [];
    list.push(entry);
    groups.set(entry.category, list);
  }
  // 分组按「基础 → 图表 → 数据展示 → 反馈 → 表单」的固定顺序，不跟随清单里
  // 组件首次出现的位置 —— 否则侧栏顺序会随组件的 level 调整而跳。
  const order = ['basic', 'charts', 'data', 'feedback', 'form'];
  return [...groups]
    .sort(([a], [b]) => order.indexOf(a) - order.indexOf(b))
    .map(([key, entries]) => ({ key, label: labels[key] ?? key, entries }));
})();
