/**
 * 契约校验。契约是跨框架唯一接口（PORTING-PLAN §2.4），
 * 所以字段缺失或命名越界必须在生成阶段就失败，而不是留到某个框架实现时才发现。
 */

const LEVELS = new Set(['L0', 'L1', 'L2']);
const NAME_PATTERN = /^[a-z][a-z0-9-]*$/;
const PART_VALUE_PATTERN = /^animal-[a-z0-9-]+(__[a-z0-9-]+|--[a-z0-9-]+)?$/;
const STATE_EXPR_PATTERN = /^data-[a-z0-9-]+(=[a-z0-9-]+)?$/;

function fail(name, message) {
  throw new Error(`[contracts] ${name}: ${message}`);
}

function isPlainObject(value) {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function validateContract(spec) {
  if (!isPlainObject(spec)) fail('<unknown>', '契约必须是对象');

  const name = spec.name;
  if (typeof name !== 'string' || !NAME_PATTERN.test(name)) {
    fail(String(name), 'name 必须是 kebab-case 的字符串');
  }

  if (!LEVELS.has(spec.level)) {
    fail(name, `level 必须是 L0 / L1 / L2，收到 ${JSON.stringify(spec.level)}`);
  }

  // headless：不渲染任何 DOM 的组件（Typewriter 只裁剪 children，无包裹元素）。
  // 它没有类名契约，但仍有 props / keyboard / structure 契约，因此单独放行空的 parts。
  if (spec.headless !== undefined && typeof spec.headless !== 'boolean') {
    fail(name, 'headless 必须是布尔值');
  }
  const headless = spec.headless === true;

  if (!isPlainObject(spec.parts)) fail(name, 'parts 必须是对象');

  if (headless) {
    if (Object.keys(spec.parts).length > 0) {
      fail(name, 'headless 组件的 parts 必须为空对象');
    }
    if (
      spec.block !== undefined &&
      (typeof spec.block !== 'string' || !NAME_PATTERN.test(spec.block))
    ) {
      fail(name, `block 必须是 kebab-case 的字符串，收到 ${JSON.stringify(spec.block)}`);
    }
  } else {
    if (Object.keys(spec.parts).length === 0) fail(name, 'parts 必须是非空对象');
    if (!('root' in spec.parts)) fail(name, 'parts 缺少 root');

    // 块名缺省等于组件名；Button 这类缩写块名必须显式声明，避免被组件名反向改写。
    const block = spec.block ?? name;
    if (typeof block !== 'string' || !NAME_PATTERN.test(block)) {
      fail(name, `block 必须是 kebab-case 的字符串，收到 ${JSON.stringify(block)}`);
    }

    // 类名是公共 API（§5.2），形状不对会一路带进四份实现和样式包。
    const expectedRoot = `animal-${block}`;
    if (spec.parts.root !== expectedRoot) {
      fail(name, `parts.root 必须是 ${expectedRoot}，收到 ${JSON.stringify(spec.parts.root)}`);
    }
    for (const [part, className] of Object.entries(spec.parts)) {
      if (!PART_VALUE_PATTERN.test(className)) {
        fail(name, `parts.${part} 的类名 ${JSON.stringify(className)} 不符合 animal-* BEM 规范`);
      }
      if (part !== 'root' && !className.startsWith(`${expectedRoot}__`)) {
        fail(name, `parts.${part} 必须以 ${expectedRoot}__ 开头，收到 ${className}`);
      }
    }
  }

  if (spec.state !== undefined) {
    if (!isPlainObject(spec.state)) fail(name, 'state 必须是对象');
    for (const [key, expressions] of Object.entries(spec.state)) {
      if (!Array.isArray(expressions) || expressions.length === 0) {
        fail(name, `state.${key} 必须是非空数组`);
      }
      for (const expression of expressions) {
        if (!STATE_EXPR_PATTERN.test(expression)) {
          fail(name, `state.${key} 的表达式 ${JSON.stringify(expression)} 不合法`);
        }
      }
    }
  }

  if (!isPlainObject(spec.props) || Object.keys(spec.props).length === 0) {
    fail(name, 'props 必须是非空对象');
  }
  for (const [prop, description] of Object.entries(spec.props)) {
    if (typeof description !== 'string' || description.trim() === '') {
      fail(name, `props.${prop} 的类型描述不能为空`);
    }
  }

  // propDocs 是 props 的附属说明：键写错时文档会少一行说明而没人发现，
  // 所以在生成阶段就要求两边键对齐。
  if (spec.propDocs !== undefined) {
    if (!isPlainObject(spec.propDocs)) fail(name, 'propDocs 必须是对象');
    for (const [prop, doc] of Object.entries(spec.propDocs)) {
      if (!(prop in spec.props)) {
        fail(name, `propDocs.${prop} 在 props 里不存在`);
      }
      if (typeof doc !== 'string' || doc.trim() === '') {
        fail(name, `propDocs.${prop} 的说明不能为空`);
      }
    }
  }

  if (spec.messages !== undefined) {
    if (!isPlainObject(spec.messages)) fail(name, 'messages 必须是对象');
    for (const [key, value] of Object.entries(spec.messages)) {
      // 键会被加上组件命名空间（§6.6），自身不该再带点号。
      if (!/^[a-zA-Z][a-zA-Z0-9]*(\.[a-zA-Z][a-zA-Z0-9]*)*$/.test(key)) {
        fail(name, `messages.${key} 的键名不合法`);
      }
      if (typeof value !== 'string' || value === '') {
        fail(name, `messages.${key} 的默认文案必须是非空字符串`);
      }
    }
  }

  if (!Array.isArray(spec.keyboard)) fail(name, 'keyboard 必须是数组');
  for (const behaviour of spec.keyboard) {
    if (typeof behaviour !== 'string' || behaviour.trim() === '') {
      fail(name, 'keyboard 的每一条都必须是非空字符串');
    }
  }

  if (!isPlainObject(spec.structure) || !Array.isArray(spec.structure.root)) {
    fail(name, 'structure.root 必须是数组');
  }
  const unknownParts = spec.structure.root.filter((part) => !(part in spec.parts));
  if (unknownParts.length > 0) {
    fail(name, `structure.root 引用了未声明的 part: ${unknownParts.join(', ')}`);
  }

  if (spec.decision !== undefined) {
    if (!Array.isArray(spec.decision)) fail(name, 'decision 必须是数组');
    for (const [index, entry] of spec.decision.entries()) {
      if (!isPlainObject(entry)) fail(name, `decision[${index}] 必须是对象`);
      for (const field of ['topic', 'verdict', 'reason']) {
        if (typeof entry[field] !== 'string' || entry[field].trim() === '') {
          fail(name, `decision[${index}].${field} 不能为空`);
        }
      }
    }
  }

  return spec;
}

export function defineContract(spec) {
  return validateContract(spec);
}
