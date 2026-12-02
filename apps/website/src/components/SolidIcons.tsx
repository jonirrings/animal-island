import { For, onSettled } from 'solid-js';
import * as Icons from '@animal-island/solid-icons';

/**
 * 用 Solid 2 运行时真实挂载图标。
 *
 * 等价于 React 版本：`import * as Icons` 拿到全部 936 个组件，
 * 按 PascalCase 名索引后直接当作组件渲染（首字母大写，编译期即可识别为组件）。
 * 挂载完成后把耗时写回 DOM，供页面展示「运行时状态」。
 */

/** 单个图标组件的类型，直接从包上取，避免与 createIcon 的签名各自演进。 */
type IconComponent = (typeof Icons)['AbacusIcon'];

interface IconGridProps {
  /** 要渲染的 PascalCase 组件名，来自 build-data.mjs 生成的 comp 字段。 */
  names: string[];
  size?: number;
}

export default function SolidIcons(props: IconGridProps) {
  let host: HTMLDivElement | undefined;
  const started = performance.now();

  // Solid 2 用 onSettled 取代 1.x 的 onMount：首次渲染结算后执行一次。
  onSettled(() => {
    const elapsed = Math.round(performance.now() - started);
    if (!host) return;
    host.dataset.mountMs = String(elapsed);
    host.dataset.rendered = String(props.names.length);
    host.dataset.status = `mounted ${props.names.length} icons in ${elapsed}ms`;
  });

  // namespace 导入没有索引签名，按名字查表时显式收窄一次。
  const registry = Icons as unknown as Record<string, IconComponent | undefined>;

  return (
    <div
      class="rt-grid"
      ref={(el) => {
        host = el;
      }}
    >
      <For each={props.names}>
        {(name) => {
          const Icon = registry[name];
          if (!Icon) return <div class="rt-missing">{name}</div>;
          return (
            <div class="rt-cell" title={name}>
              <Icon size={props.size ?? 48} />
              <span>{name}</span>
            </div>
          );
        }}
      </For>
    </div>
  );
}
