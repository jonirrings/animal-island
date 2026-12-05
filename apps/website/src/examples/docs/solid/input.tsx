/**
 * Input 组件的文档示例。
 *
 * 由 Examples.tsx 拆分而来，只负责 input 一个组件的形态展示。
 */

import { Input } from '@animal-island/solid';
import { SearchIcon } from '@animal-island/solid-icons';
import { label } from './shared';

export default function InputExample() {
  return (
    <div class="docs-demo__surface docs-demo__surface--form">
      {label('size 尺寸')}
      <div style={{ display: 'grid', gap: '8px', 'max-width': '320px' }}>
        <Input size="small" placeholder="Small" />
        <Input size="middle" placeholder="Middle" />
        <Input size="large" placeholder="Large" />
      </div>
      {label('allowClear')}
      <div style={{ display: 'grid', gap: '8px', 'max-width': '320px' }}>
        <Input defaultValue="可清除的内容" allowClear />
        <Input defaultValue="禁用时不可清除" allowClear disabled />
      </div>
      {label('prefix / suffix')}
      <div style={{ display: 'grid', gap: '8px', 'max-width': '320px' }}>
        <Input placeholder="前缀图标" prefix={<SearchIcon size={16} />} />
        <Input placeholder="后缀文字" suffix=".com" />
      </div>
      {label('status 校验状态')}
      <div style={{ display: 'grid', gap: '8px', 'max-width': '320px' }}>
        <Input defaultValue="校验失败" status="error" />
        <Input defaultValue="需要注意" status="warning" />
      </div>
      {label('shadow 投影')}
      <div style={{ 'max-width': '320px' }}>
        <Input placeholder="带底部投影" shadow />
      </div>
      {label('disabled 禁用')}
      <div style={{ 'max-width': '320px' }}>
        <Input defaultValue="不可编辑" disabled />
      </div>
    </div>
  );
}
