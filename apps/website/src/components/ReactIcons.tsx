import { useEffect, useRef, useState } from 'react';
import * as Icons from '@animal-island/react-icons';

/**
 * 用 React 运行时真实挂载图标。
 *
 * 通过 `import * as Icons` 拿到全部 936 个组件，按 PascalCase 名索引。
 * 挂载完成后把耗时写回 DOM，供页面展示「运行时状态」。
 */

/** 单个图标组件的类型，直接从包上取，避免与 createIcon 的签名各自演进。 */
type IconComponent = (typeof Icons)['AbacusIcon'];

interface IconGridProps {
  /** 要渲染的 PascalCase 组件名，来自 build-data.mjs 生成的 comp 字段。 */
  names: string[];
  size?: number;
}

export default function ReactIcons({ names, size = 48 }: IconGridProps) {
  const [status, setStatus] = useState('pending');
  const hostRef = useRef<HTMLDivElement>(null);
  const started = useRef(performance.now());

  useEffect(() => {
    const elapsed = Math.round(performance.now() - started.current);
    setStatus(`mounted ${names.length} icons in ${elapsed}ms`);
    if (hostRef.current) {
      hostRef.current.dataset.mountMs = String(elapsed);
      hostRef.current.dataset.rendered = String(names.length);
    }
  }, [names]);

  // namespace 导入没有索引签名，按名字查表时显式收窄一次。
  const registry = Icons as unknown as Record<string, IconComponent | undefined>;

  return (
    <div className="rt-grid" ref={hostRef} data-status={status}>
      {names.map((name) => {
        const Icon = registry[name];
        if (!Icon) {
          return (
            <div className="rt-missing" key={name}>
              {name}
            </div>
          );
        }
        return (
          <div className="rt-cell" key={name} title={name}>
            <Icon size={size} />
            <span>{name}</span>
          </div>
        );
      })}
    </div>
  );
}
