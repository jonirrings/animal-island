/**
 * Input 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 input 一个组件的形态展示。
 */

import { Input } from '@animal-island/react';
import { SearchIcon } from '@animal-island/react-icons';
import { label, box } from './shared';

export default function InputExample() {
  return (
    <div className="docs-demo__surface docs-demo__surface--form">
      {label('size 尺寸')}
      {box(
        { display: 'grid', gap: 8, maxWidth: 320 },
        <>
          <Input size="small" placeholder="Small" />
          <Input size="middle" placeholder="Middle" />
          <Input size="large" placeholder="Large" />
        </>,
      )}
      {label('allowClear')}
      {box(
        { display: 'grid', gap: 8, maxWidth: 320 },
        <>
          <Input defaultValue="可清除的内容" allowClear />
          <Input defaultValue="禁用时不可清除" allowClear disabled />
        </>,
      )}
      {label('prefix / suffix')}
      {box(
        { display: 'grid', gap: 8, maxWidth: 320 },
        <>
          <Input placeholder="前缀图标" prefix={<SearchIcon size={16} />} />
          <Input placeholder="后缀文字" suffix=".com" />
        </>,
      )}
      {label('status 校验状态')}
      {box(
        { display: 'grid', gap: 8, maxWidth: 320 },
        <>
          <Input defaultValue="校验失败" status="error" />
          <Input defaultValue="需要注意" status="warning" />
        </>,
      )}
      {label('shadow 投影')}
      {box({ maxWidth: 320 }, <Input placeholder="带底部投影" shadow />)}
      {label('disabled 禁用')}
      {box({ maxWidth: 320 }, <Input defaultValue="不可编辑" disabled />)}
    </div>
  );
}
